import { LatestArticles } from "./components/latest-articles";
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
  const readingLists = toProfileReadingLists(getAllReadingLists(lang));
  const titles = Object.fromEntries(
    allPosts.map((post) => [post.slug, post.title])
  );

  return (
    <>
      <IntroSection lang={lang} dictionary={dict} />
      <ContinueReadingCard
        lang={lang}
        dictionary={dict}
        readingLists={readingLists}
        titles={titles}
      />
      <LatestArticles lang={lang} allPosts={allPosts} dictionary={dict} />
    </>
  );
}
