import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import enDictionary from "@/lib/dictionaries/en.json";
import type { PostPreview } from "@/lib/posts";

const mockRequireAuth = vi.fn();
vi.mock("@/lib/auth/use-require-auth", () => ({
  useRequireAuth: () => mockRequireAuth,
}));

const mockUseAuth = vi.fn();
vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => mockUseAuth(),
}));

const mockUseBookmarks = vi.fn();
vi.mock("@/lib/api/hooks/usePosts", () => ({
  useBookmarks: (params: unknown) => mockUseBookmarks(params),
}));

vi.mock("@/components/ui/tinted-thumbnail", () => ({
  TintedThumbnail: ({ src, alt }: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} />
  ),
}));

import { ProfilePage } from "./index";

function makePost(slug: string, title: string): PostPreview {
  return {
    slug,
    title,
    date: "2026-01-01",
    description: "",
    author: { name: "Someone", slug: "someone" },
    tags: [],
    readingTime: "8 min",
  };
}

const posts = [
  makePost("series/alpha", "Alpha"),
  makePost("series/beta", "Beta"),
  makePost("series/gamma", "Gamma"),
];

function renderProfile() {
  return render(
    <ProfilePage lang="en" dictionary={enDictionary} posts={posts} />
  );
}

describe("ProfilePage - logged out", () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue({ user: null, loading: false });
    mockUseBookmarks.mockReturnValue({ data: undefined, isLoading: false });
    mockRequireAuth.mockReset();
  });

  it("asks the guest to sign in and requires auth with no action", () => {
    renderProfile();
    fireEvent.click(screen.getByText("Sign in to see your profile"));
    expect(mockRequireAuth).toHaveBeenCalledWith();
  });

  it("does not fetch bookmarks for a guest", () => {
    renderProfile();
    expect(mockUseBookmarks).toHaveBeenCalledWith({ enabled: false });
  });
});

describe("ProfilePage - loading auth", () => {
  it("renders nothing until the session is resolved", () => {
    mockUseAuth.mockReturnValue({ user: null, loading: true });
    mockUseBookmarks.mockReturnValue({ data: undefined, isLoading: false });
    const { container } = renderProfile();
    expect(container.firstChild).toBeNull();
  });
});

describe("ProfilePage - logged in", () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 7,
        username: "frank",
        email: "frank@example.com",
        created_at: "2026-07-11T10:00:00Z",
        avatar_url: null,
      },
      loading: false,
    });
    mockRequireAuth.mockReset();
  });

  it("shows who the user is and since when", () => {
    mockUseBookmarks.mockReturnValue({ data: [], isLoading: false });
    renderProfile();
    expect(screen.getByText("frank")).toBeTruthy();
    expect(screen.getByText(/Member since .*2026/)).toBeTruthy();
  });

  it("lists bookmarked posts in bookmark order, with a count on the tab", () => {
    mockUseBookmarks.mockReturnValue({
      data: [
        { path: "series/gamma", created_at: "2026-12-03T00:00:00Z" },
        { path: "series/alpha", created_at: "2026-12-01T00:00:00Z" },
      ],
      isLoading: false,
    });
    renderProfile();

    const titles = screen
      .getAllByRole("heading", { level: 2 })
      .map((h) => h.textContent);
    expect(titles).toEqual(["Gamma", "Alpha"]);

    const tab = screen.getByRole("tab", { name: /Bookmarks/ });
    expect(within(tab).getByText("2")).toBeTruthy();
    expect(tab.getAttribute("aria-selected")).toBe("true");
  });

  it("skips bookmarks whose article is not available in this language", () => {
    mockUseBookmarks.mockReturnValue({
      data: [
        { path: "series/removed", created_at: "2026-12-03T00:00:00Z" },
        { path: "series/beta", created_at: "2026-12-01T00:00:00Z" },
      ],
      isLoading: false,
    });
    renderProfile();

    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)
    ).toEqual(["Beta"]);
    const tab = screen.getByRole("tab", { name: /Bookmarks/ });
    expect(within(tab).getByText("1")).toBeTruthy();
  });

  it("shows an empty state when there are no bookmarks", () => {
    mockUseBookmarks.mockReturnValue({ data: [], isLoading: false });
    renderProfile();
    expect(screen.getByText("No bookmarks yet")).toBeTruthy();
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
  });

  it("links each row to its article in the current language", () => {
    mockUseBookmarks.mockReturnValue({
      data: [{ path: "series/alpha", created_at: "2026-12-01T00:00:00Z" }],
      isLoading: false,
    });
    renderProfile();
    const link = screen.getByRole("link", { name: /Alpha/ });
    expect(link.getAttribute("href")).toBe("/en/blog/series/alpha");
  });

  it("shows date, reading time and author on one line, and no description or tags", () => {
    mockUseBookmarks.mockReturnValue({
      data: [{ path: "series/alpha", created_at: "2026-12-01T00:00:00Z" }],
      isLoading: false,
    });
    renderProfile();
    expect(screen.getByText(/January 1, 2026.*8 min.*Someone/)).toBeTruthy();
  });

  it("leaves reading time out of the meta line when the article has none", () => {
    mockUseBookmarks.mockReturnValue({
      data: [{ path: "series/alpha", created_at: "2026-12-01T00:00:00Z" }],
      isLoading: false,
    });
    render(
      <ProfilePage
        lang="en"
        dictionary={enDictionary}
        posts={[{ ...posts[0], readingTime: "" }]}
      />
    );
    expect(screen.getByText("January 1, 2026 · Someone")).toBeTruthy();
  });

  it("marks the thumbnail as decorative since the title sits right next to it", () => {
    mockUseBookmarks.mockReturnValue({
      data: [{ path: "series/alpha", created_at: "2026-12-01T00:00:00Z" }],
      isLoading: false,
    });
    const { container } = renderProfile();
    expect(container.querySelector("main img, img")?.getAttribute("alt")).toBe("");
  });
});
