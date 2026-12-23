import { TintedThumbnail } from "@/components/ui/tinted-thumbnail";
import { withSiteUrl } from "@/lib/site-config";

interface CoverBackdropProps {
  src: string | undefined;
  /**
   * "side" is for wide rows: the cover sits on the right and fades left.
   * "full" is for tall cards: the cover fills the card and fades downward.
   */
  variant?: "side" | "full";
}

const VARIANT_CLASSNAME = {
  side: "inset-y-0 right-0 w-3/5 opacity-40 [mask-image:linear-gradient(to_right,transparent,black)]",
  full: "inset-0 opacity-40 transition-opacity group-hover:opacity-[0.55] [mask-image:linear-gradient(to_bottom,black,rgba(0,0,0,0.2))]",
} as const;

// A dimmed, faded cover behind a container's content. Render inside a
// `relative overflow-hidden` ancestor, and put the content above it.
export function CoverBackdrop(props: CoverBackdropProps) {
  const { src, variant = "side" } = props;

  if (!src) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute ${VARIANT_CLASSNAME[variant]}`}
    >
      <TintedThumbnail
        src={withSiteUrl(src)}
        alt=""
        variant="backdrop"
        sizes={variant === "full" ? "(min-width: 1024px) 33vw, 50vw" : "30vw"}
      />
    </div>
  );
}
