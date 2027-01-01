import { describe, expect, it } from "vitest";
import { pathLayout } from "./path-layout";
import type { Concept } from "./types";

function concept(slug: string, requires: string[] = []): Concept {
  return {
    slug,
    area: "cryptography",
    requires,
    kindOf: null,
    taughtBy: [],
    title: slug,
    summary: "",
    aliases: [],
    body: "",
  };
}

// "base" reaches the goal directly through "short", and the long way through
// "mid" and "long".
const FORKED = [
  concept("base"),
  concept("short", ["base"]),
  concept("mid", ["base"]),
  concept("long", ["mid"]),
  concept("goal", ["short", "long"]),
  concept("unrelated", ["base"]),
];
const drawn = (links: { from: string; to: string }[]) =>
  links.map(({ from, to }) => `${from}>${to}`).sort();

describe("the path to a goal", () => {
  it("puts each concept by its longest way to the goal, goal last", () => {
    const { points, order } = pathLayout(FORKED, "goal");
    expect(order[0]).toBe("base");
    expect(order.at(-1)).toBe("goal");
    expect(order).not.toContain("unrelated");
    expect(points.base.x).toBeLessThan(points.mid.x);
    expect(points.mid.x).toBeLessThan(points.long.x);
    expect(points.long.x).toBeLessThan(points.goal.x);
    expect(points.short.x).toBe(points.long.x);
    // Layers sit a fixed distance apart.
    expect(points.mid.x - points.base.x).toBe(points.goal.x - points.long.x);
  });

  it("drops an arrow that a longer way already implies", () => {
    const concepts = [
      concept("a"),
      concept("b", ["a"]),
      concept("c", ["a", "b"]),
    ];
    expect(drawn(pathLayout(concepts, "c").links)).toEqual(["a>b", "b>c"]);
  });

  it("routes an arrow that skips a column around the names there", () => {
    const { points, links } = pathLayout(FORKED, "goal");
    const skipping = links.find(
      (link) => link.from === "base" && link.to === "short"
    )!;
    expect(skipping.via).toHaveLength(1);
    expect(skipping.via[0].x).toBe(points.mid.x);
    expect(Math.abs(skipping.via[0].y - points.mid.y)).toBeGreaterThan(40);
    expect(links.find((link) => link.to === "mid")!.via).toEqual([]);
  });

  it("leaves a passing arrow clear of the name above it", () => {
    for (const from of ["mid", "short"]) {
      const concepts = [
        concept("base"),
        concept(from, ["base"]),
        concept("long", [from]),
        concept("other", ["base"]),
        concept("goal", ["long", "other"]),
      ];
      const { points, links } = pathLayout(concepts, "goal");
      const stop = links.find((link) => link.to === "other")!.via[0];
      const below = stop.y - points[from].y;
      // A name hangs under its concept, so passing below needs more room.
      expect(below > 0 ? below >= 80 : -below >= 40).toBe(true);
    }
  });

  it("orders a column so that arrows do not cross", () => {
    const concepts = [
      concept("a"),
      concept("b"),
      concept("p", ["a"]),
      concept("q", ["b"]),
      concept("r", ["a"]),
      concept("goal", ["p", "q", "r"]),
    ];
    const { points } = pathLayout(concepts, "goal");
    // "p" and "r" both come from "a", so "q" must not sit between them.
    const between = (points.q.y - points.p.y) * (points.q.y - points.r.y) < 0;
    expect(between).toBe(false);
  });

  it("numbers column by column, top to bottom", () => {
    const { points, order } = pathLayout(FORKED, "goal");
    const sorted = [...order].sort(
      (a, b) => points[a].x - points[b].x || points[a].y - points[b].y
    );
    expect(order).toEqual(sorted);
  });

  it("runs top to bottom when asked, in the same order", () => {
    const across = pathLayout(FORKED, "goal");
    const down = pathLayout(FORKED, "goal", true);
    expect(down.order).toEqual(across.order);
    expect(down.points.base.y).toBeLessThan(down.points.goal.y);
    expect(down.points.short.y).toBe(down.points.long.y);
    expect(down.points.short.x).not.toBe(down.points.long.x);
  });

  it("is empty for a goal that does not exist", () => {
    expect(pathLayout(FORKED, "gone")).toEqual({
      order: [],
      points: {},
      links: [],
    });
  });
});
