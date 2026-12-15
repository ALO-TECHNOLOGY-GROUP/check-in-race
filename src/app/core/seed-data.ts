import { DEFAULT_SETTINGS } from './scoring';

/** The office timezone. Check-in times, days and months are counted in it. */
export const OFFICE_TIMEZONE = 'Asia/Vientiane';

/** One employee as stored. */
export interface StoredEmployee {
  id: number;
  name: string;
  photoUrl: string | null;
  /** Avatar id from the gallery (`src/app/shared/avatar-catalog.ts`), or null. */
  avatar?: string | null;
  active: boolean;
}

/** One arrival. `day` is `YYYY-MM-DD` in office time; `at` is an ISO instant. */
export interface StoredCheckIn {
  employeeId: number;
  day: string;
  at: string;
  points: number;
}

export interface StoredArchive {
  month: string;
  archivedAt: string;
  maxPossible: number;
  standings: import('./models').Standing[];
}

/**
 * The team. To add someone, add a line with the next unused id. To take someone out of the race
 * but keep them in History, set `active: false`. Never reuse or change an id: check-ins point to it.
 */
export const TEAM: { id: number; name: string; photoUrl?: string; active?: boolean }[] = [
  { id: 1, name: 'Max' },
  { id: 2, name: 'Sai' },
  { id: 3, name: 'Ta' },
  { id: 4, name: 'Top' },
  { id: 5, name: 'Tiger' },
];

/** The team with each person's chosen avatar. */
export function teamWithAvatars(
  avatars: Record<number, string | null | undefined>,
): StoredEmployee[] {
  return TEAM.map((m) => ({
    id: m.id,
    name: m.name,
    photoUrl: m.photoUrl ?? null,
    avatar: avatars[m.id] ?? null,
    active: m.active ?? true,
  }));
}

/** Everything the app knows, as one JSON object. The team itself comes from `TEAM`. */
export interface Database {
  version: 1;
  employees: StoredEmployee[];
  settings: import('./models').RaceSettings;
  checkIns: StoredCheckIn[];
  archives: StoredArchive[];
}

/** The starting data: the team, no check-ins yet. */
export const SEED: Database = {
  version: 1,
  employees: teamWithAvatars({}),
  settings: { ...DEFAULT_SETTINGS, workingDays: [...DEFAULT_SETTINGS.workingDays] },
  checkIns: [],
  archives: [],
};
