import { TestBed } from '@angular/core/testing';
import { Conflict, DataStore, GitHubStore, cleanKey, takeKeyFromUrl, readKey } from './data-store';
import { RaceApi } from './race-api';
import { Database, SEED } from './seed-data';

const b64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));

describe('GitHubStore', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('reads data.json and saves it back with the version it read', async () => {
    const db = structuredClone(SEED);
    db.employees[1].name = 'Sài';
    const calls: { method: string; body?: { sha?: string; content: string } }[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init: RequestInit) => {
        const method = init.method ?? 'GET';
        calls.push({ method, body: init.body ? JSON.parse(init.body as string) : undefined });
        if (method === 'GET') {
          return new Response(JSON.stringify({ content: b64(JSON.stringify(db)), sha: 'v1' }), {
            headers: { ETag: '"e1"' },
          });
        }
        return new Response(JSON.stringify({ content: { sha: 'v2' } }), { status: 200 });
      }),
    );

    const store = new GitHubStore('k');
    const loaded = await store.load();
    expect(loaded.version).toBe('v1');
    expect(loaded.db.employees[1].name).toBe('Sài');

    await expect(store.save(loaded.db, loaded.version)).resolves.toBe('v2');
    expect(calls[1].body?.sha).toBe('v1');
  });

  it('turns a stale version into a Conflict', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{}', { status: 409 })),
    );
    await expect(new GitHubStore('k').save(structuredClone(SEED), 'old')).rejects.toBeInstanceOf(
      Conflict,
    );
  });
});

describe('RaceApi with a shared store', () => {
  it("redoes a check-in on top of someone else's when both save at once", async () => {
    let saved: Database = structuredClone(SEED);
    let version = 1;
    let raced = false;
    const store: DataStore = {
      shared: true,
      load: async () => ({ db: structuredClone(saved), version: String(version) }),
      save: async (db, v) => {
        if (!raced) {
          // Sai's check-in lands between our load and our save.
          raced = true;
          saved.checkIns.push({
            employeeId: 2,
            day: '2027-01-04',
            at: '2027-01-04T01:00:00Z',
            points: 100,
          });
          version++;
        }
        if (v !== String(version)) throw new Conflict();
        saved = db;
        return String(++version);
      },
    };
    const api = TestBed.inject(RaceApi);
    api.store = store;
    api.now = () => new Date('2027-01-04T01:32:00Z');

    await api.checkIn(3);
    expect(saved.checkIns.map((c) => c.employeeId).sort()).toEqual([2, 3]);
  });
});

describe('join link', () => {
  it('remembers the key and removes it from the address bar', () => {
    localStorage.clear();
    history.replaceState(null, '', '/race#key=abc123');
    takeKeyFromUrl();
    expect(readKey()).toBe('abc123');
    expect(location.hash).toBe('');
    localStorage.clear();
  });
});

describe('cleanKey', () => {
  const key = 'github_pat_11ABCDEF0_xyzXYZ123';
  it('finds the key in a pasted link, with chat junk around it', () => {
    expect(cleanKey(key)).toBe(key);
    expect(cleanKey(`  ${key}. `)).toBe(key);
    expect(cleanKey(`https://alo-technology-group.github.io/check-in-race/#key=${key}`)).toBe(key);
    expect(cleanKey(`<https://x.io/#key=${key}>`)).toBe(key);
  });
});

describe('a key GitHub rejects', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is forgotten so the key box comes back, with the reason', async () => {
    localStorage.clear();
    localStorage.setItem('check-in-race.key', 'github_pat_bad');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{}', { status: 401 })),
    );
    const store = TestBed.inject((await import('./race-store')).RaceStore);
    await store.refresh();
    expect(store.shared()).toBe(false);
    expect(store.keyError()).toContain('doesn’t accept this key');
    expect(localStorage.getItem('check-in-race.key')).toBeNull();
    localStorage.clear();
  });
});
