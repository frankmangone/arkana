import { describe, expect, it } from "vitest";
import { labelSpot } from "./label-spot";

const spot = (cluster: { x: number; y: number }[], others = cluster) =>
  labelSpot(cluster, others, [], 130, 1);

describe("labelSpot", () => {
  it("sits right at the heart of a cluster that has room there", () => {
    const ring = [
      { x: -200, y: 0 },
      { x: 200, y: 0 },
      { x: 0, y: -150 },
      { x: 0, y: 150 },
    ];
    expect(spot(ring)).toEqual({ x: 0, y: 0 });
  });

  it("goes below when that is nearer than climbing over what is above", () => {
    const cluster = [{ x: 0, y: 0 }];
    // A tall stack of concepts over the cluster.
    const stack = [-60, -120, -180, -240].map((y) => ({ x: 0, y }));
    const found = spot(cluster, [...cluster, ...stack]);
    expect(found.y).toBeGreaterThan(0);
    expect(found.y).toBeLessThan(80);
  });

  it("keeps clear of another topic's name", () => {
    const cluster = [
      { x: -200, y: 0 },
      { x: 200, y: 0 },
    ];
    const found = labelSpot(cluster, cluster, [{ x: 0, y: 0 }], 130, 1);
    expect(Math.abs(found.y) >= 24 || Math.abs(found.x) >= 160).toBe(true);
  });
});
