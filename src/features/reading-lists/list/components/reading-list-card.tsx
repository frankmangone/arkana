import Link from "next/link";
import { BookOpen, Clock, Layers } from "lucide-react";
import { ReadingListItem } from "@/lib/reading-lists";
import { Badge } from "@/components/ui/badge";
import { CoverBackdrop } from "@/components/ui/cover-backdrop";
import { cn } from "@/lib/utils";
import type { Dictionary } from "@/lib/dictionaries";
import { withLocalePath } from "@/lib/site-config";
import { ReadingProgress } from "./reading-progress";

interface ReadingList {
  slug: string;
  title: string;
  description?: string;
  coverImage?: string;
  ongoing?: boolean;
  items: Array<ReadingListItem>;
}

interface ReadingListCardProps {
  list: ReadingList;
  lang: string;
  dictionary: Dictionary;
  moduleCount: number;
  totalReadingTime: string;
  /** Leads the card in place of the title and description. */
  question?: string;
  className?: string;
}

export function ReadingListCard(props: ReadingListCardProps) {
  const {
    list,
    lang,
    dictionary,
    moduleCount,
    totalReadingTime,
    question,
    className,
  } = props;
  const articleCount = list.items.length;

  return (
    <div
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-md border border-rule transition-[border-color,box-shadow,transform] hover:-translate-y-[3px] hover:border-primary-700 hover:shadow-[0_14px_32px_rgb(0_0_0/0.55)] motion-reduce:hover:translate-y-0",
        className
      )}
    >
      <Link
        href={withLocalePath(lang, `reading-lists/${list.slug}`)}
        className="relative flex min-h-56 flex-1 flex-col"
      >
        <CoverBackdrop src={list.coverImage} variant="full" />
        {/* Darkens the cover on hover so the text stays readable over it */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/80 via-black/45 via-60% to-black/20 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
        />

        {list.ongoing && (
          <Badge
            variant="outline"
            className="absolute right-3 top-3 z-10 bg-surface-page/80 backdrop-blur-sm"
          >
            {dictionary.readingLists.ongoing}
          </Badge>
        )}

        <div className="relative flex flex-1 flex-col p-5 pt-12 [text-shadow:0_1px_3px_rgb(0_0_0/0.9),0_0_18px_rgb(0_0_0/0.7)]">
          {question ? (
            <>
              <p className="mb-2 text-xs font-medium text-ink-muted">
                {list.title}
              </p>
              <h3 className="mb-4 text-balance text-[1.3rem] font-semibold leading-snug tracking-tight text-ink-heading">
                {question}
              </h3>
            </>
          ) : (
            <>
              <h2 className="mb-2 text-xl font-semibold tracking-tight text-ink-heading">
                {list.title}
              </h2>
              <p className="mb-4 line-clamp-2 text-sm text-ink-muted">
                {list.description}
              </p>
            </>
          )}

          <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
            <span className="inline-flex items-center">
              <Layers className="mr-1.5 h-3.5 w-3.5" />
              {moduleCount}{" "}
              {moduleCount === 1
                ? dictionary.readingLists.moduleSingular
                : dictionary.readingLists.modulePlural}
            </span>
            <span className="inline-flex items-center">
              <BookOpen className="mr-1.5 h-3.5 w-3.5" />
              {articleCount}{" "}
              {articleCount === 1
                ? dictionary.readingLists.article
                : dictionary.readingLists.articles}
            </span>
            <span className="inline-flex items-center">
              <Clock className="mr-1.5 h-3.5 w-3.5" />
              {totalReadingTime}
            </span>
            <ReadingProgress
              slugs={list.items.map((item) => item.postPath)}
              readLabel={dictionary.readingLists.read}
            />
          </div>
        </div>
      </Link>
    </div>
  );
}
