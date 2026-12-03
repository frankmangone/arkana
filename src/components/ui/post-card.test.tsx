import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import type { PostPreview } from "@/lib/posts";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const mockUseAuth = vi.fn();
vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => mockUseAuth(),
}));

const mockUseBookmarks = vi.fn();
vi.mock("@/lib/api/hooks/usePosts", () => ({
  useBookmarks: (params: unknown) => mockUseBookmarks(params),
}));

vi.mock("@/lib/hooks/use-dictionary", () => ({
  useDictionary: () => ({ blog: { bookmarkedLabel: "Bookmarked" } }),
}));

vi.mock("./tinted-thumbnail", () => ({ TintedThumbnail: () => null }));
vi.mock("./tag-list", () => ({ TagList: () => null }));

import { PostCard } from "./post-card";

const post: PostPreview = {
  slug: "series/alpha",
  title: "Alpha",
  date: "2026-01-01",
  description: "",
  author: { name: "Someone", slug: "someone" },
  tags: [],
  readingTime: "8 min",
};

describe("PostCard bookmark indicator", () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue({ user: { id: 7 } });
    mockUseBookmarks.mockReturnValue({ data: [] });
  });

  it("marks a card whose post the user has bookmarked", () => {
    mockUseBookmarks.mockReturnValue({
      data: [{ path: "series/alpha", created_at: "2026-12-01T00:00:00Z" }],
    });
    render(<PostCard post={post} lang="en" />);
    expect(screen.getByLabelText("Bookmarked")).toBeTruthy();
  });

  it("does not mark a card when only other posts are bookmarked", () => {
    mockUseBookmarks.mockReturnValue({
      data: [{ path: "series/other", created_at: "2026-12-01T00:00:00Z" }],
    });
    render(<PostCard post={post} lang="en" />);
    expect(screen.queryByLabelText("Bookmarked")).toBeNull();
  });

  it("does not fetch bookmarks for a guest", () => {
    mockUseAuth.mockReturnValue({ user: null });
    mockUseBookmarks.mockReturnValue({ data: undefined });
    render(<PostCard post={post} lang="en" />);
    expect(mockUseBookmarks).toHaveBeenCalledWith({ enabled: false });
    expect(screen.queryByLabelText("Bookmarked")).toBeNull();
  });
});
