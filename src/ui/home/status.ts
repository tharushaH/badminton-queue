/** Plain-language status lines for the home page cards. */
import { findSignUp, isCheckInOpen, isSignUpOpen, signUpOpensAt, signUpsWith } from '../../domain/sessions';
import { entriesWith, findEntry, isFull, isRegistrationOpen } from '../../domain/tournaments';
import { AppData, Member, Session, Tournament } from '../../domain/types';
import { shortDay } from '../format';
import { color } from '../theme';

export type Tone = 'good' | 'warn' | 'bad' | 'plain';
export interface Status { text: string; tone: Tone }

/** Text and background for each tone. Every pair passes WCAG AA contrast. */
export const toneStyle: Record<Tone, { color: string; backgroundColor: string }> = {
  good: { color: color.courtDeep, backgroundColor: color.courtTint },
  warn: { color: color.lionDeep, backgroundColor: color.lionTint },
  bad: { color: color.danger, backgroundColor: '#FBE9E7' },
  plain: { color: color.ink, backgroundColor: color.page },
};

export const startOfDay = (t: number) => new Date(t).setHours(0, 0, 0, 0);

export function sessionStatus(data: AppData, s: Session, me: Member, now: number): Status {
  if (s.cancelled) return { text: 'Cancelled', tone: 'bad' };
  const mine = findSignUp(data, s.id, me.id)?.status;
  if (data.live[s.id]?.players.some((p) => p.id === me.id)) return { text: 'You’re checked in', tone: 'good' };
  if (mine === 'confirmed') return isCheckInOpen(s, now) ? { text: 'Check-in is open', tone: 'good' } : { text: 'You’re signed up', tone: 'good' };
  if (mine === 'waitlisted') return { text: 'You’re on the waitlist', tone: 'warn' };
  if (!isSignUpOpen(s, now)) return { text: `Sign-ups open ${shortDay(signUpOpensAt(s))}`, tone: 'plain' };
  const left = s.cap - signUpsWith(data, s.id, 'confirmed').length;
  if (left <= 0) return { text: 'Full. You can join the waitlist', tone: 'warn' };
  return { text: left === 1 ? '1 spot left' : `${left} spots left`, tone: 'plain' };
}

export function tournamentStatus(data: AppData, t: Tournament, me: Member, now: number): Status {
  if (findEntry(data, t.id, me.id)?.status === 'registered') return { text: 'You’re registered', tone: 'good' };
  if (!isRegistrationOpen(t, now)) return { text: 'Registration closed', tone: 'plain' };
  if (isFull(data, t)) return { text: 'Full', tone: 'bad' };
  const left = t.cap - entriesWith(data, t.id, 'registered').length;
  const by = new Date(t.registrationClosesAt).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });
  return { text: `${left} ${left === 1 ? 'spot' : 'spots'} left. Register by ${by}`, tone: 'plain' };
}
