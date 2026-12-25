import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { EditScope, shiftDays } from '../../../domain/sessions';
import { Session } from '../../../domain/types';
import { useData, useMe, useSend } from '../../../state/AppProvider';
import { day } from '../../../ui/format';
import { Body, Button, Page, Sheet } from '../../../ui/kit';
import { SessionDraft, SessionForm } from '../../../ui/SessionForm';

export default function EditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useData().sessions.find((s) => s.id === id);
  if (!session) return <Page title="Session not found" back="Back"><Body>It may have been removed.</Body></Page>;
  return <Edit session={session} />;
}

function Edit({ session }: { session: Session }) {
  const me = useMe();
  const send = useSend({ kind: 'organizer', memberId: me.id });
  const [choosing, setChoosing] = useState(false);
  const start = new Date(session.startsAt);
  const [draft, setDraft] = useState<SessionDraft>(() => {
    const { sport, title, venue, durationMin, courts, cap, signUpOpensDays, lateCancelHours } = session;
    return {
      settings: { sport, title, venue, durationMin, courts, cap, signUpOpensDays, lateCancelHours },
      weekday: start.getDay(),
      minutes: start.getHours() * 60 + start.getMinutes(),
    };
  });
  const moved = new Date(shiftDays(session.startsAt, draft.weekday - start.getDay())).setHours(0, draft.minutes, 0, 0);

  const save = async (scope: EditScope) => {
    setChoosing(false);
    if (await send({ type: 'editSession', sessionId: session.id, settings: draft.settings, startsAt: moved, scope })) router.back();
  };
  return (
    <Page title="Edit session" back="Back">
      <SessionForm draft={draft} onChange={setDraft} sportLocked />
      <Body>New date: {day(moved)}. People already signed up keep their spots.</Body>
      <Button tone="primary" label="Save changes" onPress={() => setChoosing(true)} />
      <Sheet visible={choosing} onClose={() => setChoosing(false)} title="Change which dates?">
        <Button label="Only this date" onPress={() => save('this')} />
        <Button label="This date and all later ones" onPress={() => save('thisAndLater')} />
      </Sheet>
    </Page>
  );
}
