import { SignInPanel } from "@/features/auth/login/components/sign-in-panel";
import type { AuthDictionary } from "@/lib/dictionaries";

interface LoginPageProps {
  lang: string;
  dictionary: AuthDictionary;
}

export function LoginPage(props: LoginPageProps) {
  const { lang, dictionary } = props;

  return (
    <div className="mb-28 w-full px-4">
      <SignInPanel lang={lang} dictionary={dictionary} />
    </div>
  );
}
