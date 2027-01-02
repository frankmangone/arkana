import type { Point } from "./layout";

// How far from the middle of its topic a name will look for room.
const ACROSS = 200;
const ALONG = 320;

/**
 * Where to write a topic's name: as near the middle of its cluster as it can be
 * without covering a concept or another name, in whichever direction that is.
 * `width` is the name's, and `scale` is how much the map enlarges its text.
 */
export function labelSpot(
  cluster: Point[],
  concepts: Point[],
  names: Point[],
  width: number,
  scale: number
): Point {
  const mean = (values: number[]) =>
    values.reduce((sum, value) => sum + value, 0) / values.length;
  const middle = {
    x: mean(cluster.map((p) => p.x)),
    y: mean(cluster.map((p) => p.y)),
  };
  const taken = ({ x, y }: Point) =>
    concepts.some(
      (p) =>
        Math.abs(p.x - x) < (width / 2 + 60) * scale &&
        p.y + 40 * scale > y - 22 * scale &&
        p.y - 26 * scale < y + 6 * scale
    ) ||
    names.some(
      (p) => Math.abs(p.x - x) < 160 * scale && Math.abs(p.y - y) < 24 * scale
    );

  let best: Point | null = null;
  let cost = Infinity;
  for (let dx = -ACROSS; dx <= ACROSS; dx += 25) {
    for (let dy = -ALONG; dy <= ALONG; dy += 8) {
      // Sideways costs more, as a name reads best over or under its own.
      const here = Math.hypot(dx * 1.5, dy);
      const spot = { x: middle.x + dx, y: middle.y + dy };
      if (here < cost && !taken(spot)) {
        best = spot;
        cost = here;
      }
    }
  }
  // Nowhere free nearby: over the top of everything.
  return (
    best ?? {
      x: middle.x,
      y: Math.min(...concepts.map((p) => p.y)) - 44 * scale,
    }
  );
}
