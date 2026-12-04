import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import enDictionary from "@/lib/dictionaries/en.json";
import { saveReadingPosition } from "@/lib/reads/reading-positions";
import { computeListProgress } from "../list-progress";
import { ReadingListsTab } from "./reading-lists-tab";

vi.mock("@/components/ui/tinted-thumbnail", () => ({
  TintedThumbnail: () => null,
}));

const list = {
  slug: "crypto",
  title: "Cryptography 101",
  items: [
    { slug: "a1", postPath: "series/alpha" },
    { slug: "b1", postPath: "series/beta" },
  ],
};

function renderTab() {
  return render(
    <ReadingListsTab
      lang="en"
      dictionary={enDictionary}
      started={[computeListProgress(list, { "series/alpha": true })]}
      isLoading={false}
      titleFor={(path) => (path === "series/beta" ? "Beta" : undefined)}
    />
  );
}

describe("ReadingListsTab", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("points to the next article", () => {
    renderTab();
    expect(screen.getByText("Next:")).toBeTruthy();
    expect(screen.queryByText("Resume:")).toBeNull();
  });

  it("offers to resume the next article when it was left partway", () => {
    saveReadingPosition("series/beta", { block: 3, offset: 0.2 });
    renderTab();
    expect(screen.getByText("Resume:")).toBeTruthy();
    expect(screen.queryByText("Next:")).toBeNull();
  });
});
