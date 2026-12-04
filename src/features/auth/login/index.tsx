import { SignInPanel } from "@/features/auth/login/components/sign-in-panel";
import { SignInWash } from "@/features/auth/login/components/sign-in-wash";
import type { AuthDictionary } from "@/lib/dictionaries";

interface LoginPageProps {
  lang: string;
  dictionary: AuthDictionary;
}

export function LoginPage(props: LoginPageProps) {
  const { lang, dictionary } = props;

  return (
    <div className="mb-28 w-full max-w-[calc(100%-2rem)] sm:max-w-lg">
      <div className="relative overflow-hidden rounded-lg border bg-background p-11 shadow-lg">
        <SignInWash />
        <SignInPanel lang={lang} dictionary={dictionary} />
      </div>
    </div>
  );
}
