import type { QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getBookmarks,
  toggleBookmark,
  toggleLike,
  toggleRead,
} from "@/lib/api/services/posts";
import {
  PendingActionType,
  type PendingActionMessages,
  type PendingActionPayloadMap,
} from "./pending-action-types";

export function createPendingActionRegistry(
  queryClient: QueryClient,
  messages: Pick<PendingActionMessages, "bookmarked">
) {
  return {
    [PendingActionType.Like]: async (
      payload: PendingActionPayloadMap[typeof PendingActionType.Like]
    ): Promise<void> => {
      await toggleLike(payload.path);
      queryClient.invalidateQueries({ queryKey: ["postInfo", payload.path] });
    },
    [PendingActionType.MarkAsRead]: async (
      payload: PendingActionPayloadMap[typeof PendingActionType.MarkAsRead]
    ): Promise<void> => {
      await toggleRead(payload.path);
      queryClient.invalidateQueries({ queryKey: ["postInfo", payload.path] });
      queryClient.invalidateQueries({ queryKey: ["readStatuses"] });
    },
    [PendingActionType.Bookmark]: async (
      payload: PendingActionPayloadMap[typeof PendingActionType.Bookmark]
    ): Promise<void> => {
      // The guest who clicked saw "not bookmarked", but after login the
      // account may already have it bookmarked - toggling blindly would remove it.
      const bookmarks = await getBookmarks();
      if (!bookmarks.some((item) => item.path === payload.path)) {
        await toggleBookmark(payload.path);
        toast.success(messages.bookmarked);
      }
      queryClient.invalidateQueries({ queryKey: ["bookmarks"] });
    },
  } satisfies {
    [K in PendingActionType]: (payload: PendingActionPayloadMap[K]) => Promise<void>;
  };
}
