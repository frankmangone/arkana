import Link from "next/link";
import { BookOpen, Clock, Layers } from "lucide-react";
import { ReadingListItem } from "@/lib/reading-lists";
import { Badge } from "@/components/ui/badge";
import { CoverBackdrop } from "@/components/ui/cover-backdrop";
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
}

export function ReadingListCard(props: ReadingListCardProps) {
  const { list, lang, dictionary, moduleCount, totalReadingTime } = props;
  const articleCount = list.items.length;

  return (
    <div className="group relative flex h-full flex-col overflow-hidden rounded-md border border-rule transition-colors hover:border-rule-strong">
      <Link
        href={withLocalePath(lang, `reading-lists/${list.slug}`)}
        className="relative flex h-full min-h-56 flex-col"
      >
        <CoverBackdrop src={list.coverImage} variant="full" />

        {list.ongoing && (
          <Badge
            variant="outline"
            className="absolute right-3 top-3 z-10 bg-surface-page/80 backdrop-blur-sm"
          >
            {dictionary.readingLists.ongoing}
          </Badge>
        )}

        <div className="relative flex flex-1 flex-col p-5 pt-12">
          <h2 className="mb-2 text-xl font-semibold tracking-tight text-ink-heading transition-colors group-hover:text-primary-800">
            {list.title}
          </h2>

          <p className="mb-4 line-clamp-2 text-sm text-ink-muted">
            {list.description}
          </p>

          <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-faint">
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
