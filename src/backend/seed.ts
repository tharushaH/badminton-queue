import { applyCommand, Command } from '../domain/commands';
import { shiftDays } from '../domain/sessions';
import { Actor, AppData, Id, RuleContext, SessionSettings } from '../domain/types';

export const DEMO_MEMBER: Id = 'm1';
export const DEMO_ORGANIZER: Id = 'org1';

const NAMES = [
  'Alex Chen', 'Priya Nair', 'Marcus Bell', 'Yuki Tanaka', 'Sofia Reyes', 'Daniel Okafor', 'Mei Lin', 'Tom Fraser',
  'Aisha Khan', 'Lucas Moreau', 'Hannah Weiss', 'Raj Patel', 'Grace Kim', 'Owen Clarke', 'Nadia Haddad', 'Ben Tran',
  'Isla Murray', 'Victor Lau', 'Chloe Dubois', 'Arjun Mehta', 'Ella Novak', 'Sam Osei', 'Jenny Wu', 'Diego Santos',
  'Fatima Ali', 'Leo Rossi', 'Kara Singh', 'Noah Park', 'Tessa Byrne', 'Ivan Petrov',
];

/** Builds sample data by running real commands, so it can never break the queue rules. */
export function createSeed(ctx: RuleContext): AppData {
  let data: AppData = {
    members: [
      ...NAMES.map((name, i) => ({ id: `m${i + 1}`, name, role: 'member' as const })),
      { id: DEMO_ORGANIZER, name: 'Dana Ortiz', role: 'organizer' },
    ],
    sessions: [],
    signUps: [],
    live: {},
  };
  const organizer: Actor = { kind: 'organizer', memberId: DEMO_ORGANIZER };
  const run = (cmd: Command, now = ctx.now) => {
    data = applyCommand(data, organizer, cmd, { ...ctx, now });
  };
  const signUpMany = (sessionId: Id, from: number, to: number) => {
    for (let i = from; i <= to; i++) run({ type: 'signUp', sessionId, memberId: `m${i}` }, ctx.now - (60 - i) * 60_000);
  };

  // Tonight's session started about half an hour ago.
  const started = new Date(ctx.now - 30 * 60_000);
  started.setMinutes(started.getMinutes() < 30 ? 0 : 30, 0, 0);
  const regular: SessionSettings = {
    title: 'Weekly social', venue: 'Northside Community Gym', durationMin: 180, courts: 3, cap: 24,
    signUpOpensDays: 7, lateCancelHours: 24,
  };
  run({ type: 'createSeries', settings: regular, startsAt: started.getTime(), weeks: 12 });
  const tonight = data.sessions[0].id;
  signUpMany(tonight, 1, 24);

  // A second weekly session that is already full, with a waitlist.
  const later = new Date(shiftDays(ctx.now, 3));
  later.setHours(19, 0, 0, 0);
  const small: SessionSettings = { ...regular, title: 'Fast-paced doubles', venue: 'Eastview Sports Hall', cap: 18 };
  run({ type: 'createSeries', settings: small, startsAt: later.getTime(), weeks: 12 });
  signUpMany(data.sessions[12].id, 5, 26);

  // Tonight: 3 courts busy, one full group and one short group waiting, two people not in a group yet.
  let group = '';
  for (let i = 2; i <= 21; i++) {
    const playerId = `m${i}`;
    run({ type: 'checkIn', sessionId: tonight, memberId: playerId });
    if (i > 19) continue;
    if ((i - 2) % 4 === 0) {
      run({ type: 'startGroup', sessionId: tonight, playerId });
      group = data.live[tonight].queue.at(-1)!.id;
    } else run({ type: 'joinGroup', sessionId: tonight, playerId, groupId: group });
  }
  for (const court of [1, 2]) run({ type: 'startGame', sessionId: tonight, court });
  return data;
}
