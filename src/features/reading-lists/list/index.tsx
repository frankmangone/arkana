import { countStartedModules, ReadingList } from "@/lib/reading-lists";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getPostsFromReadingList } from "../view/fetch";
import { ReadingListCard } from "./components/reading-list-card";
import { formatReadingTime, sumReadingTimeMinutes } from "../reading-time";
import type { Dictionary } from "@/lib/dictionaries";

interface ReadingListsPageProps {
  dictionary: Dictionary;
  lang: string;
  readingLists: ReadingList[];
}

export async function ReadingListsPage(props: ReadingListsPageProps) {
  const { lang, dictionary, readingLists } = props;

  // Total reading time per list, summed from each article's reading time
  const totalReadingTimes = await Promise.all(
    readingLists.map(async (list) => {
      const posts = await getPostsFromReadingList({ readingList: list, lang });
      return formatReadingTime(sumReadingTimeMinutes(posts));
    })
  );

  return (
    <div className="container">
      <PageHeader
        lang={lang}
        title={dictionary.readingLists.list.title}
        description={dictionary.readingLists.list.description}
      />

      {readingLists.length === 0 && (
        <EmptyState
          title={dictionary.readingLists.list.noLists}
          description={dictionary.readingLists.list.noListsDescription}
        />
      )}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {readingLists.map((list, index) => (
          <ReadingListCard
            key={list.slug}
            list={list}
            lang={lang}
            dictionary={dictionary}
            moduleCount={countStartedModules(list)}
            totalReadingTime={totalReadingTimes[index]}
          />
        ))}
      </div>
    </div>
  );
}
