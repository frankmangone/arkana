import { describe, expect, it } from "vitest";
import {
  destinations,
  learnedSet,
  neighbourhood,
  readyToLearn,
  routeTo,
  visibleSet,
} from "./graph";
import type { Concept } from "./types";

function concept(slug: string, extra: Partial<Concept> = {}): Concept {
  return {
    slug,
    area: "cryptography",
    requires: [],
    kindOf: null,
    taughtBy: [],
    title: slug,
    summary: "",
    aliases: [],
    body: "",
    ...extra,
  };
}

// base -> left, right -> top -> far -> farther, and an example of "left".
const CONCEPTS = [
  concept("base", { taughtBy: ["s/base", "s/other"] }),
  concept("left", { requires: ["base"] }),
  concept("right", { requires: ["base"] }),
  concept("top", { requires: ["left", "right"] }),
  concept("far", { requires: ["top"] }),
  concept("farther", { requires: ["far"] }),
  concept("example", { kindOf: "left", requires: ["far"] }),
];
const NOTHING = {
  learned: new Set<string>(),
  pins: [],
  revealed: [],
  hidden: [],
  goal: null,
  selected: null,
  showAll: false,
};

describe("concept progress and routes", () => {
  it("a concept is learned when any teaching article is read", () => {
    expect([...learnedSet(CONCEPTS, ["s/other"])]).toEqual(["base"]);
    expect([...learnedSet(CONCEPTS, ["s/unrelated"])]).toEqual([]);
  });

  it("offers what has every requirement learned", () => {
    expect(readyToLearn(CONCEPTS, new Set())).toEqual(["base"]);
    expect(readyToLearn(CONCEPTS, new Set(["base"]))).toEqual([
      "left",
      "right",
    ]);
  });

  it("a route lists shared prerequisites once and in order", () => {
    expect(routeTo(CONCEPTS, "top", new Set())).toEqual([
      "base",
      "left",
      "right",
      "top",
    ]);
    expect(routeTo(CONCEPTS, "top", new Set(["base", "left"]))).toEqual([
      "right",
      "top",
    ]);
  });

  it("a learned goal has an empty route", () => {
    expect(routeTo(CONCEPTS, "top", new Set(["top"]))).toEqual([]);
  });

  it("routeTo an unknown goal is []", () => {
    expect(routeTo(CONCEPTS, "gone", new Set())).toEqual([]);
  });

  it("offers as destinations the far ends of the graph, longest way first", () => {
    const concepts = [
      concept("base"),
      concept("near", { requires: ["base"] }),
      concept("middle", { requires: ["base"] }),
      concept("deep", { requires: ["middle"] }),
      concept("alone"),
    ];
    // "middle" leads on, and "alone" has no way to show.
    expect(destinations(concepts, 5)).toEqual(["deep", "near"]);
    expect(destinations(concepts, 1)).toEqual(["deep"]);
  });

  it("knows what sits around a concept", () => {
    expect([...neighbourhood(CONCEPTS, "left")].sort()).toEqual([
      "base",
      "example",
      "left",
      "top",
    ]);
  });

  it("the default view hides what is far away", () => {
    expect([...visibleSet(CONCEPTS, NOTHING)]).toEqual(["base"]);
    const withGoal = visibleSet(CONCEPTS, { ...NOTHING, goal: "top" });
    expect([...withGoal].sort()).toEqual(["base", "left", "right", "top"]);
    const pinned = visibleSet(CONCEPTS, { ...NOTHING, pins: ["farther", "x"] });
    expect([...pinned].sort()).toEqual(["base", "farther"]);
    expect(visibleSet(CONCEPTS, { ...NOTHING, showAll: true }).size).toBe(7);
  });

  it("keeps what was explored and leaves out what was hidden", () => {
    const explored = { ...NOTHING, revealed: ["far", "x"], hidden: ["base"] };
    expect([...visibleSet(CONCEPTS, explored)]).toEqual(["far"]);
    // The concept being looked at is never hidden.
    const looking = visibleSet(CONCEPTS, { ...explored, selected: "base" });
    expect(looking.has("base")).toBe(true);
    const all = visibleSet(CONCEPTS, { ...explored, showAll: true });
    expect(all.size).toBe(7);
  });
});
