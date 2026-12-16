import { afterEach, describe, expect, it, vi } from "vitest";
import { trackEvent } from "./analytics";

describe("trackEvent", () => {
  afterEach(() => {
    delete window.umami;
  });

  it("forwards the event and metadata to umami.track", () => {
    const track = vi.fn();
    window.umami = { track };

    trackEvent("post_liked", { path: "/en/blog/x" });

    expect(track).toHaveBeenCalledWith("post_liked", { path: "/en/blog/x" });
  });

  it("does nothing when the Umami script isn't loaded", () => {
    expect(() => trackEvent("post_liked")).not.toThrow();
  });
});
