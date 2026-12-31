import type { StorybookConfig } from "@storybook/nextjs-vite";

const config: StorybookConfig = {
  framework: "@storybook/nextjs-vite",
  stories: ["../stories/**/*.stories.tsx"],
  // Fonts, images and the Python worker are served from the same place as on
  // the site.
  staticDirs: [
    "../public",
    // The fixture article's image and embed (see fixtures/README.md).
    { from: "../fixtures/images/fixtures", to: "/images/fixtures" },
    { from: "../fixtures/data/embeds/fixtures", to: "/embeds/fixtures" },
  ],
  core: { disableTelemetry: true },
};

export default config;
