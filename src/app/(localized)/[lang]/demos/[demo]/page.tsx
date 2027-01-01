// Unlisted: reachable by URL, but not linked from the site, not in the
// sitemap and hidden from search engines. English only.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MainLayout } from "@/components/layouts/main-layout";
import { DemoPlayer } from "@/features/demos/components/demo-player";
import { DEMOS } from "@/features/demos/registry";

export function generateStaticParams() {
  return Object.keys(DEMOS).map((demo) => ({ lang: "en", demo }));
}

interface PageProps {
  params: Promise<{ lang: string; demo: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { demo } = await params;
  const exercise = DEMOS[demo];
  if (!exercise) return {};
  const title = `${exercise.title} | Arkana`;
  const description = exercise.story[0];
  return {
    title,
    description,
    openGraph: { title, description },
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }: PageProps) {
  const { lang, demo } = await params;
  if (!(demo in DEMOS)) notFound();

  return (
    <MainLayout lang={lang}>
      {/* The negative margin trims the layout's and footer's space below. */}
      <div className="container mx-auto -mb-14 max-w-2xl px-4 pt-12 lg:max-w-6xl">
        <DemoPlayer demo={demo} />
      </div>
    </MainLayout>
  );
}
