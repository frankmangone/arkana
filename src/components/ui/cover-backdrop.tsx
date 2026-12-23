import { TintedThumbnail } from "@/components/ui/tinted-thumbnail";
import { withSiteUrl } from "@/lib/site-config";

interface CoverBackdropProps {
  src: string | undefined;
  /**
   * "side" is for wide rows: the cover sits on the right and fades left.
   * "full" is for tall cards: the cover fills the card and fades downward.
   * "page" spans the top of a page, behind the navbar and the title.
   */
  variant?: "side" | "full" | "page";
}

const VARIANT_CLASSNAME = {
  side: "inset-y-0 right-0 w-3/5 opacity-40 [mask-image:linear-gradient(to_right,transparent,black)]",
  full: "inset-0 opacity-40 transition-opacity duration-300 ease-out group-hover:opacity-60 [mask-image:linear-gradient(to_bottom,black,rgba(0,0,0,0.2))]",
  page: "inset-x-0 top-0 -z-10 h-[36rem] overflow-hidden opacity-40 [mask-image:linear-gradient(to_bottom,black_20%,transparent)]",
} as const;

const SIZES = {
  side: "30vw",
  full: "(min-width: 1024px) 33vw, 50vw",
  page: "100vw",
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
        variant={variant === "page" ? "page" : "backdrop"}
        sizes={SIZES[variant]}
      />
    </div>
  );
}
