// Where concepts sit: a small force layout. Concepts push each other apart,
// links pull them together, and each drifts towards its area.
import type { Area, Concept } from "./types";

export interface Point {
  x: number;
  y: number;
}

type Body = Point & { vx: number; vy: number };

export const AREAS: Record<Area, { label: string; hue: string; centre: Point }> =
  {
    mathematics: {
      label: "Mathematics",
      hue: "#4f8cff",
      centre: { x: -330, y: 0 },
    },
    cryptography: {
      label: "Cryptography",
      hue: "#f08a70",
      centre: { x: 0, y: 340 },
    },
    "zero-knowledge": {
      label: "Zero knowledge",
      hue: "#e06bc4",
      centre: { x: 250, y: -220 },
    },
    blockchain: {
      label: "Blockchain",
      hue: "#3fc7b4",
      centre: { x: -260, y: 680 },
    },
    computing: {
      label: "Computing",
      hue: "#d9b44a",
      centre: { x: 360, y: 660 },
    },
  };

interface Link {
  a: string;
  b: string;
}

function linksOf(concepts: Concept[]): Link[] {
  return concepts.flatMap((concept) => [
    ...concept.requires.map((required) => ({ a: required, b: concept.slug })),
    ...(concept.kindOf ? [{ a: concept.slug, b: concept.kindOf }] : []),
  ]);
}

// Each pair of nodes pushes apart, harder once they are close enough to overlap.
// Rows are squeezed (ySquash) because labels are wider than they are tall.
function repel(
  ids: string[],
  points: Record<string, Point>,
  force: Record<string, Point>,
  rule: { charge: number; reach: number; push: number; ySquash: number }
) {
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = points[ids[i]];
      const b = points[ids[j]];
      const dx = a.x - b.x || 0.1;
      const dy = (a.y - b.y) * rule.ySquash;
      const distance = Math.hypot(dx, dy) || 1;
      const strength =
        rule.charge / (distance * distance) +
        (distance < rule.reach ? (rule.reach - distance) * rule.push : 0);
      const x = (dx / distance) * strength;
      const y = (dy / distance) * strength;
      force[ids[i]].x += x;
      force[ids[i]].y += y;
      force[ids[j]].x -= x;
      force[ids[j]].y -= y;
    }
  }
}

// Links behave like springs with a rest length.
function pull(
  links: Link[],
  points: Record<string, Point>,
  force: Record<string, Point>,
  rule: { length: number; stiffness: number }
) {
  for (const { a, b } of links) {
    if (!force[a] || !force[b]) continue;
    const dx = points[b].x - points[a].x;
    const dy = points[b].y - points[a].y;
    const distance = Math.hypot(dx, dy) || 1;
    const strength = (distance - rule.length) * rule.stiffness;
    force[a].x += (dx / distance) * strength;
    force[a].y += (dy / distance) * strength;
    force[b].x -= (dx / distance) * strength;
    force[b].y -= (dy / distance) * strength;
  }
}

// Forces treat concepts as points, but each carries a name. Overlapping names are
// eased apart along whichever axis needs the shorter move.
function separate(
  concepts: Concept[],
  points: Record<string, Point>,
  fixed: Set<string>
) {
  const width = (title: string) => title.length * 7 + 30;
  for (let i = 0; i < concepts.length; i++) {
    for (let j = i + 1; j < concepts.length; j++) {
      const a = points[concepts[i].slug];
      const b = points[concepts[j].slug];
      const dx = a.x - b.x || 0.1;
      const dy = a.y - b.y || 0.1;
      const overX =
        (width(concepts[i].title) + width(concepts[j].title)) / 2 - Math.abs(dx);
      const overY = NAME_HEIGHT - Math.abs(dy);
      if (overX <= 0 || overY <= 0) continue;
      const move =
        overY < overX
          ? { x: 0, y: Math.sign(dy) * overY }
          : { x: Math.sign(dx) * overX, y: 0 };
      const aHeld = fixed.has(concepts[i].slug);
      const bHeld = fixed.has(concepts[j].slug);
      // A held concept stays put and the other takes the whole move.
      const aShare = aHeld ? 0 : bHeld ? 1 : 0.5;
      const bShare = bHeld ? 0 : aHeld ? 1 : 0.5;
      a.x += move.x * aShare * 0.5;
      a.y += move.y * aShare * 0.5;
      b.x -= move.x * bShare * 0.5;
      b.y -= move.y * bShare * 0.5;
    }
  }
}

const noForce = (ids: string[]): Record<string, Point> =>
  Object.fromEntries(ids.map((id) => [id, { x: 0, y: 0 }]));
const clamp = (value: number, limit: number) =>
  Math.max(-limit, Math.min(limit, value));

const SEED_ANGLE = 2.4;
const SEED_SPACING = 55;
const SETTLE_STEPS = 450;
const NAME_HEIGHT = 58;

/** A settled starting position for every concept. Same input, same result. */
export function initialLayout(concepts: Concept[]): Record<string, Point> {
  const points: Record<string, Point> = {};
  const placed: Partial<Record<Area, number>> = {};
  for (const { slug, area } of concepts) {
    const n = (placed[area] = (placed[area] ?? 0) + 1);
    const { centre } = AREAS[area];
    points[slug] = {
      x: centre.x + Math.cos(n * SEED_ANGLE) * SEED_SPACING * Math.sqrt(n),
      y: centre.y + Math.sin(n * SEED_ANGLE) * SEED_SPACING * Math.sqrt(n),
    };
  }

  const ids = concepts.map((concept) => concept.slug);
  const links = linksOf(concepts);
  for (let step = 0; step < SETTLE_STEPS; step++) {
    const cooling = 1 - step / SETTLE_STEPS;
    const force = noForce(ids);
    repel(ids, points, force, {
      charge: 9000,
      reach: 140,
      push: 0.12,
      ySquash: 1.5,
    });
    pull(links, points, force, { length: 160, stiffness: 0.018 });
    for (const { slug, area } of concepts) {
      const { centre } = AREAS[area];
      const point = points[slug];
      force[slug].x += (centre.x - point.x) * 0.012;
      force[slug].y += (centre.y - point.y) * 0.018;
      point.x += clamp(force[slug].x, 9) * cooling;
      point.y += clamp(force[slug].y, 9) * cooling;
    }
    separate(concepts, points, new Set());
  }

  return points;
}

const DAMPING = 0.82;
const MAX_SPEED = 12;

/** One frame of the live layout. Moves visible, unfixed points in place. */
export function stepLayout({
  concepts,
  points,
  visible,
  fixed,
  heat,
}: {
  concepts: Concept[];
  points: Record<string, Body>;
  visible: Set<string>;
  fixed: Set<string>;
  heat: number;
}): void {
  const shown = concepts.filter((concept) => visible.has(concept.slug));
  const ids = shown.map((concept) => concept.slug);
  const force = noForce(ids);
  repel(ids, points, force, {
    charge: 5000,
    reach: 130,
    push: 0.09,
    ySquash: 1.4,
  });
  pull(linksOf(concepts), points, force, { length: 150, stiffness: 0.012 });

  for (const { slug, area } of shown) {
    const point = points[slug];
    if (fixed.has(slug)) {
      point.vx = 0;
      point.vy = 0;
      continue;
    }
    const { centre } = AREAS[area];
    point.vx =
      (point.vx + (force[slug].x + (centre.x - point.x) * 0.006) * heat) *
      DAMPING;
    point.vy =
      (point.vy + (force[slug].y + (centre.y - point.y) * 0.009) * heat) *
      DAMPING;
    point.x += clamp(point.vx, MAX_SPEED);
    point.y += clamp(point.vy, MAX_SPEED);
  }
  separate(shown, points, fixed);
}
