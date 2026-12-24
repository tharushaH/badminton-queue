import { ReactNode, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { MAX_COURTS, MIN_COURTS } from '../domain/queue';
import { SUGGESTED_PLAYERS_PER_COURT } from '../domain/sessions';
import { SessionSettings } from '../domain/types';
import { time } from './format';
import { Body, Card, Chip, Stepper } from './kit';
import { color } from './theme';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export interface SessionDraft { settings: SessionSettings; weekday: number; minutes: number }

export function SessionForm({ draft, onChange, children }: { draft: SessionDraft; onChange: (d: SessionDraft) => void; children?: ReactNode }) {
  const { settings } = draft;
  // Follow the court count until the organizer picks a cap of their own.
  const [capTouched, setCapTouched] = useState(settings.cap !== settings.courts * SUGGESTED_PLAYERS_PER_COURT);
  const set = (patch: Partial<SessionSettings>) => onChange({ ...draft, settings: { ...settings, ...patch } });
  const suggested = settings.courts * SUGGESTED_PLAYERS_PER_COURT;

  return (
    <Card style={{ gap: 16 }}>
      <Field label="Name" value={settings.title} onChange={(title) => set({ title })} />
      <Field label="Venue" value={settings.venue} onChange={(venue) => set({ venue })} />
      <View style={{ gap: 6 }}>
        <Body>Day</Body>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {DAYS.map((label, i) => <Chip key={label} label={label} selected={i === draft.weekday} onPress={() => onChange({ ...draft, weekday: i })} />)}
        </View>
      </View>
      <Stepper label="Starts" value={draft.minutes} min={6 * 60} max={22 * 60} step={30} display={time(new Date(2026, 0, 1, 0, draft.minutes).getTime())} onChange={(minutes) => onChange({ ...draft, minutes })} />
      <Stepper label="Length" value={settings.durationMin} min={60} max={360} step={30} display={`${settings.durationMin / 60} h`} onChange={(durationMin) => set({ durationMin })} />
      <Stepper label="Courts" value={settings.courts} min={MIN_COURTS} max={MAX_COURTS} onChange={(courts) => set({ courts, ...(capTouched ? {} : { cap: courts * SUGGESTED_PLAYERS_PER_COURT }) })} />
      <Stepper label="Player cap" value={settings.cap} min={4} max={60} onChange={(cap) => { setCapTouched(true); set({ cap }); }} />
      {settings.cap !== suggested && <Body soft>For {settings.courts} courts, {suggested} players keeps about a third waiting at a time.</Body>}
      <Stepper label="Sign-ups open" value={settings.signUpOpensDays} min={1} max={14} display={`${settings.signUpOpensDays} d before`} onChange={(signUpOpensDays) => set({ signUpOpensDays })} />
      <Stepper label="Late cancellation" value={settings.lateCancelHours} min={0} max={72} step={6} display={`${settings.lateCancelHours} h before`} onChange={(lateCancelHours) => set({ lateCancelHours })} />
      {children}
    </Card>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <View style={{ gap: 6 }}>
      <Body>{label}</Body>
      <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} style={s.input} />
    </View>
  );
}

const s = StyleSheet.create({
  input: { minHeight: 48, borderWidth: 1, borderColor: color.line, borderRadius: 8, paddingHorizontal: 14, fontSize: 16, color: color.ink },
});
