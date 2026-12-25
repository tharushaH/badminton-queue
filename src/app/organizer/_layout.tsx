import { Stack } from 'expo-router';
import { DEMO_ORGANIZER } from '../../backend/seed';
import { useApp, useMe } from '../../state/AppProvider';
import { Body, Button, Page } from '../../ui/kit';
import { color } from '../../ui/theme';

export default function OrganizerLayout() {
  const { signInAs } = useApp();
  const me = useMe();
  if (me.role !== 'organizer')
    return (
      <Page title="Organizers only" back="Home">
        <Body>You’re signed in as {me.name}, who isn’t an organizer.</Body>
        <Button tone="primary" label="Sign in as a sample organizer" onPress={() => signInAs(DEMO_ORGANIZER)} />
      </Page>
    );
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.page } }} />;
}
