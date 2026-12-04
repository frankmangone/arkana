"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { importReads } from "@/lib/api/services/posts";
import type { User } from "@/lib/api/types/user";
import { readGuestReads, removeGuestReads } from "./guest-reads";

/**
 * Once a reader signs in, uploads the reads made in this browser as a guest
 * to their account, then forgets them locally. The import is idempotent, so
 * a failed upload is simply retried on the next load.
 */
export function useSyncGuestReads(user: User | null): void {
  const queryClient = useQueryClient();
  const syncedFor = useRef<number | null>(null);
  const userId = user?.id ?? null;

  useEffect(() => {
    if (userId === null || syncedFor.current === userId) return;

    const reads = readGuestReads();
    if (reads.length === 0) return;
    syncedFor.current = userId;

    importReads(reads.map((read) => ({ path: read.path, read_at: read.created_at })))
      .then(() => {
        // Not clear(): the reader may have read something while this ran.
        removeGuestReads(reads.map((read) => read.path));
        queryClient.invalidateQueries({ queryKey: ["readStatuses"] });
        queryClient.invalidateQueries({ queryKey: ["recentReads"] });
        queryClient.invalidateQueries({ queryKey: ["postInfo"] });
      })
      .catch(() => {
        syncedFor.current = null;
      });
  }, [userId, queryClient]);
}
