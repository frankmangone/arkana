import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import enDictionary from "@/lib/dictionaries/en.json";
import type { PostPreview } from "@/lib/posts";
import type { ProfileReadingList } from "./list-progress";

const mockRequireAuth = vi.fn();
vi.mock("@/lib/auth/use-require-auth", () => ({
  useRequireAuth: () => mockRequireAuth,
}));

const mockUseAuth = vi.fn();
vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => mockUseAuth(),
}));

const mockUseBookmarks = vi.fn();
const mockUseReadStatuses = vi.fn();
vi.mock("@/lib/api/hooks/usePosts", () => ({
  useBookmarks: (params: unknown) => mockUseBookmarks(params),
  useReadStatuses: (params: unknown) => mockUseReadStatuses(params),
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

const readingLists: ProfileReadingList[] = [
  {
    slug: "crypto",
    title: "Cryptography 101",
    coverImage: "/covers/crypto.png",
    items: [
      { slug: "a1", postPath: "series/alpha" },
      { slug: "b1", postPath: "series/beta" },
      { slug: "g1", postPath: "series/gamma" },
    ],
  },
  {
    slug: "ai",
    title: "Understanding AI",
    items: [
      { slug: "d1", postPath: "series/delta" },
      { slug: "e1", postPath: "series/epsilon" },
    ],
  },
];

function renderProfile(lists: ProfileReadingList[] = readingLists) {
  return render(
    <ProfilePage
      lang="en"
      dictionary={enDictionary}
      posts={posts}
      readingLists={lists}
    />
  );
}

function openBookmarksTab() {
  fireEvent.click(screen.getByRole("tab", { name: /Bookmarks/ }));
}

function bookmarks(...paths: string[]) {
  return {
    data: paths.map((path) => ({ path, created_at: "2026-12-01T00:00:00Z" })),
    isLoading: false,
  };
}

describe("ProfilePage - logged out", () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue({ user: null, loading: false });
    mockUseBookmarks.mockReturnValue({ data: undefined, isLoading: false });
    mockUseReadStatuses.mockReturnValue({ data: undefined, isLoading: false });
    mockRequireAuth.mockReset();
  });

  it("asks the guest to sign in and requires auth with no action", () => {
    renderProfile();
    fireEvent.click(screen.getByText("Sign in to see your profile"));
    expect(mockRequireAuth).toHaveBeenCalledWith();
  });

  it("does not fetch bookmarks or read statuses for a guest", () => {
    renderProfile();
    expect(mockUseBookmarks).toHaveBeenCalledWith({ enabled: false });
    expect(mockUseReadStatuses).toHaveBeenCalledWith(
      expect.objectContaining({ enabled: false })
    );
  });
});

describe("ProfilePage - loading auth", () => {
  it("renders nothing until the session is resolved", () => {
    mockUseAuth.mockReturnValue({ user: null, loading: true });
    mockUseBookmarks.mockReturnValue({ data: undefined, isLoading: false });
    mockUseReadStatuses.mockReturnValue({ data: undefined, isLoading: false });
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
    mockUseBookmarks.mockReturnValue({ data: [], isLoading: false });
    mockUseReadStatuses.mockReturnValue({ data: {}, isLoading: false });
  });

  it("shows who the user is and since when", () => {
    renderProfile();
    expect(screen.getByText("frank")).toBeTruthy();
    expect(screen.getByText(/Member since .*2026/)).toBeTruthy();
  });

  describe("Reading lists tab", () => {
    it("is the tab selected by default", () => {
      renderProfile();
      const tab = screen.getByRole("tab", { name: /Reading lists/ });
      expect(tab.getAttribute("aria-selected")).toBe("true");
    });

    it("fetches read statuses once for the articles of every list, without duplicates", () => {
      const overlapping: ProfileReadingList[] = [
        readingLists[0],
        {
          slug: "again",
          title: "Again",
          items: [{ slug: "a1", postPath: "series/alpha" }],
        },
      ];
      renderProfile(overlapping);
      expect(mockUseReadStatuses).toHaveBeenLastCalledWith({
        paths: ["series/alpha", "series/beta", "series/gamma"],
        enabled: true,
      });
    });

    it("shows a started list with its progress and a link to the next unread article", () => {
      mockUseReadStatuses.mockReturnValue({
        data: { "series/alpha": true },
        isLoading: false,
      });
      renderProfile();

      expect(screen.getByText("Cryptography 101")).toBeTruthy();
      expect(screen.getByText("1 / 3 read")).toBeTruthy();

      const bar = screen.getByRole("progressbar");
      expect(bar.getAttribute("aria-valuenow")).toBe("1");
      expect(bar.getAttribute("aria-valuemax")).toBe("3");

      const next = screen.getByRole("link", { name: "Beta" });
      expect(next.getAttribute("href")).toBe("/en/reading-lists/crypto/b1");
      // Label and link share one line, with only the article as the link.
      expect(next.parentElement?.textContent).toMatch(/^Next:\s*Beta$/);
    });

    it("groups unfinished lists under In progress", () => {
      mockUseReadStatuses.mockReturnValue({
        data: { "series/alpha": true },
        isLoading: false,
      });
      renderProfile();
      expect(screen.getByRole("heading", { name: "In progress" })).toBeTruthy();
      expect(screen.queryByRole("heading", { name: "Completed" })).toBeNull();
    });

    it("does not show an empty In progress group when every started list is finished", () => {
      mockUseReadStatuses.mockReturnValue({
        data: {
          "series/alpha": true,
          "series/beta": true,
          "series/gamma": true,
        },
        isLoading: false,
      });
      renderProfile();
      expect(screen.queryByRole("heading", { name: "In progress" })).toBeNull();
      expect(screen.getByRole("heading", { name: "Completed" })).toBeTruthy();
    });

    it("shows the list cover as a decorative backdrop when it has one", () => {
      mockUseReadStatuses.mockReturnValue({
        data: { "series/alpha": true },
        isLoading: false,
      });
      const { container } = renderProfile();
      const cover = container.querySelector("img");
      expect(cover?.getAttribute("src")).toContain("/covers/crypto.png");
      expect(cover?.getAttribute("alt")).toBe("");
    });

    it("shows no cover for a started list without one", () => {
      mockUseReadStatuses.mockReturnValue({
        data: { "series/delta": true },
        isLoading: false,
      });
      const { container } = renderProfile();
      expect(screen.getByText("Understanding AI")).toBeTruthy();
      expect(container.querySelector("img")).toBeNull();
    });

    it("links the list title to the list itself", () => {
      mockUseReadStatuses.mockReturnValue({
        data: { "series/alpha": true },
        isLoading: false,
      });
      renderProfile();
      const link = screen.getByRole("link", { name: "Cryptography 101" });
      expect(link.getAttribute("href")).toBe("/en/reading-lists/crypto");
    });

    it("leaves out lists that have not been started", () => {
      mockUseReadStatuses.mockReturnValue({
        data: { "series/alpha": true },
        isLoading: false,
      });
      renderProfile();
      expect(screen.queryByText("Understanding AI")).toBeNull();
    });

    it("moves a finished list under Completed, with no next link", () => {
      mockUseReadStatuses.mockReturnValue({
        data: {
          "series/alpha": true,
          "series/beta": true,
          "series/gamma": true,
          "series/delta": true,
        },
        isLoading: false,
      });
      renderProfile();

      const completed = screen.getByRole("heading", { name: "Completed" });
      expect(completed).toBeTruthy();
      expect(screen.getByText("3 / 3 read")).toBeTruthy();
      expect(screen.getByText("1 / 2 read")).toBeTruthy();
      // Only the unfinished list offers a next article.
      expect(screen.getAllByText("Next:")).toHaveLength(1);
    });

    it("counts every started list on the tab", () => {
      mockUseReadStatuses.mockReturnValue({
        data: { "series/alpha": true, "series/delta": true },
        isLoading: false,
      });
      renderProfile();
      const tab = screen.getByRole("tab", { name: /Reading lists/ });
      expect(within(tab).getByText("2")).toBeTruthy();
    });

    it("shows an empty state when no list has been started", () => {
      renderProfile();
      expect(screen.getByText("Nothing in progress yet")).toBeTruthy();
      expect(screen.queryByRole("progressbar")).toBeNull();
    });
  });

  describe("Bookmarks tab", () => {
    it("lists bookmarked posts in bookmark order, with a count on the tab", () => {
      mockUseBookmarks.mockReturnValue(
        bookmarks("series/gamma", "series/alpha")
      );
      renderProfile();
      openBookmarksTab();

      const titles = screen
        .getAllByRole("heading", { level: 2 })
        .map((h) => h.textContent);
      expect(titles).toEqual(["Gamma", "Alpha"]);

      const tab = screen.getByRole("tab", { name: /Bookmarks/ });
      expect(within(tab).getByText("2")).toBeTruthy();
      expect(tab.getAttribute("aria-selected")).toBe("true");
    });

    it("skips bookmarks whose article is not available in this language", () => {
      mockUseBookmarks.mockReturnValue(
        bookmarks("series/removed", "series/beta")
      );
      renderProfile();
      openBookmarksTab();

      expect(
        screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)
      ).toEqual(["Beta"]);
      const tab = screen.getByRole("tab", { name: /Bookmarks/ });
      expect(within(tab).getByText("1")).toBeTruthy();
    });

    it("shows an empty state when there are no bookmarks", () => {
      renderProfile();
      openBookmarksTab();
      expect(screen.getByText("No bookmarks yet")).toBeTruthy();
      expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
    });

    it("links each row to its article in the current language", () => {
      mockUseBookmarks.mockReturnValue(bookmarks("series/alpha"));
      renderProfile();
      openBookmarksTab();
      const link = screen.getByRole("link", { name: /Alpha/ });
      expect(link.getAttribute("href")).toBe("/en/blog/series/alpha");
    });

    it("shows date, reading time and author on one line", () => {
      mockUseBookmarks.mockReturnValue(bookmarks("series/alpha"));
      renderProfile();
      openBookmarksTab();
      expect(screen.getByText(/January 1, 2026.*8 min.*Someone/)).toBeTruthy();
    });

    it("leaves reading time out of the meta line when the article has none", () => {
      mockUseBookmarks.mockReturnValue(bookmarks("series/alpha"));
      render(
        <ProfilePage
          lang="en"
          dictionary={enDictionary}
          posts={[{ ...posts[0], readingTime: "" }]}
          readingLists={readingLists}
        />
      );
      openBookmarksTab();
      expect(screen.getByText("January 1, 2026 · Someone")).toBeTruthy();
    });

    it("marks the thumbnail as decorative since the title sits right next to it", () => {
      mockUseBookmarks.mockReturnValue(bookmarks("series/alpha"));
      const { container } = renderProfile();
      openBookmarksTab();
      expect(container.querySelector("img")?.getAttribute("alt")).toBe("");
    });
  });

  it("switches back to Reading lists from Bookmarks", () => {
    renderProfile();
    openBookmarksTab();
    fireEvent.click(screen.getByRole("tab", { name: /Reading lists/ }));
    expect(screen.getByText("Nothing in progress yet")).toBeTruthy();
  });
});
