import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createLive, freePlayers, locate, NO_SHOW_GRACE_MS, openSpots } from '../../domain/queue';
import { isCheckInOpen, signUpsWith } from '../../domain/sessions';
import { Command } from '../../domain/commands';
import { SPORTS } from '../../domain/sports';
import { Court, Id, Session } from '../../domain/types';
import { useApp, useData, useNow, useSend } from '../../state/AppProvider';
import { Clickable } from '../../ui/Clickable';
import { CourtTile } from '../../ui/CourtTile';
import { nameOf, names, shortName, time } from '../../ui/format';
import { Body, Button, Chip, Page, Sheet, SportTag, Title, useConfirm } from '../../ui/kit';
import { color, font } from '../../ui/theme';

export default function KioskScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useData().sessions.find((s) => s.id === id);
  if (!session) return <Page title="Session not found" back="Back"><Body>Open the kiosk again from the organizer tools.</Body></Page>;
  return <Kiosk session={session} />;
}

function Kiosk({ session }: { session: Session }) {
  const data = useData();
  const now = useNow();
  const { showMessage } = useApp();
  const send = useSend({ kind: 'kiosk', sessionId: session.id });
  const [confirm, dialog] = useConfirm();
  const [picked, setPicked] = useState<Id | null>(null);
  const [adding, setAdding] = useState(false);
  const insets = useSafeAreaInsets();
  const wide = useWindowDimensions().width >= 1000;

  const base = { sessionId: session.id };
  const queued = SPORTS[session.sport].queue;
  const live = data.live[session.id] ?? createLive(session.courts);
  const selected = picked && live.players.some((p) => p.id === picked) ? picked : null;
  const place = selected ? locate(live, selected) : null;
  const midGame = place?.at === 'court' && place.court.game?.state === 'playing';
  const free = freePlayers(live);
  const called = live.courts.filter((c) => c.game?.state === 'called');
  const here = new Set(live.players.map((p) => p.id));
  const expected = signUpsWith(data, session.id, 'confirmed').filter((s) => !here.has(s.memberId));
  const memberName = (id: Id) => data.members.find((m) => m.id === id)?.name ?? '';

  /** Runs an action for the selected player, then clears the selection. */
  const act = async (command: Command) => {
    if (await send(command)) setPicked(null);
  };
  const tapPlayer = (id: Id) => {
    if (!selected) return setPicked(id);
    if (selected === id) return setPicked(null);
    act({ type: 'swapPlayers', ...base, playerId: selected, otherId: id });
  };
  const closeCourt = (court: Court) =>
    confirm({
      title: `Close court ${court.number}?`,
      detail: court.game?.state === 'playing' ? 'The current game can finish first.' : court.game ? 'The called group goes back to its place in the queue.' : 'No groups will be sent there until you open it again.',
      action: 'Close court',
      onConfirm: () => send({ type: 'setCourtOpen', ...base, court: court.number, open: false }),
    });

  const player = (id: Id) => <Chip key={id} label={shortName(nameOf(live, id))} selected={id === selected} onPress={() => tapPlayer(id)} style={{ flexGrow: 1, flexBasis: '46%' }} />;

  return (
    <View style={{ flex: 1, backgroundColor: color.page }}>
      <View style={[s.bar, { paddingTop: insets.top + 12 }]}>
        <View style={{ gap: 2 }}>
          <SportTag sport={session.sport} light />
          <Title size={32} style={{ color: color.white }}>{session.title}</Title>
        </View>
        <Text style={s.clock}>{time(now)}</Text>
        <View style={{ flex: 1 }} />
        {queued && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Body style={{ color: color.white }}>Allow singles</Body>
          <Switch accessibilityLabel="Allow singles" value={live.singlesAllowed} onValueChange={(allowed) => { send({ type: 'setSinglesAllowed', ...base, allowed }); }} trackColor={{ true: color.court, false: color.inkSoft }} thumbColor={color.white} />
        </View>}
        <Button small label="Check in a player" onPress={() => setAdding(true)} />
      </View>

      {called.length > 0 && (
        <View accessibilityLiveRegion="polite" style={s.calls}>
          {called.map((c) => (
            <View key={c.number} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, flexShrink: 1 }}>
              <Text style={s.callCourt}>Court {c.number}</Text>
              <Text style={s.callNames}>{names(live, c.game!.group.playerIds)}</Text>
            </View>
          ))}
        </View>
      )}

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 110 }}>
        {!isCheckInOpen(session, now) && <Body style={{ marginBottom: 12, fontWeight: '600' }}>Check-in isn’t open for this session right now.</Body>}
        {!queued ? (
          <View style={{ gap: 12 }}>
            <Title size={28}>{live.players.length} checked in</Title>
            <Body soft>{SPORTS[session.sport].label} has no court queue yet. Tap a player to check them out.</Body>
            {live.players.length === 0 && <Body soft>Nobody has checked in yet.</Body>}
            <View style={s.wrap}>{live.players.map((p) => <Chip key={p.id} label={shortName(p.name)} selected={p.id === selected} onPress={() => setPicked(p.id === selected ? null : p.id)} style={{ flexBasis: 200, flexGrow: 0 }} />)}</View>
            <Title size={28}>Signed up, not here yet</Title>
            <Body soft>{expected.map((e) => memberName(e.memberId)).join(', ') || 'Everyone has arrived.'}</Body>
          </View>
        ) : (
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: 24 }}>
          <View style={[s.courts, wide && { flex: 3 }]}>
            {live.courts.map((court) => {
              const wait = court.game ? NO_SHOW_GRACE_MS - (now - court.game.calledAt) : 0;
              const left = Math.max(0, Math.ceil(wait / 1000));
              return (
                <View key={court.number} style={{ flexGrow: 1, flexBasis: 320 }}>
                  <CourtTile court={court} live={live} sport={session.sport} selected={selected} onPlayer={tapPlayer}>
                    {court.game?.state === 'called' && (
                      <>
                        <Button small tone="primary" label="Start game" onPress={() => send({ type: 'startGame', ...base, court: court.number })} />
                        <Button small label={left ? `Skip in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Skip, no-show'} disabled={left > 0} onPress={() => send({ type: 'skipNoShow', ...base, court: court.number })} />
                      </>
                    )}
                    {court.game?.state === 'playing' && <Button small label="End game" onPress={() => send({ type: 'endGame', ...base, court: court.number })} />}
                    {court.status === 'open'
                      ? <Button small tone={court.game?.state === 'called' ? 'call' : 'onCourt'} label="Close court" onPress={() => closeCourt(court)} />
                      : <Button small label={court.status === 'closing' ? 'Keep open' : 'Open court'} onPress={() => send({ type: 'setCourtOpen', ...base, court: court.number, open: true })} />}
                  </CourtTile>
                </View>
              );
            })}
          </View>

          <View style={[{ gap: 12 }, wide && { flex: 2 }]}>
            <Title size={28}>Not in a group</Title>
            {free.length === 0 && <Body soft>Everyone here is in a group.</Body>}
            <View style={s.wrap}>{free.map((p) => player(p.id))}</View>

            <Title size={28}>Queue</Title>
            {live.queue.length === 0 && <Body soft>Nobody is waiting.</Body>}
            {live.queue.map((group, i) => (
              <View key={group.id} style={s.group}>
                <Text style={s.position}>{i + 1}</Text>
                <View style={[s.wrap, { flex: 1 }]}>
                  {group.playerIds.map(player)}
                  {Array.from({ length: openSpots(group) }, (_, slot) => (
                    <Clickable
                      key={slot} accessibilityRole="button" accessibilityLabel={`Open spot in group ${i + 1}`}
                      onPress={() => selected ? act({ type: 'joinGroup', ...base, playerId: selected, groupId: group.id }) : showMessage('Tap a player first, then the open spot.')}
                      style={({ hovered }) => [s.open, (hovered || (selected && !group.playerIds.includes(selected))) && { borderColor: color.court, backgroundColor: color.courtTint }]}
                    >
                      <Text style={{ fontSize: 16, color: color.inkSoft }}>Open spot</Text>
                    </Clickable>
                  ))}
                  {live.singlesAllowed && group.playerIds.length === 2 && (
                    <Button small label={group.kind === 'singles' ? 'Singles, switch to doubles' : 'Play as singles'} onPress={() => send({ type: 'setGroupSingles', ...base, groupId: group.id, singles: group.kind !== 'singles' })} />
                  )}
                </View>
                <View style={{ gap: 4 }}>
                  <Button small label="↑" accessibilityLabel={`Move group ${i + 1} up`} disabled={i === 0} onPress={() => send({ type: 'reorderGroup', ...base, groupId: group.id, direction: 'up' })} />
                  <Button small label="↓" accessibilityLabel={`Move group ${i + 1} down`} disabled={i === live.queue.length - 1} onPress={() => send({ type: 'reorderGroup', ...base, groupId: group.id, direction: 'down' })} />
                </View>
              </View>
            ))}
          </View>
        </View>
        )}
      </ScrollView>

      {selected && (
        <View style={[s.selection, { paddingBottom: insets.bottom + 12 }]}>
          <Body style={{ color: color.white, flexShrink: 1 }}>
            <Text style={{ fontWeight: '700' }}>{nameOf(live, selected)}</Text>
            {!queued ? '' : midGame ? ' is playing. They can move once the game ends.' : ': tap an open spot to move, or another player to swap.'}
          </Body>
          {queued && !midGame && <Button small label="Start new group" onPress={() => act({ type: 'startGroup', ...base, playerId: selected })} />}
          {queued && place?.at !== 'free' && <Button small label="Take out of group" onPress={() => act({ type: 'leaveGroup', ...base, playerId: selected })} />}
          <Button small tone="danger" label="Check out" onPress={() => confirm({ title: `Check out ${nameOf(live, selected)}?`, detail: 'They leave the session and their group gets an open spot.', action: 'Check out', onConfirm: () => act({ type: 'checkOut', ...base, playerId: selected }) })} />
          <Button small label="Done" onPress={() => setPicked(null)} />
        </View>
      )}

      <CheckInSheet
        visible={adding} onClose={() => setAdding(false)}
        expected={expected.map((e) => ({ id: e.memberId, name: memberName(e.memberId) }))}
        others={data.members.filter((m) => !here.has(m.id) && !expected.some((e) => e.memberId === m.id))}
        onMember={(memberId, signedUp) => send({ type: signedUp ? 'checkIn' : 'addMemberWalkIn', ...base, memberId })}
        onGuest={(name) => send({ type: 'addGuest', ...base, name })}
      />
      {dialog}
    </View>
  );
}

function CheckInSheet({ visible, onClose, expected, others, onMember, onGuest }: {
  visible: boolean; onClose: () => void; expected: { id: Id; name: string }[]; others: { id: Id; name: string }[];
  onMember: (id: Id, signedUp: boolean) => void; onGuest: (name: string) => Promise<boolean>;
}) {
  const [search, setSearch] = useState('');
  const matches = (p: { name: string }) => p.name.toLowerCase().includes(search.trim().toLowerCase());
  const walkIns = search.trim() ? others.filter(matches) : [];
  return (
    <Sheet visible={visible} onClose={onClose} title="Check in a player">
      <TextInput accessibilityLabel="Player name" placeholder="Search members, or type a guest’s name" placeholderTextColor={color.inkSoft} value={search} onChangeText={setSearch} style={s.input} />
      <Body style={{ fontWeight: '600' }}>Signed up, not here yet</Body>
      {expected.filter(matches).length === 0 && <Body soft>{expected.length ? 'No match.' : 'Everyone has arrived.'}</Body>}
      <View style={s.wrap}>{expected.filter(matches).map((p) => <Chip key={p.id} label={p.name} onPress={() => onMember(p.id, true)} />)}</View>
      {walkIns.length > 0 && <Body style={{ fontWeight: '600' }}>Walk-in members</Body>}
      <View style={s.wrap}>{walkIns.map((p) => <Chip key={p.id} label={p.name} onPress={() => onMember(p.id, false)} />)}</View>
      {search.trim() !== '' && <Button label={`Add “${search.trim()}” as a guest`} onPress={async () => { if (await onGuest(search)) setSearch(''); }} />}
      <Button tone="primary" label="Done" onPress={onClose} />
    </Sheet>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16, backgroundColor: color.ink, paddingHorizontal: 20, paddingBottom: 12 },
  clock: { fontFamily: font.label, fontSize: 24, color: '#B9C6C0' },
  calls: { backgroundColor: color.call, paddingHorizontal: 20, paddingVertical: 12, flexDirection: 'row', flexWrap: 'wrap', columnGap: 40, rowGap: 6 },
  callCourt: { fontFamily: font.display, fontSize: 52, lineHeight: 54, color: color.ink },
  callNames: { fontSize: 22, color: color.ink, flexShrink: 1 },
  courts: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, alignContent: 'flex-start' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  group: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: color.surface, borderRadius: 10, padding: 10 },
  position: { fontFamily: font.display, fontSize: 32, width: 30, textAlign: 'center', color: color.ink },
  open: { flexGrow: 1, flexBasis: '46%', minHeight: 44, borderRadius: 6, borderWidth: 1, borderStyle: 'dashed', borderColor: color.inkSoft, justifyContent: 'center', paddingHorizontal: 12 },
  selection: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: color.ink, paddingHorizontal: 20, paddingTop: 12, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 10 },
  input: { minHeight: 48, borderWidth: 1, borderColor: color.line, borderRadius: 8, backgroundColor: color.surface, paddingHorizontal: 14, fontSize: 16, color: color.ink },
});
