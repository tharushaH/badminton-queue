/**
 * Live-session rules: groups, courts and who plays next.
 *
 * Every exported action changes the LiveSession it is given. Callers pass a copy
 * (see `applyCommand`), so a rejected action never leaves half-applied state.
 */
import { Court, Group, Id, LiveSession, Player, RuleContext, RuleError } from './types';

export const GROUP_SIZE = 4;
export const MIN_COURTS = 3;
export const MAX_COURTS = 6;
/** After this many skips, players from the next finished game fill a short group. */
export const SKIPS_BEFORE_FILL = 2;
/** How long a called group has to start before it can be skipped. */
export const NO_SHOW_GRACE_MS = 3 * 60_000;

export function createLive(courts: number): LiveSession {
  return {
    players: [],
    courts: Array.from({ length: courts }, (_, i) => ({ number: i + 1, status: 'open', game: null })),
    queue: [],
    singlesAllowed: false,
    nextOrder: 1,
  };
}

// ---------- Reading ----------

export const sizeOf = (group: Group) => (group.kind === 'singles' ? 2 : GROUP_SIZE);
export const isReady = (group: Group) => group.playerIds.length === sizeOf(group);
export const openSpots = (group: Group) => sizeOf(group) - group.playerIds.length;

export type Whereabouts =
  | { at: 'queue'; group: Group; position: number }
  | { at: 'court'; group: Group; court: Court }
  | { at: 'free' };

export function locate(live: LiveSession, playerId: Id): Whereabouts {
  const position = live.queue.findIndex((g) => g.playerIds.includes(playerId));
  if (position >= 0) return { at: 'queue', group: live.queue[position], position };
  const court = live.courts.find((c) => c.game?.group.playerIds.includes(playerId));
  if (court?.game) return { at: 'court', group: court.game.group, court };
  return { at: 'free' };
}

export const freePlayers = (live: LiveSession): Player[] =>
  live.players.filter((p) => locate(live, p.id).at === 'free');

// ---------- Internals ----------

function requirePlayer(live: LiveSession, playerId: Id): Player {
  const player = live.players.find((p) => p.id === playerId);
  if (!player) throw new RuleError('Check in first to use the queue.');
  return player;
}

function requireQueued(live: LiveSession, groupId: Id): Group {
  const group = live.queue.find((g) => g.id === groupId);
  if (!group) throw new RuleError('That group is no longer waiting.');
  return group;
}

function requireCourt(live: LiveSession, number: number): Court {
  const court = live.courts.find((c) => c.number === number);
  if (!court) throw new RuleError(`There is no court ${number}.`);
  return court;
}

const sortQueue = (live: LiveSession) => live.queue.sort((a, b) => a.order - b.order);

function addToBack(live: LiveSession, playerIds: Id[], kind: Group['kind'], ctx: RuleContext): Group {
  const group: Group = { id: ctx.newId(), playerIds, kind, order: live.nextOrder++, timesSkipped: 0 };
  live.queue.push(group);
  return group;
}

/** Puts a called group back where it was in the queue. */
function returnToQueue(live: LiveSession, court: Court) {
  if (!court.game) return;
  live.queue.push(court.game.group);
  court.game = null;
  sortQueue(live);
}

function callGroup(live: LiveSession, court: Court, group: Group, now: number) {
  for (const waiting of live.queue) {
    if (waiting.order < group.order && !isReady(waiting)) waiting.timesSkipped++;
  }
  live.queue = live.queue.filter((g) => g !== group);
  group.timesSkipped = 0;
  court.game = { state: 'called', group, calledAt: now };
}

/** Calls the first ready group onto every free court. */
function fillCourts(live: LiveSession, now: number) {
  for (const court of live.courts) {
    if (court.status !== 'open' || court.game) continue;
    const next = live.queue.find(isReady);
    if (!next) return;
    callGroup(live, court, next, now);
  }
}

function freeCourt(court: Court) {
  court.game = null;
  if (court.status === 'closing') court.status = 'closed';
}

/** Takes a player out of whatever group they are in. The others keep their place. */
function detach(live: LiveSession, playerId: Id) {
  const where = locate(live, playerId);
  if (where.at === 'free') return;
  const { group } = where;
  group.playerIds = group.playerIds.filter((id) => id !== playerId);
  // A singles pair that loses someone becomes an ordinary group with open spots.
  if (where.at === 'queue') {
    group.kind = 'doubles';
    if (group.playerIds.length === 0) live.queue = live.queue.filter((g) => g !== group);
    return;
  }
  const { court } = where;
  if (group.playerIds.length === 0) return freeCourt(court);
  if (court.game?.state === 'called') {
    group.kind = 'doubles';
    returnToQueue(live, court);
  }
}

function shuffled<T>(items: T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// ---------- Actions ----------

export function addPlayer(live: LiveSession, player: Player) {
  if (live.players.some((p) => p.id === player.id)) throw new RuleError(`${player.name} is already checked in.`);
  live.players.push(player);
}

export function checkOut(live: LiveSession, playerId: Id, ctx: RuleContext) {
  requirePlayer(live, playerId);
  detach(live, playerId);
  live.players = live.players.filter((p) => p.id !== playerId);
  fillCourts(live, ctx.now);
}

export function startGroup(live: LiveSession, playerId: Id, ctx: RuleContext) {
  requirePlayer(live, playerId);
  const where = locate(live, playerId);
  if (where.at === 'court' && where.court.game?.state === 'playing')
    throw new RuleError('Finish the current game first.');
  detach(live, playerId);
  addToBack(live, [playerId], 'doubles', ctx);
  fillCourts(live, ctx.now);
}

/** Joins a waiting group. A player already waiting elsewhere is moved. */
export function joinGroup(live: LiveSession, playerId: Id, groupId: Id, ctx: RuleContext) {
  requirePlayer(live, playerId);
  const group = requireQueued(live, groupId);
  if (group.playerIds.includes(playerId)) return;
  if (group.kind === 'singles') throw new RuleError('That pair is playing singles.');
  if (isReady(group)) throw new RuleError('That group just filled up.');
  const where = locate(live, playerId);
  if (where.at === 'court' && where.court.game?.state === 'playing')
    throw new RuleError('Finish the current game first.');
  detach(live, playerId);
  group.playerIds.push(playerId);
  fillCourts(live, ctx.now);
}

export function leaveGroup(live: LiveSession, playerId: Id, ctx: RuleContext) {
  requirePlayer(live, playerId);
  detach(live, playerId);
  fillCourts(live, ctx.now);
}

/** Exchanges two players' places. Either may be free, waiting or called, but not mid-game. */
export function swapPlayers(live: LiveSession, a: Id, b: Id) {
  requirePlayer(live, a);
  requirePlayer(live, b);
  const from = locate(live, a);
  const to = locate(live, b);
  for (const where of [from, to]) {
    if (where.at === 'court' && where.court.game?.state === 'playing')
      throw new RuleError('Players in a game can’t be swapped.');
  }
  if (from.at !== 'free' && to.at !== 'free' && from.group === to.group) return;
  const replace = (where: Whereabouts, out: Id, into: Id) => {
    if (where.at !== 'free') where.group.playerIds = where.group.playerIds.map((id) => (id === out ? into : id));
  };
  replace(from, a, b);
  replace(to, b, a);
}

export function setSinglesAllowed(live: LiveSession, allowed: boolean, ctx: RuleContext) {
  live.singlesAllowed = allowed;
  if (!allowed) {
    for (const group of live.queue) group.kind = 'doubles';
    for (const court of live.courts) {
      if (court.game?.state === 'called' && court.game.group.kind === 'singles') {
        court.game.group.kind = 'doubles';
        returnToQueue(live, court);
      }
    }
  }
  fillCourts(live, ctx.now);
}

export function setGroupSingles(live: LiveSession, groupId: Id, singles: boolean, ctx: RuleContext) {
  const group = requireQueued(live, groupId);
  if (singles) {
    if (!live.singlesAllowed) throw new RuleError('Singles isn’t allowed right now.');
    if (group.playerIds.length !== 2) throw new RuleError('Singles needs exactly two players.');
  }
  group.kind = singles ? 'singles' : 'doubles';
  fillCourts(live, ctx.now);
}

export function startGame(live: LiveSession, courtNumber: number) {
  const { game } = requireCourt(live, courtNumber);
  if (!game) throw new RuleError('Nobody has been called to that court.');
  game.state = 'playing';
}

/** The next ready group takes the court; the no-show group is first in line for the one after. */
export function skipNoShow(live: LiveSession, courtNumber: number, ctx: RuleContext) {
  const court = requireCourt(live, courtNumber);
  if (court.game?.state !== 'called') throw new RuleError('Only a called group can be skipped.');
  if (ctx.now - court.game.calledAt < NO_SHOW_GRACE_MS)
    throw new RuleError('Give the group 3 minutes to arrive before skipping them.');
  const next = live.queue.find(isReady);
  if (!next) throw new RuleError('No other group is ready to take this court.');
  const missing = court.game.group;
  callGroup(live, court, next, ctx.now);
  // Usually `missing` already sorts ahead of everyone left. If it was reordered, keep it in place.
  live.queue.push(missing);
  sortQueue(live);
}

export function endGame(live: LiveSession, courtNumber: number, ctx: RuleContext) {
  const court = requireCourt(live, courtNumber);
  if (court.game?.state !== 'playing') throw new RuleError('There is no game to end on that court.');
  const { group } = court.game;
  freeCourt(court);

  let finishers = group.playerIds;
  for (const short of live.queue) {
    const needed = openSpots(short);
    if (needed === 0 || short.timesSkipped < SKIPS_BEFORE_FILL || needed > finishers.length) continue;
    const chosen = shuffled(finishers, ctx.random).slice(0, needed);
    short.playerIds.push(...chosen);
    finishers = finishers.filter((id) => !chosen.includes(id));
  }

  if (finishers.length > 0) {
    const staysSingles = group.kind === 'singles' && finishers.length === 2 && live.singlesAllowed;
    addToBack(live, finishers, staysSingles ? 'singles' : 'doubles', ctx);
  }
  fillCourts(live, ctx.now);
}

export function reorderGroup(live: LiveSession, groupId: Id, direction: 'up' | 'down') {
  const group = requireQueued(live, groupId);
  const other = live.queue[live.queue.indexOf(group) + (direction === 'up' ? -1 : 1)];
  if (!other) return;
  [group.order, other.order] = [other.order, group.order];
  sortQueue(live);
}

export function setCourtOpen(live: LiveSession, courtNumber: number, open: boolean, ctx: RuleContext) {
  const court = requireCourt(live, courtNumber);
  if (open) court.status = 'open';
  else if (court.game?.state === 'playing') court.status = 'closing';
  else {
    court.status = 'closed';
    returnToQueue(live, court);
  }
  fillCourts(live, ctx.now);
}

/** Matches the courts to an edited session. Removed courts finish their game first. */
export function resizeCourts(live: LiveSession, count: number, ctx: RuleContext) {
  while (live.courts.length < count)
    live.courts.push({ number: live.courts.length + 1, status: 'open', game: null });
  for (const court of live.courts) {
    if (court.number > count && court.status === 'open') setCourtOpen(live, court.number, false, ctx);
  }
  fillCourts(live, ctx.now);
}
