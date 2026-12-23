"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useDictionary } from "@/lib/hooks/use-dictionary";
import { useSubscribeModalEligibility } from "@/lib/hooks/use-subscribe-modal-eligibility";
import { useSubscribeForm } from "@/lib/hooks/use-subscribe-form";

// Showing the modal the instant a page loads reads as an ambush - give the
// visitor a few seconds to actually land on the page first.
export const SHOW_DELAY_MS = 3000;

export function useComponent() {
  const params = useParams();
  const lang = (params?.lang as string) || "en";
  const dictionary = useDictionary(lang);

  const { isEligible, isLoggedIn, markShown, markGuestSubscribed } =
    useSubscribeModalEligibility();

  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!isEligible) {
      return;
    }
    const timer = setTimeout(() => {
      markShown();
      setOpen(true);
    }, SHOW_DELAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEligible]);

  const form = useSubscribeForm({
    dictionary,
    markGuestSubscribed,
    onSubscribed: () => setOpen(false),
  });

  return {
    dictionary,
    open,
    setOpen,
    isLoggedIn,
    ...form,
  };
}
