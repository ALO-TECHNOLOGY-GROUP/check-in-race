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

/** Everything the app knows, as one JSON object. */
export interface Database {
  version: 1;
  nextEmployeeId: number;
  employees: StoredEmployee[];
  settings: import('./models').RaceSettings;
  checkIns: StoredCheckIn[];
  archives: StoredArchive[];
}

/** The starting data: the team of four. */
export const SEED: Database = {
  version: 1,
  nextEmployeeId: 5,
  employees: [
    { id: 1, name: 'Max', photoUrl: null, active: true },
    { id: 2, name: 'Sai', photoUrl: null, active: true },
    { id: 3, name: 'Ta', photoUrl: null, active: true },
    { id: 4, name: 'Top', photoUrl: null, active: true },
  ],
  settings: { ...DEFAULT_SETTINGS, workingDays: [...DEFAULT_SETTINGS.workingDays] },
  checkIns: [],
  archives: [],
};
