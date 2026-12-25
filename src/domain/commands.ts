/**
 * The one place state changes. A real backend can run this same function on the
 * server, so the app and server never disagree about the rules.
 */
import * as queue from './queue';
import * as sessions from './sessions';
import { SPORTS } from './sports';
import * as tournaments from './tournaments';
import { Actor, AppData, Id, LiveSession, RuleContext, RuleError, SessionSettings } from './types';

type InSession<T> = T & { sessionId: Id };

export type Command =
  | InSession<{ type: 'signUp'; memberId: Id }>
  | InSession<{ type: 'cancelSignUp'; memberId: Id }>
  | InSession<{ type: 'promote'; memberId: Id }>
  | InSession<{ type: 'checkIn'; memberId: Id }>
  | InSession<{ type: 'addMemberWalkIn'; memberId: Id }>
  | InSession<{ type: 'addGuest'; name: string }>
  | InSession<{ type: 'checkOut'; playerId: Id }>
  | InSession<{ type: 'startGroup'; playerId: Id }>
  | InSession<{ type: 'joinGroup'; playerId: Id; groupId: Id }>
  | InSession<{ type: 'leaveGroup'; playerId: Id }>
  | InSession<{ type: 'swapPlayers'; playerId: Id; otherId: Id }>
  | InSession<{ type: 'setGroupSingles'; groupId: Id; singles: boolean }>
  | InSession<{ type: 'setSinglesAllowed'; allowed: boolean }>
  | InSession<{ type: 'reorderGroup'; groupId: Id; direction: 'up' | 'down' }>
  | InSession<{ type: 'startGame'; court: number }>
  | InSession<{ type: 'skipNoShow'; court: number }>
  | InSession<{ type: 'endGame'; court: number }>
  | InSession<{ type: 'setCourtOpen'; court: number; open: boolean }>
  | { type: 'createSeries'; settings: SessionSettings; startsAt: number; weeks: number }
  | InSession<{ type: 'editSession'; settings: SessionSettings; startsAt: number; scope: sessions.EditScope }>
  | InSession<{ type: 'cancelSession'; scope: sessions.EditScope }>
  | { type: 'createTournament'; tournament: tournaments.TournamentDraft }
  | { type: 'registerTournament'; tournamentId: Id; memberId: Id }
  | { type: 'withdrawTournament'; tournamentId: Id; memberId: Id };

const ORGANIZER_ONLY: Command['type'][] = ['promote', 'createSeries', 'editSession', 'cancelSession', 'createTournament'];

/** Commands that only make sense for sports that share courts through the queue. */
const QUEUE_ONLY: Command['type'][] = [
  'startGroup', 'joinGroup', 'leaveGroup', 'swapPlayers', 'setGroupSingles', 'setSinglesAllowed', 'reorderGroup',
  'startGame', 'skipNoShow', 'endGame', 'setCourtOpen',
];

export function isAllowed(data: AppData, actor: Actor, cmd: Command): boolean {
  if (actor.kind === 'organizer')
    return data.members.some((m) => m.id === actor.memberId && m.role === 'organizer');
  if (actor.kind === 'kiosk')
    return !ORGANIZER_ONLY.includes(cmd.type) && 'sessionId' in cmd && cmd.sessionId === actor.sessionId;

  const me = actor.memberId;
  switch (cmd.type) {
    case 'signUp':
    case 'cancelSignUp':
    case 'checkIn':
    case 'registerTournament':
    case 'withdrawTournament':
      return cmd.memberId === me;
    case 'checkOut':
    case 'startGroup':
    case 'joinGroup':
    case 'leaveGroup':
      return cmd.playerId === me;
    case 'setGroupSingles':
      return !!data.live[cmd.sessionId]?.queue.find((g) => g.id === cmd.groupId)?.playerIds.includes(me);
    case 'startGame':
    case 'endGame':
      return !!data.live[cmd.sessionId]?.courts
        .find((c) => c.number === cmd.court)
        ?.game?.group.playerIds.includes(me);
    default:
      return false;
  }
}

/** Returns the new state, or throws RuleError and leaves the original untouched. */
export function applyCommand(current: AppData, actor: Actor, cmd: Command, ctx: RuleContext): AppData {
  if (!isAllowed(current, actor, cmd)) throw new RuleError('You don’t have permission to do that.');
  const data: AppData = JSON.parse(JSON.stringify(current));

  switch (cmd.type) {
    case 'createSeries':
      sessions.createSeries(data, cmd.settings, cmd.startsAt, cmd.weeks, ctx);
      return data;
    case 'createTournament':
      tournaments.createTournament(data, cmd.tournament, ctx);
      return data;
    case 'registerTournament':
      tournaments.register(data, cmd.tournamentId, cmd.memberId, ctx);
      return data;
    case 'withdrawTournament':
      tournaments.withdraw(data, cmd.tournamentId, cmd.memberId, ctx);
      return data;
  }

  const session = sessions.requireSession(data, cmd.sessionId);
  const sport = SPORTS[session.sport];
  if (QUEUE_ONLY.includes(cmd.type) && !sport.queue)
    throw new RuleError(`${sport.label} sessions don’t use the court queue.`);
  const live = (): LiveSession => (data.live[session.id] ??= queue.createLive(session.courts));
  const checkMemberIn = (memberId: Id) => {
    const member = data.members.find((m) => m.id === memberId);
    if (!member) throw new RuleError('That member no longer exists.');
    if (!sessions.isCheckInOpen(session, ctx.now))
      throw new RuleError(`Check-in opens ${sessions.CHECK_IN_OPENS_MIN} minutes before the start.`);
    queue.addPlayer(live(), { id: member.id, name: member.name, guest: false });
  };

  switch (cmd.type) {
    case 'signUp':
      sessions.signUp(data, session.id, cmd.memberId, ctx);
      break;
    case 'cancelSignUp':
      sessions.cancelSignUp(data, session.id, cmd.memberId, ctx);
      break;
    case 'promote':
      sessions.promote(data, session.id, cmd.memberId);
      break;
    case 'checkIn':
      if (sessions.findSignUp(data, session.id, cmd.memberId)?.status !== 'confirmed')
        throw new RuleError('You need a confirmed spot to check in.');
      checkMemberIn(cmd.memberId);
      break;
    case 'addMemberWalkIn':
      checkMemberIn(cmd.memberId);
      sessions.confirmWalkIn(data, session.id, cmd.memberId, ctx);
      break;
    case 'addGuest': {
      const name = cmd.name.trim();
      if (!name) throw new RuleError('Enter the guest’s name.');
      if (!sessions.isCheckInOpen(session, ctx.now)) throw new RuleError('Check-in isn’t open.');
      queue.addPlayer(live(), { id: `guest-${ctx.newId()}`, name, guest: true });
      break;
    }
    case 'checkOut':
      queue.checkOut(live(), cmd.playerId, ctx);
      break;
    case 'startGroup':
      queue.startGroup(live(), cmd.playerId, ctx);
      break;
    case 'joinGroup':
      queue.joinGroup(live(), cmd.playerId, cmd.groupId, ctx);
      break;
    case 'leaveGroup':
      queue.leaveGroup(live(), cmd.playerId, ctx);
      break;
    case 'swapPlayers':
      queue.swapPlayers(live(), cmd.playerId, cmd.otherId);
      break;
    case 'setGroupSingles':
      queue.setGroupSingles(live(), cmd.groupId, cmd.singles, ctx);
      break;
    case 'setSinglesAllowed':
      queue.setSinglesAllowed(live(), cmd.allowed, ctx);
      break;
    case 'reorderGroup':
      queue.reorderGroup(live(), cmd.groupId, cmd.direction);
      break;
    case 'startGame':
      queue.startGame(live(), cmd.court);
      break;
    case 'skipNoShow':
      queue.skipNoShow(live(), cmd.court, ctx);
      break;
    case 'endGame':
      queue.endGame(live(), cmd.court, ctx);
      break;
    case 'setCourtOpen':
      queue.setCourtOpen(live(), cmd.court, cmd.open, ctx);
      break;
    case 'editSession':
      for (const s of sessions.editSessions(data, session.id, cmd.settings, cmd.startsAt, cmd.scope))
        if (data.live[s.id]) queue.resizeCourts(data.live[s.id], s.courts, ctx);
      break;
    case 'cancelSession':
      for (const s of sessions.inScope(data, session, cmd.scope)) s.cancelled = true;
      break;
  }
  return data;
}
