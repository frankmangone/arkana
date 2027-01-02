// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  MAP_STATE_KEY,
  hasOpenedMap,
  readMapState,
  writeMapState,
} from "./map-state";

const KNOWN = new Set(["a", "b"]);
const EMPTY = { pins: {}, goals: [], revealed: [], hidden: [], contours: true };

describe("saved map state", () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it("reads back what it wrote, and knows the map was opened", () => {
    expect(hasOpenedMap()).toBe(false);
    const state = {
      pins: { a: { x: 1, y: 2 } },
      goals: ["b"],
      revealed: ["a"],
      hidden: ["b"],
      contours: true,
    };
    writeMapState(state);
    expect(readMapState(KNOWN)).toEqual(state);
    expect(hasOpenedMap()).toBe(true);
  });

  it("readMapState ignores corrupt JSON, unknown slugs and non-numeric points", () => {
    window.localStorage.setItem(MAP_STATE_KEY, "{oops");
    expect(readMapState(KNOWN)).toEqual(EMPTY);
    window.localStorage.setItem(MAP_STATE_KEY, "null");
    expect(readMapState(KNOWN)).toEqual(EMPTY);
    window.localStorage.setItem(
      MAP_STATE_KEY,
      JSON.stringify({
        pins: { a: { x: "1", y: 2 }, b: { x: 3, y: 4 }, gone: { x: 1, y: 1 } },
        goals: ["gone", "a", "a", 7],
        revealed: ["b", "gone", null],
        hidden: "a",
      })
    );
    expect(readMapState(KNOWN)).toEqual({
      pins: { b: { x: 3, y: 4 } },
      goals: ["a"],
      revealed: ["b"],
      hidden: [],
      contours: true,
    });
  });

  it("writeMapState survives a storage that throws", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    expect(() => writeMapState(EMPTY)).not.toThrow();
  });
});
