import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  READING_POSITIONS_KEY,
  MAX_READING_POSITIONS,
  readReadingPositions,
  saveReadingPosition,
  clearReadingPosition,
  subscribeReadingPositions,
} from "./reading-positions";

const at = (block: number, offset = 0) => ({ block, offset });

describe("reading positions", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("starts empty", () => {
    expect(readReadingPositions()).toEqual({});
  });

  it("remembers where in a post the reader got", () => {
    saveReadingPosition("blog/a", at(12, 0.4));
    expect(readReadingPositions()).toEqual({ "blog/a": at(12, 0.4) });
  });

  it("keeps only the latest position of a post", () => {
    saveReadingPosition("blog/a", at(3));
    saveReadingPosition("blog/a", at(9, 0.5));
    expect(readReadingPositions()).toEqual({ "blog/a": at(9, 0.5) });
  });

  it("ignores a position that is not a block and an offset into it", () => {
    saveReadingPosition("blog/a", at(-1));
    saveReadingPosition("blog/b", at(1.5));
    saveReadingPosition("blog/c", at(2, 1.5));
    saveReadingPosition("blog/d", at(2, Number.NaN));
    expect(readReadingPositions()).toEqual({});
  });

  it("clears one post and leaves the others", () => {
    saveReadingPosition("blog/a", at(1));
    saveReadingPosition("blog/b", at(2));
    clearReadingPosition("blog/a");
    expect(readReadingPositions()).toEqual({ "blog/b": at(2) });
  });

  it("removes its storage key when nothing is left", () => {
    saveReadingPosition("blog/a", at(1));
    clearReadingPosition("blog/a");
    expect(localStorage.getItem(READING_POSITIONS_KEY)).toBeNull();
  });

  it("does not notify when clearing a post that has no position", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeReadingPositions(listener);
    clearReadingPosition("blog/a");
    unsubscribe();
    expect(listener).not.toHaveBeenCalled();
  });

  it("returns the same object until the store changes, so it is a safe render snapshot", () => {
    saveReadingPosition("blog/a", at(1));
    const first = readReadingPositions();
    expect(readReadingPositions()).toBe(first);
    saveReadingPosition("blog/a", at(2));
    expect(readReadingPositions()).not.toBe(first);
  });

  it("keeps only the most recently saved positions when over the cap", () => {
    vi.useFakeTimers();
    try {
      for (let i = 0; i <= MAX_READING_POSITIONS; i++) {
        vi.setSystemTime(new Date(2026, 0, 1, 0, 0, i));
        saveReadingPosition(`blog/${i}`, at(i));
      }
    } finally {
      vi.useRealTimers();
    }
    const paths = Object.keys(readReadingPositions());
    expect(paths).toHaveLength(MAX_READING_POSITIONS);
    expect(paths).not.toContain("blog/0");
    expect(paths).toContain(`blog/${MAX_READING_POSITIONS}`);
  });

  it("drops stored entries that are malformed", () => {
    localStorage.setItem(
      READING_POSITIONS_KEY,
      JSON.stringify({
        good: { block: 4, offset: 0.5, at: "2026-12-01T10:00:00Z" },
        noTime: { block: 4, offset: 0.5 },
        badBlock: { block: -2, offset: 0.5, at: "2026-12-01T10:00:00Z" },
        badOffset: { block: 4, offset: 3, at: "2026-12-01T10:00:00Z" },
        text: "x",
      })
    );
    expect(readReadingPositions()).toEqual({ good: at(4, 0.5) });
  });

  it("survives corrupted storage", () => {
    localStorage.setItem(READING_POSITIONS_KEY, "{not json");
    expect(readReadingPositions()).toEqual({});
    localStorage.setItem(READING_POSITIONS_KEY, "[1,2]");
    expect(readReadingPositions()).toEqual({});
  });

  it("notifies subscribers of changes in this tab, until they unsubscribe", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeReadingPositions(listener);
    saveReadingPosition("blog/a", at(1));
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    saveReadingPosition("blog/a", at(2));
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("notifies subscribers of changes made in another tab", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeReadingPositions(listener);
    window.dispatchEvent(
      new StorageEvent("storage", { key: READING_POSITIONS_KEY })
    );
    window.dispatchEvent(new StorageEvent("storage", { key: "other" }));
    unsubscribe();
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
