import { describe, it, expect } from "vitest";
import { computeListProgress, type ProfileReadingList } from "./list-progress";

const list: ProfileReadingList = {
  slug: "crypto",
  title: "Cryptography 101",
  items: [
    { slug: "intro", postPath: "crypto/intro" },
    { slug: "rsa", postPath: "crypto/rsa" },
    { slug: "ecc", postPath: "crypto/ecc" },
  ],
};

describe("computeListProgress", () => {
  it("counts the articles of the list that have been read", () => {
    const progress = computeListProgress(list, {
      "crypto/intro": true,
      "crypto/rsa": false,
      "crypto/ecc": true,
    });
    expect(progress.readCount).toBe(2);
    expect(progress.total).toBe(3);
    expect(progress.complete).toBe(false);
  });

  it("points at the first unread article in list order", () => {
    const progress = computeListProgress(list, {
      "crypto/intro": true,
      "crypto/ecc": true,
    });
    expect(progress.next?.slug).toBe("rsa");
  });

  it("points at the first article when nothing has been read", () => {
    const progress = computeListProgress(list, {});
    expect(progress.readCount).toBe(0);
    expect(progress.next?.slug).toBe("intro");
  });

  it("is complete with nothing next once every article is read", () => {
    const progress = computeListProgress(list, {
      "crypto/intro": true,
      "crypto/rsa": true,
      "crypto/ecc": true,
    });
    expect(progress.complete).toBe(true);
    expect(progress.next).toBeNull();
  });

  it("ignores reads of articles that are not in the list", () => {
    const progress = computeListProgress(list, { "other/post": true });
    expect(progress.readCount).toBe(0);
  });

  it("is never complete for a list with no articles", () => {
    const progress = computeListProgress({ ...list, items: [] }, {});
    expect(progress.total).toBe(0);
    expect(progress.complete).toBe(false);
    expect(progress.next).toBeNull();
  });
});
