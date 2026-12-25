import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Clickable } from '../Clickable';
import { shortDay } from '../format';
import { Body, Button, Step } from '../kit';
import { color, font } from '../theme';
import { DayItem } from './items';
import { MonthCalendar } from './MonthCalendar';
import { useWide } from './useWide';

/**
 * Seven large day buttons (two rows on phones, one row on wide screens), each saying how
 * many things are on, with buttons to page by week. It expands into a month calendar.
 */
export function DayPicker({ days, today, last, selected, itemsOn, onPick, week, weeks, onWeek }: {
  days: number[]; today: number; last: number; selected: number; itemsOn: (day: number) => DayItem[]; onPick: (day: number) => void;
  week: number; weeks: number; onWeek: (week: number) => void;
}) {
  const wide = useWide();
  const [expanded, setExpanded] = useState(false);
  const cell = wide && { flexBasis: '11%' };
  const countOn = (d: number) => itemsOn(d).length;
  const toggle = <Button small label={expanded ? 'Show 7 days' : 'Show calendar'} onPress={() => setExpanded(!expanded)} />;
  if (expanded)
    return (
      <Step number={2} title="Choose a day" action={toggle}>
        <Body soft>Tap a day to see what’s on.</Body>
        <MonthCalendar today={today} last={last} selected={selected} itemsOn={itemsOn} onPick={onPick} />
      </Step>
    );
  return (
    <Step number={2} title="Choose a day" action={toggle}>
      <Body soft>{week === 0 ? 'The next seven days.' : `${shortDay(days[0])} to ${shortDay(days[6])}.`}</Body>
      <View style={s.grid}>
        {days.map((d) => {
          const on = d === selected;
          const count = countOn(d);
          const date = new Date(d);
          const name = d === today ? 'Today' : date.toLocaleDateString('en-CA', { weekday: 'short' });
          return (
            <Clickable key={d} accessibilityRole="radio" accessibilityState={{ checked: on }}
              accessibilityLabel={`${date.toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' })}: ${count ? `${count} on` : 'nothing on'}`}
              onPress={() => onPick(d)} style={({ hovered, pressed }) => [s.day, cell, !count && !on && s.empty, hovered && !on && s.hover, on && s.on, pressed && { opacity: 0.7 }]}>
              <Text style={[s.name, on && s.white]}>{name}</Text>
              <Text style={[s.date, on && s.white]}>{date.getDate()}</Text>
              <Text style={[s.count, on && s.white, !count && { fontWeight: '400' }]}>{count ? `${count} on` : 'None'}</Text>
            </Clickable>
          );
        })}
        {week < weeks - 1 && (
          <Clickable accessibilityRole="button" accessibilityLabel="Later days" onPress={() => onWeek(week + 1)} style={({ hovered, pressed }) => [s.day, cell, s.more, hovered && s.hover, pressed && { opacity: 0.7 }]}>
            <Text style={[s.name, { color: color.court }]}>Later</Text>
            <Text style={[s.date, { color: color.court }]}>›</Text>
          </Clickable>
        )}
      </View>
      {week > 0 && <Button label="‹ Back to this week" onPress={() => onWeek(0)} />}
    </Step>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  day: { flexBasis: '22%', flexGrow: 1, minHeight: 96, borderRadius: 12, borderWidth: 1.5, borderColor: color.line, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
  hover: { backgroundColor: color.courtTint, borderColor: color.court },
  on: { backgroundColor: color.court, borderColor: color.court },
  empty: { backgroundColor: color.page, borderColor: color.page },
  more: { borderStyle: 'dashed', borderColor: color.court },
  name: { fontFamily: font.label, fontSize: 19, color: color.ink },
  date: { fontFamily: font.display, fontSize: 34, lineHeight: 38, color: color.ink },
  count: { fontSize: 15, fontWeight: '700', color: color.inkSoft },
  white: { color: color.white },
});
