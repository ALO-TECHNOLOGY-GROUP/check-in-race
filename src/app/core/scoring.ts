import { RaceSettings } from './models';

export const DEFAULT_SETTINGS: RaceSettings = {
  checkInTime: '08:30',
  stepMinutes: 5,
  maxPoints: 100,
  pointsStep: 20,
  workingDays: [1, 2, 3, 4, 5],
};

const pad = (n: number): string => String(n).padStart(2, '0');

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function monthKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

function splitMonth(key: string): [year: number, monthIndex: number] {
  const [y, m] = key.split('-').map(Number);
  return [y, m - 1];
}

export function monthStart(key: string): Date {
  const [y, m] = splitMonth(key);
  return new Date(y, m, 1);
}

/** The race ends at 23:59 on the last day of the month. */
export function monthEnd(key: string): Date {
  const [y, m] = splitMonth(key);
  return new Date(y, m + 1, 0, 23, 59, 59, 999);
}

export function previousMonthKey(key: string): string {
  const [y, m] = splitMonth(key);
  return monthKey(new Date(y, m - 1, 1));
}

export function minutesOfDay(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/** Formats minutes after midnight as `8:30 AM`. */
export function formatClock(minutes: number): string {
  const total = Math.round(minutes);
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  const suffix = h < 12 ? 'AM' : 'PM';
  return `${h % 12 || 12}:${pad(m)} ${suffix}`;
}

/**
 * Points for an arrival. At or before the check-in time earns the maximum; each started
 * late window (e.g. 8:31–8:35) costs `pointsStep`, never going below zero.
 */
export function pointsFor(arrival: Date, s: RaceSettings): number {
  return pointsAtMinutes(arrival.getHours() * 60 + arrival.getMinutes(), s);
}

/** Minutes after midnight of `instant` in the office's timezone (IANA name). */
export function officeMinutes(instant: Date, timezone: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone || undefined,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instant);
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return part('hour') * 60 + part('minute');
}

/** Points an arrival at `minutes` after midnight (office time) would earn. */
export function pointsAtMinutes(minutes: number, s: RaceSettings): number {
  const late = minutes - minutesOfDay(s.checkInTime);
  if (late <= 0) return s.maxPoints;
  return Math.max(0, s.maxPoints - Math.ceil(late / s.stepMinutes) * s.pointsStep);
}

/** The deadlines that still earn points: `[{ minutes: 510, points: 100 }, …]`. */
export function scoringTiers(s: RaceSettings): { minutes: number; points: number }[] {
  const base = minutesOfDay(s.checkInTime);
  const tiers: { minutes: number; points: number }[] = [];
  for (let i = 0; i < 50; i++) {
    const points = s.maxPoints - i * s.pointsStep;
    if (points <= 0) break;
    tiers.push({ minutes: base + i * s.stepMinutes, points });
    if (s.pointsStep <= 0) break;
  }
  return tiers;
}

export function isRaceDay(d: Date, s: RaceSettings): boolean {
  return s.workingDays.includes(d.getDay());
}

/** Day keys of every race day in the month. */
export function raceDaysInMonth(key: string, s: RaceSettings): string[] {
  const [y, m] = splitMonth(key);
  const last = new Date(y, m + 1, 0).getDate();
  const days: string[] = [];
  for (let date = 1; date <= last; date++) {
    const d = new Date(y, m, date);
    if (isRaceDay(d, s)) days.push(dayKey(d));
  }
  return days;
}

/** Points a perfect racer would have at the finish line (end of the month). */
export function maxPossiblePoints(key: string, s: RaceSettings): number {
  return raceDaysInMonth(key, s).length * s.maxPoints;
}

/**
 * How far through the month's race days we are, 0–1, counting today as done.
 * A perfect racer's avatar sits exactly on this line.
 */
export function paceFraction(key: string, now: Date, s: RaceSettings): number {
  const days = raceDaysInMonth(key, s);
  if (days.length === 0) return 0;
  const today = dayKey(now);
  return days.filter((d) => d <= today).length / days.length;
}

/** Position (0–1) on the track where the given calendar date starts. */
export function datePosition(key: string, date: number, s: RaceSettings): number {
  const days = raceDaysInMonth(key, s);
  if (days.length === 0) return 0;
  const cutoff = `${key}-${pad(date)}`;
  return days.filter((d) => d < cutoff).length / days.length;
}
