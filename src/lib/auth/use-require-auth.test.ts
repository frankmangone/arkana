import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";

const mockOpenSignIn = vi.fn();
const mockUsePathname = vi.fn();
vi.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
}));
vi.mock("@/components/providers/sign-in-provider", () => ({
  useSignIn: () => ({ openSignIn: mockOpenSignIn }),
}));

import { useRequireAuth } from "./use-require-auth";
import { PendingActionType } from "./pending-action-types";

const STORAGE_KEY = "arkana_pending_intent";

describe("useRequireAuth", () => {
  beforeEach(() => {
    sessionStorage.clear();
    mockOpenSignIn.mockReset();
    mockUsePathname.mockReturnValue("/en/blog/my-post");
  });

  it("stores an intent with no action and opens the sign-in dialog instead of navigating", () => {
    const { result } = renderHook(() => useRequireAuth());
    result.current();
    const stored = JSON.parse(sessionStorage.getItem(STORAGE_KEY) as string);
    expect(stored.returnTo).toBe("/en/blog/my-post");
    expect(stored.action).toBeUndefined();
    expect(mockOpenSignIn).toHaveBeenCalledTimes(1);
  });

  it("stores an intent with the given action", () => {
    const { result } = renderHook(() => useRequireAuth());
    result.current({
      type: PendingActionType.Like,
      payload: { path: "blog/my-post" },
    });
    const stored = JSON.parse(sessionStorage.getItem(STORAGE_KEY) as string);
    expect(stored.action).toEqual({
      type: PendingActionType.Like,
      payload: { path: "blog/my-post" },
    });
  });
});
