"use client";

// The map of concepts: what a reader has learned, and the way to what is next.
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useSearchParams } from "next/navigation";
import { EmptyState } from "@/components/empty-state";
import { ArkanaSpinner } from "@/components/ui/arkana-spinner";
import {
  destinations,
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
import { MapDrawer } from "./map-drawer";
import { MapPanel } from "./map-panel";
import { MapToolbar } from "./map-toolbar";

const DESTINATIONS = 5;
const VIEW_FRAMES = 30;
const noSubscribe = () => () => {};
// Below this the panel opens over the map, which is then taller than wide.
const isNarrow = () => window.innerWidth < 1024;
// How much of the top of the map the controls cover.
const CONTROLS = { wide: 52, narrow: 92 };
// And how much of the foot, on a phone, the shut panel covers.
const BAR = 56;

interface ConceptMapProps {
  concepts: Concept[];
  /** Titles of the articles that teach the concepts, by path. */
  articles?: Record<string, string>;
}

export function ConceptMap({ concepts, articles = {} }: ConceptMapProps) {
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
    <LoadedMap
      concepts={concepts}
      articles={articles}
      readPaths={reads.map((read) => read.path)}
    />
  );
}

/**
 * The columns of a path, centred over where its concepts already are, so that
 * choosing a goal moves little and leaves the rest of the map alone.
 */
function over(
  columns: Record<string, Point>,
  free: Record<string, Point>
): Record<string, Point> {
  const slugs = Object.keys(columns);
  const middle = (xs: number[]) => (Math.min(...xs) + Math.max(...xs)) / 2;
  const shift = (axis: keyof Point) =>
    middle(slugs.map((slug) => free[slug][axis])) -
    middle(slugs.map((slug) => columns[slug][axis]));
  const dx = shift("x");
  const dy = shift("y");
  return Object.fromEntries(
    slugs.map((slug) => [
      slug,
      { x: columns[slug].x + dx, y: columns[slug].y + dy },
    ])
  );
}

/** The concept named in the address, as when coming from a concept's page. */
function requestedConcept(
  address: URLSearchParams,
  known: Set<string>
): string | null {
  const slug = address.get("concept");
  return slug && known.has(slug) ? slug : null;
}

function LoadedMap({
  concepts,
  articles,
  readPaths,
}: {
  concepts: Concept[];
  articles: Record<string, string>;
  readPaths: string[];
}) {
  // Not window.location: on an in-app click it changes only after this renders.
  const address = useSearchParams();
  const known = new Set(concepts.map((concept) => concept.slug));
  const [saved] = useState(() => readMapState(known));
  const [pins, setPins] = useState(saved.pins);
  const [goals, setGoals] = useState(saved.goals);
  const [goal, setGoal] = useState<string | null>(saved.goals[0] ?? null);
  const [arrival] = useState(() => {
    const slug = requestedConcept(address, known);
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
  const [contours, setContours] = useState(saved.contours);
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 });
  const [narrow, setNarrow] = useState(isNarrow);
  // On a phone the panel covers the map, so it waits to be asked for.
  const [panelOpen, setPanelOpen] = useState(() => !isNarrow());
  const svgRef = useRef<SVGSVGElement>(null);

  const learned = learnedSet(concepts, readPaths);
  const ready = readyToLearn(concepts, learned);
  const toGoal = goal ? pathLayout(concepts, goal, narrow) : null;
  const route = toGoal?.order.filter((slug) => !learned.has(slug)) ?? [];
  // Looking at the map around a goal: the path is drawn over it, not instead.
  const explored = visibleSet(concepts, {
    learned,
    pins: Object.keys(pins),
    revealed,
    hidden,
    goal: null,
    selected,
    showAll,
  });
  const members = new Set(toGoal?.order);
  // A few far ends show where the map can take you.
  const faint = new Set(
    showAll
      ? []
      : destinations(concepts, DESTINATIONS).filter(
          (slug) =>
            !explored.has(slug) && !members.has(slug) && !hidden.includes(slug)
        )
  );
  const visible = new Set([...explored, ...faint, ...members]);
  const focus = selected ? neighbourhood(concepts, selected) : null;

  // Where the path's concepts are held, placed once for each goal and shape,
  // then moved only by dragging.
  const key = `${goal}|${narrow}`;
  const [held, setHeld] = useState<{
    key: string;
    points: Record<string, Point>;
  }>({ key: "", points: {} });
  // Destinations take no part: they would push the rest out of the frame.
  const layout = useForceLayout(
    concepts,
    pins,
    new Set([...explored, ...members]),
    held.points
  );
  const columns =
    held.key === key ? held.points : over(toGoal?.points ?? {}, layout.points);
  if (held.key !== key) setHeld({ key, points: columns });
  const points = layout.points;
  // Where things are heading, which is what gets framed.
  const goingTo = { ...points, ...columns };
  const [resets, setResets] = useState(0);

  // Also marks the map as opened, which reveals it elsewhere on the site.
  useEffect(() => {
    writeMapState({ pins, goals, revealed, hidden, contours });
  }, [pins, goals, revealed, hidden, contours]);

  const centre = (slug: string) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect?.width) return;
    const point = points[slug];
    cancelAnimationFrame(gliding.current);
    setView((from) => ({
      k: from.k,
      x: rect.width / 2 - point.x * from.k,
      y: rect.height / 2 - point.y * from.k,
    }));
  };

  const fit = (slugs: Set<string>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect?.width || slugs.size === 0) return;
    const shown = [...slugs].map((slug) => goingTo[slug]);
    const side = toGoal ? 100 : 150;
    const left = Math.min(...shown.map((p) => p.x)) - side;
    const right = Math.max(...shown.map((p) => p.x)) + side;
    const top = Math.min(...shown.map((p) => p.y)) - 90;
    const bottom = Math.max(...shown.map((p) => p.y)) + 60;
    // The controls lie over the top of the map.
    const under = narrow ? CONTROLS.narrow : CONTROLS.wide;
    const height = rect.height - under - (narrow ? BAR : 0);
    // A path running downwards fills the width, and is read by panning.
    const downwards = toGoal !== null && narrow && !showAll;
    const k = Math.max(
      MIN_ZOOM,
      Math.min(
        1.3,
        rect.width / (right - left),
        downwards ? Infinity : height / (bottom - top)
      )
    );
    show({
      k,
      x: (rect.width - (left + right) * k) / 2,
      y: under + (downwards ? -top * k : (height - (top + bottom) * k) / 2),
    });
  };

  // The view eases to a new goal or filter, and otherwise is simply set.
  const gliding = useRef(0);
  const framedFor = useRef<string | null>(null);
  const look = (to: View) => {
    cancelAnimationFrame(gliding.current);
    setView(to);
  };
  const show = (to: View) => {
    const framing = `${goal}|${showAll}|${resets}`;
    const ease =
      framedFor.current !== null &&
      framedFor.current !== framing &&
      !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    framedFor.current = framing;
    if (!ease) return look(to);
    cancelAnimationFrame(gliding.current);
    const from = view;
    let frames = 0;
    const tick = () => {
      const left = (1 - ++frames / VIEW_FRAMES) ** 3;
      const mix = (a: number, b: number) => b + (a - b) * left;
      setView({
        k: mix(from.k, to.k),
        x: mix(from.x, to.x),
        y: mix(from.y, to.y),
      });
      if (frames < VIEW_FRAMES) gliding.current = requestAnimationFrame(tick);
    };
    gliding.current = requestAnimationFrame(tick);
  };
  useEffect(() => () => cancelAnimationFrame(gliding.current), []);

  // Beside the map the panel takes room from it; over it, it does not.
  const beside = !narrow && panelOpen;
  // Frames the map on arrival, and again when the goal, the filter, the view or
  // the width changes. Selecting and dragging leave the view alone.
  const frame = useRef(() => {});
  useLayoutEffect(() => {
    frame.current = () => {
      // Arriving on a concept off the path frames what surrounds it.
      const around = selected && !showAll && !members.has(selected);
      if (around) fit(neighbourhood(concepts, selected));
      else if (toGoal && !showAll) fit(members);
      else fit(visible);
    };
  });
  useLayoutEffect(() => {
    frame.current();
  }, [goal, showAll, narrow, beside, resets]);
  useEffect(() => {
    let width = window.innerWidth;
    const resized = () => {
      // Phones resize as the address bar hides; only a new width matters.
      if (window.innerWidth === width) return;
      // Crossing between the two shapes puts the panel as each one starts.
      if (isNarrow() !== width < 1024) setPanelOpen(!isNarrow());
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
    // A concept's details are in the panel, so looking at one brings it back,
    // except on a phone, where it would cover what is being looked around.
    if (slug && !narrow) setPanelOpen(true);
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
  // A route that is let go stays on the map, as somewhere already explored.
  const release = () =>
    setRevealed((current) => [...new Set([...current, ...members])]);
  const follow = (slug: string | null) => {
    setSelected(null);
    release();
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
    // Out of the way of the path just drawn.
    if (narrow) setPanelOpen(false);
  };
  const dropGoal = (slug: string) => {
    setGoals(goals.filter((other) => other !== slug));
    if (slug !== goal) return;
    release();
    setGoal(null);
  };
  const open = (slug: string) => {
    select(slug);
    centre(slug);
  };
  const togglePin = (slug: string) => {
    if (members.has(slug)) return;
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
    if (members.has(slug)) return;
    const { x, y } = layout.points[slug];
    setPins((current) =>
      current[slug] ? { ...current, [slug]: { x, y } } : current
    );
    layout.wake(0.4);
  };

  const move = (slug: string, to: Point) => {
    if (members.has(slug)) {
      setHeld({ key, points: { ...columns, [slug]: to } });
    }
    layout.move(slug, to);
    layout.wake(0.5);
  };

  const title = (slug: string) =>
    concepts.find((concept) => concept.slug === slug)?.title;
  // The map is the page: as tall as the window leaves it under the navbar.
  return (
    <div className="flex h-[calc(100dvh-4rem-1px)] min-h-[32rem] flex-col">
      <h1 className="sr-only">Your concept map</h1>
      <div
        className={`relative grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] ${
          panelOpen
            ? "lg:grid-cols-[minmax(0,1fr)_20rem]"
            : "lg:grid-cols-[minmax(0,1fr)_0px]"
        }`}
      >
        <div className="relative min-h-0">
          <MapToolbar
            concepts={concepts}
            showAll={showAll}
            contours={contours}
            onContours={() => setContours(!contours)}
            onFound={open}
            onShowAll={() => setShowAll(!showAll)}
            onUnpinAll={
              Object.keys(pins).length ? () => setPins({}) : undefined
            }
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
              setHeld({ key: "", points: {} });
              setResets(resets + 1);
            }}
          />
          {/* Out of the controls' way, at the foot of the map. */}
          <p className="pointer-events-none absolute bottom-[4.25rem] right-3 !m-0 text-sm text-ink-muted lg:bottom-3">
            {learned.size} of {concepts.length} learned
          </p>
          <MapCanvas
            svgRef={svgRef}
            contours={contours}
            concepts={concepts}
            points={points}
            path={
              toGoal && {
                members,
                links: toGoal.links,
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
            faint={faint}
            focus={focus}
            onView={look}
            onPick={select}
            onTogglePin={togglePin}
            onHold={layout.hold}
            onDrag={move}
            onDrop={drop}
          />
        </div>
        <MapDrawer
          open={panelOpen}
          label={
            (selected && title(selected)) ||
            (goal ? `Route to ${title(goal)}` : "What next?")
          }
          onToggle={() => setPanelOpen(!panelOpen)}
        >
          <MapPanel
            concepts={concepts}
            articles={articles}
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
              showAll || (selected !== null && members.has(selected))
                ? undefined
                : () => selected && hide(selected)
            }
            onTogglePin={
              selected !== null && members.has(selected)
                ? undefined
                : () => selected && togglePin(selected)
            }
            onGoal={follow}
            onDropGoal={dropGoal}
          />
        </MapDrawer>
      </div>
    </div>
  );
}
