import type { Preview } from "@storybook/nextjs-vite";
import { Space_Grotesk } from "next/font/google";
import "../src/app/globals.css";
import "katex/dist/katex.min.css";
import "prismjs/themes/prism-tomorrow.css";
import { QueryProvider } from "@/components/providers/query-provider";
import { Toaster } from "@/components/ui/sonner";

// Mirrors the site's root layout: forced dark theme and the same font. Set on
// the document so that dialogs and menus, which render in <body>, get both.
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-space-grotesk",
});

document.documentElement.classList.add("dark");
document.body.classList.add(spaceGrotesk.className, spaceGrotesk.variable);

const preview: Preview = {
  parameters: {
    layout: "padded",
    nextjs: { appDirectory: true },
  },
  decorators: [
    (Story) => (
      <QueryProvider>
        <Story />
        <Toaster />
      </QueryProvider>
    ),
  ],
};

export default preview;
