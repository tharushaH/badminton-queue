import { beforeEach, describe, expect, it } from 'vitest';
import * as q from './queue';
import { LiveSession, RuleContext } from './types';

let live: LiveSession;
let n = 0;
let ctx: RuleContext;
beforeEach(() => {
  n = 0;
  ctx = { now: 1_000_000, newId: () => `g${++n}`, random: () => 0 };
  live = q.createLive(1);
});

const arrive = (...ids: string[]) => ids.forEach((id) => q.addPlayer(live, { id, name: id, guest: false }));
/** Checks four players in and queues them together. */
const four = (prefix: string) => {
  const ids = [1, 2, 3, 4].map((i) => `${prefix}${i}`);
  arrive(...ids);
  q.startGroup(live, ids[0], ctx);
  const id = live.queue.at(-1)!.id;
  ids.slice(1).forEach((p) => q.joinGroup(live, p, id, ctx));
  return ids;
};
const onCourt = (number = 1) => live.courts[number - 1].game?.group.playerIds;
const finish = (number = 1) => {
  q.startGame(live, number);
  q.endGame(live, number, ctx);
};

describe('groups and courts', () => {
  it('calls a group as soon as it has four and a court is free', () => {
    const a = four('a');
    expect(onCourt()).toEqual(a);
    expect(live.courts[0].game?.state).toBe('called');
    expect(live.queue).toEqual([]);
  });

  it('rejects a fifth player and players who are not checked in', () => {
    four('a');
    four('b');
    arrive('x');
    expect(() => q.joinGroup(live, 'x', live.queue[0].id, ctx)).toThrow('filled up');
    expect(() => q.startGroup(live, 'nobody', ctx)).toThrow('Check in');
  });

  it('keeps a player in one group at a time', () => {
    four('a');
    arrive('x', 'y');
    q.startGroup(live, 'x', ctx);
    q.startGroup(live, 'y', ctx);
    q.joinGroup(live, 'x', live.queue[1].id, ctx);
    expect(live.queue.map((g) => g.playerIds)).toEqual([['y', 'x']]);
  });

  it('sends the same four to the back when their game ends', () => {
    const a = four('a');
    const b = four('b');
    finish();
    expect(onCourt()).toEqual(b);
    expect(live.queue.map((g) => g.playerIds)).toEqual([a]);
  });

  it('keeps the place of a group when someone leaves', () => {
    four('a');
    four('b');
    const c = four('c');
    q.leaveGroup(live, 'b1', ctx);
    expect(live.queue[0].playerIds).toEqual(['b2', 'b3', 'b4']);
    finish();
    expect(onCourt()).toEqual(c);
    arrive('x');
    q.joinGroup(live, 'x', live.queue[0].id, ctx);
    finish();
    expect(onCourt()).toEqual(['b2', 'b3', 'b4', 'x']);
  });

  it('returns a called group to its place if someone drops out, and calls the next', () => {
    four('a');
    const b = four('b');
    q.leaveGroup(live, 'a1', ctx);
    expect(onCourt()).toEqual(b);
    expect(live.queue[0].playerIds).toEqual(['a2', 'a3', 'a4']);
  });
});

describe('short groups', () => {
  it('fills a group from the finishing players only after two skips', () => {
    four('a');
    arrive('solo');
    q.startGroup(live, 'solo', ctx);
    finish();
    expect(live.queue[0]).toMatchObject({ playerIds: ['solo'], timesSkipped: 1 });
    finish();
    expect(live.queue[0]).toMatchObject({ playerIds: ['solo'], timesSkipped: 2 });
    finish();
    expect(onCourt()).toContain('solo');
    expect(onCourt()).toHaveLength(4);
    expect(live.queue.map((g) => g.playerIds.length)).toEqual([1]);
  });

  it('gets the 21st player on court with 3 courts and 5 full groups', () => {
    live = q.createLive(3);
    'abcde'.split('').forEach(four);
    arrive('solo');
    q.startGroup(live, 'solo', ctx);
    let games = 0;
    while (!live.courts.some((c) => c.game?.group.playerIds.includes('solo')) && games < 20) finish((games++ % 3) + 1);
    expect(games).toBeLessThanOrEqual(5);
  });

  it('never loses or duplicates anyone over a long random session', () => {
    let seed = 7;
    ctx.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    live = q.createLive(3);
    const ids = Array.from({ length: 23 }, (_, i) => `p${i}`);
    arrive(...ids);
    const played = new Set<string>();
    for (let step = 0; step < 3000; step++) {
      const id = ids[Math.floor(ctx.random() * ids.length)];
      const court = 1 + Math.floor(ctx.random() * 3);
      const open = live.queue.find((g) => q.openSpots(g) > 0);
      const roll = ctx.random();
      try {
        if (roll < 0.35) finish(court);
        else if (roll < 0.45) q.leaveGroup(live, id, ctx);
        else if (roll < 0.5) q.setCourtOpen(live, court, ctx.random() < 0.7, ctx);
        else if (q.locate(live, id).at === 'free') open ? q.joinGroup(live, id, open.id, ctx) : q.startGroup(live, id, ctx);
      } catch (e) {
        if ((e as Error).name !== 'RuleError') throw e;
      }
      const placed = [
        ...live.queue.flatMap((g) => g.playerIds),
        ...live.courts.flatMap((c) => c.game?.group.playerIds ?? []),
      ];
      expect(new Set(placed).size).toBe(placed.length);
      expect(live.queue.every((g) => g.playerIds.length > 0)).toBe(true);
      expect([...live.queue].sort((a, b) => a.order - b.order)).toEqual(live.queue);
      live.courts.forEach((c) => c.game?.group.playerIds.forEach((p) => played.add(p)));
    }
    expect(played.size).toBe(23);
  });
});

describe('no-shows', () => {
  it('cannot be skipped before three minutes, then drops one place', () => {
    const a = four('a');
    const b = four('b');
    const c = four('c');
    expect(() => q.skipNoShow(live, 1, ctx)).toThrow('3 minutes');
    ctx.now += q.NO_SHOW_GRACE_MS;
    q.skipNoShow(live, 1, ctx);
    expect(onCourt()).toEqual(b);
    expect(live.queue.map((g) => g.playerIds)).toEqual([a, c]);
  });

  it('keeps the court for the group when nobody else is ready', () => {
    const a = four('a');
    ctx.now += q.NO_SHOW_GRACE_MS;
    expect(() => q.skipNoShow(live, 1, ctx)).toThrow('No other group');
    expect(onCourt()).toEqual(a);
  });
});

describe('singles', () => {
  const pair = () => {
    arrive('x', 'y');
    q.startGroup(live, 'x', ctx);
    q.joinGroup(live, 'y', live.queue.at(-1)!.id, ctx);
    return live.queue.at(-1)!.id;
  };

  it('needs permission and a pair, then keeps its turn and rejoins as a pair', () => {
    four('a');
    const id = pair();
    const b = four('b');
    expect(() => q.setGroupSingles(live, id, true, ctx)).toThrow('allowed');
    q.setSinglesAllowed(live, true, ctx);
    q.setGroupSingles(live, id, true, ctx);
    arrive('z');
    expect(() => q.joinGroup(live, 'z', id, ctx)).toThrow('singles');
    finish();
    expect(onCourt()).toEqual(['x', 'y']);
    finish();
    expect(onCourt()).toEqual(b);
    expect(live.queue.at(-1)).toMatchObject({ playerIds: ['x', 'y'], kind: 'singles' });
  });

  it('turns waiting pairs back into open groups when singles is switched off', () => {
    q.setSinglesAllowed(live, true, ctx);
    q.setGroupSingles(live, pair(), true, ctx);
    expect(onCourt()).toEqual(['x', 'y']);
    q.setSinglesAllowed(live, false, ctx);
    expect(onCourt()).toBeUndefined();
    expect(q.openSpots(live.queue[0])).toBe(2);
  });
});

describe('organizer controls', () => {
  it('lets a closing court finish its game', () => {
    four('a');
    four('b');
    q.startGame(live, 1);
    q.setCourtOpen(live, 1, false, ctx);
    expect(live.courts[0].status).toBe('closing');
    q.endGame(live, 1, ctx);
    expect(live.courts[0]).toMatchObject({ status: 'closed', game: null });
    expect(live.queue).toHaveLength(2);
  });

  it('puts a called group back first when its court closes', () => {
    const a = four('a');
    four('b');
    q.setCourtOpen(live, 1, false, ctx);
    expect(live.queue[0].playerIds).toEqual(a);
  });

  it('reorders groups and swaps players', () => {
    four('a');
    const b = four('b');
    const c = four('c');
    q.reorderGroup(live, live.queue[1].id, 'up');
    expect(live.queue.map((g) => g.playerIds)).toEqual([c, b]);
    q.swapPlayers(live, 'b1', 'c1');
    expect(live.queue[0].playerIds[0]).toBe('b1');
    expect(live.queue[1].playerIds[0]).toBe('c1');
  });

  it('checks a player out mid-game without ending it', () => {
    four('a');
    q.startGame(live, 1);
    q.checkOut(live, 'a1', ctx);
    expect(live.courts[0].game?.state).toBe('playing');
    q.endGame(live, 1, ctx);
    expect(live.queue[0].playerIds).toEqual(['a2', 'a3', 'a4']);
  });
});
