import type { StorybookConfig } from "@storybook/nextjs-vite";

const config: StorybookConfig = {
  framework: "@storybook/nextjs-vite",
  stories: ["../stories/**/*.stories.tsx"],
  // Fonts, images and the Python worker are served from the same place as on
  // the site.
  staticDirs: ["../public"],
  core: { disableTelemetry: true },
};

export default config;
