import { Href, Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Clickable } from '../Clickable';
import { SPORTS } from '../../domain/sports';
import { Session, Tournament } from '../../domain/types';
import { time, timeRange } from '../format';
import { SportTag, Title } from '../kit';
import { color, font, sportColor } from '../theme';
import { Status, toneStyle } from './status';

/**
 * One session or tournament. The whole card is a single link to its details page, so it
 * holds no buttons of its own: signing up, checking in and registering happen on that page.
 */
function EventCard({ href, edge, when, whenSmall, tag, title, details, status, live, muted }: {
  href: Href; edge: string; when: string; whenSmall?: string; tag: React.ReactNode; title: string; details: string;
  status: Status; live?: boolean; muted?: boolean;
}) {
  return (
    <Link href={href} asChild>
      <Clickable accessibilityRole="link" accessibilityLabel={`${title}. ${details}. ${status.text}`}
        styleFor={({ hovered, pressed }) => [s.card, { borderLeftColor: edge }, hovered && s.cardHover, pressed && { opacity: 0.85 }]}>
        {({ hovered }) => (<>
        <View style={s.row}>
          <View style={{ flex: 1, gap: 4 }}>
            {tag}
            <Title size={27} style={muted && { color: color.inkSoft, textDecorationLine: 'line-through' }}>{title}</Title>
            <Text style={s.details}>{details}</Text>
          </View>
          <View style={s.when}>
            <Text style={s.whenBig}>{when}</Text>
            {whenSmall && <Text style={s.whenSmall}>{whenSmall}</Text>}
          </View>
        </View>
        {live && (
          <View style={s.live}><View style={s.liveDot} /><Text style={s.liveText}>Happening now</Text></View>
        )}
        <View style={s.footer}>
          <Text style={[s.status, toneStyle[status.tone]]}>{status.text}</Text>
          <Text style={[s.more, hovered && { textDecorationLine: 'underline' }]}>See details ›</Text>
        </View>
        </>)}
      </Clickable>
    </Link>
  );
}

/** "7:00 p.m." becomes ["7:00", "p.m."] so the time reads big. */
function splitTime(t: number) {
  const [clock, ...rest] = time(t).split(' ');
  return { when: clock, whenSmall: rest.join(' ') };
}

export function SessionCard({ session, status, live }: { session: Session; status: Status; live: boolean }) {
  return (
    <EventCard
      href={`/session/${session.id}`} edge={sportColor[session.sport]} {...splitTime(session.startsAt)}
      tag={<SportTag sport={session.sport} />} title={session.title}
      details={`${timeRange(session)}\n${session.venue}${SPORTS[session.sport].queue ? `, ${session.courts} courts` : ''}`}
      status={status} live={live && !session.cancelled} muted={session.cancelled}
    />
  );
}

export function TournamentCard({ tournament: t, status }: { tournament: Tournament; status: Status }) {
  const date = new Date(t.startsAt);
  return (
    <EventCard
      href={`/tournament/${t.id}`} edge={color.lion}
      when={String(date.getDate())} whenSmall={date.toLocaleDateString('en-CA', { month: 'short' })}
      tag={<SportTag sport={t.sport} prefix="Tournament" />} title={t.title}
      details={`${{ singles: 'Singles', doubles: 'Doubles', teams: 'Teams' }[t.format]}, starts ${time(t.startsAt)}\n${t.venue}`}
      status={status}
    />
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: 14, padding: 16, paddingLeft: 14, gap: 12, borderWidth: 2, borderColor: color.surface, borderLeftWidth: 6 },
  /** Lifts and outlines the whole card, so it's clear the card itself is what opens. */
  cardHover: { borderColor: color.court, boxShadow: '0 6px 18px rgba(8,30,23,0.16)' },
  row: { flexDirection: 'row', gap: 10 },
  when: { minWidth: 56, alignItems: 'flex-end' },
  whenBig: { fontFamily: font.display, fontSize: 32, lineHeight: 34, color: color.ink },
  whenSmall: { fontFamily: font.label, fontSize: 18, color: color.inkSoft },
  details: { fontSize: 18, lineHeight: 26, color: color.inkSoft },
  live: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  liveDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: color.maple },
  liveText: { fontFamily: font.label, fontSize: 19, color: color.maple, textTransform: 'uppercase', letterSpacing: 0.6 },
  status: { alignSelf: 'flex-start', fontSize: 18, fontWeight: '700', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, overflow: 'hidden' },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 },
  more: { fontFamily: font.label, fontSize: 21, color: color.court, marginLeft: 'auto' },
});
