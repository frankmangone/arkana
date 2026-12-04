import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import enDictionary from "@/lib/dictionaries/en.json";

vi.mock("next/navigation", () => ({
  useParams: () => ({ lang: "en" }),
}));
vi.mock("@/lib/hooks/use-dictionary", () => ({
  useDictionary: () => enDictionary,
}));
vi.mock("@/features/auth/login/components/google-login", () => ({
  GoogleLogin: () => <button type="button">Continue with Google</button>,
}));

import { SignInProvider, useSignIn } from "./sign-in-provider";

function Opener() {
  const { openSignIn } = useSignIn();
  return (
    <button type="button" onClick={openSignIn}>
      open
    </button>
  );
}

describe("SignInProvider", () => {
  it("keeps the dialog closed until asked to open", () => {
    render(
      <SignInProvider>
        <Opener />
      </SignInProvider>
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens a dialog with the Google sign-in and the FAQ link", () => {
    render(
      <SignInProvider>
        <Opener />
      </SignInProvider>
    );
    fireEvent.click(screen.getByText("open"));
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText("Continue with Google")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: enDictionary.auth.login.whyWallet })
    ).toBeTruthy();
  });

  it("does not render the random glyph grid", () => {
    render(
      <SignInProvider>
        <Opener />
      </SignInProvider>
    );
    fireEvent.click(screen.getByText("open"));
    expect(document.querySelector("canvas")).toBeNull();
  });

  it("closes on Escape", () => {
    render(
      <SignInProvider>
        <Opener />
      </SignInProvider>
    );
    fireEvent.click(screen.getByText("open"));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("throws a helpful error outside the provider", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Opener />)).toThrow(/SignInProvider/);
    spy.mockRestore();
  });
});
