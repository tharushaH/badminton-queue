import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SPORT_LIST, SPORTS } from '../../domain/sports';
import { Clickable } from '../Clickable';
import { Button, Title } from '../kit';
import { color, font, sportColor } from '../theme';
import { DayItem, itemColor } from './items';
import { useWide } from './useWide';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const monthOf = (t: number) => new Date(new Date(t).getFullYear(), new Date(t).getMonth(), 1).getTime();
const addMonths = (t: number, n: number) => new Date(new Date(t).getFullYear(), new Date(t).getMonth() + n, 1).getTime();

/**
 * A month grid with what's on each day. Wide screens show event names in the cells;
 * phones show a coloured dot per sport, explained by the key underneath. The weeks are
 * filled out with faded "ghost" days from the months either side, which can be picked too.
 */
export function MonthCalendar({ today, last, selected, itemsOn, onPick }: {
  today: number; last: number; selected: number; itemsOn: (day: number) => DayItem[]; onPick: (day: number) => void;
}) {
  const wide = useWide();
  const [month, setMonth] = useState(() => monthOf(selected));
  const first = new Date(month);
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  // Start on the Sunday on or before the 1st and run to the Saturday on or after the last day.
  const cellCount = Math.ceil((first.getDay() + daysInMonth) / 7) * 7;
  const cells = Array.from({ length: cellCount }, (_, i) =>
    new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay() + i).getTime());
  // Weeks that are entirely in the past are left out, so this month starts at the current week.
  const weeks = Array.from({ length: cellCount / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7))
    .filter((week) => week.some((d) => d >= today));
  const pick = (d: number) => {
    onPick(d);
    if (monthOf(d) !== month) setMonth(monthOf(d));
  };
  const title = first.toLocaleDateString('en-CA', { month: 'long', year: 'numeric' });

  return (
    <View style={{ gap: 4 }}>
      <View style={[s.head, { marginBottom: 8 }]}>
        <Button small label="‹" accessibilityLabel="Previous month" disabled={month <= monthOf(today)} onPress={() => setMonth(addMonths(month, -1))} style={s.arrow} />
        <Title size={26} style={{ flex: 1, textAlign: 'center' }}>{title}</Title>
        <Button small label="›" accessibilityLabel="Next month" disabled={addMonths(month, 1) > last} onPress={() => setMonth(addMonths(month, 1))} style={s.arrow} />
      </View>

      <View style={s.row}>
        {WEEKDAYS.map((d) => <Text key={d} style={s.weekday}>{d}</Text>)}
      </View>
      {weeks.map((week, w) => (
        <View key={w} style={s.row}>
          {week.map((d) => {
            const striped = w % 2 === 1;
            const items = itemsOn(d);
            const on = d === selected;
            const outside = d < today || d > last;
            const date = new Date(d);
            const ghost = monthOf(d) !== month;
            return (
              <Clickable
                key={d} disabled={outside} onPress={() => pick(d)}
                accessibilityRole="radio" accessibilityState={{ checked: on, disabled: outside }}
                accessibilityLabel={`${date.toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' })}: ${items.length ? items.map((x) => x.item.title).join(', ') : 'nothing on'}`}
                style={({ hovered, pressed }) => [
                  s.cell, wide && s.cellWide, ghost && s.ghost, striped && s.stripe, d === today && s.today, outside && s.outside,
                  hovered && !on && s.hover, on && s.on, pressed && { opacity: 0.7 },
                ]}
              >
                <View style={[s.content, wide && s.contentWide, ghost && !on && s.ghostContent]}>
                <Text style={[s.date, wide && s.dateWide, on && s.white, outside && { color: color.inkSoft }]}>
                  {wide && ghost && date.getDate() === 1 ? date.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' }) : date.getDate()}
                </Text>
                {wide ? (
                  <View style={{ gap: 3, alignSelf: 'stretch' }}>
                    {items.slice(0, 2).map((x) => (
                      <Text key={x.item.id} numberOfLines={1} style={[s.event, { borderLeftColor: itemColor(x) }, (on || striped) && { backgroundColor: color.white }]}>{x.item.title}</Text>
                    ))}
                    {items.length > 2 && <Text style={[s.extra, on && s.white]}>+{items.length - 2} more</Text>}
                  </View>
                ) : (
                  <View style={s.dots}>
                    {items.slice(0, 3).map((x) => <View key={x.item.id} style={[s.dot, x.kind === 'tournament' && s.square, { backgroundColor: itemColor(x) }, on && s.dotOnGreen]} />)}
                  </View>
                )}
                </View>
              </Clickable>
            );
          })}
        </View>
      ))}

      <View style={s.key}>
        {SPORT_LIST.map((sport) => (
          <View key={sport} style={s.keyItem}><View style={[s.dot, { backgroundColor: sportColor[sport] }]} /><Text style={s.keyText}>{SPORTS[sport].label}</Text></View>
        ))}
        <View style={s.keyItem}><View style={[s.dot, s.square, { backgroundColor: color.lion }]} /><Text style={s.keyText}>Tournament</Text></View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  arrow: { minWidth: 52, paddingHorizontal: 0 },
  row: { flexDirection: 'row', gap: 4 },
  /** Every other week is lightly tinted, so a week is easy to follow across the calendar. */
  stripe: { backgroundColor: color.courtWash, borderColor: color.courtTint },
  weekday: { flex: 1, textAlign: 'center', fontFamily: font.label, fontSize: 16, color: color.inkSoft },
  cell: { flex: 1, minHeight: 64, borderRadius: 8, borderWidth: 1.5, borderColor: color.line, backgroundColor: color.surface, paddingVertical: 6 },
  cellWide: { minHeight: 104, padding: 6 },
  content: { alignItems: 'center', gap: 4 },
  contentWide: { alignItems: 'flex-start', alignSelf: 'stretch' },
  /** Days from the months either side: a dashed outline and faded contents. */
  ghost: { backgroundColor: 'transparent', borderStyle: 'dashed' },
  ghostContent: { opacity: 0.45 },
  today: { borderColor: color.court, borderWidth: 2.5 },
  outside: { backgroundColor: color.page, borderColor: color.page },
  hover: { backgroundColor: color.courtTint, borderColor: color.court },
  on: { backgroundColor: color.court, borderColor: color.court },
  date: { fontFamily: font.display, fontSize: 22, lineHeight: 24, color: color.ink },
  dateWide: { fontSize: 20 },
  white: { color: color.white },
  dots: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 3 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  /** Tournaments are square so they differ by shape, not only colour. */
  square: { borderRadius: 2 },
  dotOnGreen: { borderWidth: 1.5, borderColor: color.white },
  event: { fontSize: 13, lineHeight: 18, color: color.ink, backgroundColor: color.page, borderLeftWidth: 3, borderRadius: 3, paddingHorizontal: 4, overflow: 'hidden' },
  extra: { fontSize: 13, fontWeight: '600', color: color.inkSoft },
  key: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 6, paddingTop: 4 },
  keyItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  keyText: { fontSize: 16, color: color.inkSoft },
});
