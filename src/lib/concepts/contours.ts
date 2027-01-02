// Contour lines for the map: each topic is high ground where its concepts sit,
// and is worn down by the topics around it.
import type { Point } from "./layout";

interface Options {
  /** How far a concept raises the ground around it. */
  spread: number;
  /** The side of a grid square: smaller is smoother and slower. */
  cell: number;
  /** Heights to draw a line at; a lone concept peaks at 1. */
  levels: number[];
}

/**
 * One path per level for each group of points. A group's height at a spot is its
 * own less everyone else's, so two groups' lines bend apart and never cross.
 */
export function contours(
  groups: Point[][],
  { spread, cell, levels }: Options
): string[][] {
  const all = groups.flat();
  if (all.length === 0) return [];
  const margin = spread * 3;
  const left = Math.min(...all.map((p) => p.x)) - margin;
  const top = Math.min(...all.map((p) => p.y)) - margin;
  const columns = Math.ceil(
    (Math.max(...all.map((p) => p.x)) + margin - left) / cell
  );
  const rows = Math.ceil(
    (Math.max(...all.map((p) => p.y)) + margin - top) / cell
  );

  const raised = groups.map((members) => {
    const field = new Float64Array((columns + 1) * (rows + 1));
    for (const p of members) {
      for (let j = 0; j <= rows; j++) {
        const dy = top + j * cell - p.y;
        for (let i = 0; i <= columns; i++) {
          const dx = left + i * cell - p.x;
          field[j * (columns + 1) + i] += Math.exp(
            -(dx * dx + dy * dy) / (2 * spread * spread)
          );
        }
      }
    }
    return field;
  });
  const total = raised[0].map((_, at) =>
    raised.reduce((sum, field) => sum + field[at], 0)
  );

  return raised.map((field) => {
    const height = field.map((own, at) => own - (total[at] - own));
    return levels.map((level) =>
      trace(height, level, { left, top, cell, columns, rows })
    );
  });
}

// Marching squares: each grid square the level passes through gets a short
// stroke, and neighbouring strokes meet at the shared edge.
function trace(
  height: Float64Array,
  level: number,
  grid: {
    left: number;
    top: number;
    cell: number;
    columns: number;
    rows: number;
  }
): string {
  const { left, top, cell, columns, rows } = grid;
  let d = "";
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < columns; i++) {
      const at = j * (columns + 1) + i;
      const x = left + i * cell;
      const y = top + j * cell;
      // Clockwise from the top left.
      const corners = [
        { x, y, h: height[at] },
        { x: x + cell, y, h: height[at + 1] },
        { x: x + cell, y: y + cell, h: height[at + columns + 2] },
        { x, y: y + cell, h: height[at + columns + 1] },
      ];
      const crossings: string[] = [];
      corners.forEach((a, side) => {
        const b = corners[(side + 1) % 4];
        if (a.h > level === b.h > level) return;
        const t = (level - a.h) / (b.h - a.h);
        crossings.push(
          `${(a.x + (b.x - a.x) * t).toFixed(1)} ${(a.y + (b.y - a.y) * t).toFixed(1)}`
        );
      });
      for (let k = 0; k + 1 < crossings.length; k += 2) {
        d += `M${crossings[k]}L${crossings[k + 1]}`;
      }
    }
  }
  return d;
}
