import { describe, expect, it } from "vitest";
import { initialLayout, stepLayout } from "./layout";
import type { Concept } from "./types";

function concept(slug: string, requires: string[] = []): Concept {
  return {
    slug,
    area: "mathematics",
    requires,
    kindOf: null,
    taughtBy: [],
    title: slug,
    summary: "",
    aliases: [],
    body: "",
  };
}

const CONCEPTS = [concept("a"), concept("b", ["a"]), concept("c", ["b"])];
const at = (x: number, y: number) => ({ x, y, vx: 0, vy: 0 });

describe("concept layout", () => {
  it("fixed nodes never move while others do", () => {
    const points = { a: at(0, 0), b: at(10, 10), c: at(20, 0) };
    for (let i = 0; i < 50; i++) {
      stepLayout({
        concepts: CONCEPTS,
        points,
        visible: new Set(["a", "b", "c"]),
        fixed: new Set(["a"]),
        heat: 0.6,
      });
    }
    expect(points.a).toEqual(at(0, 0));
    expect(points.b.x).not.toBe(10);
  });

  it("leaves hidden nodes where they are", () => {
    const points = { a: at(0, 0), b: at(10, 10), c: at(20, 0) };
    stepLayout({
      concepts: CONCEPTS,
      points,
      visible: new Set(["a", "b"]),
      fixed: new Set(),
      heat: 0.6,
    });
    expect(points.c).toEqual(at(20, 0));
  });

  it("two nodes at the same point separate without NaN", () => {
    const points = { a: at(5, 5), b: at(5, 5), c: at(5, 5) };
    for (let i = 0; i < 20; i++) {
      stepLayout({
        concepts: CONCEPTS,
        points,
        visible: new Set(["a", "b", "c"]),
        fixed: new Set(),
        heat: 0.6,
      });
    }
    for (const point of Object.values(points)) {
      expect(Number.isFinite(point.x) && Number.isFinite(point.y)).toBe(true);
    }
    expect(points.a.x).not.toBe(points.b.x);
  });

  it("leaves room for names, however crowded an area is", () => {
    const names = Array.from({ length: 12 }, (_, i) => `n${i}`);
    const crowd = names.map((slug, i) => ({
      ...concept(slug, i ? ["n0"] : []),
      title: "A fairly long concept name",
    }));
    const points = Object.fromEntries(
      Object.entries(initialLayout(crowd)).map(([slug, p]) => [
        slug,
        at(p.x, p.y),
      ])
    );
    for (let i = 0, heat = 0.6; i < 250; i++, heat *= 0.985) {
      stepLayout({
        concepts: crowd,
        points,
        visible: new Set(names),
        fixed: new Set(),
        heat,
      });
    }
    // A name like this is about 170 wide, and sits 30 below its diamond.
    const clashes = names.flatMap((a, i) =>
      names
        .slice(i + 1)
        .filter(
          (b) =>
            Math.abs(points[a].x - points[b].x) < 170 &&
            Math.abs(points[a].y - points[b].y) < 40
        )
        .map((b) => `${a}+${b}`)
    );
    expect(clashes).toEqual([]);
  });

  it("the initial layout is the same every time", () => {
    const first = initialLayout(CONCEPTS);
    expect(initialLayout(CONCEPTS)).toEqual(first);
    expect(Object.keys(first)).toEqual(["a", "b", "c"]);
    expect(Number.isFinite(first.c.x)).toBe(true);
  });
});
