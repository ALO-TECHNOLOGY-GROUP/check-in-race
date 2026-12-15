import { TestBed } from '@angular/core/testing';
import { DataStore, FirebaseStore, diff, fromRemote, toRemote } from './data-store';
import { RaceApi } from './race-api';
import { Database, SEED } from './seed-data';

const checkIn = (employeeId: number) => ({
  employeeId,
  day: '2027-01-04',
  at: '2027-01-04T01:32:00Z',
  points: 80,
});

describe('the Firebase object', () => {
  it('round-trips, even though Firebase drops nulls and empty lists', () => {
    const db: Database = structuredClone(SEED);
    db.checkIns.push(checkIn(2));
    const stored = JSON.parse(
      JSON.stringify(toRemote(db), (_k, v) => (v === null ? undefined : v)),
    );
    const back = fromRemote(stored);
    expect(back.employees.map((e) => e.name)).toEqual(['Max', 'Sai', 'Ta', 'Top', 'Tiger']);
    expect(back.employees[0].avatar).toBeNull();
    expect(back.checkIns).toEqual([checkIn(2)]);
  });

  it('sends only what changed, so two check-ins at once both land', () => {
    const before = toRemote(structuredClone(SEED));
    const db = structuredClone(SEED);
    db.checkIns.push(checkIn(3));
    db.employees[0].avatar = 'samurai';
    expect(diff(before, toRemote(db))).toEqual({
      'checkIns/2027-01-04_3': checkIn(3),
      'avatars/e1': 'samurai',
    });
  });
});

describe('FirebaseStore', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('starts from the team of four, then patches just the new check-in', async () => {
    let remote: unknown = null;
    const sent: { method: string; body: unknown }[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init: RequestInit = {}) => {
        const method = init.method ?? 'GET';
        if (method === 'GET') return new Response(JSON.stringify(remote));
        const body = JSON.parse(init.body as string);
        sent.push({ method, body });
        if (method === 'PUT') remote = body;
        return new Response(JSON.stringify(body));
      }),
    );
    const api = TestBed.inject(RaceApi);
    api.store = new FirebaseStore() as DataStore;
    api.now = () => new Date('2027-01-04T01:32:00Z');

    await api.employees();
    expect(sent).toEqual([]);
    await api.checkIn(3);
    expect(sent[0].method).toBe('PUT');
    expect(Object.keys(sent[0].body as object)).toEqual(['avatars', 'checkIns', 'archives']);

    await api.checkIn(2);
    expect(sent[1]).toEqual({
      method: 'PATCH',
      body: { 'checkIns/2027-01-04_2': { ...checkIn(2), at: '2027-01-04T01:32:00.000Z' } },
    });
  });
});
