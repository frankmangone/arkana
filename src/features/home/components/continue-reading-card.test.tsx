import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import enDictionary from "@/lib/dictionaries/en.json";
import type { ProfileReadingList } from "@/features/profile/list-progress";

const mockUseAllReads = vi.fn();
vi.mock("@/lib/reads/use-reads", () => ({
  useAllReads: () => mockUseAllReads(),
}));

vi.mock("@/components/ui/tinted-thumbnail", () => ({
  TintedThumbnail: () => null,
}));

import { saveReadingPosition } from "@/lib/reads/reading-positions";
import { ContinueReadingCard } from "./continue-reading-card";

const lists: ProfileReadingList[] = [
  {
    slug: "crypto",
    title: "Cryptography 101",
    items: [
      { slug: "a1", postPath: "series/alpha" },
      { slug: "b1", postPath: "series/beta" },
    ],
  },
];
const titles = { "series/alpha": "Alpha", "series/beta": "Beta" };

function renderCard() {
  return render(
    <ContinueReadingCard
      lang="en"
      dictionary={enDictionary}
      readingLists={lists}
      titles={titles}
    />
  );
}

describe("ContinueReadingCard", () => {
  beforeEach(() => {
    localStorage.clear();
    mockUseAllReads.mockReturnValue([
      { path: "series/alpha", created_at: "2026-12-03T10:00:00Z" },
    ]);
  });

  it("offers the next unread article of the list in progress", () => {
    renderCard();
    expect(screen.getByText("Continue reading")).toBeTruthy();
    expect(screen.getByText("Cryptography 101")).toBeTruthy();
    expect(screen.getByText("1 / 2 read")).toBeTruthy();
    const next = screen.getByRole("link", { name: "Beta" });
    expect(next.getAttribute("href")).toBe("/en/reading-lists/crypto/b1");
  });

  it("renders nothing when nothing has been read yet", () => {
    mockUseAllReads.mockReturnValue([]);
    const { container } = renderCard();
    expect(container.firstChild).toBeNull();
  });

  it("renders nothing while the reads are loading", () => {
    mockUseAllReads.mockReturnValue(undefined);
    const { container } = renderCard();
    expect(container.firstChild).toBeNull();
  });

  it("renders nothing when there is nothing left to continue", () => {
    mockUseAllReads.mockReturnValue([
      { path: "series/alpha", created_at: "2026-12-03T10:00:00Z" },
      { path: "series/beta", created_at: "2026-12-03T11:00:00Z" },
    ]);
    const { container } = renderCard();
    expect(container.firstChild).toBeNull();
  });

  it("offers to resume the next article when it was left partway", () => {
    saveReadingPosition("series/beta", { block: 3, offset: 0.2 });
    renderCard();
    expect(screen.getByText("Resume:")).toBeTruthy();
    expect(screen.queryByText("Next:")).toBeNull();
    const link = screen.getByRole("link", { name: "Beta" });
    expect(link.getAttribute("href")).toBe("/en/reading-lists/crypto/b1");
  });

  it("ignores a partly read article that is not the list's next one", () => {
    saveReadingPosition("series/other", { block: 3, offset: 0.2 });
    renderCard();
    expect(screen.getByText("Next:")).toBeTruthy();
    expect(screen.queryByText("Resume:")).toBeNull();
  });
});
