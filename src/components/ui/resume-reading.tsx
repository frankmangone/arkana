"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown } from "lucide-react";
import {
  clearReadingPosition,
  readReadingPositions,
  saveReadingPosition,
  type ReadingPosition,
} from "@/lib/reads/reading-positions";
import {
  bodyProgress,
  flowBlocks,
  positionAtLine,
  scrollYForPosition,
} from "@/lib/reads/scroll-progress";

const SAVE_DELAY_MS = 500;
const OFFER_MS = 8000;
/** Nearer the top than this (of the whole body), there is nothing to resume. */
const MIN_RESUME_PROGRESS = 0.05;
/** Past this the reader has all but finished, so there is nothing to resume. */
const MAX_RESUME_PROGRESS = 0.95;
/** The reader's place is the text crossing this line, as a share of the screen. */
const READING_LINE = 0.25;
/** Closer than this to the saved place (in screens), the reader is already there. */
const ALREADY_THERE = 0.25;
/** How far off (px) a finished scroll may be before it is corrected. */
const CORRECT_ABOVE_PX = 48;
/** For browsers that cannot tell when a scroll ends. */
const SETTLE_FALLBACK_MS = 1000;
const USER_INPUT_EVENTS = ["wheel", "touchstart", "keydown"] as const;

interface ResumeReadingProps {
  /** Post path the position is kept under. */
  path: string;
  /** The button's text. */
  label: string;
  /** Element whose read-through is measured. */
  targetSelector?: string;
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function readingLine(): number {
  return window.innerHeight * READING_LINE;
}

function blockRects(body: Element): DOMRect[] {
  return flowBlocks(body).map((block) => block.getBoundingClientRect());
}

/** The page offset that puts `position` on the reading line right now. */
function scrollYFor(body: Element, position: ReadingPosition) {
  return scrollYForPosition(
    position,
    blockRects(body),
    readingLine(),
    window.scrollY
  );
}

/**
 * Keeps track of where the reader is in the post, saving it once they pause
 * and when they leave. Reaching the end forgets the position, as there is
 * nothing left to resume.
 */
function useRememberPosition(path: string, targetSelector: string) {
  useEffect(() => {
    const body = document.querySelector(targetSelector);
    if (!body) return;

    // Worked out while scrolling, as the page may already be gone when the
    // reader leaves.
    let pending: ReadingPosition | null = null;
    let finished = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const flush = () => {
      clearTimeout(timer);
      if (pending === null) return;
      saveReadingPosition(path, pending);
      pending = null;
    };

    const onScroll = () => {
      if (finished) return;
      clearTimeout(timer);
      const progress = bodyProgress(
        body.getBoundingClientRect(),
        window.innerHeight
      );
      if (progress >= MAX_RESUME_PROGRESS) {
        finished = true;
        pending = null;
        clearReadingPosition(path);
        return;
      }
      pending =
        progress < MIN_RESUME_PROGRESS
          ? null
          : positionAtLine(blockRects(body), readingLine());
      if (pending) timer = setTimeout(flush, SAVE_DELAY_MS);
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVisibility);
      flush();
    };
  }, [path, targetSelector]);
}

/**
 * Runs `correct` once the scroll in progress ends, unless the reader takes
 * over the scrolling first. Returns a function that cancels it.
 */
function afterScrollEnds(correct: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const cancel = () => {
    clearTimeout(timer);
    window.removeEventListener("scrollend", settle);
    for (const event of USER_INPUT_EVENTS) {
      window.removeEventListener(event, cancel);
    }
  };
  function settle() {
    cancel();
    correct();
  }

  for (const event of USER_INPUT_EVENTS) {
    window.addEventListener(event, cancel, { passive: true });
  }
  if ("onscrollend" in window) {
    window.addEventListener("scrollend", settle);
  } else {
    timer = setTimeout(settle, SETTLE_FALLBACK_MS);
  }
  return cancel;
}

/**
 * Whether to offer resuming, and how: the offer stands when the reader left
 * this post partway, unless the link points at a section, they are already
 * there, or they start scrolling on their own. It lapses after a few seconds.
 */
function useResumeOffer(path: string, targetSelector: string) {
  const [position, setPosition] = useState<ReadingPosition | null>(null);
  const cancelCorrection = useRef<() => void>(() => {});

  useEffect(() => {
    const body = document.querySelector(targetSelector);
    const saved = readReadingPositions()[path];
    if (!body || !saved || window.location.hash) return;

    const y = scrollYFor(body, saved);
    if (
      y === undefined ||
      window.scrollY >= y - window.innerHeight * ALREADY_THERE
    ) {
      return;
    }

    const dismiss = () => setPosition(null);
    setPosition(saved);
    const timer = setTimeout(dismiss, OFFER_MS);
    window.addEventListener("scroll", dismiss, { passive: true, once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", dismiss);
      cancelCorrection.current();
    };
  }, [path, targetSelector]);

  const resume = () => {
    const body = document.querySelector(targetSelector);
    if (!body || !position) return;
    const y = scrollYFor(body, position);
    if (y === undefined) return;

    window.scrollTo({
      top: y,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
    setPosition(null);

    // Images loading on the way can move the place; land on it, not on where
    // it was when the scroll began.
    cancelCorrection.current = afterScrollEnds(() => {
      const fresh = scrollYFor(body, position);
      if (
        fresh !== undefined &&
        Math.abs(fresh - window.scrollY) > CORRECT_ABOVE_PX
      ) {
        window.scrollTo({ top: fresh, behavior: "auto" });
      }
    });
  };

  return { offered: position !== null, resume };
}

/**
 * Offers to scroll back to where the reader left off in a post. Never jumps
 * on its own, so links to a section and the reader's own scrolling win.
 */
export function ResumeReading(props: ResumeReadingProps) {
  const { path, label, targetSelector = "[data-post-body]" } = props;

  useRememberPosition(path, targetSelector);
  const { offered, resume } = useResumeOffer(path, targetSelector);

  if (!offered) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-center px-4">
      <button
        type="button"
        onClick={resume}
        className="pointer-events-auto inline-flex animate-in cursor-pointer items-center gap-2 rounded-full border border-rule bg-surface-page/95 px-4 py-2 text-sm text-ink-heading shadow-md backdrop-blur-sm transition-colors duration-300 fade-in slide-in-from-bottom-2 hover:border-primary-700"
      >
        <ArrowDown className="h-4 w-4 text-primary-700" aria-hidden="true" />
        {label}
      </button>
    </div>
  );
}
