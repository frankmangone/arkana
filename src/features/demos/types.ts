/**
 * The contract between an exercise (in arkana-content/demos) and the renderer.
 * All text takes $math$ and **bold**.
 */

/** Decides a card's colour: a role, or plain `neutral` (grey) or `primary`. */
export type Tone =
  | "job"
  | "prover"
  | "verifier"
  | "secret"
  | "neutral"
  | "primary"
  | "good"
  | "bad";

export interface Step {
  tone: Tone;
  label: string;
  /** One entry per line. `[[name]]` places a number input. */
  body: string[];
  /** Given values of a problem statement, shown large in a row. */
  facts?: string[];
  /** Observed values of a problem statement; cells are plain text. */
  table?: { columns: string[]; rows: { label: string; cells: string[] }[] };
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

export interface Action {
  id: string;
  label: string;
  /** Plays before the answer is sent: `body` at each point from 0 to 1. */
  animate?: { ms: number; body: (progress: number) => string[] };
  quiet?: boolean;
  /** Marks the button with a light bulb. */
  hint?: boolean;
}

/** A step that waits for the player. */
export interface Question extends Step {
  /** Accessible label of each `[[name]]` input. */
  fields?: Record<string, string>;
  /** A `quiet` action is an outline button, for side requests like a hint. */
  actions: Action[];
  /** The actions are options to pick from, so none is emphasised. */
  choices?: boolean;
  /** Shows a calculator for arithmetic modulo this prime. */
  calculator?: number;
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
  /** For newcomers: shown between the story and the first card. */
  primer?: ArticleLink;
  article: ArticleLink;
  related?: ArticleLink[];
  replayLabel: string;
  /** Must be deterministic for a given `random`: it is re-run after every answer. */
  play: (random: () => number) => Script;
}
