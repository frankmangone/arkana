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

vi.mock("@/lib/hooks/use-dictionary", () => ({
  useDictionary: () => undefined,
}));

import { PostActions } from "./index";
import { PendingActionType } from "@/lib/auth/pending-action-types";

describe("PostActions - logged out", () => {
  beforeEach(() => {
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

  it("requires auth with a mark-as-read action when the read toggle is clicked while logged out", () => {
    renderPostActions();
    fireEvent.click(screen.getByLabelText("Mark post as read"));
    expect(mockRequireAuth).toHaveBeenCalledWith({
      type: PendingActionType.MarkAsRead,
      payload: { path: "blog/my-post" },
    });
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
