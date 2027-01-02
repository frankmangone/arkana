import { describe, expect, it } from "vitest";
import { contours } from "./contours";

/** Every point a path goes through. */
const points = (d: string) =>
  [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => ({
    x: Number(x),
    y: Number(y),
  }));
const furthestRight = (d: string) => Math.max(...points(d).map((p) => p.x));

const OPTIONS = { spread: 100, cell: 10, levels: [0.5] };

describe("contours", () => {
  it("draws nothing for no concepts", () => {
    expect(contours([], OPTIONS)).toEqual([]);
  });

  it("rings a lone concept at the level's height", () => {
    const [[line]] = contours([[{ x: 0, y: 0 }]], OPTIONS);
    // exp(-r² / 2·100²) = 0.5
    const radius = 100 * Math.sqrt(2 * Math.log(2));
    const found = points(line);
    expect(found.length).toBeGreaterThan(20);
    for (const p of found) {
      expect(Math.abs(Math.hypot(p.x, p.y) - radius)).toBeLessThan(2);
    }
  });

  it("is pushed out of shape by a neighbouring topic", () => {
    const alone = contours([[{ x: 0, y: 0 }]], OPTIONS)[0][0];
    const [[left], [right]] = contours(
      [[{ x: 0, y: 0 }], [{ x: 250, y: 0 }]],
      OPTIONS
    );
    expect(furthestRight(left)).toBeLessThan(furthestRight(alone) - 5);
    // The two never cross.
    expect(furthestRight(left)).toBeLessThan(
      Math.min(...points(right).map((p) => p.x))
    );
  });
});
