import { ReadingListCard } from "@/features/reading-lists/list/components/reading-list-card";
import {
  formatReadingTime,
  sumReadingTimeMinutes,
} from "@/features/reading-lists/reading-time";
import type { ReadingList } from "@/lib/reading-lists";
import { countStartedModules } from "@/lib/reading-lists/common";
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

// Rendered on the server, so the pick is made once per build: the homepage
// changes its questions from deploy to deploy.
function pickOne(options: string[] | undefined): string | undefined {
  return options?.[Math.floor(Math.random() * options.length)];
}

// Cards are 1, 2, 3 or 5 to a row, less the 1rem gaps. A flex row rather than a
// grid, so a short row (fewer lists in a language) sits centered.
const ROW_CLASSNAME = "flex flex-wrap justify-center gap-4";
// h-auto lets the row stretch cards to a shared height.
const CARD_CLASSNAME =
  "h-auto w-full sm:w-[calc((100%-1rem)/2)] lg:min-h-64 lg:w-[calc((100%-2rem)/3)] xl:min-h-84 xl:w-[calc((100%-4rem)/5)]";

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
      <div className={ROW_CLASSNAME}>
        {[...readingLists]
          .sort((a, b) => rank(a.slug) - rank(b.slug))
          .map((list) => (
            <ReadingListCard
              key={list.slug}
              list={list}
              lang={lang}
              dictionary={dictionary}
              moduleCount={countStartedModules(list)}
              totalReadingTime={formatReadingTime(
                sumReadingTimeMinutes(
                  list.items.flatMap(
                    (item) => postsBySlug.get(item.postPath) ?? []
                  )
                )
              )}
              question={pickOne(list.questions) ?? questions[list.slug]}
              className={CARD_CLASSNAME}
            />
          ))}
      </div>
    </section>
  );
}
