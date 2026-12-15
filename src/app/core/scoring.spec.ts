import {
  DEFAULT_SETTINGS,
  datePosition,
  formatClock,
  officeMinutes,
  pointsAtMinutes,
  maxPossiblePoints,
  paceFraction,
  pointsFor,
  raceDaysInMonth,
  scoringTiers,
} from './scoring';

const at = (h: number, m: number, s = 0) => new Date(2027, 0, 4, h, m, s);

describe('pointsFor', () => {
  it('gives full points at or before the check-in time', () => {
    expect(pointsFor(at(7, 50), DEFAULT_SETTINGS)).toBe(100);
    expect(pointsFor(at(8, 30, 59), DEFAULT_SETTINGS)).toBe(100);
  });

  it('drops 20 points per started 5-minute window', () => {
    expect(pointsFor(at(8, 31), DEFAULT_SETTINGS)).toBe(80);
    expect(pointsFor(at(8, 35), DEFAULT_SETTINGS)).toBe(80);
    expect(pointsFor(at(8, 36), DEFAULT_SETTINGS)).toBe(60);
    expect(pointsFor(at(8, 45), DEFAULT_SETTINGS)).toBe(40);
    expect(pointsFor(at(8, 50), DEFAULT_SETTINGS)).toBe(20);
  });

  it('never goes below zero', () => {
    expect(pointsFor(at(8, 51), DEFAULT_SETTINGS)).toBe(0);
    expect(pointsFor(at(11, 0), DEFAULT_SETTINGS)).toBe(0);
  });
});

describe('scoringTiers', () => {
  it('matches the header of the race board', () => {
    expect(scoringTiers(DEFAULT_SETTINGS).map((t) => [formatClock(t.minutes), t.points])).toEqual([
      ['8:30 AM', 100],
      ['8:35 AM', 80],
      ['8:40 AM', 60],
      ['8:45 AM', 40],
      ['8:50 AM', 20],
    ]);
  });
});

describe('race calendar', () => {
  // January 2027 starts on a Friday: 21 weekdays.
  it('counts weekdays as race days', () => {
    expect(raceDaysInMonth('2027-01', DEFAULT_SETTINGS)).toHaveLength(21);
    expect(maxPossiblePoints('2027-01', DEFAULT_SETTINGS)).toBe(2100);
  });

  it('tracks pace through the month', () => {
    expect(paceFraction('2027-01', new Date(2027, 0, 1, 9), DEFAULT_SETTINGS)).toBeCloseTo(1 / 21);
    expect(paceFraction('2027-01', new Date(2027, 0, 3, 9), DEFAULT_SETTINGS)).toBeCloseTo(1 / 21);
    expect(paceFraction('2027-01', new Date(2027, 0, 31, 9), DEFAULT_SETTINGS)).toBe(1);
  });

  it('places date markers by race days elapsed', () => {
    expect(datePosition('2027-01', 1, DEFAULT_SETTINGS)).toBe(0);
    expect(datePosition('2027-01', 8, DEFAULT_SETTINGS)).toBeCloseTo(5 / 21);
  });
});

describe('office time', () => {
  it('reads the clock in the office timezone, not the device one', () => {
    const instant = new Date('2027-01-04T01:32:00Z'); // 08:32 in Vientiane (UTC+7)
    expect(officeMinutes(instant, 'Asia/Vientiane')).toBe(8 * 60 + 32);
    expect(pointsAtMinutes(officeMinutes(instant, 'Asia/Vientiane'), DEFAULT_SETTINGS)).toBe(80);
  });
});
