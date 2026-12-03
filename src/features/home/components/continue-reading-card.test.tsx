import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import enDictionary from "@/lib/dictionaries/en.json";
import type { ProfileReadingList } from "@/features/profile/list-progress";

const mockUseAuth = vi.fn();
vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => mockUseAuth(),
}));

const mockUseRecentReads = vi.fn();
vi.mock("@/lib/api/hooks/usePosts", () => ({
  useRecentReads: (params: unknown) => mockUseRecentReads(params),
}));

vi.mock("@/components/ui/tinted-thumbnail", () => ({
  TintedThumbnail: () => null,
}));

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
    mockUseAuth.mockReturnValue({ user: { id: 7 }, loading: false });
    mockUseRecentReads.mockReturnValue({
      data: [{ path: "series/alpha", created_at: "2026-12-03T10:00:00Z" }],
    });
  });

  it("offers the next unread article of the list in progress", () => {
    renderCard();
    expect(screen.getByText("Continue reading")).toBeTruthy();
    expect(screen.getByText("Cryptography 101")).toBeTruthy();
    expect(screen.getByText("1 / 2 read")).toBeTruthy();
    const next = screen.getByRole("link", { name: "Beta" });
    expect(next.getAttribute("href")).toBe("/en/reading-lists/crypto/b1");
  });

  it("renders nothing for a guest, and does not fetch", () => {
    mockUseAuth.mockReturnValue({ user: null, loading: false });
    mockUseRecentReads.mockReturnValue({ data: undefined });
    const { container } = renderCard();
    expect(container.firstChild).toBeNull();
    expect(mockUseRecentReads).toHaveBeenCalledWith({ enabled: false });
  });

  it("renders nothing while the reads are loading", () => {
    mockUseRecentReads.mockReturnValue({ data: undefined });
    const { container } = renderCard();
    expect(container.firstChild).toBeNull();
  });

  it("renders nothing when there is nothing left to continue", () => {
    mockUseRecentReads.mockReturnValue({
      data: [
        { path: "series/alpha", created_at: "2026-12-03T10:00:00Z" },
        { path: "series/beta", created_at: "2026-12-03T11:00:00Z" },
      ],
    });
    const { container } = renderCard();
    expect(container.firstChild).toBeNull();
  });
});
