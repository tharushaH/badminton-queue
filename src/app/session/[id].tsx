import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Clickable } from '../../ui/Clickable';
import { isReady, locate, openSpots } from '../../domain/queue';
import {
  CHECK_IN_OPENS_MIN, checkInOpensAt, endsAt, findSignUp, isCheckInOpen, isLateCancel, isSignUpOpen, signUpOpensAt, signUpsWith,
} from '../../domain/sessions';
import { SPORTS } from '../../domain/sports';
import { Group, LiveSession, Session } from '../../domain/types';
import { useData, useMe, useNow, useSend } from '../../state/AppProvider';
import { CourtTile } from '../../ui/CourtTile';
import { day, nameOf, names, ordinal, plural, shortName, time, timeRange } from '../../ui/format';
import { Body, Button, Card, Page, Section, SportTag, Title, useConfirm } from '../../ui/kit';
import { color, font } from '../../ui/theme';

export default function SessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData();
  const me = useMe();
  const session = data.sessions.find((s) => s.id === id);
  if (!session) return <Page title="Session not found" back="Home"><Body>It may have been removed.</Body></Page>;
  const live = data.live[session.id];
  const checkedIn = live?.players.some((p) => p.id === me.id);
  return (
    <Page title={session.title} back="Home">
      <View style={{ gap: 6 }}>
        <SportTag sport={session.sport} />
        <Body soft>{day(session.startsAt)}, {timeRange(session)}{'\n'}{session.venue}, {plural(session.courts, 'court')}</Body>
      </View>
      {!checkedIn ? <SignUpCard session={session} />
        : SPORTS[session.sport].queue ? <LiveView session={session} live={live} />
        : <CheckedInView session={session} live={live} />}
    </Page>
  );
}

function SignUpCard({ session }: { session: Session }) {
  const data = useData();
  const me = useMe();
  const now = useNow(5000);
  const send = useSend({ kind: 'member', memberId: me.id });
  const [confirm, dialog] = useConfirm();
  const target = { sessionId: session.id, memberId: me.id };
  const mine = findSignUp(data, session.id, me.id)?.status;
  const confirmed = signUpsWith(data, session.id, 'confirmed');
  const waitlist = signUpsWith(data, session.id, 'waitlisted');

  const cancel = () => {
    const run = () => send({ type: 'cancelSignUp', ...target });
    if (mine !== 'confirmed') return run();
    confirm({
      title: 'Give up your spot?',
      detail: isLateCancel(session, now)
        ? `This is within ${session.lateCancelHours} hours of the start, so the organizer will see it as a late cancellation.`
        : 'The organizer can offer it to someone on the waitlist.',
      action: 'Cancel my spot',
      onConfirm: run,
    });
  };

  if (session.cancelled) return <Card><Title size={26}>This date is cancelled</Title></Card>;
  if (now >= endsAt(session)) return <Card><Title size={26}>This session has ended</Title></Card>;
  return (
    <>
      <Card>
        {mine === 'confirmed' ? (
          <>
            <Title size={28}>You’re in</Title>
            {isCheckInOpen(session, now) ? (
              <>
                <Body>Check in once you’re at the venue to join the queue.</Body>
                <Button tone="primary" label="I’m here, check me in" onPress={() => send({ type: 'checkIn', ...target })} />
              </>
            ) : (
              <Body>Check-in opens at {time(checkInOpensAt(session))}, {CHECK_IN_OPENS_MIN} minutes before the start.</Body>
            )}
            <Button tone="danger" label="Cancel my spot" onPress={cancel} />
          </>
        ) : mine === 'waitlisted' ? (
          <>
            <Title size={28}>You’re on the waitlist</Title>
            <Body>The organizer chooses who gets a spot when one opens.</Body>
            <Button label="Leave the waitlist" onPress={cancel} />
          </>
        ) : isSignUpOpen(session, now) ? (
          <>
            <Title size={28}>{confirmed.length < session.cap && !waitlist.length ? plural(session.cap - confirmed.length, 'spot') + ' left' : 'This session is full'}</Title>
            {(confirmed.length >= session.cap || waitlist.length > 0) && <Body>{plural(waitlist.length, 'person').replace('persons', 'people')} waiting.</Body>}
            <Button tone="primary" label={confirmed.length < session.cap && !waitlist.length ? 'Sign up' : 'Join the waitlist'} onPress={() => send({ type: 'signUp', ...target })} />
          </>
        ) : (
          <Title size={26}>Sign-ups open {day(signUpOpensAt(session))}</Title>
        )}
      </Card>
      {confirmed.length > 0 && (
        <Card>
          <Title size={22}>{confirmed.length} of {session.cap} signed up</Title>
          <Body soft>{confirmed.map((c) => shortName(data.members.find((m) => m.id === c.memberId)?.name ?? '')).join(', ')}</Body>
        </Card>
      )}
      {dialog}
    </>
  );
}

function LiveView({ session, live }: { session: Session; live: LiveSession }) {
  const me = useMe();
  const send = useSend({ kind: 'member', memberId: me.id });
  const [confirm, dialog] = useConfirm();
  const where = locate(live, me.id);
  const base = { sessionId: session.id };
  const leave = () => send({ type: 'leaveGroup', ...base, playerId: me.id });
  const playing = where.at === 'court' && where.court.game?.state === 'playing';

  return (
    <>
      {where.at === 'court' ? (
        <>
          <CourtTile court={where.court} live={live} sport={session.sport}>
            {playing
              ? <Button tone="onCourt" label="End game" onPress={() => send({ type: 'endGame', ...base, court: where.court.number })} />
              : <Button tone="primary" label="Start game" onPress={() => send({ type: 'startGame', ...base, court: where.court.number })} />}
          </CourtTile>
          <Body soft>{playing ? 'When the game ends, your group goes to the back of the queue together.' : 'Everyone here? Tap start when you’re on court.'}</Body>
          <Button label="Leave my group" onPress={leave} />
        </>
      ) : (
        <Card>
          {where.at === 'free' ? (
            <>
              <Title size={28}>You’re not in a group</Title>
              <Body>Take an open spot below, or start a group and let others join.</Body>
              <Button tone="primary" label="Start a new group" onPress={() => send({ type: 'startGroup', ...base, playerId: me.id })} />
            </>
          ) : (
            <>
              <Title size={28}>{where.position === 0 ? 'You’re next' : `You’re ${ordinal(where.position + 1)} in line`}</Title>
              <Body>{isReady(where.group) ? 'You’ll get an alert when your court is ready.' : `Your group needs ${plural(openSpots(where.group), 'more player')}. Full groups go first until it fills, but you keep your place.`}</Body>
              {live.singlesAllowed && where.group.playerIds.length === 2 && (
                <Button
                  label={where.group.kind === 'singles' ? 'Play doubles instead' : 'Play singles as a pair'}
                  onPress={() => send({ type: 'setGroupSingles', ...base, groupId: where.group.id, singles: where.group.kind !== 'singles' })}
                />
              )}
              <Button label="Leave my group" onPress={leave} />
            </>
          )}
        </Card>
      )}

      <Section title="Queue" hint="Groups go on court in this order.">
        {live.queue.length === 0 && <Body soft>Nobody is waiting.</Body>}
        {live.queue.map((group, i) => (
          <QueueGroup key={group.id} group={group} position={i + 1} live={live} me={me.id}
            onJoin={playing ? undefined : () => send({ type: 'joinGroup', ...base, playerId: me.id, groupId: group.id })} />
        ))}
      </Section>

      <Section title="Courts">
        {live.courts.map((court) => (
          <View key={court.number} style={{ flexDirection: 'row', gap: 12 }}>
            <Text style={[s.courtNumber, court.game?.state === 'called' && { backgroundColor: color.call, color: color.ink }]}>{court.number}</Text>
            <Body style={{ flex: 1, alignSelf: 'center' }}>
              {court.game ? names(live, court.game.group.playerIds) : court.status === 'closed' ? 'Closed' : 'Free'}
            </Body>
          </View>
        ))}
      </Section>
      <Button
        tone="danger" label="Check out and go home"
        onPress={() => confirm({ title: 'Check out?', detail: 'You’ll leave your group, and your spot opens for someone else.', action: 'Check out', onConfirm: () => send({ type: 'checkOut', ...base, playerId: me.id }) })}
      />
      {dialog}
    </>
  );
}

/** For sports without a court queue: who's here, and a way to leave. */
function CheckedInView({ session, live }: { session: Session; live: LiveSession }) {
  const me = useMe();
  const send = useSend({ kind: 'member', memberId: me.id });
  const [confirm, dialog] = useConfirm();
  const others = live.players.filter((p) => p.id !== me.id);
  return (
    <>
      <Card>
        <Title size={28}>You’re checked in</Title>
        <Body>Teams are picked at the venue. Head to the courts when you’re ready.</Body>
      </Card>
      <Card>
        <Title size={22}>{plural(live.players.length, 'player')} here</Title>
        <Body soft>{['You', ...others.map((p) => shortName(p.name))].join(', ')}</Body>
      </Card>
      <Button
        tone="danger" label="Check out and go home"
        onPress={() => confirm({ title: 'Check out?', detail: 'The organizer will see that you’ve left.', action: 'Check out', onConfirm: () => send({ type: 'checkOut', sessionId: session.id, playerId: me.id }) })}
      />
      {dialog}
    </>
  );
}

function QueueGroup({ group, position, live, me, onJoin }: { group: Group; position: number; live: LiveSession; me: string; onJoin?: () => void }) {
  const mine = group.playerIds.includes(me);
  return (
    <View style={[s.group, mine && { borderColor: color.court, borderWidth: 2 }]}>
      <Text style={s.position}>{position}</Text>
      <View style={s.slots}>
        {group.playerIds.map((id) => (
          <View key={id} style={s.slot}><Text numberOfLines={1} style={{ fontSize: 16, color: color.ink, fontWeight: id === me ? '700' : '400' }}>{id === me ? 'You' : shortName(nameOf(live, id))}</Text></View>
        ))}
        {Array.from({ length: openSpots(group) }, (_, i) =>
          mine || !onJoin ? (
            <View key={i} style={[s.slot, s.open]}><Text style={{ fontSize: 16, color: color.inkSoft }}>Open spot</Text></View>
          ) : (
            <Clickable key={i} accessibilityRole="button" accessibilityLabel={`Join group ${position}`} onPress={onJoin}
              style={({ hovered }) => [s.slot, s.open, hovered && { backgroundColor: color.courtTint, borderColor: color.court, borderStyle: 'solid' }]}>
              <Text style={{ fontFamily: font.label, fontSize: 18, color: color.court }}>Join</Text>
            </Clickable>
          ),
        )}
      </View>
      {group.kind === 'singles' && <Body soft>Singles</Body>}
    </View>
  );
}

const s = StyleSheet.create({
  courtNumber: { fontFamily: font.display, fontSize: 22, lineHeight: 34, width: 34, textAlign: 'center', borderRadius: 6, overflow: 'hidden', backgroundColor: color.court, color: color.white },
  group: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: color.page, borderRadius: 10, padding: 10, borderWidth: 2, borderColor: color.page },
  position: { fontFamily: font.display, fontSize: 28, width: 28, textAlign: 'center', color: color.ink },
  slots: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  slot: { flexBasis: '47%', flexGrow: 1, minHeight: 48, borderRadius: 6, backgroundColor: color.surface, paddingHorizontal: 10, justifyContent: 'center' },
  open: { backgroundColor: color.surface, borderWidth: 1, borderStyle: 'dashed', borderColor: color.inkSoft },
});
