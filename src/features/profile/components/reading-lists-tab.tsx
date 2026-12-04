"use client";

import { EmptyState } from "@/components/empty-state";
import { ArkanaSpinner } from "@/components/ui/arkana-spinner";
import type { Dictionary } from "@/lib/dictionaries";
import { useReadingPositions } from "@/lib/reads/use-reading-positions";
import type { ListProgress } from "../list-progress";
import { ProgressRow } from "./progress-row";

interface ReadingListsTabProps {
  lang: string;
  dictionary: Dictionary;
  /** Lists with at least one article read. */
  started: ListProgress[];
  isLoading: boolean;
  titleFor: (postPath: string) => string | undefined;
}

export function ReadingListsTab(props: ReadingListsTabProps) {
  const { lang, dictionary, started, isLoading, titleFor } = props;
  const positions = useReadingPositions();

  const inProgress = started.filter((progress) => !progress.complete);
  const completed = started.filter((progress) => progress.complete);

  const group = (heading: string, items: ListProgress[]) => (
    <section className="mb-8">
      <h2 className="eyebrow mb-3.5">{heading}</h2>
      <div className="h-px bg-rule" />
      <div className="divide-y divide-rule">
        {items.map((progress) => (
          <ProgressRow
            key={progress.list.slug}
            progress={progress}
            lang={lang}
            dictionary={dictionary}
            titleFor={titleFor}
            resume={!!progress.next && progress.next.postPath in positions}
          />
        ))}
      </div>
    </section>
  );

  return (
    <div role="tabpanel">
      {isLoading ? (
        <div className="flex justify-center py-12">
          <ArkanaSpinner />
        </div>
      ) : started.length === 0 ? (
        <EmptyState
          title={dictionary.profile.noInProgress}
          description={dictionary.profile.noInProgressDescription}
        />
      ) : (
        <>
          {inProgress.length > 0 &&
            group(dictionary.profile.inProgress, inProgress)}
          {completed.length > 0 && group(dictionary.profile.completed, completed)}
        </>
      )}
    </div>
  );
}
