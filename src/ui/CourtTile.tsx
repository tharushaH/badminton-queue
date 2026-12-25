import { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Clickable } from './Clickable';
import { Court, Id, LiveSession, Sport } from '../domain/types';
import { nameOf, shortName } from './format';
import { color, font } from './theme';

/** A court drawn to its real markings, with the players standing in the service boxes. */
export function CourtTile({ court, live, sport = 'badminton', selected, onPlayer, children }: {
  court: Court; live: LiveSession; sport?: Sport; selected?: Id | null; onPlayer?: (id: Id) => void; children?: ReactNode;
}) {
  const called = court.game?.state === 'called';
  const closed = court.status === 'closed';
  const surface = closed ? '#B9C6C0' : called ? color.call : color.court;
  const text = called || closed ? color.ink : color.white;
  const line = called || closed ? 'rgba(18,37,31,0.35)' : 'rgba(255,255,255,0.55)';
  const status = closed ? 'Closed' : called ? 'Called' : court.status === 'closing' ? 'Closing after this game' : court.game ? 'Playing' : 'Free';
  const ids = court.game?.group.playerIds ?? [];
  const singles = court.game?.group.kind === 'singles';
  // Singles players stand diagonally, as they do for a serve.
  const spots = singles ? [ids[0], undefined, undefined, ids[1]] : [ids[0], ids[1], ids[2], ids[3]];
  const mark = (style: object) => <View style={[{ position: 'absolute', backgroundColor: line }, style]} />;

  return (
    <View style={[s.tile, { backgroundColor: surface }]}>
      <View style={s.top}>
        <Text style={[s.number, { color: text }]}>Court {court.number}</Text>
        <Text style={[s.status, { color: text }]}>{status}</Text>
      </View>
      <View style={[s.markings, { borderColor: line }]}>
        {sport === 'pickleball' ? (
          <>
            {/* The non-volley zone ("kitchen") runs 7 ft either side of the net on a 44 ft court. */}
            {mark({ top: 0, bottom: 0, left: '34%', width: 1 })}
            {mark({ top: 0, bottom: 0, right: '34%', width: 1 })}
            {mark({ top: '50%', left: 0, width: '34%', height: 1 })}
            {mark({ top: '50%', right: 0, width: '34%', height: 1 })}
          </>
        ) : (
          <>
            {mark({ left: 0, right: 0, top: '8%', height: 1 })}
            {mark({ left: 0, right: 0, bottom: '8%', height: 1 })}
            {mark({ top: 0, bottom: 0, left: '35%', width: 1 })}
            {mark({ top: 0, bottom: 0, right: '35%', width: 1 })}
            {mark({ top: '50%', left: 0, width: '35%', height: 1 })}
            {mark({ top: '50%', right: 0, width: '35%', height: 1 })}
          </>
        )}
        {mark({ top: -5, bottom: -5, left: '50%', width: 3, marginLeft: -1.5 })}
        {!closed && !court.game && <Text style={[s.free, { color: text, backgroundColor: surface }]}>Waiting for a full group</Text>}
        {spots.map((id, i) => id && (
          <Clickable
            key={id} disabled={!onPlayer} onPress={() => onPlayer?.(id)}
            accessibilityRole={onPlayer ? 'button' : undefined} accessibilityState={{ selected: id === selected }}
            style={[s.spot, i < 2 ? { left: 0 } : { right: 0 }, i % 2 ? { bottom: '8%' } : { top: '8%' }]}
          >
            {({ hovered }) => (
              <Text numberOfLines={1} style={[s.name, { color: text }, hovered && { backgroundColor: called || closed ? 'rgba(18,37,31,0.15)' : 'rgba(255,255,255,0.25)' }, id === selected && { backgroundColor: color.ink, color: color.white }]}>{shortName(nameOf(live, id))}</Text>
            )}
          </Clickable>
        ))}
      </View>
      {children && <View style={s.actions}>{children}</View>}
    </View>
  );
}

const s = StyleSheet.create({
  tile: { borderRadius: 10, padding: 14, gap: 10 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' },
  number: { fontFamily: font.display, fontSize: 32, lineHeight: 34 },
  status: { fontFamily: font.label, fontSize: 19 },
  markings: { height: 136, borderWidth: 2, marginVertical: 5 },
  spot: { position: 'absolute', width: '35%', height: '42%', alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 17, fontWeight: '600', paddingHorizontal: 5, paddingVertical: 3, borderRadius: 5, overflow: 'hidden', maxWidth: '100%' },
  free: { alignSelf: 'center', marginTop: 53, paddingHorizontal: 10, fontSize: 16 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
