import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import type { BookmarkedPost } from "../services/posts";

const mockToggleBookmark = vi.fn();
const mockGetBookmarks = vi.fn();
vi.mock("../services/posts", () => ({
  toggleBookmark: (path: string) => mockToggleBookmark(path),
  getBookmarks: () => mockGetBookmarks(),
}));

vi.mock("@/lib/analytics", () => ({
  trackEvent: vi.fn(),
  EVENTS: {
    POST_BOOKMARKED: "post_bookmarked",
    POST_UNBOOKMARKED: "post_unbookmarked",
  },
}));

import { useBookmarks, useToggleBookmark } from "./usePosts";

const existing: BookmarkedPost = {
  path: "blog/existing",
  created_at: "2026-12-01T00:00:00Z",
};

describe("bookmark hooks", () => {
  let queryClient: QueryClient;

  function wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  }

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    mockToggleBookmark.mockReset();
    mockGetBookmarks.mockReset();
    mockGetBookmarks.mockResolvedValue([existing]);
  });

  describe("useBookmarks", () => {
    it("fetches the bookmark list when enabled", async () => {
      const { result } = renderHook(() => useBookmarks({ enabled: true }), {
        wrapper,
      });
      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(result.current.data).toEqual([existing]);
    });

    it("does not fetch for guests", () => {
      renderHook(() => useBookmarks({ enabled: false }), { wrapper });
      expect(mockGetBookmarks).not.toHaveBeenCalled();
    });
  });

  describe("useToggleBookmark", () => {
    it("adds the path to the cached list immediately, before the server answers", async () => {
      queryClient.setQueryData(["bookmarks"], [existing]);
      let resolve: (v: { bookmarked: boolean }) => void = () => {};
      mockToggleBookmark.mockReturnValue(
        new Promise((r) => {
          resolve = r;
        })
      );
      const { result } = renderHook(() => useToggleBookmark(), { wrapper });

      act(() => result.current.mutate({ path: "blog/new-post" }));

      await waitFor(() => {
        const cached = queryClient.getQueryData<BookmarkedPost[]>(["bookmarks"]);
        expect(cached?.map((b) => b.path)).toEqual([
          "blog/new-post",
          "blog/existing",
        ]);
      });
      resolve({ bookmarked: true });
    });

    it("removes the path from the cached list immediately when it is already bookmarked", async () => {
      queryClient.setQueryData(["bookmarks"], [existing]);
      mockToggleBookmark.mockReturnValue(new Promise(() => {}));
      const { result } = renderHook(() => useToggleBookmark(), { wrapper });

      act(() => result.current.mutate({ path: "blog/existing" }));

      await waitFor(() =>
        expect(queryClient.getQueryData(["bookmarks"])).toEqual([])
      );
    });

    it("rolls the cached list back when the request fails", async () => {
      queryClient.setQueryData(["bookmarks"], [existing]);
      mockToggleBookmark.mockRejectedValue(new Error("boom"));
      const { result } = renderHook(() => useToggleBookmark(), { wrapper });

      act(() => result.current.mutate({ path: "blog/new-post" }));

      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(queryClient.getQueryData(["bookmarks"])).toEqual([existing]);
    });

    it("refetches the bookmark list once settled", async () => {
      queryClient.setQueryData(["bookmarks"], [existing]);
      mockToggleBookmark.mockResolvedValue({ bookmarked: true });
      const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
      const { result } = renderHook(() => useToggleBookmark(), { wrapper });

      act(() => result.current.mutate({ path: "blog/new-post" }));

      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["bookmarks"] });
    });
  });
});
