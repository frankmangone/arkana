// What a reader explored and arranged on the map, kept in this browser. The key existing also
// means the map was opened, which is what reveals it elsewhere on the site.
import type { Point } from "./layout";

export interface MapState {
  pins: Record<string, Point>;
  goals: string[];
  revealed: string[];
  hidden: string[];
  /** Whether the contour lines are drawn: they cost some speed. */
  contours: boolean;
}

export const MAP_STATE_KEY = "arkana_concept_map";

const isPoint = (value: unknown): value is Point => {
  const point = value as Partial<Point> | null;
  return Number.isFinite(point?.x) && Number.isFinite(point?.y);
};

/** The saved map, minus anything corrupt or no longer a concept. */
export function readMapState(known: Set<string>): MapState {
  let stored: Partial<Record<keyof MapState, unknown>> | null = null;
  try {
    stored = JSON.parse(window.localStorage.getItem(MAP_STATE_KEY) ?? "null");
  } catch {
    // Unreadable storage reads as a first visit.
  }

  const pins = Object.entries(Object(stored?.pins) as Record<string, unknown>);
  const slugs = (value: unknown) =>
    [...new Set(Array.isArray(value) ? value : [])].filter(
      (slug): slug is string => typeof slug === "string" && known.has(slug)
    );

  return {
    pins: Object.fromEntries(
      pins.filter(
        (entry): entry is [string, Point] =>
          known.has(entry[0]) && isPoint(entry[1])
      )
    ),
    goals: slugs(stored?.goals),
    revealed: slugs(stored?.revealed),
    hidden: slugs(stored?.hidden),
    contours: stored?.contours !== false,
  };
}

export function writeMapState(state: MapState): void {
  try {
    window.localStorage.setItem(MAP_STATE_KEY, JSON.stringify(state));
  } catch {
    // Private mode or a full disk: the map still works for this visit.
  }
}

export function hasOpenedMap(): boolean {
  try {
    return window.localStorage.getItem(MAP_STATE_KEY) !== null;
  } catch {
    return false;
  }
}
