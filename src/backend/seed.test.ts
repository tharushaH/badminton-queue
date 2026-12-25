import { describe, expect, it } from 'vitest';
import { SPORT_LIST } from '../domain/sports';
import { createSeed } from './seed';

describe('sample data', () => {
  // Late at night is the hardest case: tonight's session runs past midnight.
  for (const hour of [9, 19, 23]) {
    it(`builds without breaking a rule at ${hour}:00`, () => {
      let n = 0;
      const now = new Date(2026, 11, 24, hour, 10).getTime();
      const data = createSeed({ now, newId: () => `id${++n}`, random: () => 0.5 });
      expect(new Set(data.sessions.map((s) => s.sport))).toEqual(new Set(SPORT_LIST));
      expect(data.tournaments.length).toBeGreaterThan(0);
      expect(data.members.every((m) => m.email)).toBe(true);
    });
  }
});
