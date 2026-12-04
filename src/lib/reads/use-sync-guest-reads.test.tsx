import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

const mockImportReads = vi.fn();
vi.mock("@/lib/api/services/posts", () => ({
  importReads: (reads: unknown) => mockImportReads(reads),
}));

import { markGuestRead, readGuestReads } from "./guest-reads";
import { useSyncGuestReads } from "./use-sync-guest-reads";

const user = { id: 7, email: "f@e.com" } as never;

function setup(initialUser: unknown) {
  const queryClient = new QueryClient();
  const invalidate = vi.spyOn(queryClient, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const view = renderHook(({ u }) => useSyncGuestReads(u as never), {
    wrapper,
    initialProps: { u: initialUser },
  });
  return { ...view, invalidate };
}

describe("useSyncGuestReads", () => {
  beforeEach(() => {
    localStorage.clear();
    mockImportReads.mockReset();
    mockImportReads.mockResolvedValue({ imported: 1 });
  });

  it("does nothing for a guest", () => {
    markGuestRead("a");
    setup(null);
    expect(mockImportReads).not.toHaveBeenCalled();
    expect(readGuestReads()).toHaveLength(1);
  });

  it("does nothing when a signed-in user has no local reads", () => {
    setup(user);
    expect(mockImportReads).not.toHaveBeenCalled();
  });

  it("uploads local reads with their times once the user signs in, then forgets them locally", async () => {
    markGuestRead("a", new Date("2026-12-01T10:00:00Z"));
    markGuestRead("b", new Date("2026-12-02T10:00:00Z"));
    const { rerender, invalidate } = setup(null);
    expect(mockImportReads).not.toHaveBeenCalled();

    rerender({ u: user });

    await waitFor(() => expect(readGuestReads()).toEqual([]));
    expect(mockImportReads).toHaveBeenCalledTimes(1);
    expect(mockImportReads.mock.calls[0][0]).toEqual([
      { path: "b", read_at: "2026-12-02T10:00:00.000Z" },
      { path: "a", read_at: "2026-12-01T10:00:00.000Z" },
    ]);
    const keys = invalidate.mock.calls.map((c) => (c[0] as { queryKey: unknown[] }).queryKey[0]);
    expect(keys).toEqual(expect.arrayContaining(["readStatuses", "recentReads", "postInfo"]));
  });

  it("keeps the local reads when the upload fails, so the next load retries", async () => {
    mockImportReads.mockRejectedValue(new Error("network"));
    markGuestRead("a");
    setup(user);
    await waitFor(() => expect(mockImportReads).toHaveBeenCalled());
    await Promise.resolve();
    expect(readGuestReads().map((r) => r.path)).toEqual(["a"]);
  });

  it("only forgets what it uploaded, not reads made while the upload ran", async () => {
    let finish: (value: { imported: number }) => void = () => {};
    mockImportReads.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      })
    );
    markGuestRead("a");
    setup(user);
    await waitFor(() => expect(mockImportReads).toHaveBeenCalled());

    markGuestRead("made-during-upload");
    finish({ imported: 1 });

    await waitFor(() =>
      expect(readGuestReads().map((r) => r.path)).toEqual(["made-during-upload"])
    );
  });

  it("does not upload twice for the same user", async () => {
    markGuestRead("a");
    const { rerender } = setup(user);
    await waitFor(() => expect(readGuestReads()).toEqual([]));
    markGuestRead("b");
    rerender({ u: { ...(user as object) } });
    await Promise.resolve();
    expect(mockImportReads).toHaveBeenCalledTimes(1);
  });
});
