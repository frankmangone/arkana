// The way to a goal, drawn in columns: a concept sits as many columns before the
// goal as the longest chain of requirements between them.
import { routeTo } from "./graph";
import type { Point } from "./layout";
import type { Concept } from "./types";

export interface PathLink {
  from: string;
  to: string;
  /** Free spots in the columns the arrow skips, so it passes between names. */
  via: Point[];
}

export interface PathLayout {
  /** Column by column from the start: every concept follows what it needs. */
  order: string[];
  points: Record<string, Point>;
  links: PathLink[];
}

interface Spacing {
  /** Between columns. */
  layer: number;
  /** Room a concept takes within its column. */
  node: number;
  /** Room a passing arrow takes. */
  gap: number;
  /** Where in its room a concept sits: a name hangs below its diamond. */
  anchor: number;
}

const ACROSS: Spacing = { layer: 190, node: 112, gap: 44, anchor: 0.3 };
const DOWN: Spacing = { layer: 140, node: 170, gap: 44, anchor: 0.5 };
const SWEEPS = 4;

// Each column is sorted by where its neighbours in the column just passed sit,
// forwards and back again, which undoes most crossings.
function untangle(columns: string[][], before: [string, string][]) {
  const offset = (column: string[], id: string) =>
    column.indexOf(id) - (column.length - 1) / 2;
  const sort = (index: number, other: number) => {
    const neighbours = columns[other];
    const weight = new Map(
      columns[index].map((id) => {
        const near = before
          .filter(([from, to]) =>
            other < index
              ? to === id && neighbours.includes(from)
              : from === id && neighbours.includes(to)
          )
          .map(([from, to]) => offset(neighbours, other < index ? from : to));
        const mean = near.reduce((sum, at) => sum + at, 0) / near.length;
        return [id, near.length ? mean : offset(columns[index], id)];
      })
    );
    columns[index].sort((a, b) => weight.get(a)! - weight.get(b)!);
  };

  for (let sweep = 0; sweep < SWEEPS; sweep++) {
    for (let i = 1; i < columns.length; i++) sort(i, i - 1);
    for (let i = columns.length - 2; i >= 0; i--) sort(i, i + 1);
  }
}

/** Top to bottom when `vertical`, otherwise left to right. */
export function pathLayout(
  concepts: Concept[],
  goal: string,
  vertical = false
): PathLayout {
  const bySlug = new Map(concepts.map((concept) => [concept.slug, concept]));
  // Learned concepts stay on the path, so nothing counts as learned here.
  const members = routeTo(concepts, goal, new Set());
  if (!members.length) return { order: [], points: {}, links: [] };
  const needs = (slug: string) =>
    bySlug.get(slug)!.requires.filter((other) => members.includes(other));

  // `members` lists requirements first, so this walks back from the goal.
  const distance = new Map(members.map((slug) => [slug, 0]));
  for (const slug of [...members].reverse()) {
    for (const other of needs(slug)) {
      distance.set(
        other,
        Math.max(distance.get(other)!, distance.get(slug)! + 1)
      );
    }
  }
  const last = Math.max(...distance.values());
  const columnOf = (slug: string) => last - distance.get(slug)!;

  const earlier = new Map<string, Set<string>>();
  for (const slug of members) {
    earlier.set(
      slug,
      new Set(
        needs(slug).flatMap((other) => [other, ...(earlier.get(other) ?? [])])
      )
    );
  }

  const columns: string[][] = Array.from({ length: last + 1 }, () => []);
  members.forEach((slug) => columns[columnOf(slug)].push(slug));

  // A skipped column gets a stand-in, which the arrow then passes through.
  const steps: [string, string][] = [];
  const chains: { from: string; to: string; stops: string[] }[] = [];
  for (const to of members) {
    for (const from of needs(to)) {
      // Already implied by a longer way round.
      if (needs(to).some((other) => earlier.get(other)!.has(from))) continue;
      const stops: string[] = [];
      for (let i = columnOf(from) + 1; i < columnOf(to); i++) {
        const stop = `${from}>${to}@${i}`;
        columns[i].push(stop);
        stops.push(stop);
      }
      const chain = [from, ...stops, to];
      chain.slice(1).forEach((next, i) => steps.push([chain[i], next]));
      chains.push({ from, to, stops });
    }
  }
  untangle(columns, steps);

  const spacing = vertical ? DOWN : ACROSS;
  const spots: Record<string, Point> = {};
  columns.forEach((column, index) => {
    const size = (id: string) =>
      bySlug.has(id) ? spacing.node : spacing.gap;
    let along = -column.reduce((sum, id) => sum + size(id), 0) / 2;
    for (const id of column) {
      const anchor = bySlug.has(id) ? spacing.anchor : 0.5;
      const side = along + size(id) * anchor;
      along += size(id);
      const forward = index * spacing.layer;
      spots[id] = vertical ? { x: side, y: forward } : { x: forward, y: side };
    }
  });

  const order = columns.flat().filter((id) => bySlug.has(id));
  return {
    order,
    points: Object.fromEntries(order.map((slug) => [slug, spots[slug]])),
    links: chains.map(({ from, to, stops }) => ({
      from,
      to,
      via: stops.map((stop) => spots[stop]),
    })),
  };
}
