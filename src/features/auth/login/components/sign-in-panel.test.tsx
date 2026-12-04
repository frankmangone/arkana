import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import enDictionary from "@/lib/dictionaries/en.json";

vi.mock("next/navigation", () => ({ useParams: () => ({ lang: "en" }) }));
vi.mock("./google-login", () => ({
  GoogleLogin: () => <button type="button">Continue with Google</button>,
}));

import { SignInPanel } from "./sign-in-panel";

describe("SignInPanel", () => {
  it("shows the Arkana logo, welcome copy, Google sign-in and FAQ link", () => {
    render(<SignInPanel lang="en" dictionary={enDictionary.auth} />);
    expect(screen.getByAltText("Arkana")).toBeTruthy();
    expect(screen.getByText(enDictionary.auth.login.connectWallet)).toBeTruthy();
    expect(screen.getByText("Continue with Google")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: enDictionary.auth.login.whyWallet })
    ).toBeTruthy();
  });

  it("gives a concrete reason to sign in", () => {
    render(<SignInPanel lang="en" dictionary={enDictionary.auth} />);
    expect(screen.getByText(enDictionary.auth.login.benefit)).toBeTruthy();
    expect(enDictionary.auth.login.benefit).toMatch(/progress/i);
  });

  it("has no glyph canvas", () => {
    const { container } = render(
      <SignInPanel lang="en" dictionary={enDictionary.auth} />
    );
    expect(container.querySelector("canvas, svg[data-sigil]")).toBeNull();
  });
});
