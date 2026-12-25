import { StyleSheet, Text, View } from 'react-native';
import { Clickable } from '../Clickable';
import { SPORT_LIST, SPORTS } from '../../domain/sports';
import { Sport } from '../../domain/types';
import { Step } from '../kit';
import { color, sportColor } from '../theme';
import { useWide } from './useWide';

export type SportFilter = 'all' | Sport;

/** Four large buttons: a two-by-two grid on phones, one row on wide screens. The chosen one is filled and ticked. */
export function SportPicker({ value, onChange }: { value: SportFilter; onChange: (f: SportFilter) => void }) {
  const wide = useWide();
  return (
    <Step number={1} title="Choose a sport">
      <View style={s.grid}>
        {(['all', ...SPORT_LIST] as SportFilter[]).map((f) => {
          const on = f === value;
          return (
            <Clickable key={f} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => onChange(f)}
              style={({ hovered, pressed }) => [s.option, wide && { flexBasis: '22%' }, hovered && !on && s.hover, on && s.on, pressed && { opacity: 0.7 }]}>
              {f !== 'all' && <View style={[s.dot, { backgroundColor: sportColor[f] }, on && { borderWidth: 2, borderColor: color.white }]} />}
              <Text style={[s.label, on && { color: color.white }]}>{f === 'all' ? 'All sports' : SPORTS[f].label}</Text>
              {on && <Text style={[s.label, { color: color.white, marginLeft: 'auto' }]}>✓</Text>}
            </Clickable>
          );
        })}
      </View>
    </Step>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  option: { flexBasis: '46%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 58, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1.5, borderColor: color.line, backgroundColor: color.surface },
  hover: { backgroundColor: color.courtTint, borderColor: color.court },
  on: { backgroundColor: color.ink, borderColor: color.ink },
  dot: { width: 14, height: 14, borderRadius: 7 },
  label: { fontSize: 19, fontWeight: '600', color: color.ink },
});
