import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({ useParams: () => ({ lang: "en" }) }));
vi.mock("@/lib/auth/google-oauth", () => ({ initiateGoogleLogin: vi.fn() }));

import { GoogleLogin } from "./google-login";

describe("GoogleLogin", () => {
  it("keeps a white outline that brightens on hover, like the hero buttons, on any surface", () => {
    render(<GoogleLogin lang="en" />);
    const { className } = screen.getByRole("button", {
      name: /continue with google/i,
    });
    expect(className).toContain("border-white/40");
    expect(className).toContain("text-white");
    expect(className).toContain("hover:border-white/70");
    expect(className).toContain("hover:bg-white/10");
  });
});
