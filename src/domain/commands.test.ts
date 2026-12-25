import { beforeEach, describe, expect, it } from 'vitest';
import { applyCommand, Command } from './commands';
import { signUpsWith } from './sessions';
import { Actor, AppData, RuleContext, SessionSettings } from './types';

const START = new Date(2026, 9, 20, 19, 0).getTime(); // before the November clock change
const HOUR = 3_600_000;
const settings: SessionSettings = {
  sport: 'badminton', title: 'Tuesday', venue: 'Gym', durationMin: 180, courts: 3, cap: 4, signUpOpensDays: 7, lateCancelHours: 24,
};
const organizer: Actor = { kind: 'organizer', memberId: 'org' };
const as = (memberId: string): Actor => ({ kind: 'member', memberId });

let data: AppData;
let ctx: RuleContext;
let sessionId: string;
const run = (actor: Actor, cmd: Command) => (data = applyCommand(data, actor, cmd, ctx));
const status = (id: string) => data.signUps.find((s) => s.memberId === id)?.status;

beforeEach(() => {
  let n = 0;
  ctx = { now: START - 48 * HOUR, newId: () => `id${++n}`, random: Math.random };
  data = {
    members: [
      { id: 'org', name: 'Org', role: 'organizer' },
      ...'abcdefg'.split('').map((id) => ({ id, name: id, role: 'member' as const })),
    ],
    sessions: [], signUps: [], live: {}, tournaments: [], tournamentEntries: [],
  };
  run(organizer, { type: 'createSeries', settings, startsAt: START, weeks: 4 });
  sessionId = data.sessions[0].id;
});

describe('sign-ups', () => {
  it('waitlists past the cap, and only the organizer fills a freed spot', () => {
    for (const id of 'abcdef') run(as(id), { type: 'signUp', sessionId, memberId: id });
    expect(status('e')).toBe('waitlisted');
    run(as('a'), { type: 'cancelSignUp', sessionId, memberId: 'a' });
    expect(status('e')).toBe('waitlisted');
    run(as('g'), { type: 'signUp', sessionId, memberId: 'g' });
    expect(status('g')).toBe('waitlisted');
    expect(() => run(as('f'), { type: 'promote', sessionId, memberId: 'f' })).toThrow('permission');
    run(organizer, { type: 'promote', sessionId, memberId: 'f' });
    expect(status('f')).toBe('confirmed');
    expect(() => run(organizer, { type: 'promote', sessionId, memberId: 'e' })).toThrow('full');
  });

  it('flags cancellations after the cutoff', () => {
    for (const id of 'ab') run(as(id), { type: 'signUp', sessionId, memberId: id });
    run(as('a'), { type: 'cancelSignUp', sessionId, memberId: 'a' });
    ctx.now = START - 2 * HOUR;
    run(as('b'), { type: 'cancelSignUp', sessionId, memberId: 'b' });
    expect(signUpsWith(data, sessionId, 'cancelled').map((s) => s.lateCancel)).toEqual([false, true]);
  });

  it('opens a set number of days before each date', () => {
    expect(() => run(as('a'), { type: 'signUp', sessionId: data.sessions[2].id, memberId: 'a' })).toThrow('open');
  });
});

describe('check-in', () => {
  beforeEach(() => run(as('a'), { type: 'signUp', sessionId, memberId: 'a' }));

  it('opens 15 minutes before the start and needs a confirmed spot', () => {
    ctx.now = START - 16 * 60_000;
    expect(() => run(as('a'), { type: 'checkIn', sessionId, memberId: 'a' })).toThrow('15 minutes');
    ctx.now = START - 15 * 60_000;
    run(as('a'), { type: 'checkIn', sessionId, memberId: 'a' });
    expect(data.live[sessionId].players).toHaveLength(1);
    expect(() => run(as('b'), { type: 'checkIn', sessionId, memberId: 'b' })).toThrow('confirmed');
  });

  it('lets the kiosk add walk-ins and guests, but not manage sign-ups or other sessions', () => {
    ctx.now = START;
    const kiosk: Actor = { kind: 'kiosk', sessionId };
    run(kiosk, { type: 'addMemberWalkIn', sessionId, memberId: 'b' });
    run(kiosk, { type: 'addGuest', sessionId, name: 'Sam' });
    expect(data.live[sessionId].players.map((p) => p.guest)).toEqual([false, true]);
    expect(() => run(kiosk, { type: 'promote', sessionId, memberId: 'a' })).toThrow('permission');
    expect(() => run(kiosk, { type: 'addGuest', sessionId: data.sessions[1].id, name: 'X' })).toThrow('permission');
  });
});

it('stops members acting for others or ending games they are not in', () => {
  ctx.now = START;
  for (const id of 'abcd') run({ kind: 'kiosk', sessionId }, { type: 'addMemberWalkIn', sessionId, memberId: id });
  run(as('a'), { type: 'startGroup', sessionId, playerId: 'a' });
  const groupId = data.live[sessionId].queue[0].id;
  expect(() => run(as('b'), { type: 'joinGroup', sessionId, playerId: 'c', groupId })).toThrow('permission');
  for (const id of 'bcd') run(as(id), { type: 'joinGroup', sessionId, playerId: id, groupId });
  run(as('d'), { type: 'startGame', sessionId, court: 1 });
  expect(() => run(as('e'), { type: 'endGame', sessionId, court: 1 })).toThrow('permission');
  run(as('b'), { type: 'endGame', sessionId, court: 1 });
  expect(data.live[sessionId].courts[0].game?.state).toBe('called');
});

describe('weekly edits', () => {
  const clock = (t: number) => [new Date(t).getDay(), new Date(t).getHours(), new Date(t).getMinutes()];

  it('keeps the same local time across a clock change', () => {
    expect(new Set(data.sessions.map((s) => clock(s.startsAt).join())).size).toBe(1);
  });

  it('changes one date, or that date and later, and keeps sign-ups', () => {
    run(as('a'), { type: 'signUp', sessionId, memberId: 'a' });
    run(organizer, { type: 'editSession', sessionId, settings: { ...settings, courts: 4 }, startsAt: START, scope: 'this' });
    expect(data.sessions.map((s) => s.courts)).toEqual([4, 3, 3, 3]);
    const second = data.sessions[1];
    const moved = new Date(second.startsAt);
    moved.setDate(moved.getDate() + 1);
    moved.setHours(20, 30);
    run(organizer, { type: 'editSession', sessionId: second.id, settings: { ...settings, courts: 6 }, startsAt: moved.getTime(), scope: 'thisAndLater' });
    expect(data.sessions.map((s) => s.courts)).toEqual([4, 6, 6, 6]);
    expect(data.sessions.map((s) => clock(s.startsAt))).toEqual([[2, 19, 0], [3, 20, 30], [3, 20, 30], [3, 20, 30]]);
    expect(status('a')).toBe('confirmed');
  });
});

describe('sports', () => {
  it('gives volleyball check-in but no court queue', () => {
    run(organizer, { type: 'createSeries', settings: { ...settings, sport: 'volleyball', courts: 2 }, startsAt: START, weeks: 1 });
    const volleyball = data.sessions.at(-1)!.id;
    run(as('a'), { type: 'signUp', sessionId: volleyball, memberId: 'a' });
    ctx.now = START;
    run(as('a'), { type: 'checkIn', sessionId: volleyball, memberId: 'a' });
    expect(data.live[volleyball].players).toHaveLength(1);
    expect(() => run(as('a'), { type: 'startGroup', sessionId: volleyball, playerId: 'a' })).toThrow('queue');
    expect(() => run({ kind: 'kiosk', sessionId: volleyball }, { type: 'setSinglesAllowed', sessionId: volleyball, allowed: true })).toThrow('queue');
  });

  it('checks court limits per sport and keeps a series on its sport', () => {
    expect(() => run(organizer, { type: 'createSeries', settings: { ...settings, sport: 'volleyball', courts: 4 }, startsAt: START, weeks: 1 })).toThrow('between 1 and 3');
    expect(() => run(organizer, { type: 'editSession', sessionId, settings: { ...settings, sport: 'pickleball' }, startsAt: START, scope: 'this' })).toThrow('sport');
  });
});

describe('tournaments', () => {
  let tournamentId: string;
  const entry = (id: string) => data.tournamentEntries.find((e) => e.memberId === id)?.status;
  beforeEach(() => {
    run(organizer, {
      type: 'createTournament',
      tournament: {
        sport: 'badminton', title: 'Open', venue: 'Gym', startsAt: START + 14 * 24 * HOUR, durationMin: 480,
        format: 'doubles', cap: 3, registrationClosesAt: START + 7 * 24 * HOUR, details: '',
      },
    });
    tournamentId = data.tournaments[0].id;
  });

  it('registers members up to the cap, and a withdrawal frees a spot', () => {
    for (const id of 'abc') run(as(id), { type: 'registerTournament', tournamentId, memberId: id });
    expect(() => run(as('d'), { type: 'registerTournament', tournamentId, memberId: 'd' })).toThrow('full');
    run(as('a'), { type: 'withdrawTournament', tournamentId, memberId: 'a' });
    run(as('d'), { type: 'registerTournament', tournamentId, memberId: 'd' });
    expect([entry('a'), entry('d')]).toEqual(['withdrawn', 'registered']);
  });

  it('closes registration at the deadline and stops withdrawals once it starts', () => {
    run(as('a'), { type: 'registerTournament', tournamentId, memberId: 'a' });
    ctx.now = START + 7 * 24 * HOUR;
    expect(() => run(as('b'), { type: 'registerTournament', tournamentId, memberId: 'b' })).toThrow('closed');
    ctx.now = START + 14 * 24 * HOUR;
    expect(() => run(as('a'), { type: 'withdrawTournament', tournamentId, memberId: 'a' })).toThrow('started');
  });

  it('only lets members register themselves, and only organizers create tournaments', () => {
    expect(() => run(as('a'), { type: 'registerTournament', tournamentId, memberId: 'b' })).toThrow('permission');
    expect(() => run({ kind: 'kiosk', sessionId }, { type: 'registerTournament', tournamentId, memberId: 'a' })).toThrow('permission');
    const draft = { ...data.tournaments[0], title: 'Another' };
    expect(() => run(as('a'), { type: 'createTournament', tournament: draft })).toThrow('permission');
  });
});
