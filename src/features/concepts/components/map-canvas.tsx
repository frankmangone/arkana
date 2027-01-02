"use client";

// The drawing: topic contours, links and concepts, plus dragging, panning and zoom.
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import { Pin } from "lucide-react";
import { AREAS, type Point } from "@/lib/concepts/layout";
import { labelSpot } from "@/lib/concepts/label-spot";
import type { PathLink } from "@/lib/concepts/path-layout";
import type { Area, Concept } from "@/lib/concepts/types";
import { MapContours } from "./map-contours";
import { nameDepth, pathLine, wrapName } from "./path-drawing";

export interface View {
  x: number;
  y: number;
  k: number;
}

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 2.5;
const DRAG_THRESHOLD = 5;
// A finger on a concept pans, unless it rests there first. It is never quite
// still, so it is given more room than a mouse.
const HOLD_MS = 300;
const TOUCH_SLOP = 10;

const diamond = (r: number) => `M0 ${-r}L${r} 0L0 ${r}L${-r} 0Z`;

// How near two concepts of an area must be to count as crowded together.
const HEART = 160;

/** The concepts around where an area is most crowded: the top of its hill. */
function heart(members: Point[]): Point[] {
  const near = (a: Point) =>
    members.filter((b) => Math.hypot(a.x - b.x, a.y - b.y) < HEART);
  return members.map(near).reduce((a, b) => (b.length > a.length ? b : a));
}

/** `view` zoomed to `k`, with what was under `at` moved to `to`. */
function zoomed(view: View, k: number, at: Point, to: Point = at): View {
  const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, k));
  return {
    x: to.x - ((at.x - view.x) * next) / view.k,
    y: to.y - ((at.y - view.y) * next) / view.k,
    k: next,
  };
}

/** The point between the first two fingers, and how far apart they are. */
function spread([a, b]: Point[], origin: DOMRect) {
  return {
    mid: {
      x: (a.x + b.x) / 2 - origin.x,
      y: (a.y + b.y) / 2 - origin.y,
    },
    apart: Math.hypot(a.x - b.x, a.y - b.y) || 1,
  };
}

interface MapCanvasProps {
  svgRef: RefObject<SVGSVGElement | null>;
  concepts: Concept[];
  points: Record<string, Point>;
  view: View;
  /** Draw the contour lines under the map. */
  contours: boolean;
  visible: Set<string>;
  learned: Set<string>;
  ready: Set<string>;
  pins: Record<string, Point>;
  selected: string | null;
  goal: string | null;
  /** Places to head to: shown dimmed, with no arrows. */
  faint: Set<string>;
  /**
   * Set on the way to a goal: `members` are drawn over the rest of the map,
   * joined by `links`.
   */
  path: {
    members: Set<string>;
    links: PathLink[];
    vertical: boolean;
  } | null;
  /** Concepts to keep bright; everything else fades. Null keeps all bright. */
  focus: Set<string> | null;
  onView: (view: View) => void;
  onPick: (slug: string | null) => void;
  onTogglePin: (slug: string) => void;
  onHold: (slug: string | null) => void;
  onDrag: (slug: string, to: Point) => void;
  onDrop: (slug: string) => void;
}

interface Drag {
  slug: string | null;
  start: Point;
  origin: Point;
  movesNode: boolean;
  moved: boolean;
}

const slugAt = (target: EventTarget): string | null =>
  (target as Element).closest("[data-slug]")?.getAttribute("data-slug") ?? null;

export function MapCanvas(props: MapCanvasProps) {
  const { svgRef, concepts, points, view, visible, learned, ready } = props;
  const { pins, selected, goal, faint, path, focus } = props;
  // Concepts and names keep a readable size when the map is zoomed out.
  const scale = Math.min(1.4, Math.max(1, 1 / view.k));
  const drag = useRef<Drag | null>(null);
  const fingers = useRef(new Map<number, Point>());
  // Where a pinch started from, while two fingers are down.
  const pinch = useRef<{ view: View; fingers: Point[] } | null>(null);
  const latest = useRef(props);
  useEffect(() => {
    latest.current = props;
  });
  const holding = useRef<number | undefined>(undefined);
  // The concept a held finger has picked up.
  const [lifted, setLifted] = useState<string | null>(null);
  useEffect(() => () => window.clearTimeout(holding.current), []);

  // Added by hand: React's wheel listener cannot stop the page scrolling.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const zoom = (event: WheelEvent) => {
      event.preventDefault();
      const { view: from, onView } = latest.current;
      const rect = svg.getBoundingClientRect();
      const at = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };
      onView(zoomed(from, from.k * Math.exp(-event.deltaY * 0.0015), at));
    };
    svg.addEventListener("wheel", zoom, { passive: false });
    return () => svg.removeEventListener("wheel", zoom);
  }, [svgRef]);

  const end = (clicked: boolean) => {
    window.clearTimeout(holding.current);
    setLifted(null);
    const current = drag.current;
    if (!current) return;
    drag.current = null;
    props.onHold(null);
    if (current.moved) {
      if (current.movesNode && current.slug) props.onDrop(current.slug);
    } else if (clicked) {
      props.onPick(current.slug);
    }
  };

  const trackPinch = () => {
    pinch.current =
      fingers.current.size > 1
        ? { view: props.view, fingers: [...fingers.current.values()] }
        : null;
  };

  const down = (event: ReactPointerEvent) => {
    if (event.button > 0) return;
    if (event.pointerType === "touch") {
      // A new touch: forget any finger whose lifting was never reported.
      if (event.isPrimary) fingers.current.clear();
      fingers.current.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
      });
      trackPinch();
      if (pinch.current) {
        // Two fingers zoom: neither of them pans or picks any more.
        end(false);
        return;
      }
    }
    const slug = slugAt(event.target);
    // On touch a finger pans, even when it starts on a concept, until it has
    // rested there.
    const movesNode = slug !== null && event.pointerType !== "touch";
    drag.current = {
      slug,
      movesNode,
      moved: false,
      start: { x: event.clientX, y: event.clientY },
      origin: movesNode ? { ...points[slug] } : { x: view.x, y: view.y },
    };
    if (movesNode) props.onHold(slug);
    else if (slug) {
      holding.current = window.setTimeout(() => {
        const current = drag.current;
        if (!current || current.moved) return;
        current.movesNode = true;
        current.origin = { ...latest.current.points[slug] };
        latest.current.onHold(slug);
        setLifted(slug);
      }, HOLD_MS);
    }
  };

  const move = (event: ReactPointerEvent) => {
    if (fingers.current.has(event.pointerId)) {
      fingers.current.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
      });
    }
    if (pinch.current) {
      const origin = svgRef.current!.getBoundingClientRect();
      const from = spread(pinch.current.fingers, origin);
      const to = spread([...fingers.current.values()], origin);
      const { view: start } = pinch.current;
      const k = (start.k * to.apart) / from.apart;
      props.onView(zoomed(start, k, from.mid, to.mid));
      return;
    }
    const current = drag.current;
    if (!current) return;
    const dx = event.clientX - current.start.x;
    const dy = event.clientY - current.start.y;
    if (!current.moved) {
      const slop =
        event.pointerType === "touch" && current.slug
          ? TOUCH_SLOP
          : DRAG_THRESHOLD;
      if (Math.hypot(dx, dy) < slop) return;
      current.moved = true;
      window.clearTimeout(holding.current);
      // Only once dragging, so that a click still reaches the concept.
      svgRef.current?.setPointerCapture?.(event.pointerId);
    }
    const { origin, slug, movesNode } = current;
    if (movesNode && slug) {
      props.onDrag(slug, {
        x: origin.x + dx / view.k,
        y: origin.y + dy / view.k,
      });
    } else {
      props.onView({ ...view, x: origin.x + dx, y: origin.y + dy });
    }
  };

  const lift = (pointerId: number, clicked: boolean) => {
    if (fingers.current.delete(pointerId)) trackPinch();
    end(clicked);
  };

  const shown = concepts.filter((concept) => visible.has(concept.slug));
  // Learned links are darkened: a whole map of them at full strength glares.
  // Those of the concept being looked at stay bright.
  const arrowColour = (from: string, to: string) =>
    !(learned.has(from) && learned.has(to))
      ? "var(--ink-faint)"
      : from === selected || to === selected
        ? "var(--primary-700)"
        : "color-mix(in srgb, var(--primary-700) 55%, var(--surface-page))";
  const lines = (slug: string) =>
    wrapName(concepts.find((concept) => concept.slug === slug)!.title);
  const byArea = new Map<Area, Point[]>();
  const onPath = (slug: string) => path?.members.has(slug) ?? false;
  // Columns mix the areas, so concepts on the path are left out of them.
  for (const { slug, area } of shown.filter(({ slug }) => !onPath(slug))) {
    byArea.set(area, [...(byArea.get(area) ?? []), points[slug]]);
  }
  const everyPoint = shown.map((concept) => points[concept.slug]);
  const areaLabels: Point[] = [];
  const aside = (slug: string) => path !== null && !onPath(slug) && !focus;
  // The path's own arrows are drawn apart; these are all the others.
  const loose = (from: string, to: string) =>
    !faint.has(from) && !faint.has(to) && !(onPath(from) && onPath(to));
  const links = shown.flatMap((concept) => [
    ...concept.requires
      .filter((slug) => visible.has(slug) && loose(slug, concept.slug))
      .map((slug) => ({ from: slug, to: concept.slug, kind: false })),
    ...(concept.kindOf &&
    visible.has(concept.kindOf) &&
    loose(concept.slug, concept.kindOf)
      ? [{ from: concept.slug, to: concept.kindOf, kind: true }]
      : []),
  ]);
  // Drawn last, so that the path sits on top.
  const stacked = [...shown].sort(
    (a, b) => Number(onPath(a.slug)) - Number(onPath(b.slug))
  );

  return (
    <svg
      ref={svgRef}
      aria-label="Concept map"
      className="h-full w-full cursor-grab touch-none select-none [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none]"
      // A held finger is a lift here, not a request for a menu.
      onContextMenu={(event) => event.preventDefault()}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(event) => lift(event.pointerId, true)}
      onPointerCancel={(event) => lift(event.pointerId, false)}
      onLostPointerCapture={(event) => {
        // A concept hands capture to the map once a finger starts panning;
        // only the map losing it ends the drag.
        if (event.target === event.currentTarget) lift(event.pointerId, false);
      }}
      onMouseDown={(event) => event.preventDefault()}
      onDoubleClick={(event) => {
        const slug = slugAt(event.target);
        if (slug && !onPath(slug)) props.onTogglePin(slug);
      }}
    >
      <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
        {props.contours && (
          <g className="pointer-events-none" opacity={path ? 0.35 : 1}>
            <MapContours
              ground={[...byArea]
                .map(
                  ([area, members]) =>
                    `${area}:${members.map((p) => `${Math.round(p.x)},${Math.round(p.y)}`).join(" ")}`
                )
                .join(";")}
            />
          </g>
        )}
        {[...byArea].map(([area, members]) => {
          const { label, hue } = AREAS[area];
          const spot = labelSpot(
            heart(members),
            everyPoint,
            areaLabels,
            label.length * 12,
            scale
          );
          areaLabels.push(spot);
          return (
            <g
              key={area}
              className="pointer-events-none"
              opacity={path ? 0.35 : 1}
            >
              <text
                x={spot.x}
                y={spot.y}
                textAnchor="middle"
                fill={hue}
                fontSize={19 * scale}
              >
                {label}
              </text>
            </g>
          );
        })}

        {links.map(({ from, to, kind }) => {
          const a = points[from];
          const b = points[to];
          const lit = selected
            ? from === selected || to === selected
            : !focus || (focus.has(from) && focus.has(to));
          const strong = lit && selected !== null;
          const colour = arrowColour(from, to);
          const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
          return (
            <g
              key={`${from}>${to}`}
              opacity={lit ? (path && !focus ? 0.12 : 1) : 0.08}
            >
              <line
                data-link={`${from}>${to}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={colour}
                strokeWidth={strong ? 2.5 : 1.5}
                strokeDasharray={kind ? "3 6" : undefined}
              />
              {!kind && (
                <path
                  d="M-5 -5L5 0L-5 5Z"
                  fill={colour}
                  transform={`translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2}) rotate(${angle})`}
                />
              )}
            </g>
          );
        })}

        {path?.links.map(({ from, to }) => {
          const lit = !selected || from === selected || to === selected;
          const strong = lit && selected !== null;
          const colour = arrowColour(from, to);
          // Running downwards, an arrow would cross the name it leaves.
          const start = path.vertical
            ? {
                x: points[from].x,
                y: points[from].y + nameDepth(lines(from).length) * scale,
              }
            : points[from];
          const { d, head } = pathLine(start, points[to]);
          return (
            <g key={`${from}>${to}`} opacity={lit ? 1 : 0.14}>
              <path
                data-link={`${from}>${to}`}
                d={d}
                fill="none"
                stroke={colour}
                strokeWidth={strong ? 2.5 : 1.5}
              />
              <path
                d="M-5 -5L5 0L-5 5Z"
                fill={colour}
                transform={`translate(${head.x} ${head.y}) rotate(${head.angle})`}
              />
            </g>
          );
        })}

        {stacked.map(({ slug, title }) => {
          const done = learned.has(slug);
          const next = ready.has(slug);
          const active = slug === selected;
          const size = active ? 19 : 11;
          const aim = slug === goal;
          const far = faint.has(slug);
          // A path holds its concepts in place, as a pin does.
          const pinned = onPath(slug) || Boolean(pins[slug]);
          // Gold is the goal, purple is what is yours or within reach.
          const colour = aim ? "var(--goal)" : "var(--primary-700)";
          // Grown while held, to show from under the finger.
          const up = slug === lifted;
          const state = done
            ? "learned"
            : next
              ? "you can learn this next"
              : "needs other concepts first";
          return (
            <g
              key={slug}
              data-slug={slug}
              role="button"
              tabIndex={0}
              aria-label={`${title}, ${state}${aim ? ", your goal" : ""}${far ? ", somewhere to head to" : ""}${pinned ? ", pinned" : ""}`}
              transform={`translate(${points[slug].x} ${points[slug].y}) scale(${up ? scale * 1.6 : scale})`}
              opacity={
                focus && !focus.has(slug)
                  ? 0.14
                  : aside(slug)
                    ? 0.18
                    : far
                      ? 0.45
                      : 1
              }
              className="group cursor-pointer outline-none"
              onKeyDown={(event) => {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.preventDefault();
                props.onPick(slug);
              }}
              // Assistive tech clicks without a pointer.
              onClick={(event) => {
                if (event.detail === 0) props.onPick(slug);
              }}
            >
              <circle r={24} fill="transparent" />
              <circle
                r={size + 11}
                fill="none"
                stroke="var(--primary-850)"
                strokeWidth={2}
                className={
                  up ? undefined : "opacity-0 group-focus-visible:opacity-100"
                }
              />
              {(active || aim) && (
                <path
                  d={diamond(size + 7)}
                  fill="none"
                  stroke={colour}
                  strokeOpacity={0.45}
                />
              )}
              <path
                d={diamond(size)}
                fill={done ? colour : "var(--surface-page)"}
                stroke={
                  done || next || active || aim ? colour : "var(--ink-faint)"
                }
                strokeWidth={aim ? 2.5 : 1.5}
              />
              {pinned && (
                <g transform={`rotate(45 ${size + 6} ${-size - 4})`}>
                  <Pin
                    aria-hidden="true"
                    x={size - 1}
                    y={-size - 11}
                    width={14}
                    height={14}
                    fill="var(--primary-700)"
                    color="var(--primary-700)"
                  />
                </g>
              )}
              <text
                y={size + 20}
                textAnchor="middle"
                fill={aim ? "var(--goal)" : "var(--ink-body)"}
                stroke="var(--surface-page)"
                strokeWidth={4}
                paintOrder="stroke"
                className="text-[13px]"
              >
                {onPath(slug)
                  ? lines(slug).map((line, i) => (
                      <tspan key={line} x={0} dy={i ? "1.2em" : 0}>
                        {line}
                      </tspan>
                    ))
                  : title}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
