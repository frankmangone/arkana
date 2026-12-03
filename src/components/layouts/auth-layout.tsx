import { Navbar } from "./navbar";

interface AuthLayoutProps {
  children: React.ReactNode;
  lang: string;
}

export async function AuthLayout({ children, lang }: AuthLayoutProps) {
  return (
    <div className="home-hero relative flex min-h-screen flex-col">
      <Navbar lang={lang} />

      <main className="relative z-10 flex min-h-[calc(100vh-64px)] flex-1 items-center justify-center py-12">
        {children}
      </main>
    </div>
  );
}
