import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, waitFor } from "@testing-library/react";
import { toast } from "sonner";

const mockPush = vi.fn();
const mockRefresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
  useParams: () => ({ lang: "en" }),
}));

const mockExtractOAuthCode = vi.fn();
const mockMutateAsync = vi.fn();
vi.mock("@/lib/api", () => ({
  useGoogleAuth: () => ({ mutateAsync: mockMutateAsync }),
}));

vi.mock("@/lib/auth/google-oauth", () => ({
  extractOAuthCode: () => mockExtractOAuthCode(),
}));

const mockUseQueryClient = vi.fn();
vi.mock("@tanstack/react-query", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-query")>();
  return { ...actual, useQueryClient: () => mockUseQueryClient() };
});

const mockResumePendingIntent = vi.fn();
vi.mock("@/lib/auth/pending-intent", () => ({
  resumePendingIntent: (...args: unknown[]) => mockResumePendingIntent(...args),
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const dictionary = {
  auth: {
    signedIn: "Sesión iniciada",
    actionFailed: "No se pudo completar",
    authFailed: "No se pudo autenticar",
  },
  blog: { bookmarked: "Guardado" },
};
vi.mock("@/lib/dictionaries", () => ({
  getDictionary: async () => dictionary,
}));

import { AuthCallbackClient } from "./auth-callback-client";

describe("AuthCallbackClient", () => {
  beforeEach(() => {
    mockExtractOAuthCode.mockReturnValue({ code: "abc123" });
    mockMutateAsync.mockResolvedValue(undefined);
    mockUseQueryClient.mockReturnValue({});
    mockResumePendingIntent.mockResolvedValue("/en/blog/my-post");
    mockPush.mockReset();
  });

  it("navigates to the path returned by resumePendingIntent instead of hardcoding home", async () => {
    render(<AuthCallbackClient />);
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/en/blog/my-post"));
    expect(mockResumePendingIntent).toHaveBeenCalledWith(
      expect.anything(),
      "/en",
      expect.anything()
    );
  });

  it("confirms the sign-in with the translated message", async () => {
    render(<AuthCallbackClient />);
    await waitFor(() => expect(mockPush).toHaveBeenCalled());
    expect(toast.success).toHaveBeenCalledWith(dictionary.auth.signedIn);
  });

  it("hands the translated toast messages to resumePendingIntent", async () => {
    render(<AuthCallbackClient />);
    await waitFor(() => expect(mockPush).toHaveBeenCalled());
    expect(mockResumePendingIntent).toHaveBeenCalledWith(expect.anything(), "/en", {
      bookmarked: dictionary.blog.bookmarked,
      actionFailed: dictionary.auth.actionFailed,
    });
  });

  it("tells the user in their language when the redirect carries no code", async () => {
    mockExtractOAuthCode.mockReturnValue(null);
    render(<AuthCallbackClient />);
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/en/login"));
    expect(toast.error).toHaveBeenCalledWith(dictionary.auth.authFailed);
  });

  it("falls back to the translated message when the server gives no error text", async () => {
    mockMutateAsync.mockRejectedValue(new Error("boom"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<AuthCallbackClient />);
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/en/login"));
    expect(toast.error).toHaveBeenCalledWith(dictionary.auth.authFailed);
  });
});
