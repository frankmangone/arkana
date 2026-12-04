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
    <div className="mx-auto flex w-full max-w-sm flex-col items-center">
      <Image
        src="/logo.svg"
        alt="Arkana"
        width={56}
        height={56}
        className="mb-6 h-14 w-14"
      />

      <TitleComponent className="mb-2 text-center text-2xl font-semibold tracking-tight text-ink-heading">
        {dictionary.login.connectWallet}
      </TitleComponent>

      <DescriptionComponent className="mb-8 text-center text-sm text-ink-muted">
        {dictionary.login.description}
      </DescriptionComponent>

      <GoogleLogin lang={lang} />

      <FAQNotes lang={lang} dictionary={dictionary} />
    </div>
  );
}
