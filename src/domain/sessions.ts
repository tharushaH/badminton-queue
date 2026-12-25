/** Session, sign-up and waitlist rules. */
import { AppData, Id, RuleContext, RuleError, Session, SessionSettings, SignUp } from './types';
import { SPORTS } from './sports';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
export const CHECK_IN_OPENS_MIN = 15;

export type EditScope = 'this' | 'thisAndLater';

export const endsAt = (s: Session) => s.startsAt + s.durationMin * MINUTE;
export const checkInOpensAt = (s: Session) => s.startsAt - CHECK_IN_OPENS_MIN * MINUTE;
export const signUpOpensAt = (s: Session) => shiftDays(s.startsAt, -s.signUpOpensDays);
export const isCheckInOpen = (s: Session, now: number) =>
  !s.cancelled && now >= checkInOpensAt(s) && now < endsAt(s);
export const isSignUpOpen = (s: Session, now: number) =>
  !s.cancelled && now >= signUpOpensAt(s) && now < endsAt(s);
export const isLateCancel = (s: Session, now: number) => now > s.startsAt - s.lateCancelHours * HOUR;

/** Moves by calendar days in local time, so 7 pm stays 7 pm across a clock change. */
export function shiftDays(time: number, days: number): number {
  const d = new Date(time);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

export const signUpsWith = (data: AppData, sessionId: Id, status: SignUp['status']) =>
  data.signUps.filter((s) => s.sessionId === sessionId && s.status === status).sort((a, b) => a.at - b.at);

export const findSignUp = (data: AppData, sessionId: Id, memberId: Id) =>
  data.signUps.find((s) => s.sessionId === sessionId && s.memberId === memberId);

export function requireSession(data: AppData, id: Id): Session {
  const session = data.sessions.find((s) => s.id === id);
  if (!session) throw new RuleError('That session no longer exists.');
  return session;
}

function setSignUp(data: AppData, sessionId: Id, memberId: Id, status: SignUp['status'], at: number, late = false) {
  data.signUps = data.signUps.filter((s) => !(s.sessionId === sessionId && s.memberId === memberId));
  data.signUps.push({ sessionId, memberId, status, lateCancel: late, at });
}

export function signUp(data: AppData, sessionId: Id, memberId: Id, ctx: RuleContext) {
  const session = requireSession(data, sessionId);
  if (!isSignUpOpen(session, ctx.now)) throw new RuleError('Sign-ups aren’t open for this session.');
  const existing = findSignUp(data, sessionId, memberId);
  if (existing && existing.status !== 'cancelled') return;
  const full = signUpsWith(data, sessionId, 'confirmed').length >= session.cap;
  // The organizer picks from the waitlist, so newcomers can't jump into a spot others are waiting for.
  const othersWaiting = signUpsWith(data, sessionId, 'waitlisted').length > 0;
  setSignUp(data, sessionId, memberId, full || othersWaiting ? 'waitlisted' : 'confirmed', ctx.now);
}

export function cancelSignUp(data: AppData, sessionId: Id, memberId: Id, ctx: RuleContext) {
  const session = requireSession(data, sessionId);
  const existing = findSignUp(data, sessionId, memberId);
  if (!existing || existing.status === 'cancelled') return;
  if (data.live[sessionId]?.players.some((p) => p.id === memberId))
    throw new RuleError('Check out of the session before cancelling.');
  const late = existing.status === 'confirmed' && isLateCancel(session, ctx.now);
  setSignUp(data, sessionId, memberId, 'cancelled', ctx.now, late);
}

export function promote(data: AppData, sessionId: Id, memberId: Id) {
  const session = requireSession(data, sessionId);
  const entry = findSignUp(data, sessionId, memberId);
  if (entry?.status !== 'waitlisted') throw new RuleError('That player is no longer on the waitlist.');
  if (signUpsWith(data, sessionId, 'confirmed').length >= session.cap)
    throw new RuleError('This session is full. Raise the player cap to add more.');
  entry.status = 'confirmed';
}

/** Walk-ins may go over the cap: the organizer is standing there and decided to add them. */
export function confirmWalkIn(data: AppData, sessionId: Id, memberId: Id, ctx: RuleContext) {
  if (findSignUp(data, sessionId, memberId)?.status !== 'confirmed')
    setSignUp(data, sessionId, memberId, 'confirmed', ctx.now);
}

export function validateSettings(s: SessionSettings) {
  if (!s.title.trim()) throw new RuleError('Give the session a name.');
  if (!s.venue.trim()) throw new RuleError('Add a venue.');
  const sport = SPORTS[s.sport];
  if (!sport) throw new RuleError('Choose a sport.');
  if (s.courts < sport.minCourts || s.courts > sport.maxCourts)
    throw new RuleError(`${sport.label} sessions need between ${sport.minCourts} and ${sport.maxCourts} courts.`);
  if (s.cap < 4) throw new RuleError('The player cap must be at least 4.');
}

export function createSeries(
  data: AppData,
  settings: SessionSettings,
  firstStartsAt: number,
  weeks: number,
  ctx: RuleContext,
) {
  validateSettings(settings);
  const seriesId = ctx.newId();
  for (let week = 0; week < weeks; week++) {
    data.sessions.push({
      ...settings,
      id: ctx.newId(),
      seriesId,
      startsAt: shiftDays(firstStartsAt, week * 7),
      cancelled: false,
    });
  }
}

/** The dates an edit reaches. "Later" never includes dates that were already moved earlier. */
export function inScope(data: AppData, session: Session, scope: EditScope): Session[] {
  if (scope === 'this') return [session];
  return data.sessions.filter((s) => s.seriesId === session.seriesId && s.startsAt >= session.startsAt);
}

/** Applies new settings and moves every date in scope by the same days and clock time. */
export function editSessions(
  data: AppData,
  sessionId: Id,
  settings: SessionSettings,
  startsAt: number,
  scope: EditScope,
): Session[] {
  validateSettings(settings);
  const session = requireSession(data, sessionId);
  if (settings.sport !== session.sport) throw new RuleError('A session’s sport can’t be changed. Create a new session instead.');
  const targets = inScope(data, session, scope);
  const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0);
  const dayShift = Math.round((midnight(startsAt) - midnight(session.startsAt)) / (24 * HOUR));
  const clock = new Date(startsAt);
  for (const target of targets) {
    Object.assign(target, settings);
    target.startsAt = new Date(shiftDays(target.startsAt, dayShift)).setHours(clock.getHours(), clock.getMinutes(), 0, 0);
  }
  return targets;
}
