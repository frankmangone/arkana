import { getHiddenPostKeys } from "@/lib/posts/translations";
import type { Post } from "@/lib/types";

// Links from a visible post to a visible: false post render as plain text,
// so drafts are only reachable by someone who already has their URL. A
// hidden post keeps its links to other drafts working, for previewing.
export async function resolveHiddenPostKeys(post: Post): Promise<Set<string>> {
  return post.metadata.visible === false
    ? new Set<string>()
    : await getHiddenPostKeys();
}
