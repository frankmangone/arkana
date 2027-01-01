import { stealTheSecret } from "@/data/demos/steal-the-secret/secret";
import { mineABlock } from "@/data/demos/mine-a-block/mine";
import { liar } from "@/data/demos/sum-check/liar";
import { verifier } from "@/data/demos/sum-check/verifier";
import type { Exercise } from "./types";

export const DEMOS: Record<string, Exercise> = {
  "sum-check-liar": liar,
  "sum-check-verifier": verifier,
  "steal-the-secret": stealTheSecret,
  "mine-a-block": mineABlock,
};
