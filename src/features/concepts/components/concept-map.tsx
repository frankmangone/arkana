"use client";

// The map of concepts: what a reader has learned, and the way to what is next.
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { EmptyState } from "@/components/empty-state";
import { ArkanaSpinner } from "@/components/ui/arkana-spinner";
import {
  learnedSet,
  neighbourhood,
  readyToLearn,
  routeTo,
  visibleSet,
} from "@/lib/concepts/graph";
import { readMapState, writeMapState } from "@/lib/concepts/map-state";
import type { Concept } from "@/lib/concepts/types";
import { useAllReads } from "@/lib/reads/use-reads";
import { useForceLayout } from "../use-force-layout";
import { MapCanvas, MIN_ZOOM, type View } from "./map-canvas";
import { MapPanel } from "./map-panel";
import { MapToolbar } from "./map-toolbar";

const noSubscribe = () => () => {};

export function ConceptMap({ concepts }: { concepts: Concept[] }) {
  const reads = useAllReads();
  // Saved pins and goals live in the browser, so the map is drawn only there.
  const inBrowser = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false
  );

  if (concepts.length === 0) {
    return (
      <>
        <h1 className="sr-only">Your concept map</h1>
        <EmptyState
          title="There are no concepts yet"
          description="They will show up here once published."
        />
      </>
    );
  }
  if (!inBrowser || !reads) {
    return (
      <div role="status" className="flex justify-center py-24">
        <ArkanaSpinner />
        <span className="sr-only">Loading your map</span>
      </div>
    );
  }
  return (
    <LoadedMap concepts={concepts} readPaths={reads.map((read) => read.path)} />
  );
}

/** The concept named in the address, as when coming from a concept's page. */
function requestedConcept(known: Set<string>): string | null {
  const slug = new URLSearchParams(window.location.search).get("concept");
  return slug && known.has(slug) ? slug : null;
}

function LoadedMap({
  concepts,
  readPaths,
}: {
  concepts: Concept[];
  readPaths: string[];
}) {
  const known = new Set(concepts.map((concept) => concept.slug));
  const [saved] = useState(() => readMapState(known));
  const [pins, setPins] = useState(saved.pins);
  const [goals, setGoals] = useState(saved.goals);
  const [goal, setGoal] = useState<string | null>(saved.goals[0] ?? null);
  const [arrival] = useState(() => {
    const slug = requestedConcept(known);
    return {
      slug,
      around: slug ? [...neighbourhood(concepts, slug)] : [],
    };
  });
  const [selected, setSelected] = useState(arrival.slug);
  const [revealed, setRevealed] = useState(() => [
    ...new Set([...saved.revealed, ...arrival.around]),
  ]);
  const [hidden, setHidden] = useState(() =>
    saved.hidden.filter((slug) => !arrival.around.includes(slug))
  );
  const [showAll, setShowAll] = useState(false);
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 });
  const svgRef = useRef<SVGSVGElement>(null);

  const learned = learnedSet(concepts, readPaths);
  const ready = readyToLearn(concepts, learned);
  const route = goal ? routeTo(concepts, goal, learned) : [];
  const visible = visibleSet(concepts, {
    learned,
    pins: Object.keys(pins),
    revealed,
    hidden,
    goal,
    selected,
    showAll,
  });
  const focus = selected
    ? neighbourhood(concepts, selected)
    : goal
      ? new Set([
          goal,
          ...route.flatMap((slug) => [
            slug,
            ...concepts.find((concept) => concept.slug === slug)!.requires,
          ]),
        ])
      : null;
  const layout = useForceLayout(concepts, pins, visible);

  // Also marks the map as opened, which reveals it elsewhere on the site.
  useEffect(() => {
    writeMapState({ pins, goals, revealed, hidden });
  }, [pins, goals, revealed, hidden]);

  const centre = (slug: string) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect?.width) return;
    const point = layout.points[slug];
    setView((from) => ({
      k: from.k,
      x: rect.width / 2 - point.x * from.k,
      y: rect.height / 2 - point.y * from.k,
    }));
  };

  const fit = (slugs: Set<string>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect?.width || slugs.size === 0) return;
    const shown = [...slugs].map((slug) => layout.points[slug]);
    const left = Math.min(...shown.map((p) => p.x)) - 150;
    const right = Math.max(...shown.map((p) => p.x)) + 150;
    const top = Math.min(...shown.map((p) => p.y)) - 90;
    const bottom = Math.max(...shown.map((p) => p.y)) + 60;
    const k = Math.max(
      MIN_ZOOM,
      Math.min(1.3, rect.width / (right - left), rect.height / (bottom - top))
    );
    setView({
      k,
      x: (rect.width - (left + right) * k) / 2,
      y: (rect.height - (top + bottom) * k) / 2,
    });
  };

  // Frames the map on arrival, and again when the goal, the filter or the
  // width changes. Selecting and dragging leave the view alone.
  const frame = useRef(() => {});
  useLayoutEffect(() => {
    frame.current = () => {
      // Arriving on a concept frames what surrounds it.
      fit(selected && !showAll ? neighbourhood(concepts, selected) : visible);
    };
  });
  useLayoutEffect(() => {
    frame.current();
  }, [goal, showAll]);
  useEffect(() => {
    let width = window.innerWidth;
    const resized = () => {
      // Phones resize as the address bar hides; only a new width matters.
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      frame.current();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
    };
    window.addEventListener("resize", resized);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("resize", resized);
      window.removeEventListener("keydown", escape);
    };
  }, []);

  const unhide = (slugs: Set<string>) =>
    setHidden((current) => current.filter((slug) => !slugs.has(slug)));
  // Looking at a concept adds what surrounds it to the map, for good.
  const select = (slug: string | null) => {
    setSelected(slug);
    if (!slug) return;
    const around = neighbourhood(concepts, slug);
    setRevealed((current) => [...new Set([...current, ...around])]);
    unhide(around);
  };
  const hide = (slug: string) => {
    setSelected(null);
    setRevealed((current) => current.filter((other) => other !== slug));
    setHidden((current) => [...new Set([...current, slug])]);
    setPins((current) => {
      const next = { ...current };
      delete next[slug];
      return next;
    });
  };
  const follow = (slug: string | null) => {
    setSelected(null);
    if (slug) {
      unhide(
        new Set(
          [slug, ...routeTo(concepts, slug, learned)].flatMap((step) => [
            ...neighbourhood(concepts, step),
          ])
        )
      );
    }
    setGoal(slug);
    if (slug && !goals.includes(slug)) setGoals([...goals, slug]);
  };
  const dropGoal = (slug: string) => {
    setGoals(goals.filter((other) => other !== slug));
    if (slug === goal) setGoal(null);
  };
  const open = (slug: string) => {
    select(slug);
    centre(slug);
  };
  const togglePin = (slug: string) => {
    const { x, y } = layout.points[slug];
    setPins((current) => {
      const next = { ...current };
      if (next[slug]) delete next[slug];
      else next[slug] = { x, y };
      return next;
    });
  };
  // A pinned concept stays pinned where it is dropped.
  const drop = (slug: string) => {
    const { x, y } = layout.points[slug];
    setPins((current) =>
      current[slug] ? { ...current, [slug]: { x, y } } : current
    );
    layout.wake(0.4);
  };

  // The map is the page: as tall as the window leaves it under the navbar.
  return (
    <div className="flex flex-col lg:h-[calc(100dvh-4rem-1px)] lg:min-h-[32rem]">
      <MapToolbar
        concepts={concepts}
        learnedCount={learned.size}
        goal={goal}
        showAll={showAll}
        onFound={open}
        onGoal={follow}
        onShowAll={() => setShowAll(!showAll)}
        onClearExplored={
          revealed.length || hidden.length
            ? () => {
                setSelected(null);
                setRevealed([]);
                setHidden([]);
              }
            : undefined
        }
        onReset={() => {
          layout.reset();
          fit(visible);
        }}
      />
      <div className="grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[minmax(0,1fr)]">
        <div className="h-[70dvh] min-h-[22rem] lg:h-auto lg:min-h-0">
          <MapCanvas
            svgRef={svgRef}
            concepts={concepts}
            points={layout.points}
            view={view}
            visible={visible}
            learned={learned}
            ready={new Set(ready)}
            pins={pins}
            selected={selected}
            route={route}
            focus={focus}
            onView={setView}
            onPick={select}
            onTogglePin={togglePin}
            onHold={layout.hold}
            onDrag={(slug, to) => {
              layout.move(slug, to);
              layout.wake(0.5);
            }}
            onDrop={drop}
          />
        </div>
        <aside className="overflow-auto border-t border-rule p-4 lg:border-l lg:border-t-0">
          <MapPanel
            concepts={concepts}
            learned={learned}
            ready={ready}
            route={route}
            goal={goal}
            goals={goals}
            selected={selected}
            pinned={selected !== null && Boolean(pins[selected])}
            onOpen={open}
            onClose={() => setSelected(null)}
            onHide={
              showAll || selected === goal
                ? undefined
                : () => selected && hide(selected)
            }
            onTogglePin={() => selected && togglePin(selected)}
            onGoal={follow}
            onDropGoal={dropGoal}
          />
        </aside>
      </div>
    </div>
  );
}
