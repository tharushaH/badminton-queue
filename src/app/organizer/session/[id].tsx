import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { EditScope, signUpsWith } from '../../../domain/sessions';
import { useData, useMe, useSend } from '../../../state/AppProvider';
import { day, timeRange } from '../../../ui/format';
import { Body, Button, Card, Page, Sheet, SportTag, Title } from '../../../ui/kit';

export default function ManageSession() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useMe();
  const data = useData();
  const send = useSend({ kind: 'organizer', memberId: me.id });
  const [cancelling, setCancelling] = useState(false);
  const session = data.sessions.find((s) => s.id === id);
  if (!session) return <Page title="Session not found" back="Manage sessions"><Body>It may have been removed.</Body></Page>;

  const list = (status: 'confirmed' | 'waitlisted' | 'cancelled') => signUpsWith(data, session.id, status);
  const name = (memberId: string) => data.members.find((m) => m.id === memberId)?.name ?? '';
  const confirmed = list('confirmed');
  const waitlist = list('waitlisted');
  const cancelled = list('cancelled');
  const spots = session.cap - confirmed.length;
  const cancel = (scope: EditScope) => { setCancelling(false); send({ type: 'cancelSession', sessionId: session.id, scope }); };

  return (
    <Page title={session.title} back="Manage sessions">
      <View style={{ gap: 6 }}>
        <SportTag sport={session.sport} />
        <Body soft>{day(session.startsAt)}, {timeRange(session)}{'\n'}{session.venue}, {session.courts} courts</Body>
      </View>
      {session.cancelled ? <Card><Title size={26}>This date is cancelled</Title></Card> : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Button tone="primary" label="Open kiosk" onPress={() => router.push(`/kiosk/${session.id}`)} />
          <Button label="Edit" onPress={() => router.push(`/organizer/edit/${session.id}`)} />
          <Button tone="danger" label="Cancel session" onPress={() => setCancelling(true)} />
        </View>
      )}
      {waitlist.length > 0 && (
        <Card>
          <Title size={24}>Waitlist</Title>
          <Body soft>{spots > 0 ? `${spots} open. Choose who gets in.` : 'No spots open. Someone has to cancel, or you can raise the player cap.'}</Body>
          {waitlist.map((w) => (
            <View key={w.memberId} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Body style={{ flex: 1 }}>{name(w.memberId)}</Body>
              <Button small label="Give spot" accessibilityLabel={`Give ${name(w.memberId)} a spot`} disabled={spots <= 0} onPress={() => send({ type: 'promote', sessionId: session.id, memberId: w.memberId })} />
            </View>
          ))}
        </Card>
      )}
      <Card>
        <Title size={24}>{confirmed.length} of {session.cap} signed up</Title>
        <Body>{confirmed.map((c) => name(c.memberId)).join(', ') || 'Nobody yet.'}</Body>
      </Card>
      {cancelled.length > 0 && (
        <Card>
          <Title size={24}>Cancelled</Title>
          {cancelled.map((c) => <Body key={c.memberId}>{name(c.memberId)}{c.lateCancel ? ', late' : ''}</Body>)}
        </Card>
      )}
      <Sheet visible={cancelling} onClose={() => setCancelling(false)} title="Cancel which dates?">
        <Button tone="danger" label="Only this date" onPress={() => cancel('this')} />
        <Button tone="danger" label="This date and all later ones" onPress={() => cancel('thisAndLater')} />
        <Button label="Keep the session" onPress={() => setCancelling(false)} />
      </Sheet>
    </Page>
  );
}
