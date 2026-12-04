import Image from "next/image";
import type { ElementType } from "react";
import { FAQNotes } from "./faq-notes";
import { GoogleLogin } from "./google-login";
import type { AuthDictionary } from "@/lib/dictionaries";

interface SignInPanelProps {
  lang: string;
  dictionary: AuthDictionary;
  /** Heading element; a dialog passes its own title so it is labelled. */
  TitleComponent?: ElementType;
  /** Description element; a dialog passes its own description. */
  DescriptionComponent?: ElementType;
}

export function SignInPanel(props: SignInPanelProps) {
  const {
    lang,
    dictionary,
    TitleComponent = "h1",
    DescriptionComponent = "p",
  } = props;

  return (
    <div className="relative z-10 flex w-full flex-col items-center gap-8">
      <Image
        src="/logo.svg"
        alt="Arkana"
        width={56}
        height={56}
        className="h-14 w-14"
      />

      <div className="flex flex-col gap-2 text-center">
        <TitleComponent className="text-2xl font-semibold leading-none tracking-tight text-ink-heading">
          {dictionary.login.connectWallet}
        </TitleComponent>
        <DescriptionComponent className="text-sm text-ink-body">
          {dictionary.login.description}
        </DescriptionComponent>
        <p className="text-xs text-ink-muted">{dictionary.login.benefit}</p>
      </div>

      <GoogleLogin lang={lang} />

      <FAQNotes lang={lang} dictionary={dictionary} />
    </div>
  );
}
