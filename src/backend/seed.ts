import { applyCommand, Command } from '../domain/commands';
import { shiftDays } from '../domain/sessions';
import { TournamentDraft } from '../domain/tournaments';
import { Actor, AppData, Id, RuleContext, SessionSettings } from '../domain/types';

export const DEMO_MEMBER: Id = 'm1';
export const DEMO_ORGANIZER: Id = 'org1';

const NAMES = [
  'Alex Chen', 'Priya Nair', 'Marcus Bell', 'Yuki Tanaka', 'Sofia Reyes', 'Daniel Okafor', 'Mei Lin', 'Tom Fraser',
  'Aisha Khan', 'Lucas Moreau', 'Hannah Weiss', 'Raj Patel', 'Grace Kim', 'Owen Clarke', 'Nadia Haddad', 'Ben Tran',
  'Isla Murray', 'Victor Lau', 'Chloe Dubois', 'Arjun Mehta', 'Ella Novak', 'Sam Osei', 'Jenny Wu', 'Diego Santos',
  'Fatima Ali', 'Leo Rossi', 'Kara Singh', 'Noah Park', 'Tessa Byrne', 'Ivan Petrov',
  'Kasun Perera', 'Nimali Fernando', 'Dilan Jayasuriya', 'Tharindu Silva', 'Sachini Wijesinghe', 'Ruwan Bandara',
  'Ishara Gunawardena', 'Chamari Rathnayake', 'Nuwan Dissanayake', 'Hiruni de Silva', 'Lahiru Kumara', 'Anjali Ranasinghe',
];

/** "Hiruni de Silva" becomes "hiruni.desilva@example.com". */
const emailFor = (name: string) => {
  const [first, ...rest] = name.toLowerCase().split(' ');
  return `${first}.${rest.join('')}@example.com`;
};

/** Builds sample data by running real commands, so it can never break the rules. */
export function createSeed(ctx: RuleContext): AppData {
  let data: AppData = {
    members: [
      ...NAMES.map((name, i) => ({ id: `m${i + 1}`, name, role: 'member' as const, email: emailFor(name) })),
      { id: DEMO_ORGANIZER, name: 'Dana Ortiz', role: 'organizer', email: emailFor('Dana Ortiz') },
    ],
    sessions: [],
    signUps: [],
    live: {},
    tournaments: [],
    tournamentEntries: [],
  };
  const organizer: Actor = { kind: 'organizer', memberId: DEMO_ORGANIZER };
  const run = (cmd: Command, now = ctx.now, actor: Actor = organizer) => {
    data = applyCommand(data, actor, cmd, { ...ctx, now });
  };
  const signUpMany = (sessionId: Id, from: number, to: number) => {
    for (let i = from; i <= to; i++) run({ type: 'signUp', sessionId, memberId: `m${i}` }, ctx.now - (60 - i) * 60_000);
  };
  /** Creates 12 weekly dates and returns the first one's id. */
  const series = (settings: SessionSettings, startsAt: number) => {
    run({ type: 'createSeries', settings, startsAt, weeks: 12 });
    return data.sessions.at(-12)!.id;
  };
  const daysAhead = (days: number, hours: number, minutes = 0) => {
    const d = new Date(shiftDays(ctx.now, days));
    d.setHours(hours, minutes, 0, 0);
    return d.getTime();
  };

  // Tonight's badminton started about half an hour ago.
  const started = new Date(ctx.now - 30 * 60_000);
  started.setMinutes(started.getMinutes() < 30 ? 0 : 30, 0, 0);
  const regular: SessionSettings = {
    sport: 'badminton', title: 'Weekly social', venue: 'Northside Community Gym', durationMin: 180, courts: 3, cap: 24,
    signUpOpensDays: 7, lateCancelHours: 24,
  };
  const tonight = series(regular, started.getTime());
  signUpMany(tonight, 1, 24);

  // The rest of the week, one or two things a day across the three sports.
  const pickleball = series(
    { ...regular, sport: 'pickleball', title: 'Pickleball open play', venue: 'Riverside Rec Centre', durationMin: 120, cap: 18 },
    daysAhead(1, 18, 30),
  );
  signUpMany(pickleball, 27, 38);

  const volleyball = series(
    { ...regular, sport: 'volleyball', title: 'Volleyball drop-in', venue: 'Eastview Sports Hall', durationMin: 120, courts: 2, cap: 28 },
    daysAhead(2, 20),
  );
  signUpMany(volleyball, 18, 36);

  // Already full, with a waitlist.
  const fast = series({ ...regular, title: 'Fast-paced doubles', venue: 'Eastview Sports Hall', cap: 18 }, daysAhead(3, 19));
  signUpMany(fast, 5, 26);

  const morning = series(
    { ...regular, title: 'Morning rally', venue: 'Northside Community Gym', durationMin: 150, courts: 4, cap: 24 },
    daysAhead(5, 9, 30),
  );
  signUpMany(morning, 30, 42);

  const beach = series(
    { ...regular, sport: 'volleyball', title: 'Co-ed volleyball league', venue: 'Riverside Rec Centre', courts: 1, cap: 14, durationMin: 90 },
    daysAhead(5, 18),
  );
  signUpMany(beach, 31, 40);

  // Tournaments, from one that's almost here and full to one months out.
  const tournament = (draft: TournamentDraft, entrants: number[]) => {
    run({ type: 'createTournament', tournament: draft });
    const id = data.tournaments.at(-1)!.id;
    for (const i of entrants)
      run({ type: 'registerTournament', tournamentId: id, memberId: `m${i}` }, ctx.now, { kind: 'member', memberId: `m${i}` });
  };
  const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  tournament({
    sport: 'badminton', title: 'Singles ladder finals', venue: 'Northside Community Gym', startsAt: daysAhead(6, 10),
    durationMin: 360, format: 'singles', cap: 16, registrationClosesAt: daysAhead(2, 23, 59),
    details: 'The top sixteen from the autumn ladder play a knockout. Matches are one game to 21.',
  }, range(2, 17));
  tournament({
    sport: 'badminton', title: 'SCaPT Badminton Open', venue: 'Northside Community Gym', startsAt: daysAhead(24, 9),
    durationMin: 480, format: 'doubles', cap: 32, registrationClosesAt: daysAhead(17, 23, 59),
    details: 'Round-robin pools in the morning and knockout rounds after lunch.',
  }, [...range(3, 12), 20, 22, 31, 33]);
  tournament({
    sport: 'pickleball', title: 'Pickleball Winter Classic', venue: 'Riverside Rec Centre', startsAt: daysAhead(38, 10),
    durationMin: 300, format: 'doubles', cap: 24, registrationClosesAt: daysAhead(31, 23, 59),
    details: 'Doubles, games to 11. Beginners welcome: pools are grouped by level.',
  }, range(27, 35));
  tournament({
    sport: 'volleyball', title: 'Volleyball 6s Cup', venue: 'Eastview Sports Hall', startsAt: daysAhead(52, 9),
    durationMin: 420, format: 'teams', cap: 36, registrationClosesAt: daysAhead(45, 23, 59),
    details: 'Teams of six, mixed. Teams are announced a week before.',
  }, range(18, 37));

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
