"use client";

// Keeps the map's positions and runs the live forces until they cool down.
import { useCallback, useEffect, useRef, useState } from "react";
import { initialLayout, stepLayout, type Point } from "@/lib/concepts/layout";
import type { Concept } from "@/lib/concepts/types";

type Body = Point & { vx: number; vy: number };

const COOLING = 0.985;
const RESTING_HEAT = 0.02;

const still = (point: Point): Body => ({ x: point.x, y: point.y, vx: 0, vy: 0 });
const prefersStill = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

export function useForceLayout(
  concepts: Concept[],
  pins: Record<string, Point>,
  visible: Set<string>
) {
  const [start] = useState(() => initialLayout(concepts));
  const [points] = useState<Record<string, Body>>(() =>
    Object.fromEntries(
      concepts.map(({ slug }) => [slug, still(pins[slug] ?? start[slug])])
    )
  );
  const [, setFrame] = useState(0);
  const heat = useRef(0);
  const request = useRef(0);
  const held = useRef<string | null>(null);
  const latest = useRef({ pins, visible });

  const step = useCallback(() => {
    const fixed = new Set(Object.keys(latest.current.pins));
    if (held.current) fixed.add(held.current);
    stepLayout({
      concepts,
      points,
      visible: latest.current.visible,
      fixed,
      heat: heat.current,
    });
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

  // Wake when what is shown or what is pinned changes.
  const shape = `${[...visible].join()}|${Object.keys(pins).join()}`;
  useEffect(() => {
    latest.current = { pins, visible };
  });
  useEffect(() => {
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
