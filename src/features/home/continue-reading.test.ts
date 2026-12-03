import { describe, it, expect } from "vitest";
import type { ProfileReadingList } from "@/features/profile/list-progress";
import { pickContinueReading } from "./continue-reading";

function list(slug: string, ...paths: string[]): ProfileReadingList {
  return {
    slug,
    title: slug,
    items: paths.map((postPath, i) => ({ slug: `${slug}-${i}`, postPath })),
  };
}

function read(path: string, created_at: string) {
  return { path, created_at };
}

const crypto = list("crypto", "c1", "c2", "c3");
const ai = list("ai", "a1", "a2");
const zk = list("zk", "z1", "z2");

describe("pickContinueReading", () => {
  it("returns null when nothing has been read", () => {
    expect(pickContinueReading([crypto, ai], [])).toBeNull();
  });

  it("picks the started list with the most recent read", () => {
    const result = pickContinueReading(
      [crypto, ai],
      [read("a1", "2026-12-03T10:00:00Z"), read("c1", "2026-12-01T10:00:00Z")]
    );
    expect(result?.list.slug).toBe("ai");
  });

  it("goes by when something was last read, not by how far along a list is", () => {
    const result = pickContinueReading(
      [crypto, ai],
      [
        read("c1", "2026-11-01T10:00:00Z"),
        read("c2", "2026-11-02T10:00:00Z"),
        read("a1", "2026-12-03T10:00:00Z"),
      ]
    );
    expect(result?.list.slug).toBe("ai");
  });

  it("offers the first unread article of that list, with its progress", () => {
    const result = pickContinueReading(
      [crypto],
      [read("c1", "2026-12-01T10:00:00Z"), read("c3", "2026-12-02T10:00:00Z")]
    );
    expect(result?.next?.slug).toBe("crypto-1");
    expect(result?.readCount).toBe(2);
    expect(result?.total).toBe(3);
  });

  it("skips a finished list even when it was read most recently", () => {
    const result = pickContinueReading(
      [crypto, ai],
      [
        read("c1", "2026-12-01T10:00:00Z"),
        read("a1", "2026-12-02T10:00:00Z"),
        read("a2", "2026-12-03T10:00:00Z"),
      ]
    );
    expect(result?.list.slug).toBe("crypto");
  });

  it("returns null when every started list is finished", () => {
    const result = pickContinueReading(
      [ai],
      [read("a1", "2026-12-02T10:00:00Z"), read("a2", "2026-12-03T10:00:00Z")]
    );
    expect(result).toBeNull();
  });

  it("ignores reads of articles that are in no list", () => {
    expect(
      pickContinueReading(
        [crypto],
        [read("blog/other", "2026-12-03T10:00:00Z")]
      )
    ).toBeNull();
  });

  it("breaks a tie by list order", () => {
    const result = pickContinueReading(
      [zk, crypto],
      [read("c1", "2026-12-03T10:00:00Z"), read("z1", "2026-12-03T10:00:00Z")]
    );
    expect(result?.list.slug).toBe("zk");
  });

  it("lets an article shared by two lists count for the one read most recently", () => {
    const shared = list("shared", "c1", "s2");
    const result = pickContinueReading(
      [crypto, shared],
      [read("c1", "2026-12-03T10:00:00Z")]
    );
    // c1 belongs to both; both are started with the same timestamp, so list order wins.
    expect(result?.list.slug).toBe("crypto");
  });
});
