import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  GUEST_READS_KEY,
  MAX_GUEST_READS,
  clearGuestReads,
  markGuestRead,
  readGuestReads,
  removeGuestReads,
  subscribeGuestReads,
  unmarkGuestRead,
} from "./guest-reads";

const at = (iso: string) => new Date(iso);

describe("guest reads", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("starts empty", () => {
    expect(readGuestReads()).toEqual([]);
  });

  it("records a read with when it happened, newest first", () => {
    markGuestRead("a", at("2026-12-01T10:00:00Z"));
    markGuestRead("b", at("2026-12-02T10:00:00Z"));
    expect(readGuestReads()).toEqual([
      { path: "b", created_at: "2026-12-02T10:00:00.000Z" },
      { path: "a", created_at: "2026-12-01T10:00:00.000Z" },
    ]);
  });

  it("keeps the first time when a post is read again", () => {
    markGuestRead("a", at("2026-12-01T10:00:00Z"));
    markGuestRead("a", at("2026-12-05T10:00:00Z"));
    expect(readGuestReads()).toEqual([
      { path: "a", created_at: "2026-12-01T10:00:00.000Z" },
    ]);
  });

  it("unmarks a read", () => {
    markGuestRead("a");
    markGuestRead("b");
    unmarkGuestRead("a");
    expect(readGuestReads().map((r) => r.path)).toEqual(["b"]);
  });

  it("removes only the given reads, so reads made meanwhile survive", () => {
    markGuestRead("a");
    markGuestRead("b");
    markGuestRead("c");
    removeGuestReads(["a", "b"]);
    expect(readGuestReads().map((r) => r.path)).toEqual(["c"]);
  });

  it("clears everything", () => {
    markGuestRead("a");
    clearGuestReads();
    expect(readGuestReads()).toEqual([]);
    expect(localStorage.getItem(GUEST_READS_KEY)).toBeNull();
  });

  it("drops the oldest reads past the cap", () => {
    for (let i = 0; i < MAX_GUEST_READS + 3; i++) {
      markGuestRead(`p-${i}`, new Date(Date.UTC(2026, 0, 1, 0, 0, i)));
    }
    const paths = readGuestReads().map((r) => r.path);
    expect(paths).toHaveLength(MAX_GUEST_READS);
    expect(paths).not.toContain("p-0");
    expect(paths).toContain(`p-${MAX_GUEST_READS + 2}`);
  });

  it.each([
    ["not JSON", "{oops"],
    ["a JSON array", "[1,2]"],
    ["a JSON string", '"x"'],
    ["null", "null"],
  ])("treats a corrupt store (%s) as empty and recovers", (_name, raw) => {
    localStorage.setItem(GUEST_READS_KEY, raw);
    expect(readGuestReads()).toEqual([]);
    markGuestRead("a");
    expect(readGuestReads().map((r) => r.path)).toEqual(["a"]);
  });

  it("ignores entries that are not a path with a valid time", () => {
    localStorage.setItem(
      GUEST_READS_KEY,
      JSON.stringify({
        good: "2026-12-01T10:00:00.000Z",
        badTime: "not a date",
        notString: 5,
      })
    );
    expect(readGuestReads().map((r) => r.path)).toEqual(["good"]);
  });

  it("returns the same array until the store changes", () => {
    markGuestRead("a");
    expect(readGuestReads()).toBe(readGuestReads());
  });

  it("notifies subscribers of changes in this tab", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeGuestReads(listener);
    markGuestRead("a");
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    markGuestRead("b");
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("notifies subscribers when another tab changes the store", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeGuestReads(listener);
    window.dispatchEvent(new StorageEvent("storage", { key: GUEST_READS_KEY }));
    expect(listener).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new StorageEvent("storage", { key: "other" }));
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });
});
