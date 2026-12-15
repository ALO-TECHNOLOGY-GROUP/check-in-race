import { ApiError } from './models';
import { Database, SEED } from './seed-data';

/** The shared data file: one JSON object in a private GitHub repo. */
export const DATA_REPO = 'ALO-TECHNOLOGY-GROUP/check-in-race-data';
export const DATA_PATH = 'data.json';

/** This device's GitHub key for the data repo, set once from a join link (`#key=…`). */
export const KEY_STORAGE = 'check-in-race.key';
export const DB_KEY = 'check-in-race.db';
/** Where the data lived before the app was renamed; read once, then moved. */
const OLD_DB_KEY = 'department-os.db';

/** Somewhere the whole database is kept. `version` guards against overwriting someone else. */
export interface DataStore {
  readonly shared: boolean;
  load(): Promise<{ db: Database; version: string | null }>;
  /** Saves `db` if the data is still at `version`; otherwise rejects with `Conflict`. */
  save(db: Database, version: string | null): Promise<string | null>;
}

/** Someone else saved first: load again and redo the change. */
export class Conflict extends Error {}

export function readKey(): string | null {
  try {
    return localStorage.getItem(KEY_STORAGE);
  } catch {
    return null;
  }
}

/**
 * The key inside whatever was pasted: the key itself, or a whole join link, with any spaces,
 * quotes or trailing dots a chat app added.
 */
export function cleanKey(raw: string): string {
  let text = raw.trim();
  const fromLink = /key=([^&\s]+)/.exec(text);
  if (fromLink) text = fromLink[1];
  try {
    text = decodeURIComponent(text);
  } catch {
    /* not encoded */
  }
  const token = /(github_pat_[A-Za-z0-9_]+|gh[pousr]_[A-Za-z0-9]+)/.exec(text);
  return token ? token[1] : text.replace(/^["'<\s]+|["'>.,;\s]+$/g, '');
}

export function writeKey(key: string | null): void {
  try {
    if (key && cleanKey(key)) localStorage.setItem(KEY_STORAGE, cleanKey(key));
    else localStorage.removeItem(KEY_STORAGE);
  } catch {
    /* storage unavailable */
  }
}

/** Takes a key from a join link (`…/#key=…`), remembers it, and removes it from the address bar. */
export function takeKeyFromUrl(): string | null {
  const match = /(?:^#|&)key=([^&]+)/.exec(location.hash);
  if (!match) return null;
  const key = cleanKey(match[1]);
  writeKey(key);
  history.replaceState(null, '', location.pathname + location.search);
  return key;
}

/** Fills in what older data lacks and drops what the app no longer uses. */
export function normalize(raw: unknown): Database {
  const db = raw as Database & { sessions?: unknown };
  delete db.sessions;
  db.employees = (db.employees ?? []).map(({ id, name, photoUrl, avatar, active }) => ({
    id,
    name,
    photoUrl: photoUrl ?? null,
    avatar: avatar ?? null,
    active,
  }));
  db.checkIns ??= [];
  db.archives ??= [];
  // The rules live in code, so a change there applies to saved data too.
  return { ...db, settings: structuredClone(SEED.settings) };
}

/** This browser only. Used when the device has no key, and in tests. */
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

/**
 * The shared file `data.json` in the data repo, read and written with GitHub's contents API.
 * Every save is a commit; the file's `sha` is the version, so two saves can't overwrite each other.
 */
export class GitHubStore implements DataStore {
  readonly shared = true;
  private readonly url = `https://api.github.com/repos/${DATA_REPO}/contents/${DATA_PATH}`;
  /** The last copy read, reused while GitHub answers "not modified" (which costs no rate limit). */
  private cache: { etag: string; db: string; sha: string } | null = null;

  constructor(private readonly key: string) {}

  async load() {
    const headers: Record<string, string> = this.headers();
    if (this.cache) headers['If-None-Match'] = this.cache.etag;
    const res = await this.fetch(this.url, { headers, cache: 'no-store' });
    if (res.status === 304 && this.cache) {
      return { db: normalize(JSON.parse(this.cache.db)), version: this.cache.sha };
    }
    if (res.status === 404) {
      throw new ApiError(
        404,
        'This key can’t open the scoreboard file. Make a key with access to check-in-race-data and Contents: Read and write.',
      );
    }
    await this.check(res);
    const body = (await res.json()) as { content: string; sha: string };
    const text = fromBase64(body.content);
    this.cache = { etag: res.headers.get('ETag') ?? '', db: text, sha: body.sha };
    return { db: normalize(JSON.parse(text)), version: body.sha };
  }

  async save(db: Database, version: string | null) {
    const text = JSON.stringify(db, null, 2) + '\n';
    const res = await this.fetch(this.url, {
      method: 'PUT',
      headers: { ...this.headers(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Update race data',
        content: toBase64(text),
        ...(version ? { sha: version } : {}),
      }),
    });
    if (res.status === 409 || res.status === 422) throw new Conflict();
    await this.check(res);
    const body = (await res.json()) as { content: { sha: string } };
    this.cache = null;
    return body.content.sha;
  }

  private headers() {
    return {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${this.key}`,
      'X-GitHub-Api-Version': '2022-11-28',
    };
  }

  private async fetch(url: string, init: RequestInit): Promise<Response> {
    try {
      return await fetch(url, init);
    } catch {
      throw new ApiError(0, 'Cannot reach GitHub. Check the internet connection and try again.');
    }
  }

  private async check(res: Response): Promise<void> {
    if (res.ok) return;
    if (res.status === 401) {
      throw new ApiError(
        401,
        'GitHub doesn’t accept this key: it is mistyped, cut off, deleted or expired. Paste the key again, or make a new one.',
      );
    }
    if (res.status === 403 || res.status === 429) {
      throw new ApiError(
        res.status,
        'GitHub is busy or the key lacks access. Try again in a minute.',
      );
    }
    throw new ApiError(res.status, `GitHub said ${res.status}. Try again.`);
  }
}

function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function fromBase64(b64: string): string {
  const bin = atob(b64.replace(/\s/g, ''));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}
