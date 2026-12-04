import type { RecentRead } from "@/lib/api/services/posts";

export const GUEST_READS_KEY = "arkana_guest_reads";
// Matches the limit the backend accepts in one import.
export const MAX_GUEST_READS = 500;

const CHANGE_EVENT = "arkana:guest-reads";

type Store = Record<string, string>;

const EMPTY: RecentRead[] = [];

let cache: { raw: string | null; reads: RecentRead[] } = {
  raw: null,
  reads: EMPTY,
};

function isValidTime(value: unknown): value is string {
  return typeof value === "string" && !Number.isNaN(Date.parse(value));
}

function parse(raw: string | null): Store {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      return {};
    }
    const store: Store = {};
    for (const [path, time] of Object.entries(value)) {
      if (isValidTime(time)) store[path] = time;
    }
    return store;
  } catch {
    return {};
  }
}

function load(): Store {
  return parse(localStorage.getItem(GUEST_READS_KEY));
}

function save(store: Store): void {
  const paths = Object.keys(store);
  if (paths.length === 0) {
    localStorage.removeItem(GUEST_READS_KEY);
  } else {
    localStorage.setItem(GUEST_READS_KEY, JSON.stringify(store));
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function trimToCap(store: Store): Store {
  const entries = Object.entries(store);
  if (entries.length <= MAX_GUEST_READS) return store;
  entries.sort((a, b) => Date.parse(b[1]) - Date.parse(a[1]));
  return Object.fromEntries(entries.slice(0, MAX_GUEST_READS));
}

/**
 * Posts read in this browser before signing in, newest first. The same array
 * is returned until the store changes, so it is safe as a render snapshot.
 */
export function readGuestReads(): RecentRead[] {
  const raw = localStorage.getItem(GUEST_READS_KEY);
  if (raw === cache.raw) return cache.reads;

  const reads = Object.entries(parse(raw))
    .map(([path, time]) => ({
      path,
      created_at: new Date(time).toISOString(),
    }))
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  cache = { raw, reads: reads.length > 0 ? reads : EMPTY };
  return cache.reads;
}

/** Records a read. A post already read keeps its first time. */
export function markGuestRead(path: string, now: Date = new Date()): void {
  const store = load();
  if (path in store) return;
  save(trimToCap({ ...store, [path]: now.toISOString() }));
}

export function unmarkGuestRead(path: string): void {
  removeGuestReads([path]);
}

export function removeGuestReads(paths: string[]): void {
  const store = load();
  for (const path of paths) delete store[path];
  save(store);
}

export function clearGuestReads(): void {
  save({});
}

/** Calls listener when the store changes, in this tab or in another one. */
export function subscribeGuestReads(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === GUEST_READS_KEY) listener();
  };
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}
