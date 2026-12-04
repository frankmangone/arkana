import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";

const mockUseAllReads = vi.fn();
vi.mock("@/lib/reads/use-reads", () => ({
  useAllReads: () => mockUseAllReads(),
}));

const mockTrackEvent = vi.fn();
vi.mock("@/lib/analytics", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/analytics")>()),
  trackEvent: (...args: unknown[]) => mockTrackEvent(...args),
}));

import { ListFunnelTracker } from "./list-funnel-tracker";

const paths = ["s/a", "s/b"];
const read = (...list: string[]) =>
  list.map((path) => ({ path, created_at: "2026-12-04T10:00:00Z" }));

function setup(initial: ReturnType<typeof read> | undefined) {
  mockUseAllReads.mockReturnValue(initial);
  const view = render(<ListFunnelTracker list="crypto" paths={paths} path="s/a" />);
  const update = (next: ReturnType<typeof read> | undefined) => {
    mockUseAllReads.mockReturnValue(next);
    view.rerender(<ListFunnelTracker list="crypto" paths={paths} path="s/a" />);
  };
  return update;
}

describe("ListFunnelTracker", () => {
  beforeEach(() => {
    mockTrackEvent.mockReset();
  });

  it("reports the list started when its first article becomes read", () => {
    const update = setup(read());
    update(read("s/a"));
    expect(mockTrackEvent).toHaveBeenCalledTimes(1);
    expect(mockTrackEvent).toHaveBeenCalledWith("list_started", { list: "crypto" });
  });

  it("reports the list completed when the last article becomes read", () => {
    const update = setup(read("s/b"));
    update(read("s/b", "s/a"));
    expect(mockTrackEvent).toHaveBeenCalledTimes(1);
    expect(mockTrackEvent).toHaveBeenCalledWith("list_completed", { list: "crypto" });
  });

  it("says nothing about an article that was already read on arrival", () => {
    setup(read("s/a"));
    expect(mockTrackEvent).not.toHaveBeenCalled();
  });

  it("says nothing more when the same reads come around again", () => {
    const update = setup(read());
    update(read("s/a"));
    update(read("s/a"));
    expect(mockTrackEvent).toHaveBeenCalledTimes(1);
  });

  it("treats reads that arrive after loading as the starting point", () => {
    const update = setup(undefined);
    update(read("s/a"));
    expect(mockTrackEvent).not.toHaveBeenCalled();
  });

  it("starts again from a fresh baseline after the reads become unknown", () => {
    const update = setup(read());
    update(undefined);
    update(read("s/a"));
    expect(mockTrackEvent).not.toHaveBeenCalled();
  });
});
