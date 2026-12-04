import apiClient from "../client";

export interface PostInfoResponse {
  path: string;
  like_count: number;
  liked: boolean;
  read: boolean;
}

export interface ToggleLikeResponse {
  liked: boolean;
  like_count: number;
}

/**
 * Get post info including like count and whether the user has liked it.
 *
 * @param path - The post path identifier
 * @param userId - Optional user ID to check if they've liked the post
 */
export async function getPostInfo(
  path: string,
  userId?: number
): Promise<PostInfoResponse> {
  const params = new URLSearchParams();
  if (userId) {
    params.set("user", String(userId));
  }
  const queryString = params.toString();
  const url = `/api/posts/${path}/info${queryString ? `?${queryString}` : ""}`;
  const response = await apiClient.get<PostInfoResponse>(url);
  return response.data;
}

/**
 * Toggle like on a post. Bearer token is sent automatically by the axios interceptor.
 *
 * @param path - The post path identifier
 */
export async function toggleLike(path: string): Promise<ToggleLikeResponse> {
  const response = await apiClient.post<ToggleLikeResponse>(
    `/api/posts/${path}/like`
  );
  return response.data;
}

export interface ToggleReadResponse {
  read: boolean;
}

/**
 * Toggle read status on a post. Bearer token is sent automatically by the axios interceptor.
 *
 * @param path - The post path identifier
 */
export async function toggleRead(path: string): Promise<ToggleReadResponse> {
  const response = await apiClient.post<ToggleReadResponse>(
    `/api/posts/${path}/read`
  );
  return response.data;
}

/**
 * Get read status for many posts in one request (GET, no side effects).
 * Bearer token is sent automatically by the axios interceptor; the backend
 * derives the user from it.
 *
 * @param paths - Post path identifiers to check
 */
export async function getReadStatuses(
  paths: string[]
): Promise<Record<string, boolean>> {
  const params = new URLSearchParams();
  paths.forEach((path) => params.append("paths", path));
  const response = await apiClient.get<Record<string, boolean>>(
    `/api/posts/reads?${params.toString()}`
  );
  return response.data;
}

export interface ToggleBookmarkResponse {
  bookmarked: boolean;
}

export interface RecentRead {
  path: string;
  created_at: string;
}

/**
 * Every post the user has marked as read, most recently read first.
 */
export async function getRecentReads(): Promise<RecentRead[]> {
  const response = await apiClient.get<RecentRead[]>("/api/posts/reads/recent");
  return response.data;
}

export interface ImportedRead {
  path: string;
  read_at: string;
}

/**
 * Record reads made before signing in. Idempotent: reads the account already
 * has are left alone. Returns how many were new.
 */
export async function importReads(
  reads: ImportedRead[]
): Promise<{ imported: number }> {
  const response = await apiClient.post<{ imported: number }>(
    "/api/posts/reads/import",
    { reads }
  );
  return response.data;
}

export interface BookmarkedPost {
  path: string;
  created_at: string;
}

/**
 * Toggle a bookmark on a post. Bearer token is sent automatically by the axios interceptor.
 *
 * @param path - The post path identifier
 */
export async function toggleBookmark(
  path: string
): Promise<ToggleBookmarkResponse> {
  const response = await apiClient.post<ToggleBookmarkResponse>(
    `/api/posts/${path}/bookmark`
  );
  return response.data;
}

/**
 * Get the authenticated user's bookmarked posts, most recent first.
 */
export async function getBookmarks(): Promise<BookmarkedPost[]> {
  const response = await apiClient.get<BookmarkedPost[]>("/api/posts/bookmarks");
  return response.data;
}

// ============ Comments ============

export interface CommentResponse {
  id: number;
  parent_id: number | null;
  body: string;
  created_at: string;
  author_username: string;
  author_avatar_url?: string | null;
}

export interface CommentsResponse {
  comments: CommentResponse[];
  total: number;
}

/**
 * Get all comments for a post.
 */
export async function getComments(path: string): Promise<CommentsResponse> {
  const response = await apiClient.get<CommentsResponse>(`/api/posts/${path}/comments`);
  return response.data;
}

/**
 * Create a comment on a post. Bearer token is sent automatically by the axios interceptor.
 */
export async function createComment(
  path: string,
  body: string,
  parentId?: number
): Promise<CommentResponse> {
  const response = await apiClient.post<CommentResponse>(
    `/api/posts/${path}/comments`,
    { body, parent_id: parentId ?? null }
  );
  return response.data;
}
