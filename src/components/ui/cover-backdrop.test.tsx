import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";

vi.mock("@/components/ui/tinted-thumbnail", () => ({
  TintedThumbnail: ({ src }: { src: string }) => (
    <span data-testid="thumb" data-src={src} />
  ),
}));

import { CoverBackdrop } from "./cover-backdrop";

describe("CoverBackdrop", () => {
  it("renders nothing without a cover image", () => {
    const { container } = render(<CoverBackdrop src={undefined} />);
    expect(container.firstChild).toBeNull();
  });

  it("is decorative and ignores pointer events", () => {
    const { container } = render(<CoverBackdrop src="/images/a.jpg" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.getAttribute("aria-hidden")).toBe("true");
    expect(root.className).toContain("pointer-events-none");
  });

  it("fades sideways by default and vertically for the full variant", () => {
    const side = render(<CoverBackdrop src="/images/a.jpg" />);
    expect((side.container.firstElementChild as HTMLElement).className).toContain(
      "to_right"
    );
    const full = render(<CoverBackdrop src="/images/a.jpg" variant="full" />);
    expect((full.container.firstElementChild as HTMLElement).className).toContain(
      "to_bottom"
    );
  });
});
