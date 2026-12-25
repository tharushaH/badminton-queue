export type Id = string;

export type Sport = 'badminton' | 'pickleball' | 'volleyball';

export interface Member {
  id: Id;
  name: string;
  role: 'member' | 'organizer';
  /** Used to sign in. */
  email?: string;
}

/** Settings an organizer chooses. Shared by a weekly series and each of its dates. */
export interface SessionSettings {
  /** Fixed once a series is created. */
  sport: Sport;
  title: string;
  venue: string;
  durationMin: number;
  courts: number;
  cap: number;
  signUpOpensDays: number;
  lateCancelHours: number;
}

export interface Session extends SessionSettings {
  id: Id;
  seriesId: Id;
  /** Epoch milliseconds. */
  startsAt: number;
  cancelled: boolean;
}

export interface SignUp {
  sessionId: Id;
  memberId: Id;
  status: 'confirmed' | 'waitlisted' | 'cancelled';
  /** True when the member cancelled after the late-cancellation cutoff. */
  lateCancel: boolean;
  at: number;
}

export interface Player {
  /** A member id, or a generated id for a guest. */
  id: Id;
  name: string;
  guest: boolean;
}

export interface Group {
  id: Id;
  playerIds: Id[];
  kind: 'doubles' | 'singles';
  /** Lower goes first. Kept while a group is on court so a skipped group can reclaim its place. */
  order: number;
  /** How many times a full group has overtaken this group while it was short. */
  timesSkipped: number;
}

export interface Court {
  number: number;
  /** `closing` finishes its current game, then closes. */
  status: 'open' | 'closing' | 'closed';
  game: { state: 'called' | 'playing'; group: Group; calledAt: number } | null;
}

export interface LiveSession {
  /** Everyone currently checked in. */
  players: Player[];
  courts: Court[];
  /** Waiting groups, sorted by `order`. */
  queue: Group[];
  singlesAllowed: boolean;
  nextOrder: number;
}

export interface Tournament {
  id: Id;
  sport: Sport;
  title: string;
  venue: string;
  /** Epoch milliseconds. */
  startsAt: number;
  durationMin: number;
  /** Players register on their own; organizers form pairs and teams. */
  format: 'singles' | 'doubles' | 'teams';
  /** Most players accepted. Registration closes when it is reached. */
  cap: number;
  registrationClosesAt: number;
  details: string;
  cancelled: boolean;
}

export interface TournamentEntry {
  tournamentId: Id;
  memberId: Id;
  status: 'registered' | 'withdrawn';
  at: number;
}

export interface AppData {
  members: Member[];
  sessions: Session[];
  signUps: SignUp[];
  live: Record<Id, LiveSession>;
  tournaments: Tournament[];
  tournamentEntries: TournamentEntry[];
}

export type Actor =
  | { kind: 'member'; memberId: Id }
  | { kind: 'organizer'; memberId: Id }
  | { kind: 'kiosk'; sessionId: Id };

/** Things the rules need from the outside world, injected so tests are repeatable. */
export interface RuleContext {
  now: number;
  newId: () => Id;
  /** Returns a number from 0 up to, but not including, 1. */
  random: () => number;
}

/** A rule said no. `message` is written for the person using the app. */
export class RuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RuleError';
  }
}
