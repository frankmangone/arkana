import Image from "next/image";

interface TintedThumbnailProps {
  src: string;
  alt: string;
  priority?: boolean;
  sizes?: string;
  imageClassName?: string;
  // "hero" fades to black at the bottom for text legibility. "card" is a faint,
  // slightly darkened purple wash - just enough to set thumbnails apart from the heavier
  // reading-list covers; "backdrop" is a top-to-bottom vignette for covers that already sit dimmed
  // behind content. Both clear entirely on hover - render inside a `group` ancestor.
  // "page" is a purple duotone for a faint, static page background.
  variant?: "hero" | "card" | "backdrop" | "page";
}

// Photo + primary-color multiply overlay; render inside a relative overflow-hidden container.
export function TintedThumbnail(props: TintedThumbnailProps) {
  const { src, alt, priority, sizes, imageClassName, variant = "card" } = props;
  const isHero = variant === "hero";

  if (variant === "page") {
    return (
      <>
        <Image
          src={src}
          alt={alt}
          fill
          priority={priority}
          sizes={sizes}
          className="scale-105 object-cover grayscale contrast-110 blur-[2px]"
        />
        <div className="absolute inset-0 bg-primary-600 mix-blend-multiply" />
      </>
    );
  }

  return (
    <>
      <Image
        src={src}
        alt={alt}
        fill
        priority={priority}
        sizes={sizes}
        className={`object-cover contrast-110 ${
          isHero
            ? "grayscale"
            : "grayscale-[20%] transition-[filter] duration-300 group-hover:grayscale-0"
        } ${imageClassName ?? ""}`}
      />
      {isHero ? (
        <>
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--primary-500) 70%, black) 0%, black 100%)",
              mixBlendMode: "multiply",
            }}
          />
          <div className="absolute inset-0 bg-black/30" />
        </>
      ) : (
        <div
          className="absolute inset-0 transition-opacity duration-300 group-hover:opacity-0"
          style={
            variant === "card"
              ? {
                  background:
                    "linear-gradient(rgb(0 0 0 / 0.12), rgb(0 0 0 / 0.12)), color-mix(in srgb, var(--primary-500) 15%, white)",
                  mixBlendMode: "multiply",
                }
              : {
                  background:
                    "linear-gradient(180deg, transparent 0%, color-mix(in srgb, var(--primary-500) 55%, black) 100%)",
                  mixBlendMode: "multiply",
                }
          }
        />
      )}
    </>
  );
}
