import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { applyCommand, Command } from '../domain/commands';
import { openSpots } from '../domain/queue';
import { endsAt, isCheckInOpen, signUpsWith } from '../domain/sessions';
import { SPORTS } from '../domain/sports';
import { Actor, AppData, Id, RuleContext, RuleError } from '../domain/types';
import { Backend } from './backend';
import { createSeed } from './seed';

// v2 added sports and tournaments, so older saved data is replaced with the new sample data.
const STORAGE_KEY = 'badminton-queue/mock/v2';

interface Saved {
  data: AppData;
  /** Lets the demo panel move time forward. */
  clockOffset: number;
}

/** Keeps everything on this device. In a browser, tabs stay in sync with each other. */
export class MockBackend implements Backend {
  private state!: Saved;
  private listeners = new Set<() => void>();

  async init() {
    const raw = await AsyncStorage.getItem(STORAGE_KEY).catch(() => null);
    if (raw) this.state = JSON.parse(raw);
    else this.replaceWithSeed();
    if (Platform.OS === 'web') {
      window.addEventListener('storage', (event) => {
        if (event.key !== STORAGE_KEY || !event.newValue) return;
        this.state = JSON.parse(event.newValue);
        this.notify();
      });
    }
  }

  getSnapshot = () => this.state.data;
  now = () => Date.now() + this.state.clockOffset;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  /** Mock login: any password works for an email that belongs to a sample account. */
  async signIn(email: string, password: string) {
    const address = email.trim().toLowerCase();
    if (!address) throw new RuleError('Enter your email.');
    if (!password) throw new RuleError('Enter your password.');
    const member = this.state.data.members.find((m) => m.email?.toLowerCase() === address);
    if (!member) throw new RuleError('No account uses that email. Try a sample account below.');
    return member;
  }

  async send(actor: Actor, command: Command) {
    this.commit(applyCommand(this.state.data, actor, command, this.context()));
  }

  private context = (): RuleContext => ({
    now: this.now(),
    newId: () => Math.random().toString(36).slice(2, 10),
    random: Math.random,
  });

  private replaceWithSeed() {
    this.state = { data: { members: [], sessions: [], signUps: [], live: {}, tournaments: [], tournamentEntries: [] }, clockOffset: 0 };
    this.commit(createSeed(this.context()));
  }

  private commit(data: AppData) {
    this.state = { ...this.state, data };
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(this.state)).catch(() => {});
    this.notify();
  }

  private notify() {
    this.listeners.forEach((listener) => listener());
  }

  /** Only the demo panel uses these. A real backend has no equivalent. */
  readonly demo = {
    reset: () => this.replaceWithSeed(),
    skipAhead: (minutes: number) => {
      this.state = { ...this.state, clockOffset: this.state.clockOffset + minutes * 60_000 };
      this.commit(this.state.data);
    },
    /** The queue session being played right now, if any. */
    liveSessionId: (): Id | undefined =>
      this.state.data.sessions
        .filter((s) => SPORTS[s.sport].queue && isCheckInOpen(s, this.now()))
        .sort((a, b) => endsAt(a) - endsAt(b))[0]?.id,
    /** Someone who signed up arrives and takes the first open spot. */
    arrive: async (sessionId: Id, count: number, except: Id) => {
      const kiosk: Actor = { kind: 'kiosk', sessionId };
      for (let i = 0; i < count; i++) {
        const before = this.state.data;
        const here = new Set(before.live[sessionId]?.players.map((p) => p.id));
        const next = signUpsWith(before, sessionId, 'confirmed').find(
          (s) => !here.has(s.memberId) && s.memberId !== except,
        );
        if (next) await this.send(kiosk, { type: 'addMemberWalkIn', sessionId, memberId: next.memberId });
        else await this.send(kiosk, { type: 'addGuest', sessionId, name: `Guest ${here.size + 1}` });
        const live = this.state.data.live[sessionId];
        const playerId = live.players.at(-1)!.id;
        const group = live.queue.find((g) => openSpots(g) > 0);
        await this.send(
          kiosk,
          group
            ? { type: 'joinGroup', sessionId, playerId, groupId: group.id }
            : { type: 'startGroup', sessionId, playerId },
        );
      }
    },
    startCalled: async (sessionId: Id) => {
      for (const court of this.state.data.live[sessionId]?.courts ?? [])
        if (court.game?.state === 'called')
          await this.send({ kind: 'kiosk', sessionId }, { type: 'startGame', sessionId, court: court.number });
    },
    finishGame: async (sessionId: Id) => {
      const playing = this.state.data.live[sessionId]?.courts.filter((c) => c.game?.state === 'playing') ?? [];
      // The longest-running game was called first.
      const court = playing.sort((a, b) => a.game!.calledAt - b.game!.calledAt)[0];
      if (court) await this.send({ kind: 'kiosk', sessionId }, { type: 'endGame', sessionId, court: court.number });
    },
  };
}
