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
import { pathLayout } from "@/lib/concepts/path-layout";
import type { Point } from "@/lib/concepts/layout";
import type { Concept } from "@/lib/concepts/types";
import { useAllReads } from "@/lib/reads/use-reads";
import { useForceLayout } from "../use-force-layout";
import { MapCanvas, MIN_ZOOM, type View } from "./map-canvas";
import { MapPanel } from "./map-panel";
import { MapToolbar } from "./map-toolbar";

const noSubscribe = () => () => {};
// Below this the panel sits under the map, which is then taller than wide.
const isNarrow = () => window.innerWidth < 1024;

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

const GAP_UNDER_PATH = 140;

/** The path where it is, and `others` moved as one group to sit below it. */
function underneath(
  path: Record<string, Point>,
  free: Record<string, Point>,
  others: string[]
): Record<string, Point> {
  if (others.length === 0) return path;
  const middle = (xs: number[]) => (Math.min(...xs) + Math.max(...xs)) / 2;
  const dx =
    middle(Object.values(path).map((p) => p.x)) -
    middle(others.map((slug) => free[slug].x));
  const dy =
    Math.max(...Object.values(path).map((p) => p.y)) +
    GAP_UNDER_PATH -
    Math.min(...others.map((slug) => free[slug].y));
  return {
    ...path,
    ...Object.fromEntries(
      others.map((slug) => [
        slug,
        { x: free[slug].x + dx, y: free[slug].y + dy },
      ])
    ),
  };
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
  const [narrow, setNarrow] = useState(isNarrow);
  const svgRef = useRef<SVGSVGElement>(null);

  const learned = learnedSet(concepts, readPaths);
  const ready = readyToLearn(concepts, learned);
  const toGoal = goal ? pathLayout(concepts, goal, narrow) : null;
  const route = toGoal?.order.filter((slug) => !learned.has(slug)) ?? [];
  // With a goal the map is the path to it, until asked to show something else.
  const onPath = (slug: string | null) =>
    toGoal !== null && !showAll && (slug === null || slug in toGoal.points);
  const path = onPath(selected) ? toGoal : null;
  const explored = visibleSet(concepts, {
    learned,
    pins: Object.keys(pins),
    revealed,
    hidden,
    goal,
    selected,
    showAll,
  });
  const visible = path ? new Set([...explored, ...path.order]) : explored;
  const focus = selected
    ? neighbourhood(concepts, selected)
    : goal && !path
      ? new Set([
          goal,
          ...route.flatMap((slug) => [
            slug,
            ...concepts.find((concept) => concept.slug === slug)!.requires,
          ]),
        ])
      : null;
  // The free layout rests while the path is shown, and is found as it was left.
  const layout = useForceLayout(concepts, pins, path ? new Set() : explored);
  // Everything off the path keeps its arrangement, moved underneath.
  const points = path
    ? underneath(
        path.points,
        layout.points,
        [...explored].filter((slug) => !(slug in path.points))
      )
    : layout.points;

  // Also marks the map as opened, which reveals it elsewhere on the site.
  useEffect(() => {
    writeMapState({ pins, goals, revealed, hidden });
  }, [pins, goals, revealed, hidden]);

  const centre = (slug: string) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect?.width) return;
    const point = points[slug] ?? layout.points[slug];
    setView((from) => ({
      k: from.k,
      x: rect.width / 2 - point.x * from.k,
      y: rect.height / 2 - point.y * from.k,
    }));
  };

  const fit = (slugs: Set<string>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect?.width || slugs.size === 0) return;
    const shown = [...slugs].map((slug) => points[slug]);
    const side = path ? 100 : 150;
    const left = Math.min(...shown.map((p) => p.x)) - side;
    const right = Math.max(...shown.map((p) => p.x)) + side;
    const top = Math.min(...shown.map((p) => p.y)) - 90;
    const bottom = Math.max(...shown.map((p) => p.y)) + 60;
    // A path running downwards fills the width, and is read by panning.
    const downwards = path !== null && narrow;
    const k = Math.max(
      MIN_ZOOM,
      Math.min(
        1.3,
        rect.width / (right - left),
        downwards ? Infinity : rect.height / (bottom - top)
      )
    );
    setView({
      k,
      x: (rect.width - (left + right) * k) / 2,
      // With more to see underneath, the path moves up to make room for it.
      y:
        downwards || (path && visible.size > path.order.length)
          ? -top * k
          : (rect.height - (top + bottom) * k) / 2,
    });
  };

  // Frames the map on arrival, and again when the goal, the filter, the view or
  // the width changes. Selecting and dragging leave the view alone.
  const frame = useRef(() => {});
  useLayoutEffect(() => {
    frame.current = () => {
      // Arriving on a concept frames what surrounds it.
      if (path) fit(new Set(path.order));
      else if (selected && !showAll) fit(neighbourhood(concepts, selected));
      else fit(visible);
    };
  });
  const followingPath = path !== null;
  useLayoutEffect(() => {
    frame.current();
  }, [goal, showAll, followingPath, narrow]);
  useEffect(() => {
    let width = window.innerWidth;
    const resized = () => {
      // Phones resize as the address bar hides; only a new width matters.
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      setNarrow(isNarrow());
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
    // The path already shows what matters, so nothing is added to the map.
    if (!slug || onPath(slug)) return;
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
          !path && (revealed.length || hidden.length)
            ? () => {
                setSelected(null);
                setRevealed([]);
                setHidden([]);
              }
            : undefined
        }
        onReset={
          path
            ? undefined
            : () => {
                layout.reset();
                fit(visible);
              }
        }
      />
      <div className="grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[minmax(0,1fr)]">
        <div className="h-[70dvh] min-h-[22rem] lg:h-auto lg:min-h-0">
          <MapCanvas
            svgRef={svgRef}
            concepts={concepts}
            points={points}
            path={
              path && {
                members: new Set(path.order),
                links: path.links,
                vertical: narrow,
              }
            }
            view={view}
            visible={visible}
            learned={learned}
            ready={new Set(ready)}
            pins={pins}
            selected={selected}
            goal={goal}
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
              path || showAll || selected === goal
                ? undefined
                : () => selected && hide(selected)
            }
            onTogglePin={
              path ? undefined : () => selected && togglePin(selected)
            }
            onGoal={follow}
            onDropGoal={dropGoal}
          />
        </aside>
      </div>
    </div>
  );
}
