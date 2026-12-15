import { Injectable } from '@angular/core';
import {
  ApiError,
  ArchivedRace,
  CheckInReceipt,
  Employee,
  RaceSettings,
  RaceSnapshot,
  RacerRef,
  Standing,
} from './models';
import { maxPossiblePoints, pointsAtMinutes } from './scoring';
import { Database, OFFICE_TIMEZONE, SEED, StoredCheckIn, StoredEmployee } from './seed-data';

export const DB_KEY = 'check-in-race.db';
/** Where the data lived before the app was renamed; read once, then moved. */
const OLD_DB_KEY = 'department-os.db';

export interface EmployeeChanges {
  name?: string;
  photoUrl?: string | null;
  active?: boolean;
}

/**
 * The department's data, kept as one JSON object in this browser's storage. It does what the
 * old server did: scores check-ins by the office clock, ranks racers, and archives finished
 * months. There are no accounts: anyone can do anything. Calls resolve or reject with `ApiError`.
 */
@Injectable({ providedIn: 'root' })
export class RaceApi {
  /** Overridable in tests. */
  now: () => Date = () => new Date();

  race(): Promise<RaceSnapshot> {
    return this.run((db) => {
      this.archiveFinishedRaces(db);
      const rules = db.settings;
      const now = this.now();
      const { day: today } = officeTime(now);
      const month = today.slice(0, 7);
      const days = raceDays(month, rules);
      return {
        month,
        today,
        now: now.toISOString(),
        timezone: OFFICE_TIMEZONE,
        isRaceDay: isRaceDay(today, rules),
        settings: { ...rules, workingDays: [...rules.workingDays] },
        raceDays: days.length,
        maxPossible: maxPossiblePoints(month, rules),
        pace: days.length ? days.filter((d) => d <= today).length / days.length : 0,
        standings: standings(
          byName(db.employees.filter((e) => e.active)).map(racerOf),
          monthCheckIns(db, month),
          today,
          rules.maxPoints,
        ),
      };
    });
  }

  archives(): Promise<ArchivedRace[]> {
    return this.run((db) => {
      this.archiveFinishedRaces(db);
      return [...db.archives].sort((a, b) => b.month.localeCompare(a.month));
    });
  }

  employees(): Promise<Employee[]> {
    return this.run((db) => byName(db.employees).map(toEmployee));
  }

  /** Checks in an employee by name: no PIN needed. */
  checkIn(employeeId: number): Promise<CheckInReceipt> {
    return this.run((db) => {
      const user = db.employees.find((e) => e.id === employeeId && e.active);
      if (!user) throw new ApiError(422, 'Pick your name from the list.');
      const now = this.now();
      const { day, minutes } = officeTime(now);
      if (!isRaceDay(day, db.settings)) throw new ApiError(422, 'Today is not a race day.');
      if (db.checkIns.some((c) => c.employeeId === user.id && c.day === day)) {
        throw new ApiError(409, `${user.name} already checked in today.`);
      }
      const checkIn: StoredCheckIn = {
        employeeId: user.id,
        day,
        at: now.toISOString(),
        points: pointsAtMinutes(minutes, db.settings),
      };
      db.checkIns.push(checkIn);
      return { day, at: checkIn.at, points: checkIn.points };
    });
  }

  /** Sets anyone's avatar. */
  setAvatar(employeeId: number, avatar: string | null): Promise<Employee> {
    return this.run((db) => {
      const e = db.employees.find((x) => x.id === employeeId);
      if (!e) throw new ApiError(404, 'That employee no longer exists.');
      e.avatar = avatar;
      return toEmployee(e);
    });
  }

  addEmployee(e: { name: string; photoUrl?: string }): Promise<Employee> {
    return this.run((db) => {
      const created: StoredEmployee = {
        id: db.nextEmployeeId++,
        name: validName(db, e.name),
        photoUrl: e.photoUrl?.trim() || null,
        active: true,
      };
      db.employees.push(created);
      return toEmployee(created);
    });
  }

  updateEmployee(id: number, changes: EmployeeChanges): Promise<Employee> {
    return this.run((db) => {
      const e = db.employees.find((x) => x.id === id);
      if (!e) throw new ApiError(404, 'That employee no longer exists.');
      if (changes.name !== undefined) e.name = validName(db, changes.name, id);
      if (changes.photoUrl !== undefined) e.photoUrl = changes.photoUrl?.trim() || null;
      if (changes.active !== undefined) e.active = changes.active;
      return toEmployee(e);
    });
  }

  // ---- Storage ------------------------------------------------------------------------------

  /** Loads the database, runs `fn` on it, and saves it unless `fn` threw. */
  private run<T>(fn: (db: Database) => T): Promise<T> {
    try {
      const db = load();
      const result = fn(db);
      save(db);
      return Promise.resolve(result);
    } catch (err) {
      return Promise.reject(
        err instanceof ApiError
          ? err
          : new ApiError(500, 'Something went wrong with the saved data.'),
      );
    }
  }

  /** Freezes the final standings of every finished month that had check-ins. */
  private archiveFinishedRaces(db: Database): void {
    const current = officeTime(this.now()).day.slice(0, 7);
    const archived = new Set(db.archives.map((a) => a.month));
    const months = new Set(db.checkIns.map((c) => c.day.slice(0, 7)).filter((m) => m < current));
    for (const month of [...months].sort()) {
      if (archived.has(month)) continue;
      const arrivals = monthCheckIns(db, month);
      const racers = byName(db.employees).filter(
        (e) => e.active || arrivals.some((a) => a.employeeId === e.id),
      );
      db.archives.push({
        month,
        archivedAt: this.now().toISOString(),
        maxPossible: maxPossiblePoints(month, db.settings),
        standings: standings(racers.map(racerOf), arrivals, '', db.settings.maxPoints),
      });
    }
  }
}

// ---- Helpers --------------------------------------------------------------------------------

function load(): Database {
  try {
    const raw = localStorage.getItem(DB_KEY) ?? localStorage.getItem(OLD_DB_KEY);
    if (raw) {
      // The rules live in code, so a change there applies to saved data too. Older saves
      // carried PINs, admins and sign-ins; those are gone, so drop them.
      const db = JSON.parse(raw) as Database & { sessions?: unknown };
      delete db.sessions;
      db.employees = db.employees.map(({ id, name, photoUrl, avatar, active }) => ({
        id,
        name,
        photoUrl,
        avatar,
        active,
      }));
      return { ...db, settings: structuredClone(SEED.settings) };
    }
  } catch {
    /* unreadable: start from the seed */
  }
  return structuredClone(SEED);
}

function save(db: Database): void {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
    localStorage.removeItem(OLD_DB_KEY);
  } catch {
    throw new ApiError(507, 'This browser could not save the data.');
  }
}

function validName(db: Database, raw: string, id?: number): string {
  const name = raw.trim();
  if (!name) throw new ApiError(422, 'Enter a name.', { name: ['Enter a name.'] });
  if (
    db.employees.some((e) => e.id !== id && e.active && e.name.toLowerCase() === name.toLowerCase())
  ) {
    throw new ApiError(422, 'Someone already has that name.', {
      name: ['Someone already has that name.'],
    });
  }
  return name;
}

const toEmployee = (e: StoredEmployee): Employee => ({
  id: e.id,
  name: e.name,
  photoUrl: e.photoUrl ?? undefined,
  avatar: e.avatar ?? undefined,
  active: e.active,
});

const racerOf = (e: StoredEmployee): RacerRef => ({
  id: e.id,
  name: e.name,
  photoUrl: e.photoUrl ?? undefined,
  avatar: e.avatar ?? undefined,
});

const byName = (list: StoredEmployee[]) =>
  [...list].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));

/** The office-time day (`YYYY-MM-DD`) and minutes after midnight of an instant. */
export function officeTime(instant: Date): { day: string; minutes: number; seconds: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: OFFICE_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instant);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return {
    day: `${part('year')}-${part('month')}-${part('day')}`,
    minutes: Number(part('hour')) * 60 + Number(part('minute')),
    seconds: Number(part('second')),
  };
}

function weekday(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function isRaceDay(day: string, s: RaceSettings): boolean {
  return s.workingDays.includes(weekday(day));
}

function raceDays(month: string, s: RaceSettings): string[] {
  const [y, m] = month.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const days: string[] = [];
  for (let d = 1; d <= last; d++) {
    const key = `${month}-${String(d).padStart(2, '0')}`;
    if (isRaceDay(key, s)) days.push(key);
  }
  return days;
}

function monthCheckIns(db: Database, month: string): StoredCheckIn[] {
  return db.checkIns.filter((c) => c.day.startsWith(month + '-'));
}

/**
 * Ranks racers by points; ties go to the earlier average arrival, then the name. Racers with
 * equal points and equal average arrival share a rank.
 */
export function standings(
  racers: RacerRef[],
  arrivals: StoredCheckIn[],
  today: string,
  maxPoints: number,
): Standing[] {
  const rows: Standing[] = racers.map((racer) => {
    const mine = arrivals.filter((a) => a.employeeId === racer.id);
    const row: Standing = { employee: racer, rank: 0, points: 0, checkIns: mine.length, onTime: 0 };
    let minutes = 0;
    for (const a of mine) {
      row.points += a.points;
      if (a.points >= maxPoints) row.onTime++;
      const t = officeTime(new Date(a.at));
      minutes += t.minutes + t.seconds / 60;
      if (a.day === today) {
        row.todayAt = a.at;
        row.todayPoints = a.points;
      }
    }
    if (mine.length) row.avgArrival = Math.round((minutes / mine.length) * 100) / 100;
    return row;
  });
  const avg = (s: Standing) => s.avgArrival ?? Infinity;
  rows.sort(
    (a, b) =>
      b.points - a.points ||
      avg(a) - avg(b) ||
      a.employee.name.toLowerCase().localeCompare(b.employee.name.toLowerCase()),
  );
  rows.forEach((row, i) => {
    const prev = rows[i - 1];
    row.rank = prev && prev.points === row.points && avg(prev) === avg(row) ? prev.rank : i + 1;
  });
  return rows;
}
