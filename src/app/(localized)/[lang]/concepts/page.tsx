// Unlisted, like the concept pages: the map of what a reader knows.
import type { Metadata } from "next";
import { MainLayout } from "@/components/layouts/main-layout";
import { ConceptMap } from "@/features/concepts/components/concept-map";
import { getConcepts } from "@/lib/concepts/data";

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

  return (
    <MainLayout lang={lang} wide>
      <ConceptMap concepts={concepts} />
    </MainLayout>
  );
}
