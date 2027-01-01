// Unlisted, like the concept pages. A list until the map is built.
import type { Metadata } from "next";
import Link from "next/link";
import { MainLayout } from "@/components/layouts/main-layout";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getConcepts } from "@/lib/concepts/data";
import { withLocalePath } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Concepts | Arkana",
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
  const concepts = getConcepts();

  return (
    <MainLayout lang={lang}>
      <div className="container">
        <PageHeader
          lang={lang}
          title="Concepts"
          description="Short pages on the ideas behind the articles."
        />
        {concepts.length === 0 ? (
          <EmptyState
            title="There are no concepts yet"
            description="They will show up here once published."
          />
        ) : (
          <ul className="!m-0 grid gap-3 !p-0 sm:grid-cols-2 lg:grid-cols-3">
            {concepts.map((concept) => (
              <li key={concept.slug} className="!m-0 before:!content-none">
                <Link
                  href={withLocalePath("en", `concepts/${concept.slug}`)}
                  className="block h-full border border-rule p-4 transition-colors hover:border-primary-700"
                >
                  <span className="block font-semibold text-ink-heading">
                    {concept.title}
                  </span>
                  <span className="mt-1 block text-ink-muted">
                    {concept.summary}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </MainLayout>
  );
}
