// How the path view draws its arrows and names.
import type { Point } from "@/lib/concepts/layout";

const LINE_LENGTH = 16;

/** How far under a concept's centre its name ends, before scaling. */
export const nameDepth = (lines: number) => 38 + (lines - 1) * 16;

/** A name broken at spaces, so that it fits between two columns. */
export function wrapName(name: string): string[] {
  return name.split(" ").reduce<string[]>((lines, word) => {
    const last = lines.at(-1);
    if (last && last.length + word.length < LINE_LENGTH) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else {
      lines.push(word);
    }
    return lines;
  }, []);
}

// How far each side of a skipped column an arrow stays level, clear of names.
const ACROSS_LEVEL = { before: 70, after: 70 };
// Running downwards, names hang further below a column than above it.
const DOWN_LEVEL = { before: 20, after: 60 };

/** Straight from one concept to the next, level where it passes a column. */
export function pathLine(
  from: Point,
  via: Point[],
  to: Point,
  vertical: boolean
) {
  const { before, after } = vertical ? DOWN_LEVEL : ACROSS_LEVEL;
  const points = [
    from,
    ...via.flatMap(({ x, y }) =>
      vertical
        ? [
            { x, y: y - before },
            { x, y: y + after },
          ]
        : [
            { x: x - before, y },
            { x: x + after, y },
          ]
    ),
    to,
  ];
  // The arrowhead sits halfway along the last stretch.
  const last = points.at(-2)!;
  return {
    d: points.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(""),
    head: {
      x: (last.x + to.x) / 2,
      y: (last.y + to.y) / 2,
      angle: (Math.atan2(to.y - last.y, to.x - last.x) * 180) / Math.PI,
    },
  };
}
