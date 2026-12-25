import { Sport } from '../domain/types';

export const color = {
  ink: '#12251F',
  inkSoft: '#51645D',
  line: '#D3DDD8',
  page: '#EEF3F0',
  surface: '#FFFFFF',
  court: '#0B6A53',
  courtDeep: '#084F3E',
  courtTint: '#DCEDE6',
  /** Lighter than courtTint, for striping alternate rows. */
  courtWash: '#E6F1EB',
  /** Nylon shuttlecock yellow. Reserved for "you're being called". */
  call: '#FFD91A',
  danger: '#B3261E',
  white: '#FFFFFF',
  /** Club colours from the SCaPT logo. Accents only: thin stripes, dots and edges, never large fills. */
  maple: '#D9261C',
  lion: '#F5B400',
  /** Gold dark enough to read as text on white. */
  lionDeep: '#7A5A00',
  lionTint: '#FDF4DC',
};

/** Each sport's dot and edge colour. */
export const sportColor: Record<Sport, string> = {
  badminton: color.court,
  pickleball: color.lion,
  volleyball: color.maple,
};

export const font = {
  display: 'BarlowCondensed_700Bold',
  label: 'BarlowCondensed_600SemiBold',
};
