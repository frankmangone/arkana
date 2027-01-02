"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowDown, EyeOff, Flag, Pin, Trash2, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { AREAS } from "@/lib/concepts/layout";
import type { Concept } from "@/lib/concepts/types";
import { withLocalePath } from "@/lib/site-config";

const heading = "!m-0 text-xl font-semibold text-ink-heading";
const subheading = "!mb-2 !mt-6 text-sm font-semibold text-ink-muted";
const list = "!m-0 space-y-1 !p-0";
const item = "!m-0 !p-0 before:!content-none";
const link =
  "cursor-pointer text-left text-sm text-ink-body transition-colors hover:text-primary-800";
// The panel offers a way into reading; the concept's page has them all.
const ARTICLES = 3;

interface MapPanelProps {
  concepts: Concept[];
  articles: Record<string, string>;
  learned: Set<string>;
  ready: string[];
  route: string[];
  goal: string | null;
  goals: string[];
  selected: string | null;
  pinned: boolean;
  onOpen: (slug: string) => void;
  onClose: () => void;
  /** Absent when the concept cannot be taken off the map. */
  onHide?: () => void;
  /** Absent on the path, which places its own concepts. */
  onTogglePin?: () => void;
  onGoal: (slug: string) => void;
  onDropGoal: (slug: string) => void;
}

export function MapPanel(props: MapPanelProps) {
  const { concepts, learned, ready, route, goal, goals, selected } = props;
  const bySlug = new Map(concepts.map((concept) => [concept.slug, concept]));
  const title = (slug: string) => bySlug.get(slug)?.title ?? slug;

  const entry = (slug: string, label: ReactNode = title(slug)) => (
    <button type="button" className={link} onClick={() => props.onOpen(slug)}>
      {label}
    </button>
  );
  const linkList = (slugs: string[]) =>
    slugs.length ? (
      <ul className={list}>
        {slugs.map((slug) => (
          <li key={slug} className={item}>
            {entry(
              slug,
              <>
                <span aria-hidden className="mr-2 text-primary-700">
                  {learned.has(slug) ? "◆" : "◇"}
                </span>
                {title(slug)}
              </>
            )}
          </li>
        ))}
      </ul>
    ) : (
      <p className="!m-0 text-sm text-ink-muted">Nothing.</p>
    );

  const others = goals.filter((slug) => slug !== goal);
  // Each one is a row to switch to, with its own way out.
  const otherGoals = others.length > 0 && (
    <>
      <h3 className={subheading}>Other goals</h3>
      <ul className="!m-0 space-y-2 !p-0">
        {others.map((slug) => (
          <li
            key={slug}
            className={`${item} flex items-stretch overflow-hidden rounded-md border border-rule`}
          >
            <button
              type="button"
              className={`${link} flex flex-1 items-center gap-2 px-3 py-2 hover:bg-surface-raised`}
              onClick={() => props.onGoal(slug)}
            >
              <Flag aria-hidden className="size-3.5 shrink-0 text-ink-faint" />
              {title(slug)}
            </button>
            <button
              type="button"
              aria-label={`Drop the goal ${title(slug)}`}
              className="cursor-pointer border-l border-rule px-3 text-ink-faint transition-colors hover:bg-surface-raised hover:text-ink-heading"
              onClick={() => props.onDropGoal(slug)}
            >
              <X className="size-4" />
            </button>
          </li>
        ))}
      </ul>
    </>
  );

  const concept = selected ? bySlug.get(selected) : undefined;
  if (concept) {
    const opens = concepts
      .filter((other) => other.requires.includes(concept.slug))
      .map((other) => other.slug);
    const kinds = concepts
      .filter((other) => other.kindOf === concept.slug)
      .map((other) => other.slug);
    const taught = concept.taughtBy
      .filter((path) => props.articles[path])
      .slice(0, ARTICLES);
    const state = learned.has(concept.slug)
      ? "Learned"
      : ready.includes(concept.slug)
        ? "You can learn this next"
        : "Needs other concepts first";
    return (
      <>
        <div className="flex items-start gap-2">
          <h2 className={`${heading} mr-auto`}>{concept.title}</h2>
          <button
            type="button"
            aria-label="Close"
            className="mt-1 cursor-pointer text-ink-faint transition-colors hover:text-ink-heading"
            onClick={props.onClose}
          >
            <X className="size-5" />
          </button>
        </div>
        <p className="!mb-3 !mt-1 text-sm text-ink-muted">
          {AREAS[concept.area].label}. {state}.
        </p>
        <p className="!m-0 text-sm text-ink-body">{concept.summary}</p>
        {/* Reading is the main thing to do; arranging the map sits below it. */}
        <Link
          href={withLocalePath("en", `concepts/${concept.slug}`)}
          className={buttonVariants({ className: "mt-5 w-full" })}
        >
          Read about it
        </Link>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {!learned.has(concept.slug) && concept.slug !== goal && (
            <Button
              variant="outline"
              className="col-span-2"
              onClick={() => props.onGoal(concept.slug)}
            >
              <Flag aria-hidden="true" />
              Make this my goal
            </Button>
          )}
          {props.onTogglePin && (
            <Button
              variant="outline"
              aria-pressed={props.pinned}
              className={props.onHide ? undefined : "col-span-2"}
              onClick={props.onTogglePin}
            >
              <Pin
                aria-hidden="true"
                className={props.pinned ? "fill-current" : undefined}
              />
              {props.pinned ? "Pinned" : "Pin"}
            </Button>
          )}
          {props.onHide && (
            <Button variant="outline" onClick={props.onHide}>
              <EyeOff aria-hidden="true" />
              Hide
            </Button>
          )}
        </div>
        {taught.length > 0 && (
          <>
            <h3 className={subheading}>Learn it in</h3>
            <ul className={list}>
              {taught.map((path) => (
                <li key={path} className={item}>
                  <Link
                    href={withLocalePath("en", `blog/${path}`)}
                    className={link}
                  >
                    {props.articles[path]}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
        <h3 className={subheading}>You need first</h3>
        {linkList(concept.requires)}
        <h3 className={subheading}>This opens up</h3>
        {linkList(opens)}
        {concept.kindOf && (
          <>
            <h3 className={subheading}>Is a kind of</h3>
            {linkList([concept.kindOf])}
          </>
        )}
        {kinds.length > 0 && (
          <>
            <h3 className={subheading}>Kinds of it</h3>
            {linkList(kinds)}
          </>
        )}
      </>
    );
  }

  if (goal) {
    return (
      // As tall as the panel, so that dropping the goal sits at its foot.
      <div className="flex min-h-full flex-col">
        <h2 className={heading}>
          Route to <span className="text-[var(--goal)]">{title(goal)}</span>
        </h2>
        <p className="!mb-3 !mt-1 text-sm text-ink-muted">
          {route.length
            ? `${route.length} to go. Here is one order that works.`
            : "You made it."}
        </p>
        {route.length > 0 && (
          <ol className={`${list} !mb-6 !space-y-0`}>
            {route.map((slug, i) => (
              <li key={slug} className={item}>
                {i > 0 && (
                  <ArrowDown
                    aria-hidden="true"
                    className="mx-auto my-1 size-3.5 text-ink-faint"
                  />
                )}
                {/* Outlined as on the map: gold goal, purple within reach. */}
                <button
                  type="button"
                  className={`${link} block w-full rounded-md border px-3 py-2 hover:bg-surface-raised ${
                    slug === goal
                      ? "border-[var(--goal)]"
                      : ready.includes(slug)
                        ? "border-primary-700"
                        : "border-rule-strong"
                  }`}
                  onClick={() => props.onOpen(slug)}
                >
                  {title(slug)}
                </button>
              </li>
            ))}
          </ol>
        )}
        {otherGoals}
        {/* At the foot of the panel, and never against what is above it. */}
        <div className="mt-auto pb-2 pt-8">
          <Button
            variant="destructive"
            className="w-full"
            onClick={() => props.onDropGoal(goal)}
          >
            <Trash2 aria-hidden="true" />
            Drop this goal
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <h2 className={heading}>What next?</h2>
      <p className="!mb-0 !mt-1 text-sm text-ink-muted">
        Click a concept, and make it your goal to see the way there.
      </p>
      <h3 className={subheading}>You can learn these now</h3>
      {linkList(ready)}
      {otherGoals}
      <h3 className={subheading}>Reading the map</h3>
      <p className="!m-0 text-sm text-ink-muted">
        A filled diamond is learned, a purple outline you can learn next, and
        gold is your goal. Faint ones with no arrows are places to head to. An
        arrow means needed first, a dotted line means is a kind of. Drag
        concepts around (on a phone, press and hold one first), and double-click
        one to pin it where it is.
      </p>
    </>
  );
}
