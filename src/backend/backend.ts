import { Command } from '../domain/commands';
import { Actor, AppData, Member } from '../domain/types';

/**
 * Everything the app needs from a server. To connect a real one, implement this
 * interface and change the export in `./index.ts`; no screen needs to change.
 */
export interface Backend {
  /** Loads the first snapshot. */
  init(): Promise<void>;
  getSnapshot(): AppData;
  /** Checks a login and returns who it belongs to, or rejects with RuleError. */
  signIn(email: string, password: string): Promise<Member>;
  /** Calls back on every change, including other devices' changes. Returns an unsubscribe function. */
  subscribe(listener: () => void): () => void;
  /**
   * Runs a command, or rejects with RuleError.
   * A real server must work out the actor from the login, not trust this argument.
   */
  send(actor: Actor, command: Command): Promise<void>;
  /** Server time, so check-in and no-show limits agree on every device. */
  now(): number;
}
