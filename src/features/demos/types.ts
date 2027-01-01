/**
 * The contract between an exercise (in arkana-content/demos) and the renderer.
 * All text takes $math$ and **bold**.
 */

/** Who a card belongs to. Decides its colour. */
export type Tone = "job" | "prover" | "verifier" | "secret" | "good" | "bad";

export interface Step {
  tone: Tone;
  label: string;
  /** One entry per line. `[[name]]` places a number input. */
  body: string[];
  privateNote?: { label: string; text: string };
  /** Consecutive steps of one group share a card: only the latest shows. */
  group?: string;
}

export interface Note {
  text: string;
  /** Adds a check or a cross after the text. */
  ok?: boolean;
}

export type Values = Record<string, number>;

export interface Answer {
  action: string;
  /** NaN for an input left empty. */
  values: Values;
}

/** A step that waits for the player. */
export interface Question extends Step {
  /** Accessible label of each `[[name]]` input. */
  fields?: Record<string, string>;
  /** A `quiet` action is an outline button, for side requests like a hint. */
  actions: { id: string; label: string; quiet?: boolean }[];
  /** The actions are options to pick from, so none is emphasised. */
  choices?: boolean;
  /** Buttons that fill in inputs without submitting. */
  helpers?: { label: string; fill: () => Values }[];
  /** Live feedback on what is typed. */
  preview?: (values: Values) => Note;
  /** A message rejects the answer. */
  check?: (answer: Answer) => string | null;
  /** Replaces the form once answered. Without it, only the buttons go. */
  summary?: (answer: Answer) => Note;
}

export interface ArticleLink {
  lead: string;
  label: string;
  href: string;
}

export type Script = Generator<Step | Question, void, Answer>;

export interface Exercise {
  title: string;
  story: string[];
  article: ArticleLink;
  related?: ArticleLink[];
  replayLabel: string;
  /** Must be deterministic for a given `random`: it is re-run after every answer. */
  play: (random: () => number) => Script;
}
