import Script from "next/script";

/**
 * Loads the Umami tracker. Skipped in dev mode, and when the build has no
 * Umami config (both vars are baked in at build time — see deploy.yml).
 */
export function AnalyticsScript() {
  const scriptUrl = process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL;
  const websiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;

  if (process.env.NEXT_PUBLIC_DEV_MODE === "true" || !scriptUrl || !websiteId) {
    return null;
  }

  return <Script defer src={scriptUrl} data-website-id={websiteId} />;
}
