import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";

const mockUseAuth = vi.fn();
vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => mockUseAuth(),
}));

const mockUseReadStatuses = vi.fn();
const mockUseRecentReads = vi.fn();
vi.mock("@/lib/api/hooks/usePosts", () => ({
  useReadStatuses: (params: unknown) => mockUseReadStatuses(params),
  useRecentReads: (params: unknown) => mockUseRecentReads(params),
}));

import { markGuestRead } from "./guest-reads";
import { useAllReads, useGuestReads, useReadMap } from "./use-reads";

const serverReads = [{ path: "srv", created_at: "2026-12-01T10:00:00Z" }];

describe("reads sources", () => {
  beforeEach(() => {
    localStorage.clear();
    mockUseAuth.mockReturnValue({ user: null, loading: false });
    mockUseReadStatuses.mockReturnValue({ data: undefined });
    mockUseRecentReads.mockReturnValue({ data: undefined });
  });

  describe("useAllReads", () => {
    it("serves a guest's reads from this browser, without fetching", () => {
      markGuestRead("local");
      const { result } = renderHook(() => useAllReads());
      expect(result.current?.map((r) => r.path)).toEqual(["local"]);
      expect(mockUseRecentReads).toHaveBeenCalledWith({ enabled: false });
    });

    it("serves a signed-in user's reads from the account, ignoring this browser's", () => {
      markGuestRead("local");
      mockUseAuth.mockReturnValue({ user: { id: 7 }, loading: false });
      mockUseRecentReads.mockReturnValue({ data: serverReads });
      const { result } = renderHook(() => useAllReads());
      expect(result.current).toBe(serverReads);
      expect(mockUseRecentReads).toHaveBeenCalledWith({ enabled: true });
    });

    it("is not ready until the session is known, so a guest's list never flashes before the account's", () => {
      markGuestRead("local");
      mockUseAuth.mockReturnValue({ user: null, loading: true });
      const { result } = renderHook(() => useAllReads());
      expect(result.current).toBeUndefined();
    });

    it("is not ready while a signed-in user's reads load", () => {
      mockUseAuth.mockReturnValue({ user: { id: 7 }, loading: false });
      const { result } = renderHook(() => useAllReads());
      expect(result.current).toBeUndefined();
    });
  });

  describe("useReadMap", () => {
    it("marks a guest's read posts true and the rest false", () => {
      markGuestRead("a");
      const { result } = renderHook(() => useReadMap(["a", "b"]));
      expect(result.current).toEqual({ a: true, b: false });
      expect(mockUseReadStatuses).toHaveBeenCalledWith({
        paths: ["a", "b"],
        enabled: false,
      });
    });

    it("serves a signed-in user's statuses from the account", () => {
      mockUseAuth.mockReturnValue({ user: { id: 7 }, loading: false });
      const statuses = { a: false, b: true };
      mockUseReadStatuses.mockReturnValue({ data: statuses });
      const { result } = renderHook(() => useReadMap(["a", "b"]));
      expect(result.current).toBe(statuses);
      expect(mockUseReadStatuses).toHaveBeenCalledWith({
        paths: ["a", "b"],
        enabled: true,
      });
    });

    it("is not ready until the session is known", () => {
      mockUseAuth.mockReturnValue({ user: null, loading: true });
      const { result } = renderHook(() => useReadMap(["a"]));
      expect(result.current).toBeUndefined();
    });
  });

  describe("useGuestReads", () => {
    it("re-renders when a read is recorded", () => {
      const { result } = renderHook(() => useGuestReads());
      expect(result.current).toEqual([]);
      act(() => markGuestRead("a"));
      expect(result.current.map((r) => r.path)).toEqual(["a"]);
    });
  });
});
