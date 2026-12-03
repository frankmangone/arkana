import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";
import enDictionary from "@/lib/dictionaries/en.json";

vi.mock("@/components/ui/tinted-thumbnail", () => ({
  TintedThumbnail: () => null,
}));

import { ProgressRow } from "./progress-row";

const progress = {
  list: {
    slug: "ai",
    title: "AI",
    coverImage: "/images/ai.jpg",
    items: [{ slug: "a", postPath: "p/a" }],
  },
  readCount: 0,
  total: 1,
  next: null,
  complete: false,
};

describe("ProgressRow", () => {
  it("lets the caller style the row's own box, so the backdrop reaches its edges", () => {
    const { container } = render(
      <ProgressRow
        progress={progress}
        lang="en"
        dictionary={enDictionary}
        titleFor={() => undefined}
        className="rounded-md border px-5"
      />
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain("border");
    expect(root.className).toContain("overflow-hidden");
  });
});
