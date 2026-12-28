"use client";

import { useEffect } from "react";
import { afterScrollEnds } from "@/lib/scroll/after-scroll-ends";

/** How long after mount we keep correcting the anchor position. */
const SETTLE_MS = 2500;
/** How far off (px) a finished jump may be before it is corrected. */
const CORRECT_ABOVE_PX = 4;

/** Where a link to a section of this page leads, or null for other links. */
function sectionFor(event: MouseEvent): HTMLElement | null {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return null;
  }
  const link = (event.target as Element | null)?.closest?.('a[href^="#"]');
  const hash = link?.getAttribute("href")?.slice(1);
  return hash ? document.getElementById(decodeURIComponent(hash)) : null;
}

/** Distance (px) from where a section should be, below the sticky navbar. */
function offBy(section: HTMLElement): number {
  const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
  return Math.abs(section.getBoundingClientRect().top - margin);
}

/**
 * The browser jumps to the URL hash before images and KaTeX above the
 * target have loaded, so the target drifts down as content gains height.
 * Re-align on every document resize until layout settles - or until the
 * reader scrolls on their own.
 *
 * Links within the page (the table of contents) have the same problem when
 * something on the way grows mid-scroll, so those jumps are checked once done.
 */
export function HashScrollFix() {
  useEffect(() => {
    const hash = decodeURIComponent(window.location.hash.slice(1));
    if (!hash) return;

    const target = document.getElementById(hash);
    if (!target) return;

    const align = () => target.scrollIntoView();

    const observer = new ResizeObserver(align);
    observer.observe(document.body);

    const stop = () => observer.disconnect();
    const timer = window.setTimeout(stop, SETTLE_MS);
    window.addEventListener("wheel", stop, { once: true, passive: true });
    window.addEventListener("touchmove", stop, { once: true, passive: true });

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchmove", stop);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    let cancel = () => {};
    const onClick = (event: MouseEvent) => {
      const section = sectionFor(event);
      if (!section) return;
      cancel();
      cancel = afterScrollEnds(() => {
        if (offBy(section) > CORRECT_ABOVE_PX) {
          section.scrollIntoView({ behavior: "instant" });
        }
      });
    };

    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      cancel();
    };
  }, []);

  return null;
}
