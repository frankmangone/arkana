import { stealTheKey } from "@/data/demos/steal-the-key/key";
import { twentyQuestions } from "@/data/demos/twenty-questions/game";
import { liar } from "@/data/demos/sum-check/liar";
import { verifier } from "@/data/demos/sum-check/verifier";
import type { Exercise } from "./types";

export const DEMOS: Record<string, Exercise> = {
  "sum-check-liar": liar,
  "sum-check-verifier": verifier,
  "steal-the-key": stealTheKey,
  "twenty-questions": twentyQuestions,
};
