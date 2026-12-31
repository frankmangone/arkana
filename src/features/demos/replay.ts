import type { Answer, Exercise, Question, Step } from "./types";

export interface Entry {
  step: Step | Question;
  answer?: Answer;
}

export const isQuestion = (step: Step | Question): step is Question =>
  "actions" in step;

/** A small seeded generator (mulberry32), so a game can be re-run exactly. */
export function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Everything on screen is derived from the seed and the answers so far. */
export function replay(exercise: Exercise, seed: number, answers: Answer[]) {
  const script = exercise.play(seededRandom(seed));
  const entries: Entry[] = [];
  let next = script.next();
  let answered = 0;
  while (!next.done) {
    const step = next.value;
    if (!isQuestion(step)) {
      entries.push({ step });
      next = script.next();
      continue;
    }
    const answer = answers[answered++];
    entries.push({ step, answer });
    if (!answer) break;
    next = script.next(answer);
  }
  return { entries, finished: Boolean(next.done) };
}
