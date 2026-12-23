"use client";

import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GlyphMosaic } from "@/components/ui/buy-me-coffee/components/GlyphMosaic";
import { useSubscriptionStatus } from "@/lib/api/hooks/useSubscriptions";
import { useSubscribeForm } from "@/lib/hooks/use-subscribe-form";
import { useSubscribeModalEligibility } from "@/lib/hooks/use-subscribe-modal-eligibility";
import type { Dictionary } from "@/lib/dictionaries";

interface SubscribeBannerProps {
  dictionary: Dictionary;
}

// 32px grid, offset half a pixel so the 1px lines cross at the diamond centres
// of the 64px mosaic tile above it.
const GRID_STYLE = {
  backgroundImage:
    "linear-gradient(to right, hsl(260 80% 68% / 0.13) 1px, transparent 1px), linear-gradient(to bottom, hsl(260 80% 68% / 0.13) 1px, transparent 1px)",
  backgroundSize: "32px 32px",
  backgroundPosition: "-0.5px -0.5px",
};

export function SubscribeBanner(props: SubscribeBannerProps) {
  const { dictionary } = props;
  const { modal } = dictionary.subscribe;

  const { isLoggedIn, markGuestSubscribed } = useSubscribeModalEligibility();
  const { data: status } = useSubscriptionStatus(isLoggedIn);
  const {
    view,
    email,
    setEmail,
    isGuestSubmitting,
    isAuthenticatedSubmitting,
    handleGuestSubmit,
    handleAuthenticatedSubscribe,
  } = useSubscribeForm({ dictionary, markGuestSubscribed });

  if (isLoggedIn && status?.subscribed) {
    return null;
  }

  const isSubmitting = isGuestSubmitting || isAuthenticatedSubmitting;
  const buttonLabel = isSubmitting ? modal.subscribing : modal.subscribe;

  return (
    // Placed by row, not by DOM order, so it follows the first row of cards at
    // every column count. When it renders nothing, the cards close up.
    <section className="col-span-full row-start-2 mx-auto w-full max-w-[76rem] py-4 md:py-8">
      <div className="grid overflow-hidden rounded-md border border-rule bg-gradient-to-b from-primary-100/50 to-transparent md:grid-cols-[1fr_minmax(20rem,27rem)]">
        <div className="relative min-h-36" aria-hidden="true">
          <div
            className="absolute inset-0 [mask-image:linear-gradient(to_bottom,black_55%,transparent_98%)] md:[mask-image:linear-gradient(to_right,black_60%,transparent_100%)]"
            style={GRID_STYLE}
          />
          <GlyphMosaic variant="brand" className="absolute inset-0" />
        </div>

        <div className="p-6 md:p-8">
          <h2 className="text-2xl font-semibold tracking-tight text-ink-heading">
            {view === "checkEmail" ? modal.checkEmailTitle : modal.title}
          </h2>
          <p className="mb-4 mt-1 text-sm text-ink-muted">
            {view === "checkEmail"
              ? modal.checkEmailDescription
              : dictionary.home.newsletter.description}
          </p>

          {view === "form" &&
            (isLoggedIn ? (
              <Button
                variant="solid"
                className="h-12 px-6"
                onClick={handleAuthenticatedSubscribe}
                disabled={isSubmitting}
              >
                <Mail />
                {buttonLabel}
              </Button>
            ) : (
              <form
                onSubmit={handleGuestSubmit}
                className="flex flex-wrap gap-2"
              >
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={modal.emailPlaceholder}
                  aria-label={modal.emailPlaceholder}
                  autoComplete="email"
                  disabled={isSubmitting}
                  className="h-12 flex-[1_1_10rem] bg-white/5"
                />
                <Button
                  type="submit"
                  variant="solid"
                  className="h-12 px-6"
                  disabled={isSubmitting}
                >
                  <Mail />
                  {buttonLabel}
                </Button>
              </form>
            ))}
        </div>
      </div>
    </section>
  );
}
