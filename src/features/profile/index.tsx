"use client";

import { useMemo, useState } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { useBookmarks } from "@/lib/api/hooks/usePosts";
import { useRequireAuth } from "@/lib/auth/use-require-auth";
import type { Dictionary } from "@/lib/dictionaries";
import type { PostPreview } from "@/lib/posts";
import { BookmarksTab } from "./components/bookmarks-tab";
import { ProfileSidebar, type ProfileTab } from "./components/profile-sidebar";

interface ProfilePageProps {
  lang: string;
  dictionary: Dictionary;
  posts: PostPreview[];
}

export function ProfilePage(props: ProfilePageProps) {
  const { lang, dictionary, posts } = props;
  const { user, loading } = useAuth();
  const requireAuth = useRequireAuth();
  const [activeTab, setActiveTab] = useState<ProfileTab>("bookmarks");

  const { data: bookmarks, isLoading } = useBookmarks({ enabled: !!user });

  // A bookmark is stored by slug, so one without an article in this language
  // (removed, hidden, or not translated) simply has nothing to show.
  const bookmarkedPosts = useMemo(() => {
    const postsBySlug = new Map(posts.map((post) => [post.slug, post]));
    return (bookmarks ?? []).flatMap((bookmark) => {
      const post = postsBySlug.get(bookmark.path);
      return post ? [post] : [];
    });
  }, [bookmarks, posts]);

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
        bookmarkCount={bookmarkedPosts.length}
      />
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
