// What a reader knows, and what that puts within reach. Pure functions over the
// concept list; `requires` is the only link that orders anything.
import type { Concept } from "./types";

export function learnedSet(
  concepts: Concept[],
  readPaths: string[]
): Set<string> {
  const read = new Set(readPaths);
  return new Set(
    concepts
      .filter((concept) => concept.taughtBy.some((path) => read.has(path)))
      .map((concept) => concept.slug)
  );
}

export function readyToLearn(
  concepts: Concept[],
  learned: Set<string>
): string[] {
  return concepts
    .filter(
      (concept) =>
        !learned.has(concept.slug) &&
        concept.requires.every((slug) => learned.has(slug))
    )
    .map((concept) => concept.slug);
}

export function routeTo(
  concepts: Concept[],
  goal: string,
  learned: Set<string>
): string[] {
  const bySlug = new Map(concepts.map((concept) => [concept.slug, concept]));
  const seen = new Set<string>();
  const route: string[] = [];

  const walk = (slug: string) => {
    const concept = bySlug.get(slug);
    if (!concept || seen.has(slug) || learned.has(slug)) return;
    seen.add(slug);
    concept.requires.forEach(walk);
    route.push(slug);
  };
  walk(goal);

  return route;
}

/** Where one can head: what nothing builds on, the longest way first. */
export function destinations(concepts: Concept[], count: number): string[] {
  const needed = new Set(concepts.flatMap((concept) => concept.requires));
  return concepts
    .filter((concept) => !needed.has(concept.slug) && concept.requires.length)
    .map(({ slug }) => ({
      slug,
      steps: routeTo(concepts, slug, new Set()).length,
    }))
    .sort((a, b) => b.steps - a.steps)
    .slice(0, count)
    .map(({ slug }) => slug);
}

export function neighbourhood(concepts: Concept[], slug: string): Set<string> {
  const around = new Set<string>();
  const concept = concepts.find((candidate) => candidate.slug === slug);
  if (!concept) return around;

  around.add(slug);
  concept.requires.forEach((required) => around.add(required));
  if (concept.kindOf) around.add(concept.kindOf);
  for (const other of concepts) {
    if (other.requires.includes(slug) || other.kindOf === slug) {
      around.add(other.slug);
    }
  }

  return around;
}

export function visibleSet(
  concepts: Concept[],
  state: {
    learned: Set<string>;
    pins: string[];
    /** What the reader has explored so far: it stays on the map. */
    revealed: string[];
    /** What the reader took off the map. */
    hidden: string[];
    goal: string | null;
    selected: string | null;
    showAll: boolean;
  }
): Set<string> {
  const known = new Map(concepts.map((concept) => [concept.slug, concept]));
  if (state.showAll) return new Set(known.keys());

  const wanted = [
    ...state.learned,
    ...readyToLearn(concepts, state.learned),
    ...state.pins,
    ...state.revealed,
  ];
  if (state.goal) {
    for (const slug of [
      ...routeTo(concepts, state.goal, state.learned),
      state.goal,
    ]) {
      wanted.push(slug, ...(known.get(slug)?.requires ?? []));
    }
  }
  const hidden = new Set(state.hidden);
  const around = state.selected
    ? neighbourhood(concepts, state.selected)
    : new Set<string>();

  // Looking at a concept shows what surrounds it, hidden or not.
  return new Set(
    [...wanted.filter((slug) => !hidden.has(slug)), ...around].filter((slug) =>
      known.has(slug)
    )
  );
}
