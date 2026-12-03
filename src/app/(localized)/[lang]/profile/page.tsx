import { ProfilePage } from "@/features/profile";
import { MainLayout } from "@/components/layouts/main-layout";
import { getDictionary } from "@/lib/dictionaries";
import { getAllPosts } from "@/lib/posts";
import { getAllReadingLists } from "@/lib/reading-lists";
import { toProfileReadingLists } from "@/features/profile/list-progress";

export { generateStaticParams } from "./static-params";
export { generateMetadata } from "./metadata";

interface PageProps {
  params: Promise<{ lang: string }>;
}

export default async function Page({ params }: PageProps) {
  const { lang } = await params;
  const dictionary = await getDictionary(lang);
  const posts = await getAllPosts(lang);
  const readingLists = toProfileReadingLists(getAllReadingLists(lang));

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
