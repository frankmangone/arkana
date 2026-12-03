import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

const mockUseParams = vi.fn();
const mockUsePathname = vi.fn();
vi.mock("next/navigation", () => ({
  useParams: () => mockUseParams(),
  usePathname: () => mockUsePathname(),
}));

const mockOpenSignIn = vi.fn();
vi.mock("@/components/providers/sign-in-provider", () => ({
  useSignIn: () => ({ openSignIn: mockOpenSignIn }),
}));

const mockUseAuth = vi.fn();
vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock("@/components/subscribe-menu-item", () => ({
  SubscribeMenuItem: () => null,
}));

import { AuthButton } from "./auth-button";

const STORAGE_KEY = "arkana_pending_intent";

describe("AuthButton - logged out", () => {
  beforeEach(() => {
    sessionStorage.clear();
    mockUseParams.mockReturnValue({ lang: "en" });
    mockUsePathname.mockReturnValue("/en/blog/my-post");
    mockUseAuth.mockReturnValue({ user: null, loading: false, logout: vi.fn() });
  });

  it("stores a pending intent with the current path when Sign in is clicked", () => {
    render(<AuthButton profileLabel="Perfil" signInLabel="Entrar" signOutLabel="Salir" />);
    fireEvent.click(screen.getByText("Entrar"));
    const stored = JSON.parse(sessionStorage.getItem(STORAGE_KEY) as string);
    expect(stored.returnTo).toBe("/en/blog/my-post");
    expect(stored.action).toBeUndefined();
  });

  it("opens the sign-in dialog rather than navigating to the login page", () => {
    mockOpenSignIn.mockReset();
    render(<AuthButton profileLabel="Perfil" signInLabel="Entrar" signOutLabel="Salir" />);
    const trigger = screen.getByRole("button", { name: "Entrar" });
    expect(trigger.getAttribute("href")).toBeNull();
    fireEvent.click(trigger);
    expect(mockOpenSignIn).toHaveBeenCalledTimes(1);
  });
});

describe("AuthButton - logged in", () => {
  beforeEach(() => {
    mockUseParams.mockReturnValue({ lang: "es" });
    mockUsePathname.mockReturnValue("/es/blog/my-post");
    mockUseAuth.mockReturnValue({
      user: { id: 7, email: "frank@example.com", username: "frank", avatar_url: null },
      loading: false,
      logout: vi.fn(),
    });
  });

  it("links to the profile page in the current language, with the given label", () => {
    render(<AuthButton profileLabel="Perfil" signInLabel="Entrar" signOutLabel="Salir" />);
    fireEvent.pointerDown(screen.getByRole("button", { name: /frank/i }), {
      button: 0,
      ctrlKey: false,
    });
    const link = screen.getByRole("menuitem", { name: "Perfil" });
    expect(link.getAttribute("href")).toBe("/es/profile");
  });

  it("gives the profile item an icon, like the other menu items", () => {
    render(<AuthButton profileLabel="Perfil" signInLabel="Entrar" signOutLabel="Salir" />);
    fireEvent.pointerDown(screen.getByRole("button", { name: /frank/i }), {
      button: 0,
      ctrlKey: false,
    });
    const link = screen.getByRole("menuitem", { name: "Perfil" });
    expect(link.querySelector("svg")).not.toBeNull();
  });
});

describe("AuthButton - labels", () => {
  beforeEach(() => {
    mockUseParams.mockReturnValue({ lang: "es" });
    mockUsePathname.mockReturnValue("/es");
  });

  it("shows the given sign-in label to a guest", () => {
    mockUseAuth.mockReturnValue({ user: null, loading: false, logout: vi.fn() });
    render(<AuthButton profileLabel="Perfil" signInLabel="Entrar" signOutLabel="Salir" />);
    expect(screen.getByText("Entrar")).toBeTruthy();
    expect(screen.queryByText("Sign in")).toBeNull();
  });

  it("shows the given sign-out label in the account menu", () => {
    mockUseAuth.mockReturnValue({
      user: { id: 7, email: "frank@example.com", username: "frank", avatar_url: null },
      loading: false,
      logout: vi.fn(),
    });
    render(<AuthButton profileLabel="Perfil" signInLabel="Entrar" signOutLabel="Salir" />);
    fireEvent.pointerDown(screen.getByRole("button", { name: /frank/i }), {
      button: 0,
      ctrlKey: false,
    });
    expect(screen.getByRole("menuitem", { name: "Salir" })).toBeTruthy();
    expect(screen.queryByText("Sign out")).toBeNull();
  });
});
