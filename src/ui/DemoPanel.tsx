import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { demo } from '../backend';
import { DEMO_MEMBER, DEMO_ORGANIZER } from '../backend/seed';
import { useApp, useData } from '../state/AppProvider';
import { Body, Button, Chip, Sheet } from './kit';
import { color, font } from './theme';

/** Stands in for logins and other people's phones until there is a real backend. */
export function DemoPanel() {
  const { me, signInAs, signOut, showMessage } = useApp();
  const data = useData();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const liveId = demo.liveSessionId();

  const go = (path: '/' | '/organizer' | `/kiosk/${string}`) => {
    setOpen(false);
    router.dismissTo(path);
  };
  /** Signing in from the login screen lands on the home page by itself, so only navigate when already signed in. */
  const switchTo = (memberId: string, path: '/' | '/organizer') => {
    const wasSignedIn = !!me;
    if (me?.id !== memberId) signInAs(memberId);
    if (wasSignedIn) go(path);
    else setOpen(false);
  };
  const simulate = (action: (sessionId: string) => Promise<void>) => {
    setOpen(false);
    if (!liveId) return showMessage('No session is running. Reset the sample data to start one.');
    action(liveId).catch((e: Error) => showMessage(e.message));
  };

  return (
    <>
      <Pressable accessibilityRole="button" onPress={() => setOpen(true)} style={[s.tab, { bottom: insets.bottom + 16 }]}>
        <Text style={{ color: color.white, fontFamily: font.label, fontSize: 18 }}>Demo</Text>
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title="Demo controls">
        <Body soft>Everything is stored on this device. Open the kiosk in a second browser tab and both stay in sync.</Body>
        <Body style={{ fontWeight: '600' }}>View</Body>
        <Button label="Member app" onPress={() => switchTo(!me || me.role === 'organizer' ? DEMO_MEMBER : me.id, '/')} />
        <Button label="Kiosk" disabled={!liveId} onPress={() => go(`/kiosk/${liveId}`)} />
        <Button label="Organizer" onPress={() => switchTo(DEMO_ORGANIZER, '/organizer')} />
        <Body style={{ fontWeight: '600' }}>{me ? `Signed in as ${me.name}` : 'Not signed in'}</Body>
        <View style={s.people}>
          {data.members.filter((m) => m.role === 'member').slice(0, 24).map((m) => (
            <Chip key={m.id} label={m.name} selected={m.id === me?.id} onPress={() => signInAs(m.id)} />
          ))}
        </View>
        {me && <Button label="Sign out" onPress={() => { setOpen(false); signOut(); }} />}
        <Body style={{ fontWeight: '600' }}>Simulate the running session</Body>
        <Button label="One player arrives and joins a group" onPress={() => simulate((id) => demo.arrive(id, 1, me?.id ?? ''))} />
        <Button label="Four players arrive" onPress={() => simulate((id) => demo.arrive(id, 4, me?.id ?? ''))} />
        <Button label="Called groups start playing" onPress={() => simulate(demo.startCalled)} />
        <Button label="A game finishes" onPress={() => simulate(demo.finishGame)} />
        <Button label="Skip ahead 3 minutes" onPress={() => { demo.skipAhead(3); setOpen(false); }} />
        <Button tone="danger" label="Reset sample data" onPress={() => { demo.reset(); go('/'); }} />
      </Sheet>
    </>
  );
}

const s = StyleSheet.create({
  tab: { position: 'absolute', left: 16, minHeight: 44, paddingHorizontal: 18, justifyContent: 'center', borderRadius: 22, backgroundColor: color.ink },
  people: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
