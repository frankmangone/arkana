import type { Dictionary } from "@/lib/dictionaries";
import { GlyphRain } from "@/components/glyph-rain";
import { DecryptedText } from "@/components/decrypted-text";
import { buttonVariants } from "@/components/ui/button";
import { HeroSearch } from "./hero-search";

interface IntroSectionProps {
  lang: string;
  dictionary: Dictionary;
  publishedPaths: string[];
}

export function IntroSection(props: IntroSectionProps) {
  const { lang, dictionary, publishedPaths } = props;

  return (
    <section className="home-hero relative">
      {/* Static glyph field spans the full hero, fading out at both edges */}
      <div
        className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_right,transparent_0%,black_15%,black_85%,transparent_100%)]"
        aria-hidden="true"
      >
        <GlyphRain animated={false} />
      </div>

      {/* z-20: the search results must cover the cards below the hero */}
      <div className="relative z-20 mx-auto max-w-[96rem] px-6 pb-12 pt-16 md:px-10 lg:px-16 2xl:px-8">
        <div className="max-w-[52rem]">
          <h1 className="display-title mb-6 !text-[clamp(3rem,9vw,5.25rem)] text-ink-on-brand-title">
            <DecryptedText text={dictionary.home.intro.descriptionBig} />
          </h1>
          <p className="mb-8 max-w-[44ch] text-xl leading-relaxed text-ink-on-brand-soft">
            {dictionary.home.intro.descriptionSmall}
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href="#reading-lists"
              className={buttonVariants({
                variant: "solid",
                className: "h-12 px-6",
              })}
            >
              {dictionary.home.intro.startWithList}
            </a>
            <HeroSearch
              lang={lang}
              dictionary={dictionary}
              publishedPaths={publishedPaths}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
