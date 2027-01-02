"use client";

import { useState, type FormEvent } from "react";
import { PanelRightClose, PanelRightOpen, PinOff } from "lucide-react";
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
  showAll: boolean;
  contours: boolean;
  onContours: () => void;
  panelOpen: boolean;
  onFound: (slug: string) => void;
  onShowAll: () => void;
  onTogglePanel: () => void;
  /** Absent when nothing is pinned. */
  onUnpinAll?: () => void;
  /** Absent when there is nothing to clear. */
  onClearExplored?: () => void;
  onReset: () => void;
}

const control = "pointer-events-auto bg-surface-raised px-2.5 sm:px-3";

/** The map's controls, laid over its top edge. */
export function MapToolbar(props: MapToolbarProps) {
  const { concepts, showAll, panelOpen } = props;
  const [query, setQuery] = useState("");
  const [missed, setMissed] = useState(false);
  const byTitle = [...concepts].sort((a, b) => a.title.localeCompare(b.title));
  const Panel = panelOpen ? PanelRightClose : PanelRightOpen;

  const search = (event: FormEvent) => {
    event.preventDefault();
    const found = findConcept(concepts, query);
    setMissed(!found && query.trim() !== "");
    if (!found) return;
    setQuery("");
    props.onFound(found.slug);
  };

  return (
    // Only the controls take the pointer: the map is dragged between them.
    <div
      role="toolbar"
      aria-label="Map controls"
      className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-center justify-end gap-1.5 sm:gap-2"
    >
      <form
        onSubmit={search}
        className="pointer-events-auto mr-auto w-full sm:w-64"
      >
        <Input
          className="h-9 bg-surface-raised"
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
      <Button
        size="sm"
        variant="outline"
        className={control}
        aria-pressed={showAll}
        onClick={props.onShowAll}
      >
        {showAll ? "Showing all" : "Show all"}
      </Button>
      <Button
        size="sm"
        variant="outline"
        className={`${control} ${props.contours ? "" : "text-ink-faint"}`}
        aria-pressed={props.contours}
        onClick={props.onContours}
      >
        Contours
      </Button>
      {props.onClearExplored && (
        <Button
          size="sm"
          variant="outline"
          className={control}
          onClick={props.onClearExplored}
        >
          Clear explored
        </Button>
      )}
      <Button
        size="sm"
        variant="outline"
        className={control}
        onClick={props.onReset}
      >
        Reset layout
      </Button>
      {props.onUnpinAll && (
        <Button
          size="sm"
          variant="outline"
          className={control}
          onClick={props.onUnpinAll}
        >
          <PinOff aria-hidden="true" />
          Unpin all
        </Button>
      )}
      <Button
        size="sm"
        variant="outline"
        className={control}
        aria-label={panelOpen ? "Hide panel" : "Show panel"}
        onClick={props.onTogglePanel}
      >
        <Panel aria-hidden="true" className="rotate-90 lg:rotate-0" />
      </Button>
      <p
        role="alert"
        className="!m-0 w-full text-sm text-ink-muted empty:hidden"
      >
        {missed ? "No concept has that name." : ""}
      </p>
    </div>
  );
}
