import type { PostMetadata } from "@/lib/types";

/**
 * The value of a post page's <title>. Authors can set `titleTag` in the
 * frontmatter to show search engines and browser tabs something other than
 * the article's title, which is the default.
 */
export function postPageTitle({
  title,
  titleTag,
}: Pick<PostMetadata, "title" | "titleTag">): string {
  return `${titleTag || title} | Arkana`;
}
