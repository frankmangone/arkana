// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { Concept } from "@/lib/concepts/types";
import { ConceptPage } from "./concept-page";

vi.mock("@/lib/posts", () => ({ getAllPosts: async () => [] }));
vi.mock("@/components/ui/post-content/post-markdown", () => ({
  PostMarkdown: () => null,
}));
vi.mock("@/components/arkana-strip", () => ({ ArkanaStrip: () => null }));
vi.mock("@/components/breadcrumbs", () => ({ Breadcrumbs: () => null }));

const CONCEPT: Concept = {
  slug: "groups",
  area: "mathematics",
  requires: [],
  kindOf: null,
  taughtBy: [],
  title: "Groups",
  summary: "Sets with one operation.",
  aliases: [],
  body: "",
};

describe("ConceptPage", () => {
  it("links to the map, opening on this concept", async () => {
    render(await ConceptPage({ concept: CONCEPT, concepts: [CONCEPT] }));
    expect(
      screen.getByRole("link", { name: "See it on the map" })
    ).toHaveAttribute("href", "/en/concepts?concept=groups");
  });
});
