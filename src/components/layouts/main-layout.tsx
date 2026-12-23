import { Navbar } from "./navbar";
import { Footer } from "../ui/footer";

interface MainLayoutProps {
  children: React.ReactNode;
  lang: string;
  footer?: boolean;
  // Decoration positioned against the whole page, navbar included.
  backdrop?: React.ReactNode;
}

export const MainLayout = async (props: MainLayoutProps) => {
  const { children, lang, footer = true, backdrop } = props;

  return (
    <div className="relative isolate min-h-screen flex flex-col bg-surface-page overflow-x-clip">
      {backdrop}
      <Navbar lang={lang} />
      <main className="flex-1 w-full mx-auto max-w-6xl px-4 pb-10 md:px-6 lg:px-8">
        {children}
      </main>
      {footer && <Footer lang={lang} />}
    </div>
  );
};
