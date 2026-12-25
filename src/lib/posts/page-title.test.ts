import { describe, expect, it } from "vitest";
import { postPageTitle } from "./page-title";

const title = "Elliptic Curves In-Depth: Maps and Isogenies";

describe("postPageTitle", () => {
  it("uses titleTag when the post has one", () => {
    const titleTag = "Maps and Isogenies - Elliptic Curves In-Depth";

    expect(postPageTitle({ title, titleTag })).toBe(`${titleTag} | Arkana`);
  });

  it("falls back to the title when titleTag is missing or empty", () => {
    expect(postPageTitle({ title })).toBe(`${title} | Arkana`);
    expect(postPageTitle({ title, titleTag: "" })).toBe(`${title} | Arkana`);
  });
});
