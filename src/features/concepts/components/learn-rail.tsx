"use client";

import Link from "next/link";
import { useAllReads } from "@/lib/reads/use-reads";
import { withLocalePath } from "@/lib/site-config";

export interface RailArticle {
  slug: string;
  title: string;
  readingTime?: string;
}

/**
 * The articles that teach a concept, marked like the map: a hollow diamond is
 * unread, a filled one read. Reading any one of them learns the concept.
 */
export function LearnRail({ articles }: { articles: RailArticle[] }) {
  const read = new Set(useAllReads()?.map((entry) => entry.path));
  const learned = articles.some((article) => read.has(article.slug));

  return (
    <>
      <h2 id="learn-it-in" className="eyebrow mb-1.5 text-primary-800">
        Learn it in
      </h2>
      <p className="!m-0 !mb-4 text-sm text-ink-muted">
        {learned
          ? "You’ve learned this."
          : articles.length > 1
            ? "Any one of these is enough."
            : "This one is enough."}
      </p>
      <ol className="!m-0 !list-none !p-0">
        {articles.map((article, i) => (
          <li
            key={article.slug}
            className="relative !m-0 !pb-5 !pl-6 before:!content-none last:!pb-0"
          >
            <span
              aria-hidden="true"
              className={`absolute left-px top-1 size-2.5 rotate-45 border ${
                read.has(article.slug)
                  ? "border-primary-800 bg-primary-800"
                  : "border-ink-faint"
              }`}
            />
            {/* The line on to the next one. */}
            {i < articles.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-1.5 top-5 border-l border-rule"
              />
            )}
            <Link
              href={withLocalePath("en", `blog/${article.slug}`)}
              className="group block"
            >
              <span className="block text-sm leading-snug text-ink-heading transition-colors group-hover:text-primary-800">
                {article.title}
              </span>
              <span className="mt-1 block text-xs text-ink-faint">
                {article.readingTime}
                {read.has(article.slug) && " · read"}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </>
  );
}
