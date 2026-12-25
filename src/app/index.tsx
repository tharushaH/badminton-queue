import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { endsAt, findSignUp, isCheckInOpen, shiftDays } from '../domain/sessions';
import { SPORTS } from '../domain/sports';
import { tournamentEndsAt } from '../domain/tournaments';
import { Sport } from '../domain/types';
import { useData, useMe, useNow } from '../state/AppProvider';
import { day } from '../ui/format';
import { DayPicker } from '../ui/home/DayPicker';
import { SessionCard, TournamentCard } from '../ui/home/EventCard';
import { NextUp } from '../ui/home/NextUp';
import { SportFilter, SportPicker } from '../ui/home/SportPicker';
import { daysBetween, makeItemsOn } from '../ui/home/items';
import { sessionStatus, startOfDay, tournamentStatus } from '../ui/home/status';
import { AppHeader, Body, Button, Section, Title, usePageWidth, Zone } from '../ui/kit';
import { color } from '../ui/theme';

/** How many weeks ahead the day picker and calendar reach. Weekly series are created 12 weeks at a time. */
const WEEKS = 13;

const greeting = (t: number) => {
  const hour = new Date(t).getHours();
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
};

export default function Home() {
  const me = useMe();
  const data = useData();
  const now = useNow(30_000);
  const insets = useSafeAreaInsets();
  const pageWidth = usePageWidth();
  const [filter, setFilter] = useState<SportFilter>('all');
  const [week, setWeek] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);

  const shown = (sport: Sport) => filter === 'all' || sport === filter;
  const sessions = data.sessions.filter((s) => shown(s.sport) && endsAt(s) > now);
  const tournaments = data.tournaments
    .filter((t) => shown(t.sport) && !t.cancelled && tournamentEndsAt(t) > now)
    .sort((a, b) => a.startsAt - b.startsAt);

  const today = startOfDay(now);
  const days = Array.from({ length: 7 }, (_, i) => shiftDays(today, week * 7 + i));
  const itemsOn = makeItemsOn(sessions, tournaments, today, now);
  const last = shiftDays(today, WEEKS * 7 - 1);
  /** Picking a day anywhere, in the week strip or the calendar, also moves the week strip to it. */
  const pick = (d: number) => {
    setPicked(d);
    setWeek(Math.floor(daysBetween(today, d) / 7));
  };
  const selected = picked !== null && days.includes(picked) ? picked : (days.find((d) => itemsOn(d).length > 0) ?? days[0]);
  const items = itemsOn(selected);
  const nextBusy = days.find((d) => d > selected && itemsOn(d).length > 0);
  const weekday = (d: number) => new Date(d).toLocaleDateString('en-CA', { weekday: 'long' });

  // The member's own next session, whatever sport is chosen.
  const next = data.sessions
    .filter((s) => !s.cancelled && endsAt(s) > now && findSignUp(data, s.id, me.id)?.status === 'confirmed')
    .sort((a, b) => a.startsAt - b.startsAt)[0];

  const showing = filter === 'all' ? 'all sports' : `${SPORTS[filter].label.toLowerCase()} only`;

  return (
    <ScrollView style={{ backgroundColor: color.page }} contentContainerStyle={{ paddingBottom: insets.bottom + 110 }}>
      <AppHeader />

      <View style={[s.body, { maxWidth: pageWidth }]}>
        <View style={{ gap: 4 }}>
          <Title size={42}>{greeting(now)}, {me.name.split(' ')[0]}</Title>
          <Body soft style={{ fontSize: 20 }}>{day(now)}</Body>
        </View>

        {next && <NextUp session={next} status={sessionStatus(data, next, me, now)} now={now} checkedIn={!!data.live[next.id]?.players.some((p) => p.id === me.id)} />}

        {me.role === 'organizer' && (
          <Section title="Organizer" hint="Create and edit sessions, manage waitlists and open the kiosk.">
            <Button tone="primary" label="Open organizer tools" onPress={() => router.push('/organizer')} />
          </Section>
        )}

        <Section title="Find something to play">
          <SportPicker value={filter} onChange={setFilter} />
          <View style={s.divider} />
          <DayPicker
            days={days} today={today} last={last} selected={selected} itemsOn={itemsOn} onPick={pick}
            week={week} weeks={WEEKS} onWeek={(w) => { setWeek(w); setPicked(null); }}
          />
        </Section>

        <Zone tone="green" title={selected === today ? 'On today' : `On ${weekday(selected)}`} hint={`Showing ${showing} on ${day(selected)}.`}>
          {items.length === 0 && (
            <Section title={`Nothing on ${weekday(selected)}`} hint={filter === 'all' ? undefined : 'Try “All sports” to see more.'}>
              {nextBusy ? <Button tone="primary" label={`See ${weekday(nextBusy)}`} onPress={() => pick(nextBusy)} />
                : week < WEEKS - 1 && <Button tone="primary" label="See the following week" onPress={() => { setWeek(week + 1); setPicked(null); }} />}
            </Section>
          )}
          {items.map((i) => i.kind === 'session' ? (
            <SessionCard key={i.item.id} session={i.item} status={sessionStatus(data, i.item, me, now)} live={isCheckInOpen(i.item, now)} />
          ) : (
            <TournamentCard key={i.item.id} tournament={i.item} status={tournamentStatus(data, i.item, me, now)} />
          ))}
        </Zone>

        <Zone tone="gold" title="Tournaments" hint="Sign up on your own. The organizers put pairs and teams together.">
          {tournaments.length === 0 && <Body>No tournaments coming up{filter === 'all' ? '' : ` for ${SPORTS[filter].label.toLowerCase()}`}.</Body>}
          {tournaments.map((t) => <TournamentCard key={t.id} tournament={t} status={tournamentStatus(data, t, me, now)} />)}
        </Zone>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  body: { width: '100%', alignSelf: 'center', paddingHorizontal: 16, paddingTop: 22, gap: 28 },
  divider: { height: 1, backgroundColor: color.line, marginVertical: 4 },
});
