/** What differs between the sports the club runs. */
import { Sport } from './types';

export interface SportRules {
  label: string;
  /** Whether sessions share courts through the queue of groups. Volleyball only has sign-up and check-in for now. */
  queue: boolean;
  minCourts: number;
  maxCourts: number;
  /** Suggested player cap per court, which keeps about a third of players waiting at a time. */
  playersPerCourt: number;
}

export const SPORTS: Record<Sport, SportRules> = {
  badminton: { label: 'Badminton', queue: true, minCourts: 3, maxCourts: 6, playersPerCourt: 6 },
  pickleball: { label: 'Pickleball', queue: true, minCourts: 3, maxCourts: 6, playersPerCourt: 6 },
  volleyball: { label: 'Volleyball', queue: false, minCourts: 1, maxCourts: 3, playersPerCourt: 14 },
};

export const SPORT_LIST: Sport[] = ['badminton', 'pickleball', 'volleyball'];
