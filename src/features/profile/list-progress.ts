import type { ReadingList, ReadingListItem } from "@/lib/reading-lists";

/** The slice of a reading list the profile needs, small enough to ship to the client. */
export type ProfileReadingList = Pick<
  ReadingList,
  "slug" | "title" | "coverImage"
> & {
  items: Pick<ReadingListItem, "slug" | "postPath">[];
};

/** Trims full reading lists down to what the client needs for progress. */
export function toProfileReadingLists(
  lists: ReadingList[]
): ProfileReadingList[] {
  return lists.map((list) => ({
    slug: list.slug,
    title: list.title,
    coverImage: list.coverImage,
    items: list.items.map((item) => ({
      slug: item.slug,
      postPath: item.postPath,
    })),
  }));
}

export interface ListProgress {
  list: ProfileReadingList;
  readCount: number;
  total: number;
  /** First unread article in list order, or null when everything is read. */
  next: ProfileReadingList["items"][number] | null;
  complete: boolean;
}

export function computeListProgress(
  list: ProfileReadingList,
  readStatuses: Record<string, boolean>
): ListProgress {
  const total = list.items.length;
  const readCount = list.items.filter(
    (item) => readStatuses[item.postPath]
  ).length;
  const next = list.items.find((item) => !readStatuses[item.postPath]) ?? null;

  return { list, readCount, total, next, complete: total > 0 && next === null };
}
