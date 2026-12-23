import Link from "next/link";
import { FeaturedPostCard } from "@/components/ui/featured-post-card";
import { PostCard } from "@/components/ui/post-card";
import { buttonVariants } from "@/components/ui/button";
import type { PostPreview } from "@/lib/posts";
import type { Dictionary } from "@/lib/dictionaries";
import { withLocalePath } from "@/lib/site-config";
import { SectionHeading } from "./section-heading";

interface ArticlesProps {
  lang: string;
  /** Full post archive, newest first. */
  allPosts: PostPreview[];
  dictionary: Dictionary;
}

const MORE_COUNT = 12;
const SECTION_CLASSNAME =
  "mx-auto max-w-[96rem] px-4 pt-18 md:px-6 md:pt-28 lg:px-8";

export function LatestArticle({ lang, allPosts, dictionary }: ArticlesProps) {
  const [latest] = allPosts;

  if (!latest) return null;

  return (
    <section className={SECTION_CLASSNAME}>
      <div className="mx-auto max-w-[68rem]">
        <SectionHeading title={dictionary.home.featuredPosts.title} />
        <FeaturedPostCard post={latest} lang={lang} variant="large" />
      </div>
    </section>
  );
}

interface MoreArticlesProps extends ArticlesProps {
  /** Spans the grid between the first and second rows of cards. */
  children?: React.ReactNode;
}

export function MoreArticles(props: MoreArticlesProps) {
  const { lang, allPosts, dictionary, children } = props;
  // Everything after the latest article, shown above.
  const posts = allPosts.slice(1, MORE_COUNT + 1);
  const blogUrl = withLocalePath(lang, "blog");

  if (posts.length === 0) return null;

  return (
    // No heading: these carry on from the latest article above.
    <section className="mx-auto max-w-[96rem] px-4 pt-6 md:px-6 lg:px-8">
      {/* Phones get the first six cards only (cards are divs) */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 max-md:[&>div:nth-of-type(n+7)]:hidden">
        {posts.map((post) => (
          <PostCard key={post.slug} post={post} lang={lang} />
        ))}
        {children}
      </div>
      <div className="mt-10 flex justify-center">
        <Link
          href={blogUrl}
          className={buttonVariants({
            variant: "outline",
            className: "h-11 px-6",
          })}
        >
          {dictionary.home.moreArticles.viewAll}
        </Link>
      </div>
    </section>
  );
}
