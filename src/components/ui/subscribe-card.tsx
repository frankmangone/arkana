"use client";

import type { ElementType } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GlyphMosaic } from "@/components/ui/buy-me-coffee/components/GlyphMosaic";
import type { useSubscribeForm } from "@/lib/hooks/use-subscribe-form";
import type { Dictionary } from "@/lib/dictionaries";
import { cn } from "@/lib/utils";

export type SubscribeCardCopy = Pick<
  Dictionary["subscribe"]["modal"],
  | "title"
  | "description"
  | "emailPlaceholder"
  | "subscribe"
  | "subscribing"
  | "checkEmailTitle"
  | "checkEmailDescription"
>;

interface SubscribeCardProps {
  copy: SubscribeCardCopy;
  form: ReturnType<typeof useSubscribeForm>;
  isLoggedIn: boolean;
  /** `split` puts the art beside the text from the `md` breakpoint up. */
  layout: "split" | "stacked";
  titleAs?: ElementType;
  descriptionAs?: ElementType;
  className?: string;
}

// 32px grid, offset half a pixel so the 1px lines cross at the diamond centres
// of the 64px mosaic tile above it.
const GRID_STYLE = {
  backgroundImage:
    "linear-gradient(to right, hsl(260 80% 68% / 0.13) 1px, transparent 1px), linear-gradient(to bottom, hsl(260 80% 68% / 0.13) 1px, transparent 1px)",
  backgroundSize: "32px 32px",
  backgroundPosition: "-0.5px -0.5px",
};

export function SubscribeCard(props: SubscribeCardProps) {
  const {
    copy,
    form,
    isLoggedIn,
    layout,
    titleAs: Title = "h2",
    descriptionAs: Description = "p",
    className,
  } = props;
  const {
    view,
    email,
    setEmail,
    isGuestSubmitting,
    isAuthenticatedSubmitting,
    handleGuestSubmit,
    handleAuthenticatedSubscribe,
  } = form;

  const isSplit = layout === "split";
  const isSubmitting = isGuestSubmitting || isAuthenticatedSubmitting;
  const buttonLabel = isSubmitting ? copy.subscribing : copy.subscribe;

  return (
    <div
      className={cn(
        "grid overflow-hidden bg-gradient-to-b from-primary-100/50 to-transparent",
        isSplit && "md:grid-cols-[1fr_minmax(20rem,27rem)]",
        className
      )}
    >
      <div
        className={cn("relative", isSplit ? "min-h-36" : "h-40")}
        aria-hidden="true"
      >
        <div
          className={cn(
            "absolute inset-0 [mask-image:linear-gradient(to_bottom,black_55%,transparent_98%)]",
            isSplit &&
              "md:[mask-image:linear-gradient(to_right,black_60%,transparent_100%)]"
          )}
          style={GRID_STYLE}
        />
        <GlyphMosaic
          variant={isSplit ? "brand" : "brandStacked"}
          className="absolute inset-0"
        />
      </div>

      <div className="p-6 md:p-8">
        <Title className="text-2xl font-semibold tracking-tight text-ink-heading">
          {view === "checkEmail" ? copy.checkEmailTitle : copy.title}
        </Title>
        <Description className="mb-4 mt-1 text-sm text-ink-muted">
          {view === "checkEmail"
            ? copy.checkEmailDescription
            : copy.description}
        </Description>

        {view === "form" &&
          (isLoggedIn ? (
            <Button
              size="xl"
              onClick={handleAuthenticatedSubscribe}
              disabled={isSubmitting}
            >
              <Mail />
              {buttonLabel}
            </Button>
          ) : (
            <form onSubmit={handleGuestSubmit} className="flex flex-wrap gap-2">
              <Input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder={copy.emailPlaceholder}
                aria-label={copy.emailPlaceholder}
                autoComplete="email"
                disabled={isSubmitting}
                className="h-12 flex-[1_1_10rem] bg-white/5"
              />
              <Button type="submit" size="xl" disabled={isSubmitting}>
                <Mail />
                {buttonLabel}
              </Button>
            </form>
          ))}
      </div>
    </div>
  );
}
