import { ReactNode, useState } from 'react';
import { View } from 'react-native';
import { SPORT_LIST, SPORTS } from '../domain/sports';
import { SessionSettings, Sport } from '../domain/types';
import { time } from './format';
import { Body, Card, Chip, Field, Stepper } from './kit';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export interface SessionDraft { settings: SessionSettings; weekday: number; minutes: number }

/** `sportLocked` hides the sport choice, because a series keeps its sport once created. */
export function SessionForm({ draft, onChange, sportLocked, children }: {
  draft: SessionDraft; onChange: (d: SessionDraft) => void; sportLocked?: boolean; children?: ReactNode;
}) {
  const { settings } = draft;
  const rules = SPORTS[settings.sport];
  // Follow the court count until the organizer picks a cap of their own.
  const [capTouched, setCapTouched] = useState(settings.cap !== settings.courts * rules.playersPerCourt);
  const set = (patch: Partial<SessionSettings>) => onChange({ ...draft, settings: { ...settings, ...patch } });
  const suggested = settings.courts * rules.playersPerCourt;
  const pickSport = (sport: Sport) => {
    const next = SPORTS[sport];
    const courts = Math.min(next.maxCourts, Math.max(next.minCourts, settings.courts));
    set({ sport, courts, ...(capTouched ? {} : { cap: courts * next.playersPerCourt }) });
  };

  return (
    <Card style={{ gap: 16 }}>
      {!sportLocked && (
        <View style={{ gap: 6 }}>
          <Body>Sport</Body>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {SPORT_LIST.map((sport) => <Chip key={sport} label={SPORTS[sport].label} selected={sport === settings.sport} onPress={() => pickSport(sport)} />)}
          </View>
          {!rules.queue && <Body soft>{rules.label} sessions have sign-ups and check-in, but no court queue yet.</Body>}
        </View>
      )}
      <Field label="Name" value={settings.title} onChangeText={(title) => set({ title })} />
      <Field label="Venue" value={settings.venue} onChangeText={(venue) => set({ venue })} />
      <View style={{ gap: 6 }}>
        <Body>Day</Body>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {DAYS.map((label, i) => <Chip key={label} label={label} selected={i === draft.weekday} onPress={() => onChange({ ...draft, weekday: i })} />)}
        </View>
      </View>
      <Stepper label="Starts" value={draft.minutes} min={6 * 60} max={22 * 60} step={30} display={time(new Date(2026, 0, 1, 0, draft.minutes).getTime())} onChange={(minutes) => onChange({ ...draft, minutes })} />
      <Stepper label="Length" value={settings.durationMin} min={60} max={360} step={30} display={`${settings.durationMin / 60} h`} onChange={(durationMin) => set({ durationMin })} />
      <Stepper label="Courts" value={settings.courts} min={rules.minCourts} max={rules.maxCourts} onChange={(courts) => set({ courts, ...(capTouched ? {} : { cap: courts * rules.playersPerCourt }) })} />
      <Stepper label="Player cap" value={settings.cap} min={4} max={60} onChange={(cap) => { setCapTouched(true); set({ cap }); }} />
      {settings.cap !== suggested && rules.queue && <Body soft>For {settings.courts} courts, {suggested} players keeps about a third waiting at a time.</Body>}
      <Stepper label="Sign-ups open" value={settings.signUpOpensDays} min={1} max={14} display={`${settings.signUpOpensDays} d before`} onChange={(signUpOpensDays) => set({ signUpOpensDays })} />
      <Stepper label="Late cancellation" value={settings.lateCancelHours} min={0} max={72} step={6} display={`${settings.lateCancelHours} h before`} onChange={(lateCancelHours) => set({ lateCancelHours })} />
      {children}
    </Card>
  );
}
