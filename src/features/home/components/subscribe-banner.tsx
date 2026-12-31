"use client";

import { SubscribeCard } from "@/components/ui/subscribe-card";
import { useSubscriptionStatus } from "@/lib/api/hooks/useSubscriptions";
import { useSubscribeForm } from "@/lib/hooks/use-subscribe-form";
import { useSubscribeModalEligibility } from "@/lib/hooks/use-subscribe-modal-eligibility";
import type { Dictionary } from "@/lib/dictionaries";

interface SubscribeBannerProps {
  dictionary: Dictionary;
}

export function SubscribeBanner(props: SubscribeBannerProps) {
  const { dictionary } = props;
  const { modal } = dictionary.subscribe;

  const { isLoggedIn, markGuestSubscribed } = useSubscribeModalEligibility();
  const { data: status } = useSubscriptionStatus(isLoggedIn);
  const form = useSubscribeForm({ dictionary, markGuestSubscribed });

  if (isLoggedIn && status?.subscribed) {
    return null;
  }

  return (
    // Placed by row, not by DOM order, so it follows the first row of cards at
    // every column count. When it renders nothing, the cards close up.
    <section className="col-span-full row-start-2 mx-auto w-full max-w-[76rem] py-4 md:py-8">
      <SubscribeCard
        layout="split"
        copy={{ ...modal, description: dictionary.home.newsletter.description }}
        form={form}
        isLoggedIn={isLoggedIn}
        className="rounded-md border border-rule"
      />
    </section>
  );
}
