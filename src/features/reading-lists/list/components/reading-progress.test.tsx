import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const mockUseReadMap = vi.fn();
vi.mock("@/lib/reads/use-reads", () => ({
  useReadMap: (paths: string[]) => mockUseReadMap(paths),
}));

import { ReadingProgress } from "./reading-progress";

describe("ReadingProgress", () => {
  it("counts read posts, whoever's reads they are", () => {
    mockUseReadMap.mockReturnValue({ a: true, b: false, c: true });
    render(<ReadingProgress slugs={["a", "b", "c"]} readLabel="read" />);
    expect(screen.getByText(/2\/3 read/)).toBeTruthy();
    expect(mockUseReadMap).toHaveBeenCalledWith(["a", "b", "c"]);
  });

  it("renders nothing until the reads are known", () => {
    mockUseReadMap.mockReturnValue(undefined);
    const { container } = render(<ReadingProgress slugs={["a"]} readLabel="read" />);
    expect(container.firstChild).toBeNull();
  });
});
