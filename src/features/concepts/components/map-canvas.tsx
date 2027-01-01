"use client";

// The drawing: topic glows, links and concepts, plus dragging, panning and zoom.
import {
  useEffect,
  useRef,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import { Pin } from "lucide-react";
import { AREAS, type Point } from "@/lib/concepts/layout";
import type { Area, Concept } from "@/lib/concepts/types";

export interface View {
  x: number;
  y: number;
  k: number;
}

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 2.5;
const DRAG_THRESHOLD = 5;

const diamond = (r: number) => `M0 ${-r}L${r} 0L0 ${r}L${-r} 0Z`;

// An area's name sits above its concepts, and moves up while it would cover one,
// or another area's name.
function labelSpot(
  members: Point[],
  all: Point[],
  width: number,
  scale: number,
  labels: Point[]
): Point {
  const x = members.reduce((sum, p) => sum + p.x, 0) / members.length;
  let y = Math.min(...members.map((p) => p.y)) - 44 * scale;
  const covers = (p: Point) =>
    Math.abs(p.x - x) < (width / 2 + 50) * scale &&
    p.y + 36 * scale > y - 22 * scale &&
    p.y - 22 * scale < y + 6 * scale;
  const crowds = (p: Point) =>
    Math.abs(p.x - x) < 160 * scale && Math.abs(p.y - y) < 24 * scale;
  while (all.some(covers) || labels.some(crowds)) y -= 12;
  return { x, y };
}

interface MapCanvasProps {
  svgRef: RefObject<SVGSVGElement | null>;
  concepts: Concept[];
  points: Record<string, Point>;
  view: View;
  visible: Set<string>;
  learned: Set<string>;
  ready: Set<string>;
  pins: Record<string, Point>;
  selected: string | null;
  route: string[];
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
  const { pins, selected, route, focus } = props;
  // Concepts and names keep a readable size when the map is zoomed out.
  const scale = Math.min(1.4, Math.max(1, 1 / view.k));
  const drag = useRef<Drag | null>(null);
  const latest = useRef(props);
  useEffect(() => {
    latest.current = props;
  });

  // Added by hand: React's wheel listener cannot stop the page scrolling.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const zoom = (event: WheelEvent) => {
      event.preventDefault();
      const { view: from, onView } = latest.current;
      const rect = svg.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const k = Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, from.k * Math.exp(-event.deltaY * 0.0015))
      );
      onView({
        x: x - ((x - from.x) * k) / from.k,
        y: y - ((y - from.y) * k) / from.k,
        k,
      });
    };
    svg.addEventListener("wheel", zoom, { passive: false });
    return () => svg.removeEventListener("wheel", zoom);
  }, [svgRef]);

  const down = (event: ReactPointerEvent) => {
    if (event.button > 0) return;
    const slug = slugAt(event.target);
    // On touch a finger pans, even when it starts on a concept.
    const movesNode = slug !== null && event.pointerType !== "touch";
    drag.current = {
      slug,
      movesNode,
      moved: false,
      start: { x: event.clientX, y: event.clientY },
      origin: movesNode ? { ...points[slug] } : { x: view.x, y: view.y },
    };
    if (movesNode) props.onHold(slug);
  };

  const move = (event: ReactPointerEvent) => {
    const current = drag.current;
    if (!current) return;
    const dx = event.clientX - current.start.x;
    const dy = event.clientY - current.start.y;
    if (!current.moved) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      current.moved = true;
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

  const end = (clicked: boolean) => {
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

  const shown = concepts.filter((concept) => visible.has(concept.slug));
  const byArea = new Map<Area, Point[]>();
  for (const { slug, area } of shown) {
    byArea.set(area, [...(byArea.get(area) ?? []), points[slug]]);
  }
  const everyPoint = shown.map((concept) => points[concept.slug]);
  const areaLabels: Point[] = [];
  const links = shown.flatMap((concept) => [
    ...concept.requires
      .filter((slug) => visible.has(slug))
      .map((slug) => ({ from: slug, to: concept.slug, kind: false })),
    ...(concept.kindOf && visible.has(concept.kindOf)
      ? [{ from: concept.slug, to: concept.kindOf, kind: true }]
      : []),
  ]);

  return (
    <svg
      ref={svgRef}
      aria-label="Concept map"
      className="h-full w-full cursor-grab touch-none select-none [-webkit-tap-highlight-color:transparent]"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={() => end(true)}
      onPointerCancel={() => end(false)}
      onLostPointerCapture={() => end(false)}
      onMouseDown={(event) => event.preventDefault()}
      onDoubleClick={(event) => {
        const slug = slugAt(event.target);
        if (slug) props.onTogglePin(slug);
      }}
    >
      <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
        {[...byArea].map(([area, members]) => {
          const { label, hue } = AREAS[area];
          const cx = members.reduce((sum, p) => sum + p.x, 0) / members.length;
          const cy = members.reduce((sum, p) => sum + p.y, 0) / members.length;
          const spot = labelSpot(
            members,
            everyPoint,
            label.length * 12,
            scale,
            areaLabels
          );
          areaLabels.push(spot);
          return (
            <g key={area} className="pointer-events-none">
              <radialGradient id={`glow-${area}`}>
                <stop offset="0" stopColor={hue} stopOpacity={0.2} />
                <stop offset="1" stopColor={hue} stopOpacity={0} />
              </radialGradient>
              <ellipse
                cx={cx}
                cy={cy}
                rx={Math.max(...members.map((p) => Math.abs(p.x - cx))) + 110}
                ry={Math.max(...members.map((p) => Math.abs(p.y - cy))) + 95}
                fill={`url(#glow-${area})`}
              />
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
          const strong = lit && (selected !== null || route.length > 0);
          const colour = strong
            ? "var(--primary-700)"
            : learned.has(from) && learned.has(to)
              ? "var(--primary-350)"
              : "var(--rule-strong)";
          const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
          return (
            <g key={`${from}>${to}`} opacity={lit ? 1 : 0.14}>
              <line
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

        {shown.map(({ slug, title }) => {
          const done = learned.has(slug);
          const next = ready.has(slug);
          const active = slug === selected;
          const size = active ? 19 : 11;
          const step = selected ? -1 : route.indexOf(slug);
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
              aria-label={`${title}, ${state}${pins[slug] ? ", pinned" : ""}`}
              transform={`translate(${points[slug].x} ${points[slug].y}) scale(${scale})`}
              opacity={!focus || focus.has(slug) ? 1 : 0.14}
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
                className="opacity-0 group-focus-visible:opacity-100"
              />
              {(next || active) && (
                <path
                  d={diamond(size + 7)}
                  fill="none"
                  stroke="var(--primary-700)"
                  strokeOpacity={0.45}
                />
              )}
              <path
                d={diamond(size)}
                fill={done ? "var(--primary-700)" : "var(--surface-page)"}
                stroke={
                  done || next || active
                    ? "var(--primary-700)"
                    : "var(--ink-faint)"
                }
                strokeWidth={next ? 2.5 : 1.5}
              />
              {pins[slug] && (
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
                fill="var(--ink-body)"
                stroke="var(--surface-page)"
                strokeWidth={4}
                paintOrder="stroke"
                className="text-[13px]"
              >
                {step >= 0 ? `${step + 1}. ${title}` : title}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
