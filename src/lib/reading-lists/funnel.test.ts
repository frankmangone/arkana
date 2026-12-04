import { describe, it, expect } from "vitest";
import { listFunnelEvents } from "./funnel";

const paths = ["s/a", "s/b", "s/c"];

function events(path: string, read: string[]) {
  return listFunnelEvents({ paths, path, readBefore: new Set(read) });
}

describe("listFunnelEvents", () => {
  it("starts the list with its first read article", () => {
    expect(events("s/b", [])).toEqual(["list_started"]);
  });

  it("is quiet for the articles in between", () => {
    expect(events("s/b", ["s/a"])).toEqual([]);
  });

  it("completes the list with its last unread article, in any order", () => {
    expect(events("s/a", ["s/b", "s/c"])).toEqual(["list_completed"]);
  });

  it("ignores reads from outside the list when counting", () => {
    expect(events("s/a", ["elsewhere/x"])).toEqual(["list_started"]);
  });

  it("starts and completes a list of one article at once", () => {
    expect(
      listFunnelEvents({ paths: ["s/a"], path: "s/a", readBefore: new Set() })
    ).toEqual(["list_started", "list_completed"]);
  });

  it("says nothing for an article already read or outside the list", () => {
    expect(events("s/a", ["s/a"])).toEqual([]);
    expect(events("elsewhere/x", [])).toEqual([]);
  });
});
