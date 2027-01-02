export type Area =
  | "mathematics"
  | "cryptography"
  | "zero-knowledge"
  | "blockchain"
  | "computing";

export interface Concept {
  slug: string;
  area: Area;
  requires: string[];
  kindOf: string | null;
  taughtBy: string[];
  title: string;
  summary: string;
  aliases: string[];
  body: string;
}
