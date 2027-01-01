// Unlisted: reachable by URL, but not linked from the site, not in the
// sitemap and hidden from search engines. English only.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MainLayout } from "@/components/layouts/main-layout";
import { ConceptPage } from "@/features/concepts/components/concept-page";
import { getConcepts } from "@/lib/concepts/data";

export function generateStaticParams() {
  const concepts = getConcepts();
  // A static export rejects an empty list; "none" renders as not found.
  const slugs = concepts.length ? concepts.map((c) => c.slug) : ["none"];
  return slugs.map((concept) => ({ lang: "en", concept }));
}

interface PageProps {
  params: Promise<{ lang: string; concept: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { concept: slug } = await params;
  const concept = getConcepts().find((c) => c.slug === slug);
  if (!concept) return {};
  return {
    title: `${concept.title} | Arkana`,
    description: concept.summary,
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }: PageProps) {
  const { lang, concept: slug } = await params;
  const concepts = getConcepts();
  const concept = concepts.find((c) => c.slug === slug);
  if (!concept) notFound();

  return (
    <MainLayout lang={lang}>
      <ConceptPage concept={concept} concepts={concepts} />
    </MainLayout>
  );
}
