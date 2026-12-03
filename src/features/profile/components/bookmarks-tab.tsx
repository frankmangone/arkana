"use client";

import { EmptyState } from "@/components/empty-state";
import { ArkanaSpinner } from "@/components/ui/arkana-spinner";
import { PostCard } from "@/components/ui/post-card";
import type { Dictionary } from "@/lib/dictionaries";
import type { PostPreview } from "@/lib/posts";

interface BookmarksTabProps {
  lang: string;
  dictionary: Dictionary;
  posts: PostPreview[];
  isLoading: boolean;
}

export function BookmarksTab(props: BookmarksTabProps) {
  const { lang, dictionary, posts, isLoading } = props;

  return (
    <div role="tabpanel">
      <div className="eyebrow mb-3.5">{dictionary.profile.bookmarks}</div>
      <div className="mb-6 h-px bg-rule" />

      {isLoading ? (
        <div className="flex justify-center py-12">
          <ArkanaSpinner />
        </div>
      ) : posts.length === 0 ? (
        <EmptyState
          title={dictionary.profile.noBookmarks}
          description={dictionary.profile.noBookmarksDescription}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {posts.map((post) => (
            <PostCard key={post.slug} post={post} lang={lang} />
          ))}
        </div>
      )}
    </div>
  );
}
