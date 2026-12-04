"use client";

import { useMemo, useSyncExternalStore } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { useReadStatuses, useRecentReads } from "@/lib/api/hooks/usePosts";
import type { RecentRead } from "@/lib/api/services/posts";
import { readGuestReads, subscribeGuestReads } from "./guest-reads";

const NO_READS: RecentRead[] = [];

/** Posts read in this browser. Empty on the server, so hydration agrees. */
export function useGuestReads(): RecentRead[] {
  return useSyncExternalStore(
    subscribeGuestReads,
    readGuestReads,
    () => NO_READS
  );
}

/**
 * Every post the reader has read, with when. A signed-in user's come from the
 * account, a guest's from this browser. Undefined until they are known - in
 * particular while the session loads, so a guest's list never flashes before
 * the account's.
 */
export function useAllReads(): RecentRead[] | undefined {
  const { user, loading } = useAuth();
  const guestReads = useGuestReads();
  const { data: accountReads } = useRecentReads({ enabled: !!user });

  if (loading) return undefined;
  return user ? accountReads : guestReads;
}

/**
 * path -> read for the given posts, from the account or this browser as for
 * useAllReads. Undefined until known.
 */
export function useReadMap(paths: string[]): Record<string, boolean> | undefined {
  const { user, loading } = useAuth();
  const guestReads = useGuestReads();
  const { data: accountStatuses } = useReadStatuses({
    paths,
    enabled: !!user,
  });

  // Callers build `paths` fresh each render; key on its contents instead.
  const pathKey = paths.join("\n");
  const guestMap = useMemo(() => {
    const read = new Set(guestReads.map((item) => item.path));
    return Object.fromEntries(
      pathKey.split("\n").filter(Boolean).map((path) => [path, read.has(path)])
    );
  }, [guestReads, pathKey]);

  if (loading) return undefined;
  return user ? accountStatuses : guestMap;
}
