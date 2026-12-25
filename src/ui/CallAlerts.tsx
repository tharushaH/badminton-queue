import { usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { locate } from '../domain/queue';
import { Member } from '../domain/types';
import { useApp, useData, useSend } from '../state/AppProvider';
import { names } from './format';
import { Button, Title } from './kit';
import { color, font } from './theme';

/**
 * Tells the signed-in member their court is ready. In the member app it fills the screen.
 * Elsewhere it shows what their phone's push notification would say; a real app would
 * send that from the server.
 */
export function CallAlerts() {
  const { me } = useApp();
  return me ? <Alerts me={me} /> : null;
}

function Alerts({ me }: { me: Member }) {
  const data = useData();
  const send = useSend({ kind: 'member', memberId: me.id });
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const [dismissed, setDismissed] = useState('');

  const call = Object.entries(data.live).flatMap(([sessionId, live]) => {
    const where = locate(live, me.id);
    if (where.at !== 'court' || where.court.game?.state !== 'called') return [];
    return [{ sessionId, live, court: where.court.number, group: where.group, key: `${where.group.id}/${where.court.game.calledAt}` }];
  })[0];
  const inMemberApp = !path.startsWith('/kiosk') && !path.startsWith('/organizer');
  const key = call ? `${call.key}/${inMemberApp}` : '';

  useEffect(() => {
    if (!key || inMemberApp) return;
    const timer = setTimeout(() => setDismissed(key), 8000);
    return () => clearTimeout(timer);
  }, [key, inMemberApp]);

  if (!call || dismissed === key) return null;
  const partners = names(call.live, call.group.playerIds.filter((id) => id !== me.id));

  if (!inMemberApp)
    return (
      <Pressable accessibilityRole="alert" onPress={() => setDismissed(key)} style={[s.push, { top: insets.top + 12 }]}>
        <Text style={{ color: color.inkSoft, fontSize: 13 }}>Push notification on {me.name}’s phone</Text>
        <Text style={{ color: color.ink, fontSize: 17, fontWeight: '700' }}>Court {call.court} is ready</Text>
        <Text style={{ color: color.ink, fontSize: 15 }}>You’re playing with {partners}.</Text>
      </Pressable>
    );

  return (
    <Modal visible animationType="slide" onRequestClose={() => setDismissed(key)}>
      <View style={[s.full, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 24 }]}>
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <Title size={44}>You’re up on court</Title>
          <Text style={s.huge}>{call.court}</Text>
          <Text style={{ fontSize: 20, lineHeight: 28, color: color.ink }}>With {partners}</Text>
        </View>
        <View style={{ gap: 10 }}>
          <Button tone="primary" label="We’re here, start the game" onPress={() => send({ type: 'startGame', sessionId: call.sessionId, court: call.court })} />
          <Button label="On my way" onPress={() => setDismissed(key)} />
          <Button tone="call" label="I can’t play, leave the group" onPress={() => send({ type: 'leaveGroup', sessionId: call.sessionId, playerId: me.id })} />
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  full: { flex: 1, backgroundColor: color.call, paddingHorizontal: 24, width: '100%', alignSelf: 'center' },
  huge: { fontFamily: font.display, fontSize: 220, lineHeight: 224, color: color.ink },
  push: { position: 'absolute', alignSelf: 'center', width: 340, maxWidth: '92%', backgroundColor: color.white, borderRadius: 14, padding: 14, gap: 2, borderWidth: 1, borderColor: color.line, boxShadow: '0 8px 24px rgba(8,30,23,0.25)' },
});
