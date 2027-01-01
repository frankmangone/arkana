// Concepts are pulled from the API into src/data/concepts.json at build time
// (scripts/pull-concepts.js). Read with fs, so that a checkout without the file
// still builds.
import { readFileSync } from "node:fs";
import path from "node:path";
import type { Area, Concept } from "./types";

const DATA_FILE = path.join(process.cwd(), "src", "data", "concepts.json");

interface PulledConcept {
  slug: string;
  area: Area;
  requires: string[];
  kindOf: string | null;
  taughtBy: string[];
  translations: {
    en?: { title: string; summary: string; aliases: string[]; body: string };
  };
}

function readPulled(file: string): PulledConcept[] {
  try {
    return JSON.parse(readFileSync(file, "utf8")).concepts;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

export function getConcepts(file: string = DATA_FILE): Concept[] {
  const pulled = readPulled(file).flatMap(({ translations, ...concept }) =>
    translations.en ? [{ ...concept, ...translations.en }] : []
  );
  const known = new Set(pulled.map((concept) => concept.slug));

  return pulled.map((concept) => ({
    ...concept,
    requires: concept.requires.filter((slug) => known.has(slug)),
    kindOf: concept.kindOf && known.has(concept.kindOf) ? concept.kindOf : null,
  }));
}

export function conceptsTaughtBy(
  postPath: string,
  file: string = DATA_FILE
): { slug: string; title: string }[] {
  return getConcepts(file)
    .filter((concept) => concept.taughtBy.includes(postPath))
    .map(({ slug, title }) => ({ slug, title }));
}
