import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import type { Dictionary } from "@/lib/dictionaries";
import { CoverBackdrop } from "@/components/ui/cover-backdrop";
import { withLocalePath } from "@/lib/site-config";
import type { ListProgress } from "../list-progress";

interface ProgressRowProps {
  progress: ListProgress;
  lang: string;
  dictionary: Dictionary;
  /** Title of an article by its post path, for the "next" link. */
  titleFor: (postPath: string) => string | undefined;
  /** Styles the row's own box (border, padding), so the backdrop reaches its edges. */
  className?: string;
  /**
   * The reader left the next article partway. The row then offers to resume
   * it instead of just pointing to it.
   */
  resume?: boolean;
}

export function ProgressRow(props: ProgressRowProps) {
  const { progress, lang, dictionary, titleFor, className, resume } = props;
  const { list, readCount, total, next, complete } = progress;

  const count = dictionary.profile.readOf
    .replace("{read}", String(readCount))
    .replace("{total}", String(total));

  return (
    <div className={`relative overflow-hidden py-5 ${className ?? ""}`}>
      <CoverBackdrop src={list.coverImage} />
      <div className="relative">
        <div className="flex items-baseline justify-between gap-4">
          <Link
            href={withLocalePath(lang, `reading-lists/${list.slug}`)}
            className="text-base font-semibold tracking-tight text-ink-heading transition-colors hover:text-primary-800"
          >
            {list.title}
          </Link>
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium tabular-nums text-ink-body">
            {complete && (
              <CheckCircle2 className="h-3.5 w-3.5 text-primary-700" />
            )}
            {count}
          </span>
        </div>

        <div
          role="progressbar"
          aria-label={list.title}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={readCount}
          className="mt-3 flex h-1 gap-[3px]"
        >
          {/* One segment per article, so the bar reads as "articles done" rather than a loading meter. */}
          {Array.from({ length: total }, (_, index) => (
            <div
              key={index}
              className={`h-full flex-1 rounded-full ${
                index < readCount ? "bg-primary-700" : "bg-rule-strong"
              }`}
            />
          ))}
        </div>

        {next && (
          <p className="mt-3 flex items-baseline gap-1.5 text-sm text-ink-muted">
            <span>
              {resume ? dictionary.profile.resume : dictionary.profile.next}
              :
            </span>
            <Link
              href={withLocalePath(
                lang,
                `reading-lists/${list.slug}/${next.slug}`
              )}
              className="truncate text-primary-800 underline-offset-4 transition-colors hover:text-primary-900 hover:underline"
            >
              {titleFor(next.postPath) ?? next.slug}
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
