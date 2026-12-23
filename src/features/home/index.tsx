import { LatestArticle, MoreArticles } from "./components/latest-articles";
import { ReadingListPaths } from "./components/reading-list-paths";
import { SubscribeBanner } from "./components/subscribe-banner";
import { IntroSection } from "./components/intro-section";
import { getAllPosts } from "@/lib/posts";
import { getDictionary } from "@/lib/dictionaries";
import { getAllReadingLists } from "@/lib/reading-lists";
import { toProfileReadingLists } from "@/features/profile/list-progress";
import { ContinueReadingCard } from "./components/continue-reading-card";

interface HomePageProps {
  lang: string;
}

export async function HomePage(props: HomePageProps) {
  const { lang } = props;

  const dict = await getDictionary(lang);
  const allPosts = await getAllPosts(lang);
  const readingLists = getAllReadingLists(lang);
  const titles = Object.fromEntries(
    allPosts.map((post) => [post.slug, post.title])
  );

  return (
    <>
      <IntroSection
        lang={lang}
        dictionary={dict}
        publishedPaths={allPosts.map((post) => post.slug)}
      />
      <ContinueReadingCard
        lang={lang}
        dictionary={dict}
        readingLists={toProfileReadingLists(readingLists)}
        titles={titles}
      />
      <ReadingListPaths
        lang={lang}
        dictionary={dict}
        readingLists={readingLists}
        allPosts={allPosts}
      />
      <LatestArticle lang={lang} allPosts={allPosts} dictionary={dict} />
      <MoreArticles lang={lang} allPosts={allPosts} dictionary={dict}>
        <SubscribeBanner dictionary={dict} />
      </MoreArticles>
    </>
  );
}
