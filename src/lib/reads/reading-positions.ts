export const READING_POSITIONS_KEY = "arkana_reading_positions";
export const MAX_READING_POSITIONS = 100;

const CHANGE_EVENT = "arkana:reading-positions";

/** Where in a post: which of its blocks, and how far down that block (0-1). */
export interface ReadingPosition {
  block: number;
  offset: number;
}

interface Entry extends ReadingPosition {
  at: string;
}

type Store = Record<string, Entry>;
type Positions = Record<string, ReadingPosition>;

const EMPTY: Positions = {};

let cache: { raw: string | null; positions: Positions } = {
  raw: null,
  positions: EMPTY,
};

function isPosition(value: unknown): value is ReadingPosition {
  if (typeof value !== "object" || value === null) return false;
  const { block, offset } = value as Partial<ReadingPosition>;
  return (
    typeof block === "number" &&
    Number.isInteger(block) &&
    block >= 0 &&
    typeof offset === "number" &&
    offset >= 0 &&
    offset <= 1
  );
}

function isEntry(value: unknown): value is Entry {
  if (!isPosition(value)) return false;
  const { at } = value as Partial<Entry>;
  return typeof at === "string" && !Number.isNaN(Date.parse(at));
}

function parse(raw: string | null): Store {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      return {};
    }
    const store: Store = {};
    for (const [path, entry] of Object.entries(value)) {
      if (isEntry(entry)) store[path] = entry;
    }
    return store;
  } catch {
    return {};
  }
}

function load(): Store {
  return parse(localStorage.getItem(READING_POSITIONS_KEY));
}

function save(store: Store): void {
  if (Object.keys(store).length === 0) {
    localStorage.removeItem(READING_POSITIONS_KEY);
  } else {
    localStorage.setItem(READING_POSITIONS_KEY, JSON.stringify(store));
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function trimToCap(store: Store): Store {
  const entries = Object.entries(store);
  if (entries.length <= MAX_READING_POSITIONS) return store;
  entries.sort((a, b) => Date.parse(b[1].at) - Date.parse(a[1].at));
  return Object.fromEntries(entries.slice(0, MAX_READING_POSITIONS));
}

/**
 * Where the reader left each post they stopped partway through. The same
 * object is returned until the store changes, so it is safe as a render
 * snapshot.
 */
export function readReadingPositions(): Positions {
  const raw = localStorage.getItem(READING_POSITIONS_KEY);
  if (raw === cache.raw) return cache.positions;

  const positions = Object.fromEntries(
    Object.entries(parse(raw)).map(([path, { block, offset }]) => [
      path,
      { block, offset },
    ])
  );
  cache = {
    raw,
    positions: Object.keys(positions).length > 0 ? positions : EMPTY,
  };
  return cache.positions;
}

/** Remembers where the reader left a post. Anything else is ignored. */
export function saveReadingPosition(
  path: string,
  position: ReadingPosition,
  now: Date = new Date()
): void {
  if (!isPosition(position)) return;
  const { block, offset } = position;
  save(
    trimToCap({ ...load(), [path]: { block, offset, at: now.toISOString() } })
  );
}

export function clearReadingPosition(path: string): void {
  const store = load();
  if (!(path in store)) return;
  delete store[path];
  save(store);
}

/** Calls listener when the store changes, in this tab or in another one. */
export function subscribeReadingPositions(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === READING_POSITIONS_KEY) listener();
  };
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}
