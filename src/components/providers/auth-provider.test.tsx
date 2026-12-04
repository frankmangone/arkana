import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderToString } from "react-dom/server";
import { hydrateRoot, type Root } from "react-dom/client";
import { act } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useParams: () => ({ lang: "en" }),
  usePathname: () => "/en",
}));

const mockUseCurrentUser = vi.fn();
vi.mock("@/lib/api", () => ({
  useCurrentUser: () => mockUseCurrentUser(),
  useLogout: () => ({ mutate: vi.fn() }),
}));

vi.mock("@/components/providers/sign-in-provider", () => ({
  useSignIn: () => ({ openSignIn: vi.fn() }),
}));

vi.mock("@/lib/reads/use-sync-guest-reads", () => ({
  useSyncGuestReads: vi.fn(),
}));

vi.mock("@/components/subscribe-menu-item", () => ({
  SubscribeMenuItem: () => null,
}));

import { AuthProvider } from "./auth-provider";
import { AuthButton } from "../auth-button";

const user = {
  id: 7,
  email: "frank@example.com",
  username: "frank",
  avatar_url: null,
};

function Tree() {
  return (
    <AuthProvider>
      <AuthButton
        profileLabel="Profile"
        signInLabel="Sign in"
        signOutLabel="Sign out"
      />
    </AuthProvider>
  );
}

describe("AuthProvider hydration", () => {
  let container: HTMLDivElement;
  let root: Root | undefined;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
  });

  afterEach(() => {
    act(() => root?.unmount());
    container.remove();
  });

  async function hydrateAs(clientQuery: { data?: unknown; isLoading: boolean }) {
    // The server cannot see localStorage, so its query is always disabled.
    mockUseCurrentUser.mockReturnValue({ data: undefined, isLoading: false });
    container.innerHTML = renderToString(<Tree />);

    mockUseCurrentUser.mockReturnValue(clientQuery);
    const errors: unknown[] = [];
    const consoleError = vi.spyOn(console, "error").mockImplementation((...args) => {
      errors.push(args);
    });
    await act(async () => {
      root = hydrateRoot(container, <Tree />, {
        onRecoverableError: (error) => errors.push(error),
      });
    });
    consoleError.mockRestore();
    return errors;
  }

  it("does not mismatch when a logged-in browser hydrates server HTML", async () => {
    // Client with a stored token: the user query is enabled and still loading.
    const errors = await hydrateAs({ data: undefined, isLoading: true });
    expect(errors).toEqual([]);
  });

  it("renders no guest link in the server HTML, since the server cannot know who is signed in", () => {
    mockUseCurrentUser.mockReturnValue({ data: undefined, isLoading: false });
    const html = renderToString(<Tree />);
    expect(html).not.toContain("Sign in");
  });

  it("does not mismatch when a guest hydrates server HTML", async () => {
    const errors = await hydrateAs({ data: undefined, isLoading: false });
    expect(errors).toEqual([]);
  });

  it("shows the Sign in button to a guest once mounted", async () => {
    await hydrateAs({ data: undefined, isLoading: false });
    expect(container.textContent).toContain("Sign in");
  });

  it("shows the account button once a logged-in user has loaded", async () => {
    await hydrateAs({ data: user, isLoading: false });
    expect(container.textContent).toContain("frank");
    expect(container.textContent).not.toContain("Sign in");
  });
});
