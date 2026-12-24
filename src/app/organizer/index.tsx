import { Link, router } from 'expo-router';
import { Pressable } from 'react-native';
import { endsAt, signUpsWith } from '../../domain/sessions';
import { useData, useNow } from '../../state/AppProvider';
import { day, timeRange } from '../../ui/format';
import { Body, Button, Page, Title } from '../../ui/kit';
import { color } from '../../ui/theme';

export default function OrganizerHome() {
  const data = useData();
  const now = useNow(30_000);
  const upcoming = data.sessions
    .filter((s) => endsAt(s) > now && s.startsAt < now + 28 * 86_400_000)
    .sort((a, b) => a.startsAt - b.startsAt);
  return (
    <Page title="Manage sessions" back="Sessions" action={<Button small tone="primary" label="New weekly session" onPress={() => router.push('/organizer/new')} />}>
      <Body soft>The next four weeks.</Body>
      {upcoming.map((s) => {
        const waiting = signUpsWith(data, s.id, 'waitlisted').length;
        return (
          <Link key={s.id} href={`/organizer/session/${s.id}`} asChild>
            <Pressable style={{ backgroundColor: color.surface, borderRadius: 10, padding: 16, gap: 2 }}>
              <Title size={24}>{s.title}</Title>
              <Body>{day(s.startsAt)}, {timeRange(s)}</Body>
              <Body soft style={s.cancelled && { color: color.danger }}>
                {s.cancelled ? 'Cancelled' : `${signUpsWith(data, s.id, 'confirmed').length} of ${s.cap} signed up${waiting ? `, ${waiting} on the waitlist` : ''}`}
              </Body>
            </Pressable>
          </Link>
        );
      })}
    </Page>
  );
}
