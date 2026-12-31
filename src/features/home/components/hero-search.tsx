"use client";

import { useState, type FocusEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, LoaderCircle, X } from "lucide-react";
import { useUnifiedSearch } from "@/lib/api/hooks";
import { withLocalePath, resolveThumbnailUrl } from "@/lib/site-config";
import type { Dictionary } from "@/lib/dictionaries";
import type { SearchHit } from "@/lib/api/services/search";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { TintedThumbnail } from "@/components/ui/tinted-thumbnail";
import { ArkanaPattern } from "@/components/ui/arkana-pattern";
import {
  MUTED_CROSS_GLYPH,
  MUTED_CROSS_COLOR,
} from "@/components/ui/end-of-feed";
import { searchInputClassName } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const RESULT_LIMIT = 3;
const DEBOUNCE_MS = 500;
const PANEL_LINK_CLASSNAME =
  "block text-center px-4 py-3 text-sm font-medium text-primary-800 transition-colors hover:bg-white/5";

interface HeroSearchProps {
  lang: string;
  dictionary: Dictionary;
  /** Paths of the published articles; other hits are not shown. */
  publishedPaths: string[];
}

// Meilisearch wraps matched terms in <em> tags. Render them as styled spans
// instead of injecting HTML.
function renderExcerpt(excerpt: string) {
  return excerpt.split(/<em>(.*?)<\/em>/g).map((part, index) =>
    index % 2 === 1 ? (
      <span key={index} className="text-primary-800 font-semibold not-italic">
        {part}
      </span>
    ) : (
      part
    )
  );
}

function ResultCard({ hit, lang }: { hit: SearchHit; lang: string }) {
  return (
    <Link
      href={withLocalePath(lang, `blog/${hit.path}`)}
      className="group flex items-stretch gap-4 transition-colors hover:bg-white/5"
    >
      <div className="relative min-h-20 w-24 shrink-0 self-stretch overflow-hidden border-r border-rule">
        <TintedThumbnail
          src={resolveThumbnailUrl(hit.thumbnail)}
          alt={hit.title}
          sizes="96px"
        />
      </div>
      <div className="min-w-0 py-3 pr-4">
        <h3 className="line-clamp-1 text-sm font-semibold text-ink-heading transition-colors group-hover:text-primary-800">
          {hit.title}
        </h3>
        <p className="line-clamp-2 text-xs text-ink-muted">
          {renderExcerpt(hit.excerpt)}
        </p>
      </div>
    </Link>
  );
}

// Same muted glyph as the blog page's empty grid.
function EmptyResults({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-6 text-center">
      <ArkanaPattern
        elements={MUTED_CROSS_GLYPH}
        canvasSize={36}
        lineColor={MUTED_CROSS_COLOR}
        backgroundColor="transparent"
      />
      <p className="text-sm text-ink-muted">{message}</p>
    </div>
  );
}

export function HeroSearch(props: HeroSearchProps) {
  const { lang, dictionary, publishedPaths } = props;
  const router = useRouter();
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);

  const query = useDebouncedValue(term, DEBOUNCE_MS);
  // The blog page's search, so "see all" opens with this query already cached.
  const { data, isFetching, isError } = useUnifiedSearch({
    query,
    tags: [],
    lang,
  });

  const showPanel = open && term.trim().length > 0;
  const firstPage = data?.pages[0];
  // The search index also holds hidden articles, so keep only hits that have
  // a published page, as the blog page does.
  const published = new Set(publishedPaths);
  const found = firstPage?.hits ?? [];
  const visible = found.filter((hit) => published.has(hit.path));
  const hits = visible.slice(0, RESULT_LIMIT);
  const total =
    (firstPage?.estimatedTotalHits ?? 0) - (found.length - visible.length);
  // Loading spans the debounce window too, not just the fetch itself -
  // otherwise the input feels dead between the first keystroke and the
  // debounced request firing.
  const loading =
    showPanel && !isError && (term.trim() !== query.trim() || isFetching);

  const resultsUrl = withLocalePath(
    lang,
    `blog?q=${encodeURIComponent(term.trim())}`
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (term.trim()) router.push(resultsUrl);
  };

  const handleBlur = (event: FocusEvent<HTMLFormElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  };

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      onFocus={() => setOpen(true)}
      onBlur={handleBlur}
      onKeyDown={(event) => {
        if (event.key === "Escape") setTerm("");
      }}
      className="relative max-w-sm flex-[1_1_16rem]"
    >
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
        <input
          type="search"
          value={term}
          onChange={(event) => {
            setTerm(event.target.value);
            setOpen(true);
          }}
          placeholder={dictionary.search.placeholder}
          aria-label={dictionary.search.placeholder}
          className={cn(
            searchInputClassName,
            "cursor-pointer pr-11 focus:cursor-text"
          )}
        />
        {loading ? (
          <LoaderCircle className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-ink-muted" />
        ) : (
          term.length > 0 && (
            <button
              type="button"
              onClick={() => setTerm("")}
              aria-label={dictionary.search.clear}
              className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[3px] text-primary-700 transition-colors hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {showPanel && (
        <div className="absolute left-0 top-full z-20 mt-2 w-[max(100%,min(30rem,calc(100vw-2rem)))] divide-y divide-rule overflow-hidden rounded-md border border-rule bg-surface-overlay shadow-[0_18px_40px_rgb(0_0_0/0.55)]">
          {isError ? (
            // The blog page can still search the shipped articles offline.
            <>
              <EmptyResults message={dictionary.search.unavailable} />
              <Link href={resultsUrl} className={PANEL_LINK_CLASSNAME}>
                {dictionary.home.moreArticles.viewAll}
              </Link>
            </>
          ) : hits.length > 0 ? (
            <>
              {hits.map((hit) => (
                <ResultCard key={hit.id} hit={hit} lang={lang} />
              ))}
              <Link href={resultsUrl} className={PANEL_LINK_CLASSNAME}>
                {dictionary.search.seeAll.replace("{count}", String(total))}
              </Link>
            </>
          ) : loading ? (
            <p className="px-4 py-3 text-sm text-ink-muted">
              {dictionary.search.searching}
            </p>
          ) : (
            <>
              <EmptyResults
                message={dictionary.search.noResults.replace(
                  "{term}",
                  query.trim()
                )}
              />
              <Link
                href={withLocalePath(lang, "blog")}
                className={PANEL_LINK_CLASSNAME}
              >
                {dictionary.home.moreArticles.viewAll}
              </Link>
            </>
          )}
        </div>
      )}
    </form>
  );
}
