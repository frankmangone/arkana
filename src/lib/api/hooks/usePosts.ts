import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getPostInfo,
  toggleLike,
  toggleRead,
  getReadStatuses,
  toggleBookmark,
  getBookmarks,
  getRecentReads,
  getComments,
  createComment,
  PostInfoResponse,
  ToggleLikeResponse,
  ToggleReadResponse,
  ToggleBookmarkResponse,
  BookmarkedPost,
  RecentRead,
  CommentsResponse,
  CommentResponse,
} from "../services/posts";
import { trackEvent, EVENTS } from "@/lib/analytics";

interface UsePostInfoParams {
  path: string;
  userId?: number;
}

/**
 * Hook to fetch post info (like count and liked status).
 */
export function usePostInfo({ path, userId }: UsePostInfoParams) {
  return useQuery<PostInfoResponse, Error>({
    queryKey: ["postInfo", path, userId],
    queryFn: () => getPostInfo(path, userId),
    enabled: !!path,
  });
}

export interface UseLikeParams {
  path: string;
  liked: boolean;
}

/**
 * Hook to toggle like on a post. Authentication via Bearer token (auto-added by axios).
 */
export function useLike() {
  const queryClient = useQueryClient();

  return useMutation<ToggleLikeResponse, Error, UseLikeParams>({
    mutationFn: async ({ path }) => {
      return toggleLike(path);
    },
    onSuccess: (response, variables) => {
      const event = response.liked ? EVENTS.POST_LIKED : EVENTS.POST_UNLIKED;
      trackEvent(event, { path: variables.path });
      queryClient.invalidateQueries({ queryKey: ["postInfo", variables.path] });
    },
  });
}

export interface UseToggleReadParams {
  path: string;
  read: boolean;
}

/**
 * Hook to toggle read status on a post. Authentication via Bearer token (auto-added by axios).
 */
export function useToggleRead() {
  const queryClient = useQueryClient();

  return useMutation<ToggleReadResponse, Error, UseToggleReadParams>({
    mutationFn: async ({ path }) => {
      return toggleRead(path);
    },
    onSuccess: (response, variables) => {
      const event = response.read ? EVENTS.POST_READ : EVENTS.POST_UNREAD;
      trackEvent(event, { path: variables.path });
      // Partial key match: refreshes this post's info plus any mounted
      // reading-list read-status widgets, regardless of their paths array.
      queryClient.invalidateQueries({ queryKey: ["postInfo", variables.path] });
      queryClient.invalidateQueries({ queryKey: ["readStatuses"] });
      queryClient.invalidateQueries({ queryKey: ["recentReads"] });
    },
  });
}

interface UseReadStatusesParams {
  paths: string[];
  /** Set to false for guests - skips the fetch entirely. Defaults to true. */
  enabled?: boolean;
}

/**
 * Hook to fetch read status for many posts in one request (e.g. an entire
 * reading list's stepper). Requires auth - callers should pass `enabled: !!user`.
 */
export function useReadStatuses({ paths, enabled = true }: UseReadStatusesParams) {
  return useQuery<Record<string, boolean>, Error>({
    queryKey: ["readStatuses", paths],
    queryFn: () => getReadStatuses(paths),
    enabled: enabled && paths.length > 0,
  });
}

interface UseRecentReadsParams {
  /** Set to false for guests - skips the fetch entirely. Defaults to true. */
  enabled?: boolean;
}

/**
 * Hook to fetch every post the user has read, with when (most recent first).
 * Requires auth - callers should pass `enabled: !!user`.
 */
export function useRecentReads({ enabled = true }: UseRecentReadsParams = {}) {
  return useQuery<RecentRead[], Error>({
    queryKey: ["recentReads"],
    queryFn: getRecentReads,
    enabled,
  });
}

// ============ Bookmarks ============

interface UseBookmarksParams {
  /** Set to false for guests - skips the fetch entirely. Defaults to true. */
  enabled?: boolean;
}

/**
 * Hook to fetch the user's bookmarked posts (most recent first). One shared
 * list backs both the bookmark buttons and the profile page. Requires auth -
 * callers should pass `enabled: !!user`.
 */
export function useBookmarks({ enabled = true }: UseBookmarksParams = {}) {
  return useQuery<BookmarkedPost[], Error>({
    queryKey: ["bookmarks"],
    queryFn: getBookmarks,
    enabled,
  });
}

export interface UseToggleBookmarkParams {
  path: string;
}

interface ToggleBookmarkContext {
  previous: BookmarkedPost[] | undefined;
}

/**
 * Hook to toggle a bookmark on a post. Updates the cached bookmark list
 * optimistically and rolls back if the request fails.
 */
export function useToggleBookmark() {
  const queryClient = useQueryClient();

  return useMutation<
    ToggleBookmarkResponse,
    Error,
    UseToggleBookmarkParams,
    ToggleBookmarkContext
  >({
    mutationFn: async ({ path }) => {
      return toggleBookmark(path);
    },
    onMutate: async ({ path }) => {
      await queryClient.cancelQueries({ queryKey: ["bookmarks"] });
      const previous = queryClient.getQueryData<BookmarkedPost[]>(["bookmarks"]);

      queryClient.setQueryData<BookmarkedPost[]>(["bookmarks"], (current = []) =>
        current.some((item) => item.path === path)
          ? current.filter((item) => item.path !== path)
          : [{ path, created_at: new Date().toISOString() }, ...current]
      );

      return { previous };
    },
    onError: (_error, _variables, context) => {
      queryClient.setQueryData(["bookmarks"], context?.previous);
    },
    onSuccess: (response, variables) => {
      const event = response.bookmarked
        ? EVENTS.POST_BOOKMARKED
        : EVENTS.POST_UNBOOKMARKED;
      trackEvent(event, { path: variables.path });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["bookmarks"] });
    },
  });
}

// ============ Comments ============

interface UseCommentsParams {
  path: string;
}

/**
 * Hook to fetch comments for a post.
 */
export function useComments({ path }: UseCommentsParams) {
  return useQuery<CommentsResponse, Error>({
    queryKey: ["comments", path],
    queryFn: () => getComments(path),
    enabled: !!path,
  });
}

export interface UseCreateCommentParams {
  path: string;
  body: string;
  parentId?: number;
}

/**
 * Hook to create a comment. Authentication via Bearer token (auto-added by axios).
 */
export function useCreateComment() {
  const queryClient = useQueryClient();

  return useMutation<CommentResponse, Error, UseCreateCommentParams>({
    mutationFn: async ({ path, body, parentId }) => {
      return createComment(path, body, parentId);
    },
    onSuccess: (_, variables) => {
      trackEvent(EVENTS.COMMENT_CREATED, {
        path: variables.path,
        is_reply: !!variables.parentId,
      });
      queryClient.invalidateQueries({ queryKey: ["comments", variables.path] });
    },
  });
}
