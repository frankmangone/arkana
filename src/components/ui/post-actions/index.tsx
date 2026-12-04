"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import {
  useLike,
  useToggleRead,
  useToggleBookmark,
  useBookmarks,
  usePostInfo,
  useComments,
} from "@/lib/api/hooks/usePosts";
import { useParams } from "next/navigation";
import { useDictionary } from "@/lib/hooks/use-dictionary";
import { markGuestRead, unmarkGuestRead } from "@/lib/reads/guest-reads";
import { useGuestReads } from "@/lib/reads/use-reads";
import { useRequireAuth } from "@/lib/auth/use-require-auth";
import { PendingActionType } from "@/lib/auth/pending-action-types";
import { LikeButton } from "./like-button";
import { ReadButton } from "./read-button";
import { BookmarkButton } from "./bookmark-button";
import { CommentButton } from "./comment-button";

interface PostActionsProps {
  className?: string;
  /** The post path identifier (e.g., "blog/my-post-slug") */
  path: string;
}

export function PostActions({ className = "gap-2", path }: PostActionsProps) {
  const params = useParams();
  const lang = (params?.lang as string) || "en";

  const { user } = useAuth();
  const dictionary = useDictionary(lang);
  const requireAuth = useRequireAuth();
  const likeMutation = useLike();
  const readMutation = useToggleRead();
  const bookmarkMutation = useToggleBookmark();

  const { data: postInfo } = usePostInfo({
    path,
    userId: user?.id,
  });

  const { data: commentsData } = useComments({ path });

  const { data: bookmarks } = useBookmarks({ enabled: !!user });
  const bookmarked = !!bookmarks?.some((item) => item.path === path);

  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [accountRead, setAccountRead] = useState(false);
  const guestRead = useGuestReads().some((item) => item.path === path);
  // A guest's read lives in this browser until they sign in.
  const read = user ? accountRead : guestRead;

  useEffect(() => {
    if (postInfo) {
      setLiked(postInfo.liked);
      setLikeCount(postInfo.like_count);
      setAccountRead(postInfo.read);
    }
  }, [postInfo]);

  const handleLike = async () => {
    if (!user) {
      requireAuth({ type: PendingActionType.Like, payload: { path } });
      return;
    }

    try {
      const response = await likeMutation.mutateAsync({ path, liked });
      setLiked(response.liked);
      setLikeCount(response.like_count);
    } catch {
      // Signature rejected or request failed
    }
  };

  const handleRead = async () => {
    if (!user) {
      if (guestRead) {
        unmarkGuestRead(path);
      } else {
        markGuestRead(path);
      }
      toast.success(
        guestRead
          ? dictionary?.blog.markedAsUnread || "Marked as unread"
          : dictionary?.blog.markedAsRead || "Marked as read"
      );
      return;
    }

    try {
      const response = await readMutation.mutateAsync({ path, read });
      setAccountRead(response.read);
      toast.success(
        response.read
          ? dictionary?.blog.markedAsRead || "Marked as read"
          : dictionary?.blog.markedAsUnread || "Marked as unread"
      );
    } catch {
      toast.error(dictionary?.blog.error || "Error");
    }
  };

  const handleBookmark = async () => {
    if (!user) {
      requireAuth({ type: PendingActionType.Bookmark, payload: { path } });
      return;
    }

    try {
      const response = await bookmarkMutation.mutateAsync({ path });
      toast.success(
        response.bookmarked
          ? dictionary?.blog.bookmarked || "Saved to your bookmarks"
          : dictionary?.blog.bookmarkRemoved || "Removed from your bookmarks"
      );
    } catch {
      toast.error(dictionary?.blog.error || "Error");
    }
  };

  const actions = dictionary?.blog.actions;

  const likeButtonProps = {
    liked,
    likeCount,
    handleLike,
    likeMutation,
    likeLabel: actions?.like ?? "Like post",
    unlikeLabel: actions?.unlike ?? "Unlike post",
  };

  const readButtonProps = {
    read,
    handleRead,
    readMutation,
    markReadLabel: actions?.markRead ?? "Mark post as read",
    markUnreadLabel: actions?.markUnread ?? "Mark post as unread",
  };

  const commentCount = commentsData?.comments?.length || 0;

  return (
    <div className={`flex items-center ${className}`}>
      <LikeButton {...likeButtonProps} />
      <CommentButton
        commentCount={commentCount}
        label={actions?.comment ?? "Comment on post"}
      />
      <BookmarkButton
        bookmarked={bookmarked}
        handleBookmark={handleBookmark}
        disabled={bookmarkMutation.isPending}
        bookmarkLabel={actions?.bookmark ?? "Bookmark post"}
        removeLabel={actions?.removeBookmark ?? "Remove bookmark"}
      />
      <ReadButton {...readButtonProps} />
    </div>
  );
}
