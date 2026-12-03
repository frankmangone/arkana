"use client";

import { useMemo, useState } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { useBookmarks, useReadStatuses } from "@/lib/api/hooks/usePosts";
import { useRequireAuth } from "@/lib/auth/use-require-auth";
import type { Dictionary } from "@/lib/dictionaries";
import type { PostPreview } from "@/lib/posts";
import { BookmarksTab } from "./components/bookmarks-tab";
import { ProfileSidebar, type ProfileTab } from "./components/profile-sidebar";
import { ReadingListsTab } from "./components/reading-lists-tab";
import { computeListProgress, type ProfileReadingList } from "./list-progress";

interface ProfilePageProps {
  lang: string;
  dictionary: Dictionary;
  posts: PostPreview[];
  readingLists: ProfileReadingList[];
}

export function ProfilePage(props: ProfilePageProps) {
  const { lang, dictionary, posts, readingLists } = props;
  const { user, loading } = useAuth();
  const requireAuth = useRequireAuth();
  const [activeTab, setActiveTab] = useState<ProfileTab>("lists");

  const { data: bookmarks, isLoading } = useBookmarks({ enabled: !!user });

  // One request for the articles of every list; a post can sit in more than one list.
  const articlePaths = useMemo(
    () => [
      ...new Set(
        readingLists.flatMap((list) => list.items.map((item) => item.postPath))
      ),
    ],
    [readingLists]
  );
  const { data: readStatuses, isLoading: statusesLoading } = useReadStatuses({
    paths: articlePaths,
    enabled: !!user,
  });

  const startedLists = useMemo(
    () =>
      readingLists
        .map((list) => computeListProgress(list, readStatuses ?? {}))
        .filter((progress) => progress.readCount > 0),
    [readingLists, readStatuses]
  );

  const postsBySlug = useMemo(
    () => new Map(posts.map((post) => [post.slug, post])),
    [posts]
  );

  // A bookmark is stored by slug, so one without an article in this language
  // (removed, hidden, or not translated) simply has nothing to show.
  const bookmarkedPosts = useMemo(
    () =>
      (bookmarks ?? []).flatMap((bookmark) => {
        const post = postsBySlug.get(bookmark.path);
        return post ? [post] : [];
      }),
    [bookmarks, postsBySlug]
  );

  if (loading) {
    return null;
  }

  if (!user) {
    return (
      <div className="py-16 text-center">
        <button
          onClick={() => requireAuth()}
          className="cursor-pointer text-sm font-medium text-primary-800 hover:underline"
        >
          {dictionary.profile.signInPrompt}
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-8 py-10 md:grid-cols-[13rem_1fr] md:gap-10">
      <ProfileSidebar
        user={user}
        lang={lang}
        dictionary={dictionary}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        listCount={startedLists.length}
        bookmarkCount={bookmarkedPosts.length}
      />
      {activeTab === "lists" && (
        <ReadingListsTab
          lang={lang}
          dictionary={dictionary}
          started={startedLists}
          isLoading={statusesLoading}
          titleFor={(postPath) => postsBySlug.get(postPath)?.title}
        />
      )}
      {activeTab === "bookmarks" && (
        <BookmarksTab
          lang={lang}
          dictionary={dictionary}
          posts={bookmarkedPosts}
          isLoading={isLoading}
        />
      )}
    </div>
  );
}
