import { describe, it, expect, vi } from "vitest";

const raw = {
  slug: "ai",
  translations: {
    en: { title: "AI", description: "d", question: "Can machines learn?" },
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
  it("passes through a translation's question when the JSON has one", () => {
    expect(getAllReadingListsForLang("en")[0].question).toBe(
      "Can machines learn?"
    );
    expect(getAllReadingListsForLang("es")[0].question).toBeUndefined();
  });
});
