/** A member of the department taking part in the monthly race. */
export interface Employee {
  id: number;
  name: string;
  photoUrl?: string;
  /** Chosen avatar id from the avatar gallery; shown instead of the photo. */
  avatar?: string;
  /** Inactive employees are hidden from the current race but kept in history. */
  active: boolean;
}

export interface RaceSettings {
  /** Official check-in time, `HH:mm` (24h). Arriving at or before it earns `maxPoints`. */
  checkInTime: string;
  /** Size of each late window in minutes. */
  stepMinutes: number;
  maxPoints: number;
  /** Points lost per late window. */
  pointsStep: number;
  /** Days of the week that count as race days (0 = Sunday … 6 = Saturday). */
  workingDays: number[];
}

export type RacerRef = Pick<Employee, 'id' | 'name' | 'photoUrl' | 'avatar'>;

export interface Standing {
  employee: RacerRef;
  rank: number;
  points: number;
  checkIns: number;
  /** Check-ins that earned the maximum points. */
  onTime: number;
  /** Average arrival time as minutes after midnight, office time. */
  avgArrival?: number;
  /** Today's arrival (ISO), if checked in today. */
  todayAt?: string;
  todayPoints?: number;
}

/** The live race as the server computes it. Dates are in the office timezone. */
export interface RaceSnapshot {
  /** `YYYY-MM`. */
  month: string;
  /** `YYYY-MM-DD`. */
  today: string;
  /** Server time, ISO. */
  now: string;
  timezone: string;
  isRaceDay: boolean;
  settings: RaceSettings;
  raceDays: number;
  maxPossible: number;
  pace: number;
  standings: Standing[];
}

/** A finished month, frozen when it was archived. */
export interface ArchivedRace {
  /** `YYYY-MM`. */
  month: string;
  archivedAt: string;
  maxPossible: number;
  standings: Standing[];
}

export interface CheckInReceipt {
  day: string;
  at: string;
  points: number;
}

/** A rejected request, with the server's message and per-field errors when it sent them. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields: Record<string, string[]> = {},
  ) {
    super(message);
  }
}
