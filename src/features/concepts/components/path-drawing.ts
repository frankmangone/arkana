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

/** A straight stroke from one concept to another, arrowhead halfway. */
export function pathLine(from: Point, to: Point) {
  return {
    d: `M${from.x} ${from.y}L${to.x} ${to.y}`,
    head: {
      x: (from.x + to.x) / 2,
      y: (from.y + to.y) / 2,
      angle: (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI,
    },
  };
}
