import { PageHeader } from "@/components/ui/page-header";
import { PostPreview } from "@/lib/posts";
import { BlogGrid } from "./components/blog-grid";
import type { Dictionary } from "@/lib/dictionaries";

interface BlogPageProps {
  lang: string;
  posts: PostPreview[];
  allPosts: PostPreview[];
  dictionary: Dictionary;
  /** Index into `allPosts` where `posts` starts - infinite scroll continues
   * forward from there. */
  startIndex?: number;
}

export function BlogPage({
  lang,
  posts,
  allPosts,
  dictionary,
  startIndex = 0,
}: BlogPageProps) {
  return (
    <div className="container pb-8">
      <PageHeader
        lang={lang}
        eyebrow={dictionary.home.recentPosts.title}
        title={dictionary.blog.title}
        className="pb-4"
      />

      <BlogGrid
        lang={lang}
        allPosts={allPosts}
        pagePosts={posts}
        startIndex={startIndex}
        labels={{
          searchPlaceholder: dictionary.search.placeholder,
          searchTags: dictionary.blog.searchTags,
          noTagsFound: dictionary.blog.noTagsFound,
          searching: dictionary.search.searching,
          noPosts: dictionary.blog.noPosts,
          noPostsDescription: dictionary.blog.noPostsDescription,
          clearSearch: dictionary.blog.clearSearch,
          endOfFeed: dictionary.common.endOfFeed,
        }}
      />
    </div>
  );
}
