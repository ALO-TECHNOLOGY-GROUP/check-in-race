import { ApiError } from './models';
import { Database, SEED, StoredArchive, StoredCheckIn, teamWithAvatars } from './seed-data';

/** The shared object: everything lives at `/race` in this Firebase Realtime Database. */
export const FIREBASE_URL =
  'https://check-in-race-alo-default-rtdb.asia-southeast1.firebasedatabase.app';
const RACE_URL = `${FIREBASE_URL}/race.json`;

export const DB_KEY = 'check-in-race.db';
/** Where the data lived before the app was renamed; read once, then moved. */
const OLD_DB_KEY = 'department-os.db';

/** Somewhere the whole database is kept. */
export interface DataStore {
  readonly shared: boolean;
  load(): Promise<{ db: Database; version: string | null }>;
  /** Saves `db`. `version` is what `load` returned, so only the changes are sent. */
  save(db: Database, version: string | null): Promise<string | null>;
  /** Calls `changed` whenever someone else changes the data. Returns a stop function. */
  watch?(changed: () => void): () => void;
}

/** Someone else saved first: load again and redo the change. */
export class Conflict extends Error {}

/**
 * Rebuilds the database around the team in code: keeps each person's avatar, check-ins and
 * history from the saved data, and drops what the app no longer uses.
 */
export function normalize(raw: unknown): Database {
  const saved = (raw ?? {}) as Partial<Database> & { avatars?: Record<string, string> };
  const avatars: Record<number, string | null | undefined> = {};
  for (const e of saved.employees ?? []) avatars[e.id] = e.avatar;
  for (const [key, avatar] of Object.entries(saved.avatars ?? {}))
    avatars[Number(key.slice(1))] = avatar;
  return {
    version: 1,
    employees: teamWithAvatars(avatars),
    // The rules live in code, so a change there applies to saved data too.
    settings: structuredClone(SEED.settings),
    checkIns: saved.checkIns ?? [],
    archives: saved.archives ?? [],
  };
}

/** This browser only. Used in tests. */
export class LocalStore implements DataStore {
  readonly shared = false;

  async load() {
    try {
      const raw = localStorage.getItem(DB_KEY) ?? localStorage.getItem(OLD_DB_KEY);
      if (raw) {
        const db = normalize(JSON.parse(raw));
        if (localStorage.getItem(OLD_DB_KEY) !== null) await this.save(db);
        return { db, version: null };
      }
    } catch {
      /* unreadable: start from the seed */
    }
    return { db: structuredClone(SEED), version: null };
  }

  async save(db: Database) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
      localStorage.removeItem(OLD_DB_KEY);
    } catch {
      throw new ApiError(507, 'This browser could not save the data.');
    }
    return null;
  }
}

// ---- Firebase -------------------------------------------------------------------------------

/**
 * How the object looks in Firebase: lists become maps keyed by something stable, so two people
 * adding check-ins at the same moment write different keys and never overwrite each other.
 */
export interface Remote {
  /** Chosen avatar per person, keyed `e<id>`. The team itself lives in code. */
  avatars: Record<string, string>;
  checkIns: Record<string, StoredCheckIn>;
  archives: Record<string, StoredArchive>;
}

const checkInKey = (c: StoredCheckIn) => `${c.day}_${c.employeeId}`;

export function toRemote(db: Database): Remote {
  return {
    avatars: Object.fromEntries(
      db.employees.filter((e) => e.avatar).map((e) => [`e${e.id}`, e.avatar as string]),
    ),
    checkIns: Object.fromEntries(db.checkIns.map((c) => [checkInKey(c), c])),
    archives: Object.fromEntries(db.archives.map((a) => [a.month, a])),
  };
}

export function fromRemote(remote: Partial<Remote> | null): Database {
  if (!remote) return structuredClone(SEED);
  return normalize({
    avatars: remote.avatars ?? {},
    checkIns: Object.values(remote.checkIns ?? {}),
    // Firebase drops empty lists and may hand lists back as maps.
    archives: Object.values(remote.archives ?? {}).map((a) => ({
      ...a,
      standings: Object.values(a.standings ?? {}),
    })),
  });
}

/** The changes from `before` to `after` as Firebase multi-path updates (`null` deletes). */
export function diff(before: Remote | null, after: Remote): Record<string, unknown> {
  if (!before) return { ...after };
  const updates: Record<string, unknown> = {};
  for (const list of ['avatars', 'checkIns', 'archives'] as const) {
    const a = before[list] as Record<string, unknown>;
    const b = after[list] as Record<string, unknown>;
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (JSON.stringify(a[key]) !== JSON.stringify(b[key])) {
        updates[`${list}/${key}`] = b[key] ?? null;
      }
    }
  }
  return updates;
}

/**
 * The shared object in Firebase, read and written over Firebase's plain web API: no SDK, no
 * key. Saves send only what changed, and `watch` hears about other people's changes live.
 */
export class FirebaseStore implements DataStore {
  readonly shared = true;

  async load() {
    const res = await this.fetch(RACE_URL, { cache: 'no-store' });
    const remote = (await res.json()) as Partial<Remote> | null;
    const db = fromRemote(remote);
    // The version is the object as loaded, so `save` can send just the difference.
    return { db, version: remote ? JSON.stringify(toRemote(db)) : null };
  }

  async save(db: Database, version: string | null) {
    const before = version ? (JSON.parse(version) as Remote) : null;
    const after = toRemote(db);
    const updates = diff(before, after);
    if (Object.keys(updates).length > 0) {
      await this.fetch(RACE_URL, {
        method: before ? 'PATCH' : 'PUT',
        body: JSON.stringify(updates),
      });
    }
    return JSON.stringify(after);
  }

  watch(changed: () => void): () => void {
    if (typeof EventSource === 'undefined') return () => undefined;
    const source = new EventSource(RACE_URL);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onChange = () => {
      // A save can arrive as several events; refresh once they settle.
      clearTimeout(timer);
      timer = setTimeout(changed, 150);
    };
    source.addEventListener('put', onChange);
    source.addEventListener('patch', onChange);
    return () => {
      clearTimeout(timer);
      source.close();
    };
  }

  private async fetch(url: string, init: RequestInit): Promise<Response> {
    let res: Response;
    try {
      res = await fetch(url, init);
    } catch {
      throw new ApiError(
        0,
        'Cannot reach the scoreboard. Check the internet connection and try again.',
      );
    }
    if (!res.ok) throw new ApiError(res.status, `The scoreboard said ${res.status}. Try again.`);
    return res;
  }
}
