import { Link, router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { endsAt, findSignUp, isCheckInOpen, isSignUpOpen, signUpOpensAt, signUpsWith } from '../domain/sessions';
import { Session } from '../domain/types';
import { useApp, useData, useNow } from '../state/AppProvider';
import { day, timeRange } from '../ui/format';
import { Body, Button, Page, Title } from '../ui/kit';
import { color } from '../ui/theme';

export default function Sessions() {
  const { me } = useApp();
  const data = useData();
  const now = useNow(30_000);
  const upcoming = data.sessions
    .filter((s) => endsAt(s) > now && s.startsAt < now + 21 * 86_400_000)
    .sort((a, b) => a.startsAt - b.startsAt);

  const status = (s: Session) => {
    if (s.cancelled) return 'Cancelled';
    const mine = findSignUp(data, s.id, me.id)?.status;
    if (data.live[s.id]?.players.some((p) => p.id === me.id)) return 'You’re checked in';
    if (mine === 'confirmed') return isCheckInOpen(s, now) ? 'Check-in is open' : 'You’re in';
    if (mine === 'waitlisted') return 'You’re on the waitlist';
    if (!isSignUpOpen(s, now)) return `Sign-ups open ${day(signUpOpensAt(s))}`;
    const left = s.cap - signUpsWith(data, s.id, 'confirmed').length;
    return left > 0 ? `${left} of ${s.cap} spots left` : 'Full, waitlist open';
  };

  return (
    <Page title="Sessions" action={me.role === 'organizer' ? <Button small label="Organizer tools" onPress={() => router.push('/organizer')} /> : undefined}>
      {upcoming.length === 0 && <Body soft>No sessions in the next three weeks.</Body>}
      {upcoming.map((s) => {
        const live = isCheckInOpen(s, now);
        return (
          <Link key={s.id} href={`/session/${s.id}`} asChild>
            <Pressable style={{ backgroundColor: live ? color.court : color.surface, borderRadius: 10, padding: 16, gap: 4 }}>
              <Title size={26} style={live && { color: color.white }}>{s.title}</Title>
              <Body style={live && { color: color.white }}>{day(s.startsAt)}, {timeRange(s)}</Body>
              <Body soft={!live} style={live && { color: color.white }}>{s.venue}, {s.courts} courts</Body>
              <View style={{ alignSelf: 'flex-start', marginTop: 6 }}>
                <Body style={{ fontWeight: '700', color: live ? color.call : s.cancelled ? color.danger : color.court }}>{status(s)}</Body>
              </View>
            </Pressable>
          </Link>
        );
      })}
    </Page>
  );
}
