import { describe, it, expect, vi } from "vitest";

const raw = {
  slug: "ai",
  translations: {
    en: { title: "AI", description: "d", questions: ["Can machines learn?", "What is a neuron?"] },
    es: { title: "IA", description: "d" },
    pt: { title: "IA", description: "d" },
  },
  modules: [
    {
      slug: "m1",
      translations: {
        en: { title: "M", description: "d" },
        es: { title: "M", description: "d" },
        pt: { title: "M", description: "d" },
      },
      items: [
        { slug: "a", postPath: "p/a" },
        { slug: "b", postPath: "p/b" },
      ],
    },
    {
      slug: "m2",
      translations: {
        en: { title: "M", description: "d" },
        es: { title: "M", description: "d" },
      },
      items: [{ slug: "c", postPath: "p/c" }],
    },
  ],
};

// Every article exists in English, one in Spanish, none in Portuguese.
const published = ["en/p/a.md", "en/p/b.md", "en/p/c.md", "es/p/b.md"];

vi.mock("fs", () => ({
  default: {
    readdirSync: () => ["ai.json"],
    readFileSync: () => JSON.stringify(raw),
    existsSync: (file: string) => published.some((p) => file.endsWith(p)),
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

  it("lists only the articles published in that language", () => {
    const [list] = getAllReadingListsForLang("es");
    expect(list.items.map((item) => item.postPath)).toEqual(["p/b"]);
    expect(list.modules.map((module) => module.slug)).toEqual(["m1"]);
    expect(getAllReadingListsForLang("en")[0].items).toHaveLength(3);
  });

  it("leaves out a list with no article published in that language", () => {
    expect(getAllReadingListsForLang("pt")).toEqual([]);
  });
});
