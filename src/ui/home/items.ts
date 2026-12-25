/** What's on each day: the sessions and tournaments the home page lists, in time order. */
import { isCheckInOpen, shiftDays } from '../../domain/sessions';
import { Session, Tournament } from '../../domain/types';
import { color, sportColor } from '../theme';

export type DayItem =
  | { kind: 'session'; at: number; item: Session }
  | { kind: 'tournament'; at: number; item: Tournament };

export const DAY_MS = 86_400_000;
/** Whole days from one midnight to another, safe across clock changes. */
export const daysBetween = (from: number, to: number) => Math.round((to - from) / DAY_MS);

/** Builds a lookup from a day's midnight to what's on that day. */
export function makeItemsOn(sessions: Session[], tournaments: Tournament[], today: number, now: number) {
  return (day: number): DayItem[] => {
    const inDay = (t: number) => t >= day && t < shiftDays(day, 1);
    return [
      // A session still running from last night counts as today's too.
      ...sessions
        .filter((s) => inDay(s.startsAt) || (day === today && s.startsAt < day && isCheckInOpen(s, now)))
        .map((s) => ({ kind: 'session' as const, at: s.startsAt, item: s })),
      ...tournaments.filter((t) => inDay(t.startsAt)).map((t) => ({ kind: 'tournament' as const, at: t.startsAt, item: t })),
    ].sort((a, b) => a.at - b.at);
  };
}

/** Each item's colour: its sport, or gold for a tournament. */
export const itemColor = (i: DayItem) => (i.kind === 'tournament' ? color.lion : sportColor[i.item.sport]);
