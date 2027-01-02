// Unlisted, like the concept pages: the map of what a reader knows.
import type { Metadata } from "next";
import { MainLayout } from "@/components/layouts/main-layout";
import { ConceptMap } from "@/features/concepts/components/concept-map";
import { getConcepts } from "@/lib/concepts/data";
import { getAllPosts } from "@/lib/posts";

export const metadata: Metadata = {
  title: "Concept map | Arkana",
  robots: { index: false, follow: false },
};

export function generateStaticParams() {
  return [{ lang: "en" }];
}

interface PageProps {
  params: Promise<{ lang: string }>;
}

export default async function Page({ params }: PageProps) {
  const { lang } = await params;
  // The map never shows a concept's body, so it is not sent to the browser.
  const concepts = getConcepts().map((concept) => ({ ...concept, body: "" }));

  const taught = new Set(concepts.flatMap((concept) => concept.taughtBy));
  const articles = Object.fromEntries(
    (await getAllPosts("en"))
      .filter((post) => taught.has(post.slug))
      .map((post) => [post.slug, post.title])
  );

  return (
    <MainLayout lang={lang} wide>
      <ConceptMap concepts={concepts} articles={articles} />
    </MainLayout>
  );
}
