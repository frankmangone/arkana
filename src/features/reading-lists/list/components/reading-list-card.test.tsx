import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import enDictionary from "@/lib/dictionaries/en.json";

vi.mock("@/components/ui/tinted-thumbnail", () => ({
  TintedThumbnail: () => <span data-testid="thumb" />,
}));
vi.mock("./reading-progress", () => ({
  ReadingProgress: () => <span>0/2 read</span>,
}));

import { ReadingListCard } from "./reading-list-card";

const list = {
  slug: "ai",
  title: "Understanding AI",
  description: "A slow journey",
  coverImage: "/images/ai.jpg",
  ongoing: true,
  items: [
    { slug: "a", postPath: "p/a" },
    { slug: "b", postPath: "p/b" },
  ],
};

function renderCard(overrides = {}) {
  return render(
    <ReadingListCard
      list={{ ...list, ...overrides }}
      lang="en"
      dictionary={enDictionary}
      moduleCount={1}
      totalReadingTime="1h"
    />
  );
}

describe("ReadingListCard", () => {
  it("keeps every element: title, description, stats, progress and badge", () => {
    renderCard();
    expect(screen.getByText("Understanding AI")).toBeTruthy();
    expect(screen.getByText("A slow journey")).toBeTruthy();
    expect(screen.getByText("2 articles")).toBeTruthy();
    expect(screen.getByText("0/2 read")).toBeTruthy();
    expect(screen.getByText(enDictionary.readingLists.ongoing)).toBeTruthy();
  });

  it("uses the cover as a backdrop behind the content, not as a header block", () => {
    const { container } = renderCard();
    expect(screen.getAllByTestId("thumb")).toHaveLength(1);
    expect(container.querySelector("[aria-hidden='true']")).not.toBeNull();
    expect(container.querySelector(".h-48")).toBeNull();
  });

  it("leads with the list name, with the question under it", () => {
    render(
      <ReadingListCard
        list={list}
        lang="en"
        dictionary={enDictionary}
        moduleCount={1}
        totalReadingTime="1h"
        question="What does it mean to learn?"
      />
    );
    expect(
      screen.getByRole("heading", { name: "Understanding AI" })
    ).toBeTruthy();
    expect(screen.getByText("What does it mean to learn?")).toBeTruthy();
    expect(screen.getAllByRole("heading")).toHaveLength(1);
    expect(screen.queryByText("A slow journey")).toBeNull();
  });

  it("still renders without a cover image", () => {
    renderCard({ coverImage: undefined });
    expect(screen.queryByTestId("thumb")).toBeNull();
    expect(screen.getByText("Understanding AI")).toBeTruthy();
  });
});
