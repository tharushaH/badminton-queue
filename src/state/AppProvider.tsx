import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { backend } from '../backend';
import { Command } from '../domain/commands';
import { Actor, AppData, Id, Member, RuleError } from '../domain/types';

/** Remembers who is signed in on this device. */
const SIGNED_IN_KEY = 'badminton-queue/signed-in/v1';

interface AppState {
  /** The signed-in person, or null on the login screen and the kiosk. */
  me: Member | null;
  signInAs: (memberId: Id) => void;
  signOut: () => void;
  message: string | null;
  showMessage: (text: string | null) => void;
}

const Context = createContext<AppState | null>(null);

export function AppProvider({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const [saved, setSaved] = useState<Id | null | undefined>(undefined);
  useEffect(() => {
    Promise.all([backend.init(), AsyncStorage.getItem(SIGNED_IN_KEY).catch(() => null)]).then(([, id]) => setSaved(id));
  }, []);
  return saved === undefined ? fallback : <Loaded saved={saved}>{children}</Loaded>;
}

function Loaded({ saved, children }: { saved: Id | null; children: ReactNode }) {
  const data = useData();
  const [memberId, setMemberId] = useState<Id | null>(saved);
  const [message, showMessage] = useState<string | null>(null);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => showMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [message]);
  const signInAs = useCallback((id: Id) => {
    setMemberId(id);
    AsyncStorage.setItem(SIGNED_IN_KEY, id).catch(() => {});
  }, []);
  const signOut = useCallback(() => {
    setMemberId(null);
    AsyncStorage.removeItem(SIGNED_IN_KEY).catch(() => {});
  }, []);
  const me = data.members.find((m) => m.id === memberId) ?? null;
  const value = useMemo(() => ({ me, signInAs, signOut, message, showMessage }), [me, signInAs, signOut, message]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useApp(): AppState {
  const value = useContext(Context);
  if (!value) throw new Error('useApp must be used inside AppProvider');
  return value;
}

/** The signed-in member. Only for screens behind the login guard in `app/_layout.tsx`. */
export function useMe(): Member {
  const { me } = useApp();
  if (!me) throw new Error('useMe needs a signed-in member');
  return me;
}

export const useData = (): AppData =>
  useSyncExternalStore(backend.subscribe, backend.getSnapshot, backend.getSnapshot);

/** Current server time, refreshed every `everyMs`. */
export function useNow(everyMs = 1000): number {
  const [, setTick] = useState(0);
  // Re-renders on every data change too, so skipping time ahead in the demo shows at once.
  useData();
  useEffect(() => {
    const timer = setInterval(() => setTick((n) => n + 1), everyMs);
    return () => clearInterval(timer);
  }, [everyMs]);
  return backend.now();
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
