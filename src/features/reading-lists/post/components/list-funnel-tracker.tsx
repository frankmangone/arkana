"use client";

import { useEffect, useRef } from "react";
import { EVENTS, trackEvent } from "@/lib/analytics";
import { listFunnelEvents } from "@/lib/reading-lists/funnel";
import { useAllReads } from "@/lib/reads/use-reads";

const EVENT_NAMES = {
  list_started: EVENTS.LIST_STARTED,
  list_completed: EVENTS.LIST_COMPLETED,
} as const;

interface ListFunnelTrackerProps {
  list: string;
  /** Every article path in the reading list. */
  paths: string[];
  /** The article being read. */
  path: string;
}

/**
 * Renders nothing; reports reading-list milestones to analytics. It notices
 * the moment this article becomes read and compares with what was read
 * before, so it works the same for guests and accounts, and for the manual
 * "mark as read" button.
 */
export function ListFunnelTracker(props: ListFunnelTrackerProps) {
  const { list, paths, path } = props;
  const reads = useAllReads();
  const before = useRef<Set<string> | null>(null);

  useEffect(() => {
    // While the reads are unknown (loading, signing in) the next known set is
    // a fresh baseline, not news.
    if (!reads) {
      before.current = null;
      return;
    }

    const now = new Set(reads.map((read) => read.path));
    const previous = before.current;
    before.current = now;
    if (!previous || !now.has(path)) return;

    for (const event of listFunnelEvents({ paths, path, readBefore: previous })) {
      trackEvent(EVENT_NAMES[event], { list });
    }
  }, [reads, list, paths, path]);

  return null;
}
