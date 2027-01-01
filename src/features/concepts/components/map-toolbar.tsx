"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Concept } from "@/lib/concepts/types";

/** The concept a search means: by name or other name, exact before partial. */
function findConcept(concepts: Concept[], query: string): Concept | undefined {
  const wanted = query.trim().toLowerCase();
  if (!wanted) return undefined;
  const names = (concept: Concept) =>
    [concept.title, ...concept.aliases].map((name) => name.toLowerCase());
  return (
    concepts.find((concept) => names(concept).includes(wanted)) ??
    concepts.find((concept) =>
      names(concept).some((name) => name.includes(wanted))
    )
  );
}

interface MapToolbarProps {
  concepts: Concept[];
  learnedCount: number;
  goal: string | null;
  showAll: boolean;
  onFound: (slug: string) => void;
  onGoal: (slug: string | null) => void;
  onShowAll: () => void;
  /** Absent when there is nothing to clear. */
  onClearExplored?: () => void;
  /** Absent on the path, which has no positions to reset. */
  onReset?: () => void;
}

export function MapToolbar({
  concepts,
  learnedCount,
  goal,
  showAll,
  onFound,
  onGoal,
  onShowAll,
  onClearExplored,
  onReset,
}: MapToolbarProps) {
  const [query, setQuery] = useState("");
  const [missed, setMissed] = useState(false);
  const byTitle = [...concepts].sort((a, b) => a.title.localeCompare(b.title));

  const search = (event: FormEvent) => {
    event.preventDefault();
    const found = findConcept(concepts, query);
    setMissed(!found && query.trim() !== "");
    if (!found) return;
    setQuery("");
    onFound(found.slug);
  };

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-rule px-4 py-3 md:px-6">
      <div className="mr-auto flex flex-wrap items-baseline gap-x-3">
        <h1 className="!m-0 !text-lg font-semibold text-primary-750">
          Your concept map
        </h1>
        <p className="!m-0 text-sm text-ink-muted">
          {learnedCount} of {concepts.length} learned
        </p>
      </div>
      <form onSubmit={search} className="w-full sm:w-56">
        <Input
          list="concept-names"
          aria-label="Search a concept"
          placeholder="Search a concept"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setMissed(false);
          }}
        />
        <datalist id="concept-names">
          {byTitle.map((concept) => (
            <option key={concept.slug} value={concept.title} />
          ))}
        </datalist>
      </form>
      <select
        aria-label="Choose a goal"
        value={goal ?? ""}
        onChange={(event) => onGoal(event.target.value || null)}
        className="h-10 max-w-full rounded-[4px] border border-rule-strong bg-surface-raised px-3 text-sm text-ink-body outline-none focus-visible:border-primary-700"
      >
        <option value="">Choose a goal</option>
        {byTitle.map((concept) => (
          <option key={concept.slug} value={concept.slug}>
            {concept.title}
          </option>
        ))}
      </select>
      <Button variant="outline" aria-pressed={showAll} onClick={onShowAll}>
        {showAll ? "Showing all" : "Show all"}
      </Button>
      {onClearExplored && (
        <Button variant="ghost" onClick={onClearExplored}>
          Clear explored
        </Button>
      )}
      {onReset && (
        <Button variant="ghost" onClick={onReset}>
          Reset layout
        </Button>
      )}
      <p role="alert" className="!m-0 w-full text-sm text-ink-muted empty:hidden">
        {missed ? "No concept has that name." : ""}
      </p>
    </div>
  );
}
