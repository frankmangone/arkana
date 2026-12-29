import { afterEach, describe, it, expect, vi } from "vitest";

const raw = {
  slug: "ai",
  translations: {
    en: {
      title: "AI",
      description: "d",
      questions: ["Can machines learn?", "What is a neuron?"],
    },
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
const posts: Record<string, string> = {
  "en/p/a.md": "---\ntitle: A\n---\n",
  "en/p/b.md": "---\ntitle: B\n---\n",
  "en/p/c.md": "---\ntitle: C\n---\n",
  "es/p/b.md": "---\ntitle: B\n---\n",
};
const findPost = (file: string) =>
  Object.keys(posts).find((post) => file.endsWith(post));
const hide = (post: string, title: string) => {
  posts[post] = `---\ntitle: ${title}\nvisible: false\n---\nDraft`;
};

vi.mock("fs", () => ({
  default: {
    readdirSync: () => ["ai.json"],
    readFileSync: (file: string) =>
      file.endsWith(".json") ? JSON.stringify(raw) : posts[findPost(file)!],
    existsSync: (file: string) => findPost(file) !== undefined,
  },
}));

import { countStartedModules } from "./common";
import { getAllReadingListsForLang } from "./data";

const originalPosts = { ...posts };
afterEach(() => {
  for (const post of Object.keys(posts)) delete posts[post];
  Object.assign(posts, originalPosts);
});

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

  it("announces hidden articles by title, without listing them as items", () => {
    hide("en/p/b.md", "Soon");
    const [list] = getAllReadingListsForLang("en");
    expect(list.items.map((item) => item.postPath)).toEqual(["p/a", "p/c"]);
    expect(list.modules[0].upcoming).toEqual([
      { slug: "b", title: "Soon", order: undefined },
    ]);
  });

  it("keeps a module whose articles are all upcoming, but doesn't count it", () => {
    hide("en/p/c.md", "Soon");
    const [list] = getAllReadingListsForLang("en");
    expect(list.modules.map((module) => module.slug)).toEqual(["m1", "m2"]);
    expect(countStartedModules(list)).toBe(1);
  });

  it("leaves out a list with nothing but upcoming articles", () => {
    hide("es/p/b.md", "Pronto");
    expect(getAllReadingListsForLang("es")).toEqual([]);
  });
});
