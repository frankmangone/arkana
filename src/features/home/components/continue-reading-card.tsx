"use client";

import { useMemo } from "react";
import { ProgressRow } from "@/features/profile/components/progress-row";
import type { ProfileReadingList } from "@/features/profile/list-progress";
import { useAllReads } from "@/lib/reads/use-reads";
import { useReadingPositions } from "@/lib/reads/use-reading-positions";
import type { Dictionary } from "@/lib/dictionaries";
import { pickContinueReading } from "../continue-reading";

interface ContinueReadingCardProps {
  lang: string;
  dictionary: Dictionary;
  readingLists: ProfileReadingList[];
  /** Article titles by post path, for the "next" link. */
  titles: Record<string, string>;
}

export function ContinueReadingCard(props: ContinueReadingCardProps) {
  const { lang, dictionary, readingLists, titles } = props;
  const reads = useAllReads();
  const positions = useReadingPositions();

  const progress = useMemo(
    () => (reads ? pickContinueReading(readingLists, reads) : null),
    [reads, readingLists]
  );

  if (!progress) {
    return null;
  }

  return (
    <section className="mx-auto max-w-[96rem] px-4 pt-8 md:px-6 md:pt-10 lg:px-8">
      <p className="eyebrow mb-4 font-semibold text-ink-faint">
        {dictionary.home.continueReading.title}
      </p>
      <ProgressRow
        progress={progress}
        lang={lang}
        dictionary={dictionary}
        titleFor={(postPath) => titles[postPath]}
        resume={!!progress.next && progress.next.postPath in positions}
        className="rounded-md border border-rule px-5"
      />
    </section>
  );
}
