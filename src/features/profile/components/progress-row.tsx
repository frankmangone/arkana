import Link from "next/link";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import type { Dictionary } from "@/lib/dictionaries";
import { withLocalePath } from "@/lib/site-config";
import type { ListProgress } from "../list-progress";

interface ProgressRowProps {
  progress: ListProgress;
  lang: string;
  dictionary: Dictionary;
  /** Title of an article by its post path, for the "next" link. */
  titleFor: (postPath: string) => string | undefined;
}

export function ProgressRow(props: ProgressRowProps) {
  const { progress, lang, dictionary, titleFor } = props;
  const { list, readCount, total, next, complete } = progress;

  const count = dictionary.profile.readOf
    .replace("{read}", String(readCount))
    .replace("{total}", String(total));

  return (
    <div className="py-5">
      <div className="flex items-baseline justify-between gap-4">
        <Link
          href={withLocalePath(lang, `reading-lists/${list.slug}`)}
          className="text-base font-semibold tracking-tight text-ink-heading transition-colors hover:text-primary-800"
        >
          {list.title}
        </Link>
        <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-ink-faint">
          {complete && <CheckCircle2 className="h-3.5 w-3.5 text-primary-700" />}
          {count}
        </span>
      </div>

      <div
        role="progressbar"
        aria-label={list.title}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={readCount}
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-primary-50"
      >
        <div
          className="h-full rounded-full bg-primary-700"
          style={{ width: `${total > 0 ? (readCount / total) * 100 : 0}%` }}
        />
      </div>

      {next && (
        <Link
          href={withLocalePath(lang, `reading-lists/${list.slug}/${next.slug}`)}
          className="group mt-3 flex items-center gap-2 text-sm"
        >
          <span className="eyebrow">{dictionary.profile.next}</span>
          <span className="truncate text-ink-body transition-colors group-hover:text-primary-800">
            {titleFor(next.postPath) ?? next.slug}
          </span>
          <ArrowUpRight className="h-4 w-4 shrink-0 text-primary-700" />
        </Link>
      )}
    </div>
  );
}
