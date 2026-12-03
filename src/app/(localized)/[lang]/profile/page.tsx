import { ProfilePage } from "@/features/profile";
import { MainLayout } from "@/components/layouts/main-layout";
import { getDictionary } from "@/lib/dictionaries";
import { getAllPosts } from "@/lib/posts";
import { getAllReadingLists } from "@/lib/reading-lists";

export { generateStaticParams } from "./static-params";
export { generateMetadata } from "./metadata";

interface PageProps {
  params: Promise<{ lang: string }>;
}

export default async function Page({ params }: PageProps) {
  const { lang } = await params;
  const dictionary = await getDictionary(lang);
  const posts = await getAllPosts(lang);
  const readingLists = getAllReadingLists(lang).map((list) => ({
    slug: list.slug,
    title: list.title,
    coverImage: list.coverImage,
    items: list.items.map((item) => ({
      slug: item.slug,
      postPath: item.postPath,
    })),
  }));

  return (
    <MainLayout lang={lang}>
      <ProfilePage
        lang={lang}
        dictionary={dictionary}
        posts={posts}
        readingLists={readingLists}
      />
    </MainLayout>
  );
}
