"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import { usePostInfo, useToggleRead } from "@/lib/api/hooks/usePosts";
import { markGuestRead } from "@/lib/reads/guest-reads";
import { useDictionary } from "@/lib/hooks/use-dictionary";
import { CompletionAnimation } from "./completion-animation";
import { ConceptsLearned, type TaughtConcept } from "./concepts-learned";
import { FinishedRecap } from "./finished-recap";

interface ReadTrackerProps {
  path: string;
  /**
   * Passed when the article has key concepts: the label of the button that
   * offers them. The completion mark and the button then come as one unit,
   * instead of stacking.
   */
  recapLabel?: string;
  /** The concepts this article teaches, named once it is finished. */
  teaches?: TaughtConcept[];
}

/**
 * Sentinel placed right after the article body. Once it scrolls into view
 * (fires once per mount) it shows a completion animation for everyone, and
 * silently marks the post as read in the background: on the account when
 * logged in (and not already read), in this browser for a guest.
 */
export function ReadTracker({
  path,
  recapLabel,
  teaches = [],
}: ReadTrackerProps) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const firedRef = useRef(false);
  const [completed, setCompleted] = useState(false);
  const params = useParams();
  const lang = (params?.lang as string) || "en";
  const dictionary = useDictionary(lang);

  const { user } = useAuth();
  const { data: postInfo } = usePostInfo({ path, userId: user?.id });
  const readMutation = useToggleRead();

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || firedRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting || firedRef.current) return;
        firedRef.current = true;
        observer.disconnect();
        setCompleted(true);

        // toggleRead flips whatever the server currently has, so only call
        // it once we've confirmed (via a resolved query) the post is unread.
        if (user && postInfo && !postInfo.read) {
          readMutation.mutate({ path, read: false });
        }
        // A guest's read is kept in this browser until they sign in.
        if (!user) {
          markGuestRead(path);
        }
      },
      { threshold: 0 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [user, postInfo, path, readMutation]);

  const label = dictionary?.blog.articleFinished || "Article finished!";

  return (
    <div ref={sentinelRef}>
      {recapLabel ? (
        <FinishedRecap
          label={label}
          recapLabel={recapLabel}
          completed={completed}
        />
      ) : (
        completed && <CompletionAnimation label={label} />
      )}
      {completed && <ConceptsLearned concepts={teaches} lang={lang} />}
    </div>
  );
}
