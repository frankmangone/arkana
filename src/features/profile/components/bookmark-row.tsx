import Link from "next/link";
import { TintedThumbnail } from "@/components/ui/tinted-thumbnail";
import { resolveThumbnailUrl, withLocalePath } from "@/lib/site-config";
import { formatDate } from "@/lib/utils";
import type { PostPreview } from "@/lib/posts";

interface BookmarkRowProps {
  post: PostPreview;
  lang: string;
}

export function BookmarkRow({ post, lang }: BookmarkRowProps) {
  const meta = [
    formatDate(post.date, lang),
    post.readingTime,
    post.author.name,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link
      href={withLocalePath(lang, `blog/${post.slug}`)}
      className="group flex items-center gap-4 py-4"
    >
      <div className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-[4px] border border-rule">
        <TintedThumbnail
          src={resolveThumbnailUrl(post.thumbnail)}
          alt=""
          sizes="72px"
        />
      </div>
      <div className="min-w-0">
        <h2 className="line-clamp-2 text-base font-semibold tracking-tight text-ink-heading transition-colors group-hover:text-primary-800">
          {post.title}
        </h2>
        <p className="mt-0.5 text-xs leading-normal text-ink-faint">{meta}</p>
      </div>
    </Link>
  );
}
