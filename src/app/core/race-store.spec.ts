import { TestBed } from '@angular/core/testing';
import { LocalStore } from './data-store';
import { DB_KEY, RaceApi } from './race-api';
import { RaceStore } from './race-store';
import { SEED } from './seed-data';

// Asia/Vientiane is UTC+7: 01:32Z is 8:32 in the office, on Monday 4 January 2027.
let now = new Date('2027-01-04T01:32:00Z');

const settle = () => new Promise((r) => setTimeout(r));

describe('RaceStore (local JSON data)', () => {
  let store: RaceStore;

  beforeEach(async () => {
    localStorage.clear();
    now = new Date('2027-01-04T01:32:00Z');
    TestBed.configureTestingModule({});
    const api = TestBed.inject(RaceApi);
    api.store = new LocalStore();
    api.now = () => now;
    store = TestBed.inject(RaceStore);
    await settle();
  });

  it('starts with the team of four at zero', () => {
    expect(store.employees().map((e) => e.name)).toEqual(['Max', 'Sai', 'Ta', 'Top']);
    expect(store.month()).toBe('2027-01');
    expect(store.maxPossible()).toBe(2100);
    expect(store.standings().every((s) => s.points === 0 && s.rank === 1)).toBe(true);
  });

  it('checks in by name alone and scores by office time', async () => {
    const receipt = await store.checkIn(2);

    expect(receipt).toEqual({ day: '2027-01-04', at: '2027-01-04T01:32:00.000Z', points: 80 });
    expect(store.standings()[0]).toEqual(
      expect.objectContaining({ rank: 1, points: 80, avgArrival: 512, todayPoints: 80 }),
    );
    expect(store.standings()[0].employee.name).toBe('Sai');
    expect(store.todayCheckIn(2)).toEqual({ at: '2027-01-04T01:32:00.000Z', points: 80 });
    expect(JSON.parse(localStorage.getItem(DB_KEY)!).checkIns).toHaveLength(1);
  });

  it('refuses a second check-in on the same day', async () => {
    await store.checkIn(3);
    await expect(store.checkIn(3)).rejects.toThrow('Ta already checked in today.');
  });

  it('archives last month when a new one starts', async () => {
    await store.checkIn(4);
    now = new Date('2027-02-01T01:00:00Z');
    await store.refresh();
    await store.loadArchive();

    expect(store.month()).toBe('2027-02');
    expect(store.standings().every((s) => s.points === 0)).toBe(true);
    expect(store.archive()).toHaveLength(1);
    expect(store.archive()[0].month).toBe('2027-01');
    expect(store.archive()[0].standings[0]).toEqual(
      expect.objectContaining({ rank: 1, points: 80 }),
    );
  });

  it('lets anyone change an avatar without signing in', async () => {
    await store.setAvatar(3, 'samurai');
    expect(store.employees().find((e) => e.id === 3)?.avatar).toBe('samurai');
    expect(store.standings().find((s) => s.employee.id === 3)?.employee.avatar).toBe('samurai');
    await store.setAvatar(3, null);
    expect(store.employees().find((e) => e.id === 3)?.avatar).toBeUndefined();
  });

  it('lets anyone add, rename and remove racers', async () => {
    await store.addEmployee({ name: 'Nok' });
    expect(store.racers().map((e) => e.name)).toContain('Nok');
    await expect(store.addEmployee({ name: 'nok' })).rejects.toThrow(
      'Someone already has that name.',
    );
    await store.updateEmployee(5, { name: 'Noi' });
    await store.updateEmployee(5, { active: false });
    expect(store.racers().map((e) => e.name)).not.toContain('Noi');
  });

  it('moves data saved under the old app name', async () => {
    const old = structuredClone(SEED) as any;
    old.employees[0] = { ...old.employees[0], name: 'Maxi', pin: '1234', isAdmin: true };
    old.sessions = { abc: 1 };
    localStorage.removeItem(DB_KEY);
    localStorage.setItem('department-os.db', JSON.stringify(old));
    await store.refreshEmployees();
    expect(store.employees()[0]).toEqual({ id: 1, name: 'Maxi', active: true });
    expect(JSON.parse(localStorage.getItem(DB_KEY)!).sessions).toBeUndefined();
    expect(localStorage.getItem('department-os.db')).toBeNull();
  });
});
