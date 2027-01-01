import Link from "next/link";
import { hasOpenedMap } from "@/lib/concepts/map-state";
import { withLocalePath } from "@/lib/site-config";

export interface TaughtConcept {
  slug: string;
  title: string;
}

interface ConceptsLearnedProps {
  concepts: TaughtConcept[];
  lang: string;
}

/**
 * Sits under the "Article finished!" mark and names what the article taught, in
 * the concept map's filled diamonds. Behind NEXT_PUBLIC_CONCEPTS_LEARNED, and
 * only for a browser that has opened the map, which is still unlisted. Render it
 * on the client only: it reads localStorage.
 */
export function ConceptsLearned({ concepts, lang }: ConceptsLearnedProps) {
  if (process.env.NEXT_PUBLIC_CONCEPTS_LEARNED !== "true") return null;
  if (lang !== "en" || concepts.length === 0 || !hasOpenedMap()) return null;

  return (
    // Pulled up into the mark's margin, so the two read as one block.
    <div className="animate-sigil-text -mt-7 mb-12 flex flex-col items-center gap-3 text-center">
      <p className="!m-0 text-sm text-ink-muted">You learned</p>
      <ul className="!m-0 flex flex-wrap justify-center gap-x-6 gap-y-2 !p-0">
        {concepts.map((concept) => (
          <li key={concept.slug} className="!m-0 !p-0 before:!content-none">
            <Link
              href={withLocalePath("en", `concepts/${concept.slug}`)}
              className="inline-flex items-center gap-2 font-semibold text-ink-heading transition-colors hover:text-primary-800"
            >
              <span
                aria-hidden="true"
                className="size-2 rotate-45 bg-primary-700"
              />
              {concept.title}
            </Link>
          </li>
        ))}
      </ul>
      <Link
        href={withLocalePath("en", "concepts")}
        className="text-sm text-primary-800 underline-offset-4 hover:underline"
      >
        See your map
      </Link>
    </div>
  );
}
