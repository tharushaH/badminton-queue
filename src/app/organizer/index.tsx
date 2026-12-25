import { Link, router } from 'expo-router';
import { StyleSheet } from 'react-native';
import { endsAt, signUpsWith } from '../../domain/sessions';
import { entriesWith, tournamentEndsAt } from '../../domain/tournaments';
import { useData, useNow } from '../../state/AppProvider';
import { Clickable } from '../../ui/Clickable';
import { day, shortDay, timeRange } from '../../ui/format';
import { Body, Button, Page, SportTag, Title } from '../../ui/kit';
import { color, sportColor } from '../../ui/theme';

export default function OrganizerHome() {
  const data = useData();
  const now = useNow(30_000);
  const upcoming = data.sessions
    .filter((s) => endsAt(s) > now && s.startsAt < now + 28 * 86_400_000)
    .sort((a, b) => a.startsAt - b.startsAt);
  const tournaments = data.tournaments.filter((t) => tournamentEndsAt(t) > now).sort((a, b) => a.startsAt - b.startsAt);
  return (
    <Page title="Manage sessions" back="Home" action={<Button small tone="primary" label="New weekly session" onPress={() => router.push('/organizer/new')} />}>
      <Body soft>The next four weeks.</Body>
      {upcoming.map((s) => {
        const waiting = signUpsWith(data, s.id, 'waitlisted').length;
        return (
          <Link key={s.id} href={`/organizer/session/${s.id}`} asChild>
            <Clickable accessibilityRole="link" styleFor={({ hovered }) => [st.card, { borderLeftColor: sportColor[s.sport] }, hovered && st.hover]}>
              <SportTag sport={s.sport} />
              <Title size={24}>{s.title}</Title>
              <Body>{day(s.startsAt)}, {timeRange(s)}</Body>
              <Body soft style={s.cancelled && { color: color.danger }}>
                {s.cancelled ? 'Cancelled' : `${signUpsWith(data, s.id, 'confirmed').length} of ${s.cap} signed up${waiting ? `, ${waiting} on the waitlist` : ''}`}
              </Body>
            </Clickable>
          </Link>
        );
      })}

      <Title size={30} style={{ marginTop: 8 }}>Tournaments</Title>
      <Body soft>Creating tournaments and running brackets come in the next iteration.</Body>
      {tournaments.map((t) => (
        <Link key={t.id} href={`/tournament/${t.id}`} asChild>
          <Clickable accessibilityRole="link" styleFor={({ hovered }) => [st.card, { borderLeftColor: color.lion }, hovered && st.hover]}>
            <SportTag sport={t.sport} prefix="Tournament" />
            <Title size={24}>{t.title}</Title>
            <Body>{day(t.startsAt)}</Body>
            <Body soft>{entriesWith(data, t.id, 'registered').length} of {t.cap} registered, closes {shortDay(t.registrationClosesAt)}</Body>
          </Clickable>
        </Link>
      ))}
    </Page>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: 10, padding: 16, paddingLeft: 14, gap: 2, borderWidth: 2, borderColor: color.surface, borderLeftWidth: 4 },
  hover: { borderColor: color.court, boxShadow: '0 6px 18px rgba(8,30,23,0.14)' },
});
