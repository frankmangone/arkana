import {
  computeListProgress,
  type ListProgress,
  type ProfileReadingList,
} from "@/features/profile/list-progress";
import type { RecentRead } from "@/lib/api/services/posts";

/**
 * The reading list the user is in the middle of: among lists with something
 * read and something left, the one read from most recently. Ties go to the
 * earlier list in `lists`. Null when there is nothing to continue.
 */
export function pickContinueReading(
  lists: ProfileReadingList[],
  reads: RecentRead[]
): ListProgress | null {
  const readAt = new Map(
    reads.map((read) => [read.path, Date.parse(read.created_at)])
  );
  const statuses = Object.fromEntries(reads.map((read) => [read.path, true]));

  let best: { progress: ListProgress; lastRead: number } | null = null;

  for (const list of lists) {
    const progress = computeListProgress(list, statuses);
    if (progress.readCount === 0 || progress.complete) {
      continue;
    }

    const lastRead = Math.max(
      ...list.items.map((item) => readAt.get(item.postPath) ?? -Infinity)
    );
    if (best === null || lastRead > best.lastRead) {
      best = { progress, lastRead };
    }
  }

  return best?.progress ?? null;
}
