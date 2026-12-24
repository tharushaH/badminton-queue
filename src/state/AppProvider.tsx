import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { backend } from '../backend';
import { DEMO_MEMBER } from '../backend/seed';
import { Command } from '../domain/commands';
import { Actor, AppData, Id, Member, RuleError } from '../domain/types';

interface AppState {
  /** The signed-in person. Login is mocked: the demo panel switches it. */
  me: Member;
  signInAs: (memberId: Id) => void;
  message: string | null;
  showMessage: (text: string | null) => void;
}

const Context = createContext<AppState | null>(null);

export function AppProvider({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    backend.init().then(() => setReady(true));
  }, []);
  return ready ? <Loaded>{children}</Loaded> : fallback;
}

function Loaded({ children }: { children: ReactNode }) {
  const data = useData();
  const [memberId, signInAs] = useState<Id>(DEMO_MEMBER);
  const [message, showMessage] = useState<string | null>(null);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => showMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [message]);
  const me = data.members.find((m) => m.id === memberId) ?? data.members[0];
  const value = useMemo(() => ({ me, signInAs, message, showMessage }), [me, message]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useApp(): AppState {
  const value = useContext(Context);
  if (!value) throw new Error('useApp must be used inside AppProvider');
  return value;
}

export const useData = (): AppData =>
  useSyncExternalStore(backend.subscribe, backend.getSnapshot, backend.getSnapshot);

/** Current server time, refreshed every `everyMs`. */
export function useNow(everyMs = 1000): number {
  const [now, setNow] = useState(backend.now);
  const data = useData();
  useEffect(() => {
    setNow(backend.now());
    const timer = setInterval(() => setNow(backend.now()), everyMs);
    return () => clearInterval(timer);
  }, [everyMs, data]);
  return now;
}

/** Sends commands as one actor. Resolves to false, and shows why, when a rule says no. */
export function useSend(actor: Actor) {
  const { showMessage } = useApp();
  const key = JSON.stringify(actor);
  return useCallback(
    async (command: Command): Promise<boolean> => {
      try {
        await backend.send(JSON.parse(key), command);
        return true;
      } catch (error) {
        showMessage(error instanceof RuleError ? error.message : 'That didn’t go through. Try again.');
        if (!(error instanceof RuleError)) console.error(error);
        return false;
      }
    },
    [key, showMessage],
  );
}
