import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { entriesWith, findEntry, isFull, isRegistrationOpen, tournamentEndsAt } from '../../domain/tournaments';
import { Tournament } from '../../domain/types';
import { useData, useMe, useNow, useSend } from '../../state/AppProvider';
import { day, plural, shortName, time } from '../../ui/format';
import { Body, Button, Card, Page, SportTag, Title, useConfirm } from '../../ui/kit';
import { color } from '../../ui/theme';

const FORMAT = {
  singles: 'Singles',
  doubles: 'Doubles. Register on your own; organizers pair partners of a similar level.',
  teams: 'Teams. Register on your own; organizers build balanced teams.',
};

export default function TournamentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const tournament = useData().tournaments.find((t) => t.id === id);
  if (!tournament) return <Page title="Tournament not found" back="Home"><Body>It may have been removed.</Body></Page>;
  return <Details tournament={tournament} />;
}

function Details({ tournament: t }: { tournament: Tournament }) {
  const data = useData();
  const me = useMe();
  const now = useNow(30_000);
  const send = useSend({ kind: 'member', memberId: me.id });
  const [confirm, dialog] = useConfirm();
  const registered = findEntry(data, t.id, me.id)?.status === 'registered';
  const entries = entriesWith(data, t.id, 'registered');
  const open = isRegistrationOpen(t, now);
  const started = now >= t.startsAt;
  const target = { tournamentId: t.id, memberId: me.id };
  const name = (memberId: string) => shortName(data.members.find((m) => m.id === memberId)?.name ?? '');

  return (
    <Page title={t.title} back="Home">
      <View style={{ gap: 6 }}>
        <SportTag sport={t.sport} prefix="Tournament" />
        <Body soft>{day(t.startsAt)}, {time(t.startsAt)} to {time(tournamentEndsAt(t))}{'\n'}{t.venue}</Body>
      </View>

      <Card style={{ borderTopWidth: 4, borderTopColor: color.lion }}>
        {t.cancelled ? <Title size={26}>This tournament is cancelled</Title>
          : registered ? (
            <>
              <Title size={28}>You’re registered</Title>
              <Body>{started ? 'Good luck out there.' : 'Organizers will share the draw before the day.'}</Body>
              {!started && (
                <Button tone="danger" label="Withdraw" onPress={() => confirm({
                  title: 'Withdraw from the tournament?',
                  detail: open ? 'Your spot opens for someone else. You can register again while registration is open and there’s room.' : 'Registration has closed, so you won’t be able to re-enter.',
                  action: 'Withdraw',
                  onConfirm: () => send({ type: 'withdrawTournament', ...target }),
                })} />
              )}
            </>
          ) : !open ? (
            <Title size={26}>Registration closed</Title>
          ) : isFull(data, t) ? (
            <>
              <Title size={28}>This tournament is full</Title>
              <Body>A spot opens if someone withdraws before {day(t.registrationClosesAt)}.</Body>
            </>
          ) : (
            <>
              <Title size={28}>{plural(t.cap - entries.length, 'spot')} left</Title>
              <Body>Register by {day(t.registrationClosesAt)} at {time(t.registrationClosesAt)}</Body>
              <Button tone="primary" label="Register" onPress={() => send({ type: 'registerTournament', ...target })} />
            </>
          )}
      </Card>

      <Card>
        <Title size={22}>Format</Title>
        <Body>{FORMAT[t.format]}</Body>
        {t.details !== '' && <Body soft>{t.details}</Body>}
      </Card>

      <Card>
        <Title size={22}>{entries.length} of {t.cap} registered</Title>
        <Body soft>{entries.map((e) => (e.memberId === me.id ? 'You' : name(e.memberId))).join(', ') || 'Nobody yet. Be the first.'}</Body>
      </Card>
      {dialog}
    </Page>
  );
}
