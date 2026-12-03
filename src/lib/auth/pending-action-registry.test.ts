import { describe, it, expect, vi, beforeEach } from "vitest";
import { QueryClient } from "@tanstack/react-query";

const mockToggleLike = vi.fn();
const mockToggleRead = vi.fn();
const mockToggleBookmark = vi.fn();
const mockGetBookmarks = vi.fn();
vi.mock("@/lib/api/services/posts", () => ({
  toggleLike: (path: string) => mockToggleLike(path),
  toggleRead: (path: string) => mockToggleRead(path),
  toggleBookmark: (path: string) => mockToggleBookmark(path),
  getBookmarks: () => mockGetBookmarks(),
}));

const mockToastSuccess = vi.fn();
vi.mock("sonner", () => ({
  toast: { success: (message: string) => mockToastSuccess(message) },
}));

import { createPendingActionRegistry } from "./pending-action-registry";
import { PendingActionType } from "./pending-action-types";

const messages = { bookmarked: "Guardado en tus marcadores" };

describe("createPendingActionRegistry", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient();
    mockToggleLike.mockReset();
    mockToggleLike.mockResolvedValue({ liked: true, like_count: 1 });
    mockToggleRead.mockReset();
    mockToggleRead.mockResolvedValue({ read: true });
    mockToggleBookmark.mockReset();
    mockToggleBookmark.mockResolvedValue({ bookmarked: true });
    mockGetBookmarks.mockReset();
    mockGetBookmarks.mockResolvedValue([]);
    mockToastSuccess.mockReset();
  });

  it("like handler calls toggleLike with the payload path", async () => {
    const registry = createPendingActionRegistry(queryClient, messages);
    await registry[PendingActionType.Like]({ path: "blog/my-post" });
    expect(mockToggleLike).toHaveBeenCalledWith("blog/my-post");
  });

  it("like handler invalidates the postInfo query for that path", async () => {
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
    const registry = createPendingActionRegistry(queryClient, messages);
    await registry[PendingActionType.Like]({ path: "blog/my-post" });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ["postInfo", "blog/my-post"],
    });
  });

  it("mark-as-read handler calls toggleRead with the payload path", async () => {
    const registry = createPendingActionRegistry(queryClient, messages);
    await registry[PendingActionType.MarkAsRead]({ path: "blog/my-post" });
    expect(mockToggleRead).toHaveBeenCalledWith("blog/my-post");
  });

  it("mark-as-read handler invalidates the postInfo and readStatuses queries", async () => {
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
    const registry = createPendingActionRegistry(queryClient, messages);
    await registry[PendingActionType.MarkAsRead]({ path: "blog/my-post" });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ["postInfo", "blog/my-post"],
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ["readStatuses"],
    });
  });

  it("bookmark handler bookmarks the path when it is not bookmarked yet", async () => {
    const registry = createPendingActionRegistry(queryClient, messages);
    await registry[PendingActionType.Bookmark]({ path: "blog/my-post" });
    expect(mockToggleBookmark).toHaveBeenCalledWith("blog/my-post");
  });

  it("bookmark handler leaves an already-bookmarked path alone instead of un-bookmarking it", async () => {
    mockGetBookmarks.mockResolvedValue([
      { path: "blog/my-post", created_at: "2026-12-01T00:00:00Z" },
    ]);
    const registry = createPendingActionRegistry(queryClient, messages);
    await registry[PendingActionType.Bookmark]({ path: "blog/my-post" });
    expect(mockToggleBookmark).not.toHaveBeenCalled();
  });

  it("bookmark handler invalidates the bookmarks query", async () => {
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
    const registry = createPendingActionRegistry(queryClient, messages);
    await registry[PendingActionType.Bookmark]({ path: "blog/my-post" });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["bookmarks"] });
  });

  it("bookmark handler confirms with a toast when it saved the bookmark", async () => {
    const registry = createPendingActionRegistry(queryClient, messages);
    await registry[PendingActionType.Bookmark]({ path: "blog/my-post" });
    expect(mockToastSuccess).toHaveBeenCalledWith(messages.bookmarked);
  });

  it("bookmark handler stays quiet when the post was already bookmarked", async () => {
    mockGetBookmarks.mockResolvedValue([
      { path: "blog/my-post", created_at: "2026-12-01T00:00:00Z" },
    ]);
    const registry = createPendingActionRegistry(queryClient, messages);
    await registry[PendingActionType.Bookmark]({ path: "blog/my-post" });
    expect(mockToastSuccess).not.toHaveBeenCalled();
  });

  it("bookmark handler does not announce a bookmark that failed to save", async () => {
    mockToggleBookmark.mockRejectedValue(new Error("boom"));
    const registry = createPendingActionRegistry(queryClient, messages);
    await expect(
      registry[PendingActionType.Bookmark]({ path: "blog/my-post" })
    ).rejects.toThrow("boom");
    expect(mockToastSuccess).not.toHaveBeenCalled();
  });
});
