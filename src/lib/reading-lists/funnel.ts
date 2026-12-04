export type ListFunnelEvent = "list_started" | "list_completed";

interface ListFunnelInput {
  /** Every article path in the reading list. */
  paths: string[];
  /** The article that has just been read. */
  path: string;
  /** What had been read before it. */
  readBefore: ReadonlySet<string>;
}

/**
 * The milestones a newly read article marks in its reading list: the first
 * article read starts the list, the last unread one completes it.
 */
export function listFunnelEvents(input: ListFunnelInput): ListFunnelEvent[] {
  const { paths, path, readBefore } = input;
  if (!paths.includes(path) || readBefore.has(path)) return [];

  const readOthers = paths.filter(
    (other) => other !== path && readBefore.has(other)
  ).length;

  const events: ListFunnelEvent[] = [];
  if (readOthers === 0) events.push("list_started");
  if (readOthers === paths.length - 1) events.push("list_completed");
  return events;
}
