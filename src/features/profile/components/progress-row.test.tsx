import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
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
  it("draws its own padded box, so the backdrop reaches the edges but the text doesn't", () => {
    const { container } = render(
      <ProgressRow
        progress={progress}
        lang="en"
        dictionary={enDictionary}
        titleFor={() => undefined}
      />
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain("border");
    expect(root.className).toContain("p-5");
    expect(root.className).toContain("overflow-hidden");
  });

  describe("next article", () => {
    const withNext = {
      ...progress,
      readCount: 1,
      total: 2,
      next: { slug: "b", postPath: "p/b" },
    };

    function renderNext(resume?: boolean) {
      return render(
        <ProgressRow
          progress={withNext}
          lang="en"
          dictionary={enDictionary}
          titleFor={() => "Beta"}
          resume={resume}
        />
      );
    }

    it("points to the next article", () => {
      const { container } = renderNext();
      expect(container.textContent).toContain("Next:");
      expect(container.textContent).not.toContain("Resume");
      expect(screen.getByRole("link", { name: "Beta" }).getAttribute("href")).toBe(
        "/en/reading-lists/ai/b"
      );
    });

    it("offers to resume the next article when it was left partway", () => {
      const { container } = renderNext(true);
      expect(container.textContent).toContain("Resume:");
      expect(container.textContent).not.toContain("Next:");
      expect(screen.getByRole("link", { name: "Beta" }).getAttribute("href")).toBe(
        "/en/reading-lists/ai/b"
      );
    });
  });
});
