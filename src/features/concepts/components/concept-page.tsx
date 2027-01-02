import type { ReactNode } from "react";
import Link from "next/link";
import { Map as MapIcon } from "lucide-react";

import { ArkanaStrip } from "@/components/arkana-strip";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { HeroBand } from "@/components/hero-band";
import { buttonVariants } from "@/components/ui/button";
import { PostMarkdown } from "@/components/ui/post-content/post-markdown";
import { SectionDivider } from "@/components/ui/section-divider";
import { AREAS } from "@/lib/concepts/layout";
import type { Concept } from "@/lib/concepts/types";
import { getAllPosts } from "@/lib/posts";
import { withLocalePath } from "@/lib/site-config";
import { LearnRail } from "./learn-rail";

const AREA_LABELS: Record<Concept["area"], string> = {
  mathematics: "Mathematics",
  cryptography: "Cryptography",
  "zero-knowledge": "Zero knowledge",
  blockchain: "Blockchain",
  computing: "Computing",
};

interface ConceptPageProps {
  concept: Concept;
  concepts: Concept[];
}

export async function ConceptPage({ concept, concepts }: ConceptPageProps) {
  const find = (slug: string) => concepts.find((c) => c.slug === slug);
  const needs = concept.requires.flatMap((slug) => find(slug) ?? []);
  const family = concept.kindOf ? find(concept.kindOf) : undefined;
  const examples = concepts.filter((c) => c.kindOf === concept.slug);
  const opens = concepts.filter((c) => c.requires.includes(concept.slug));

  // In the concept's own order; an article that is hidden or missing is left out.
  const posts = await getAllPosts("en");
  const articles = concept.taughtBy.flatMap(
    (path) => posts.find((post) => post.slug === path) ?? []
  );

  return (
    <article className="container mx-auto max-w-3xl pb-8">
      {/* No photo, unlike an article: a concept is a reference page. */}
      <header className="mb-10">
        <HeroBand color={AREAS[concept.area].hue}>
          <div className="px-4 pb-10 pt-8 md:px-6 md:pb-16 lg:px-8">
            <Breadcrumbs
              lang="en"
              items={[
                { label: "concepts", href: withLocalePath("en", "concepts") },
                { label: concept.title },
              ]}
              className="mb-12 md:mb-16 xl:ml-[max(0rem,calc((100%-48rem)/2))]"
            />
            <div className="flex flex-col gap-10 xl:grid xl:grid-cols-[1fr_minmax(0,48rem)_1fr] xl:gap-x-10">
              <aside className="order-2 mx-auto grid w-full max-w-3xl grid-cols-2 items-start gap-x-8 gap-y-7 xl:order-1 xl:col-start-1 xl:row-start-1 xl:mx-0 xl:flex xl:w-44 xl:max-w-none xl:flex-col xl:justify-self-end">
                <Fact label="Area">{AREA_LABELS[concept.area]}</Fact>
                {needs.length > 0 && (
                  <Fact label="You need first">
                    <ConceptLinks concepts={needs} />
                  </Fact>
                )}
                {family && (
                  <Fact label="A kind of">
                    <ConceptLinks concepts={[family]} />
                  </Fact>
                )}
                {examples.length > 0 && (
                  <Fact label="Examples">
                    <ConceptLinks concepts={examples} />
                  </Fact>
                )}
              </aside>

              <div className="order-1 mx-auto w-full max-w-3xl xl:order-2 xl:col-start-2 xl:row-start-1 xl:mx-0 xl:max-w-none">
                <h1 className="display-title mb-7 !text-[clamp(2.25rem,5vw,3.75rem)]">
                  {concept.title}
                </h1>
                <p className="mb-4 max-w-[58ch] text-xl leading-relaxed text-ink-muted">
                  {concept.summary}
                </p>
                {concept.aliases.length > 0 && (
                  <p className="mb-4 text-ink-faint">
                    Also known as {concept.aliases.join(", ")}
                  </p>
                )}
                <ArkanaStrip
                  content={concept.body}
                  lineColor="#ffffff"
                  className="!mb-8 !mt-6 !justify-start"
                />
                <Link
                  href={`${withLocalePath("en", "concepts")}?concept=${concept.slug}`}
                  className={buttonVariants()}
                >
                  <MapIcon aria-hidden="true" />
                  See it on the map
                </Link>
              </div>
            </div>
          </div>
        </HeroBand>
      </header>

      <div className="relative">
        <div className="prose prose-gray relative mb-8 max-w-none dark:prose-invert">
          <SectionDivider />
          <PostMarkdown content={concept.body} hiddenPostKeys={new Set()} />
        </div>

        <SectionDivider />

        {/* Where an article has its contents, in view all the way down. After
            the text on narrow screens, so the explanation comes first. */}
        {articles.length > 0 && (
          <aside
            aria-labelledby="learn-it-in"
            className="mb-10 xl:absolute xl:bottom-0 xl:left-full xl:top-0 xl:mb-0 xl:ml-10 xl:w-52"
          >
            <div className="xl:sticky xl:top-24 xl:max-h-[calc(100vh-7rem)] xl:overflow-y-auto">
              <LearnRail
                articles={articles.map(({ slug, title, readingTime }) => ({
                  slug,
                  title,
                  readingTime,
                }))}
              />
            </div>
          </aside>
        )}

        {opens.length > 0 && (
          <section>
            <h2 className="mb-4 text-xl font-semibold text-ink-heading">
              This opens up
            </h2>
            <ul className="!m-0 flex flex-wrap gap-3 !p-0">
              {opens.map((next) => (
                <li key={next.slug} className="!m-0 before:!content-none">
                  <Link
                    href={withLocalePath("en", `concepts/${next.slug}`)}
                    className={buttonVariants({ variant: "outline" })}
                  >
                    {next.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </article>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="eyebrow mb-1.5 font-semibold text-ink-faint">{label}</p>
      <div className="text-ink-heading">{children}</div>
    </div>
  );
}

function ConceptLinks({ concepts }: { concepts: Concept[] }) {
  return (
    <ul className="!m-0 !p-0">
      {concepts.map((concept) => (
        <li key={concept.slug} className="!m-0 before:!content-none">
          <Link
            href={withLocalePath("en", `concepts/${concept.slug}`)}
            className="underline-offset-4 hover:underline"
          >
            {concept.title}
          </Link>
        </li>
      ))}
    </ul>
  );
}
