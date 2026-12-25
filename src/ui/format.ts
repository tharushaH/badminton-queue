import { Id, LiveSession, Session } from '../domain/types';
import { endsAt } from '../domain/sessions';

export const time = (t: number) => new Date(t).toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' });
export const day = (t: number) =>
  new Date(t).toLocaleDateString('en-CA', { weekday: 'long', month: 'short', day: 'numeric' });
/** "Sat, Jan 9". */
export const shortDay = (t: number) =>
  new Date(t).toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric' });
export const timeRange = (s: Session) => `${time(s.startsAt)} to ${time(endsAt(s))}`;
export const nameOf = (live: LiveSession, id: Id) => live.players.find((p) => p.id === id)?.name ?? 'Checked out';
/** "Priya Nair" becomes "Priya N." so names fit on a court and stay distinct. */
export function shortName(name: string) {
  const [first, ...rest] = name.split(' ');
  const last = rest.at(-1);
  if (!last) return first;
  return /^\d+$/.test(last) ? name : `${first} ${last[0]}.`;
}
export const names = (live: LiveSession, ids: Id[]) => ids.map((id) => shortName(nameOf(live, id))).join(', ');
export const ordinal = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
