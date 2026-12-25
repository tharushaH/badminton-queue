import { router } from 'expo-router';
import { useState } from 'react';
import { shiftDays } from '../../domain/sessions';
import { SPORTS } from '../../domain/sports';
import { useMe, useNow, useSend } from '../../state/AppProvider';
import { day } from '../../ui/format';
import { Body, Button, Page, Stepper } from '../../ui/kit';
import { SessionDraft, SessionForm } from '../../ui/SessionForm';

export default function NewSession() {
  const me = useMe();
  const now = useNow(60_000);
  const send = useSend({ kind: 'organizer', memberId: me.id });
  const [weeks, setWeeks] = useState(12);
  const [draft, setDraft] = useState<SessionDraft>({
    settings: { sport: 'badminton', title: '', venue: '', durationMin: 180, courts: 4, cap: 4 * SPORTS.badminton.playersPerCourt, signUpOpensDays: 7, lateCancelHours: 24 },
    weekday: 2,
    minutes: 19 * 60,
  });

  const first = new Date(now);
  first.setDate(first.getDate() + ((draft.weekday - first.getDay() + 7) % 7));
  first.setHours(0, draft.minutes, 0, 0);
  const startsAt = first.getTime() > now ? first.getTime() : shiftDays(first.getTime(), 7);

  const create = async () => {
    if (await send({ type: 'createSeries', settings: draft.settings, startsAt, weeks })) router.back();
  };
  return (
    <Page title="New weekly session" back="Manage sessions">
      <SessionForm draft={draft} onChange={setDraft}>
        <Stepper label="Repeats for" value={weeks} min={1} max={52} display={`${weeks} wk`} onChange={setWeeks} />
      </SessionForm>
      <Body>First date: {day(startsAt)}. Last date: {day(shiftDays(startsAt, (weeks - 1) * 7))}.</Body>
      <Button tone="primary" label="Create sessions" onPress={create} />
    </Page>
  );
}
