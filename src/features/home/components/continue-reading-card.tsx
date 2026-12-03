"use client";

import { useMemo } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { ProgressRow } from "@/features/profile/components/progress-row";
import type { ProfileReadingList } from "@/features/profile/list-progress";
import { useRecentReads } from "@/lib/api/hooks/usePosts";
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
  const { user } = useAuth();
  const { data: reads } = useRecentReads({ enabled: !!user });

  const progress = useMemo(
    () => (user && reads ? pickContinueReading(readingLists, reads) : null),
    [user, reads, readingLists]
  );

  if (!progress) {
    return null;
  }

  return (
    <section className="mx-auto max-w-6xl px-4 pt-8 md:px-6 md:pt-10 lg:px-8">
      <p className="eyebrow mb-4 font-semibold text-ink-faint">
        {dictionary.home.continueReading.title}
      </p>
      <div className="rounded-md border border-rule px-5">
        <ProgressRow
          progress={progress}
          lang={lang}
          dictionary={dictionary}
          titleFor={(postPath) => titles[postPath]}
        />
      </div>
    </section>
  );
}
