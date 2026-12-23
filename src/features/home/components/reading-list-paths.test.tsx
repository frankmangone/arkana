import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import enDictionary from "@/lib/dictionaries/en.json";
import type { ReadingList } from "@/lib/reading-lists";

vi.mock("@/features/reading-lists/list/components/reading-list-card", () => ({
  ReadingListCard: ({ question }: { question?: string }) => (
    <article>{question}</article>
  ),
}));

import { ReadingListPaths } from "./reading-list-paths";

const list = {
  slug: "understanding-ai",
  title: "Understanding AI",
  description: "d",
  modules: [],
  items: [],
} as ReadingList;

function shownQuestion(questions?: string[]) {
  render(
    <ReadingListPaths
      lang="en"
      dictionary={enDictionary}
      readingLists={[{ ...list, questions }]}
      allPosts={[]}
    />
  );
  return screen.getByRole("article").textContent;
}

describe("ReadingListPaths", () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    [0, "First?"],
    [0.99, "Third?"],
  ])("picks one of the list's questions at random (%s)", (random, expected) => {
    vi.spyOn(Math, "random").mockReturnValue(random);
    expect(shownQuestion(["First?", "Second?", "Third?"])).toBe(expected);
  });

  it.each([[undefined], [[]]])(
    "falls back to the dictionary when the list has none (%j)",
    (questions) => {
      expect(shownQuestion(questions)).toBe(
        enDictionary.home.readingLists.questions["understanding-ai"]
      );
    }
  );
});
