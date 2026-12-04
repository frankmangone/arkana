import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const mockUseParams = vi.fn();
const mockUseRouter = vi.fn();
vi.mock("next/navigation", () => ({
  useParams: () => mockUseParams(),
  useRouter: () => mockUseRouter(),
  usePathname: () => "/en/blog/my-post",
  useSearchParams: () => new URLSearchParams(),
}));

const mockUseAuth = vi.fn();
vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => mockUseAuth(),
}));

const mockRequireAuth = vi.fn();
vi.mock("@/lib/auth/use-require-auth", () => ({
  useRequireAuth: () => mockRequireAuth,
}));

const mockBookmarkMutateAsync = vi.fn();
const mockUseBookmarks = vi.fn();
vi.mock("@/lib/api/hooks/usePosts", () => ({
  useLike: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useToggleRead: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useToggleBookmark: () => ({
    mutateAsync: mockBookmarkMutateAsync,
    isPending: false,
  }),
  useBookmarks: (params: unknown) => mockUseBookmarks(params),
  usePostInfo: () => ({ data: undefined }),
  useComments: () => ({ data: undefined }),
}));

const mockUseDictionary = vi.fn();
vi.mock("@/lib/hooks/use-dictionary", () => ({
  useDictionary: () => mockUseDictionary(),
}));

import { PostActions } from "./index";
import esDictionary from "@/lib/dictionaries/es.json";
import { PendingActionType } from "@/lib/auth/pending-action-types";
import { markGuestRead, readGuestReads } from "@/lib/reads/guest-reads";

describe("PostActions - logged out", () => {
  beforeEach(() => {
    localStorage.clear();
    mockUseDictionary.mockReturnValue(undefined);
    mockUseParams.mockReturnValue({ lang: "en" });
    mockUseRouter.mockReturnValue({ push: vi.fn() });
    mockUseAuth.mockReturnValue({ user: null });
    mockRequireAuth.mockReset();
    mockUseBookmarks.mockReturnValue({ data: undefined });
  });

  function renderPostActions() {
    const queryClient = new QueryClient();
    return render(
      <QueryClientProvider client={queryClient}>
        <PostActions path="blog/my-post" />
      </QueryClientProvider>
    );
  }

  it("requires auth with a like action when Like is clicked while logged out", () => {
    renderPostActions();
    fireEvent.click(screen.getByLabelText("Like post"));
    expect(mockRequireAuth).toHaveBeenCalledWith({
      type: PendingActionType.Like,
      payload: { path: "blog/my-post" },
    });
  });

  it("marks the post read in this browser, without asking to sign in, when the read toggle is clicked while logged out", () => {
    renderPostActions();
    fireEvent.click(screen.getByLabelText("Mark post as read"));
    expect(mockRequireAuth).not.toHaveBeenCalled();
    expect(readGuestReads().map((r) => r.path)).toEqual(["blog/my-post"]);
    expect(screen.getByLabelText("Mark post as unread")).toBeTruthy();
  });

  it("unmarks a post the guest already read", () => {
    markGuestRead("blog/my-post");
    renderPostActions();
    fireEvent.click(screen.getByLabelText("Mark post as unread"));
    expect(readGuestReads()).toEqual([]);
    expect(screen.getByLabelText("Mark post as read")).toBeTruthy();
  });

  it("does not treat a different post as read", () => {
    markGuestRead("blog/other-post");
    renderPostActions();
    expect(screen.getByLabelText("Mark post as read")).toBeTruthy();
  });

  it("requires auth with a bookmark action when Bookmark is clicked while logged out", () => {
    renderPostActions();
    fireEvent.click(screen.getByLabelText("Bookmark post"));
    expect(mockRequireAuth).toHaveBeenCalledWith({
      type: PendingActionType.Bookmark,
      payload: { path: "blog/my-post" },
    });
  });

  it("does not fetch the bookmark list for guests", () => {
    renderPostActions();
    expect(mockUseBookmarks).toHaveBeenCalledWith({ enabled: false });
  });
});

describe("PostActions - logged in", () => {
  beforeEach(() => {
    mockUseDictionary.mockReturnValue(undefined);
    mockUseParams.mockReturnValue({ lang: "en" });
    mockUseRouter.mockReturnValue({ push: vi.fn() });
    mockUseAuth.mockReturnValue({ user: { id: 7 } });
    mockRequireAuth.mockReset();
    mockBookmarkMutateAsync.mockReset();
    mockBookmarkMutateAsync.mockResolvedValue({ bookmarked: true });
  });

  function renderPostActions() {
    const queryClient = new QueryClient();
    return render(
      <QueryClientProvider client={queryClient}>
        <PostActions path="blog/my-post" />
      </QueryClientProvider>
    );
  }

  it("toggles the bookmark for the post when Bookmark is clicked", () => {
    mockUseBookmarks.mockReturnValue({ data: [] });
    renderPostActions();
    fireEvent.click(screen.getByLabelText("Bookmark post"));
    expect(mockBookmarkMutateAsync).toHaveBeenCalledWith({
      path: "blog/my-post",
    });
    expect(mockRequireAuth).not.toHaveBeenCalled();
  });

  it("shows the removal label when this post is already bookmarked", () => {
    mockUseBookmarks.mockReturnValue({
      data: [{ path: "blog/my-post", created_at: "2026-12-01T00:00:00Z" }],
    });
    renderPostActions();
    expect(screen.getByLabelText("Remove bookmark")).toBeTruthy();
    expect(screen.queryByLabelText("Bookmark post")).toBeNull();
  });

  it("does not treat a bookmark on a different post as this post being bookmarked", () => {
    mockUseBookmarks.mockReturnValue({
      data: [{ path: "blog/other-post", created_at: "2026-12-01T00:00:00Z" }],
    });
    renderPostActions();
    expect(screen.getByLabelText("Bookmark post")).toBeTruthy();
  });
});

describe("PostActions - translated labels", () => {
  beforeEach(() => {
    mockUseParams.mockReturnValue({ lang: "es" });
    mockUseRouter.mockReturnValue({ push: vi.fn() });
    mockUseAuth.mockReturnValue({ user: null });
    mockUseBookmarks.mockReturnValue({ data: undefined });
    mockUseDictionary.mockReturnValue(esDictionary);
  });

  it("labels every action in the page language", () => {
    const a = esDictionary.blog.actions;
    render(
      <QueryClientProvider client={new QueryClient()}>
        <PostActions path="blog/my-post" />
      </QueryClientProvider>
    );
    expect(screen.getByLabelText(a.like)).toBeTruthy();
    expect(screen.getByLabelText(a.comment)).toBeTruthy();
    expect(screen.getByLabelText(a.bookmark)).toBeTruthy();
    expect(screen.getByLabelText(a.markRead)).toBeTruthy();
  });

  it("uses the translated removal label for a bookmarked post", () => {
    mockUseAuth.mockReturnValue({ user: { id: 7 } });
    mockUseBookmarks.mockReturnValue({
      data: [{ path: "blog/my-post", created_at: "2026-12-01T00:00:00Z" }],
    });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <PostActions path="blog/my-post" />
      </QueryClientProvider>
    );
    expect(screen.getByLabelText(esDictionary.blog.actions.removeBookmark)).toBeTruthy();
  });
});
