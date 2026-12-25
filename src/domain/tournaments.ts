/** Tournament registration rules. Brackets and results come in a later iteration. */
import { AppData, Id, RuleContext, RuleError, Tournament, TournamentEntry } from './types';

export type TournamentDraft = Omit<Tournament, 'id' | 'cancelled'>;

export const tournamentEndsAt = (t: Tournament) => t.startsAt + t.durationMin * 60_000;
export const isRegistrationOpen = (t: Tournament, now: number) => !t.cancelled && now < t.registrationClosesAt;

export const entriesWith = (data: AppData, tournamentId: Id, status: TournamentEntry['status']) =>
  data.tournamentEntries.filter((e) => e.tournamentId === tournamentId && e.status === status).sort((a, b) => a.at - b.at);

export const findEntry = (data: AppData, tournamentId: Id, memberId: Id) =>
  data.tournamentEntries.find((e) => e.tournamentId === tournamentId && e.memberId === memberId);

export const isFull = (data: AppData, t: Tournament) => entriesWith(data, t.id, 'registered').length >= t.cap;

export function requireTournament(data: AppData, id: Id): Tournament {
  const tournament = data.tournaments.find((t) => t.id === id);
  if (!tournament) throw new RuleError('That tournament no longer exists.');
  return tournament;
}

export function createTournament(data: AppData, draft: TournamentDraft, ctx: RuleContext) {
  if (!draft.title.trim()) throw new RuleError('Give the tournament a name.');
  if (!draft.venue.trim()) throw new RuleError('Add a venue.');
  if (draft.cap < 2) throw new RuleError('Allow at least 2 players.');
  if (draft.registrationClosesAt > draft.startsAt) throw new RuleError('Registration has to close before the tournament starts.');
  data.tournaments.push({ ...draft, id: ctx.newId(), cancelled: false });
}

function setEntry(data: AppData, tournamentId: Id, memberId: Id, status: TournamentEntry['status'], at: number) {
  data.tournamentEntries = data.tournamentEntries.filter((e) => !(e.tournamentId === tournamentId && e.memberId === memberId));
  data.tournamentEntries.push({ tournamentId, memberId, status, at });
}

export function register(data: AppData, tournamentId: Id, memberId: Id, ctx: RuleContext) {
  const tournament = requireTournament(data, tournamentId);
  if (findEntry(data, tournamentId, memberId)?.status === 'registered') return;
  if (!data.members.some((m) => m.id === memberId)) throw new RuleError('That member no longer exists.');
  if (!isRegistrationOpen(tournament, ctx.now)) throw new RuleError('Registration for this tournament has closed.');
  if (isFull(data, tournament)) throw new RuleError('This tournament is full.');
  setEntry(data, tournamentId, memberId, 'registered', ctx.now);
}

export function withdraw(data: AppData, tournamentId: Id, memberId: Id, ctx: RuleContext) {
  const tournament = requireTournament(data, tournamentId);
  if (findEntry(data, tournamentId, memberId)?.status !== 'registered') return;
  if (ctx.now >= tournament.startsAt) throw new RuleError('The tournament has started. Tell an organizer if you can’t play.');
  setEntry(data, tournamentId, memberId, 'withdrawn', ctx.now);
}
