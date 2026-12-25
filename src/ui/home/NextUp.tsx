import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { isCheckInOpen } from '../../domain/sessions';
import { Session } from '../../domain/types';
import { useMe, useSend } from '../../state/AppProvider';
import { day, timeRange } from '../format';
import { Button, SportTag, Title } from '../kit';
import { color, font } from '../theme';
import { startOfDay, Status } from './status';

/**
 * The member's own next session, in the court green that marks "this is yours".
 * Unlike the listing cards, this panel isn't a link: its buttons do exactly what they say.
 */
export function NextUp({ session, status, checkedIn, now }: { session: Session; status: Status; checkedIn: boolean; now: number }) {
  const me = useMe();
  const send = useSend({ kind: 'member', memberId: me.id });
  const open = isCheckInOpen(session, now);
  const when = open && now >= session.startsAt ? 'Happening now' : startOfDay(session.startsAt) === startOfDay(now) ? 'Today' : day(session.startsAt);
  const details = () => router.push(`/session/${session.id}`);
  const checkIn = async () => {
    if (await send({ type: 'checkIn', sessionId: session.id, memberId: me.id })) details();
  };

  return (
    <View style={s.card}>
      <View style={s.top}>
        <Text style={s.label}>Your next session</Text>
        <SportTag sport={session.sport} light />
      </View>
      <Title size={34} style={{ color: color.white }}>{session.title}</Title>
      <Text style={s.text}>{when}, {timeRange(session)}{'\n'}{session.venue}</Text>
      <Text style={[s.status, open && !checkedIn && { color: color.call }]}>{status.text}</Text>
      <View style={s.buttons}>
        {checkedIn ? <Button label="Go to the queue" onPress={details} style={s.button} />
          : open ? (
            <>
              <Button label="Check in now" onPress={checkIn} style={s.button} />
              <Button tone="onCourt" label="See details" onPress={details} style={s.button} />
            </>
          ) : <Button label="See details" onPress={details} style={s.button} />}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: color.court, borderRadius: 14, padding: 18, gap: 8 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  label: { fontFamily: font.label, fontSize: 18, letterSpacing: 0.6, textTransform: 'uppercase', color: color.courtTint },
  text: { fontSize: 19, lineHeight: 28, color: color.white },
  status: { fontFamily: font.label, fontSize: 22, color: color.white, marginTop: 2 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6 },
  button: { flexGrow: 1, flexBasis: 200, minHeight: 56, borderWidth: 0 },
});
