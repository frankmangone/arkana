"use client";

// Keeps the map's positions and runs the live forces until they cool down.
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { stepLayout, type Point } from "@/lib/concepts/layout";
import type { Concept } from "@/lib/concepts/types";

type Body = Point & { vx: number; vy: number };

const COOLING = 0.985;
const RESTING_HEAT = 0.02;
// How much of the way to its target a held concept covers each frame.
const GLIDE = 0.12;

const still = (point: Point): Body => ({
  x: point.x,
  y: point.y,
  vx: 0,
  vy: 0,
});
const prefersStill = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

export function useForceLayout(
  concepts: Concept[],
  /** Where every concept sits before anything moves it. */
  start: Record<string, Point>,
  pins: Record<string, Point>,
  visible: Set<string>,
  /** Concepts to glide to a set place and hold there. */
  targets: Record<string, Point>
) {
  const [points] = useState<Record<string, Body>>(() =>
    Object.fromEntries(
      concepts.map(({ slug }) => [slug, still(pins[slug] ?? start[slug])])
    )
  );
  const [, setFrame] = useState(0);
  const heat = useRef(0);
  const request = useRef(0);
  const held = useRef<string | null>(null);
  const latest = useRef({ pins, visible, targets });

  const step = useCallback(() => {
    const { targets } = latest.current;
    const fixed = new Set([
      ...Object.keys(latest.current.pins),
      ...Object.keys(targets),
    ]);
    if (held.current) fixed.add(held.current);
    stepLayout({
      concepts,
      points,
      visible: latest.current.visible,
      fixed,
      heat: heat.current,
    });
    for (const [slug, to] of Object.entries(targets)) {
      const point = points[slug];
      const dx = to.x - point.x;
      const dy = to.y - point.y;
      const there = Math.hypot(dx, dy) < 0.5;
      Object.assign(
        point,
        still(there ? to : { x: point.x + dx * GLIDE, y: point.y + dy * GLIDE })
      );
    }
    heat.current *= COOLING;
  }, [concepts, points]);

  const wake = useCallback(
    (warmth: number) => {
      heat.current = Math.max(heat.current, warmth);
      if (prefersStill()) {
        while (heat.current > RESTING_HEAT) step();
        setFrame((frame) => frame + 1);
        return;
      }
      if (request.current) return;
      const tick = () => {
        step();
        setFrame((frame) => frame + 1);
        request.current =
          heat.current > RESTING_HEAT ? requestAnimationFrame(tick) : 0;
      };
      request.current = requestAnimationFrame(tick);
    },
    [step]
  );

  // Wake when what is shown, pinned or held changes.
  const shape = `${[...visible].join()}|${Object.keys(pins).join()}|${JSON.stringify(targets)}`;
  useEffect(() => {
    latest.current = { pins, visible, targets };
  });
  // Settled before the first paint, so that the map is framed as it will stay.
  const arrived = useRef<string | null>(null);
  const arriving = useRef(true);
  useLayoutEffect(() => {
    if (!arriving.current) return;
    arriving.current = false;
    latest.current = { pins, visible, targets };
    heat.current = 0.4;
    while (heat.current > RESTING_HEAT) step();
    arrived.current = shape;
    setFrame((frame) => frame + 1);
  }, [pins, visible, targets, shape, step]);
  useEffect(() => {
    if (shape === arrived.current) return;
    arrived.current = null;
    wake(0.4);
  }, [shape, wake]);
  useEffect(
    () => () => {
      cancelAnimationFrame(request.current);
      request.current = 0;
    },
    []
  );

  return {
    points: points as Record<string, Point>,
    wake,
    hold(slug: string | null) {
      held.current = slug;
    },
    move(slug: string, to: Point) {
      Object.assign(points[slug], still(to));
      setFrame((frame) => frame + 1);
    },
    /** Sends everything back to its starting place, except what is pinned. */
    reset() {
      for (const { slug } of concepts) {
        if (!latest.current.pins[slug]) {
          Object.assign(points[slug], still(start[slug]));
        }
      }
      wake(0.4);
    },
  };
}
