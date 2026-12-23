import { ReadingListCard } from "@/features/reading-lists/list/components/reading-list-card";
import {
  formatReadingTime,
  sumReadingTimeMinutes,
} from "@/features/reading-lists/reading-time";
import type { ReadingList } from "@/lib/reading-lists";
import type { PostPreview } from "@/lib/posts";
import type { Dictionary } from "@/lib/dictionaries";
import { withLocalePath } from "@/lib/site-config";
import { SectionHeading } from "./section-heading";

interface ReadingListPathsProps {
  lang: string;
  dictionary: Dictionary;
  readingLists: ReadingList[];
  /** Full post archive, for each list's total reading time. */
  allPosts: PostPreview[];
}

// Five cards: one row from xl, 3 + 2 from lg, two per row from sm.
const GRID_CLASSNAME = [
  "grid grid-cols-1 gap-4",
  "sm:grid-cols-2 sm:[&>*:last-child:nth-child(odd)]:col-span-2",
  "lg:grid-cols-6 lg:[&>*]:col-span-2",
  "lg:[&>*:nth-child(4):nth-last-child(2)]:col-span-3 lg:[&>*:nth-child(5):last-child]:col-span-3",
  "xl:grid-cols-5 xl:[&>*]:!col-span-1",
].join(" ");

export function ReadingListPaths(props: ReadingListPathsProps) {
  const { lang, dictionary, readingLists, allPosts } = props;
  const questions: Record<string, string> =
    dictionary.home.readingLists.questions;
  // Listed in the order the questions are written; unknown lists go last.
  const order = Object.keys(questions);
  const rank = (slug: string) => {
    const index = order.indexOf(slug);
    return index === -1 ? order.length : index;
  };
  const postsBySlug = new Map(allPosts.map((post) => [post.slug, post]));

  if (readingLists.length === 0) return null;

  return (
    <section
      id="reading-lists"
      className="mx-auto max-w-[96rem] scroll-mt-16 px-4 pt-16 md:px-6 lg:px-8"
    >
      <SectionHeading
        title={dictionary.home.readingLists.title}
        link={{
          href: withLocalePath(lang, "reading-lists"),
          label: dictionary.home.readingLists.viewAll,
        }}
      />
      <div className={GRID_CLASSNAME}>
        {[...readingLists]
          .sort((a, b) => rank(a.slug) - rank(b.slug))
          .map((list) => (
            <ReadingListCard
              key={list.slug}
              list={list}
              lang={lang}
              dictionary={dictionary}
              moduleCount={list.modules.length}
              totalReadingTime={formatReadingTime(
                sumReadingTimeMinutes(
                  list.items.flatMap(
                    (item) => postsBySlug.get(item.postPath) ?? []
                  )
                )
              )}
              question={list.question ?? questions[list.slug]}
              className="lg:min-h-64 xl:min-h-84"
            />
          ))}
      </div>
    </section>
  );
}
