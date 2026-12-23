import { describe, it, expect, vi } from "vitest";

const raw = {
  slug: "ai",
  translations: {
    en: { title: "AI", description: "d", questions: ["Can machines learn?", "What is a neuron?"] },
    es: { title: "IA", description: "d" },
  },
  modules: [
    {
      slug: "m",
      translations: {
        en: { title: "M", description: "d" },
        es: { title: "M", description: "d" },
      },
      items: [{ slug: "a", postPath: "p/a" }],
    },
  ],
};

vi.mock("fs", () => ({
  default: {
    readdirSync: () => ["ai.json"],
    readFileSync: () => JSON.stringify(raw),
  },
}));

import { getAllReadingListsForLang } from "./data";

describe("getAllReadingListsForLang", () => {
  it("passes through a translation's questions when the JSON has them", () => {
    expect(getAllReadingListsForLang("en")[0].questions).toEqual([
      "Can machines learn?",
      "What is a neuron?",
    ]);
    expect(getAllReadingListsForLang("es")[0].questions).toBeUndefined();
  });
});
