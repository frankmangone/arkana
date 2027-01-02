// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import type { Concept } from "@/lib/concepts/types";
import { ConceptPage } from "./concept-page";

vi.mock("@/lib/posts", () => ({
  getAllPosts: async () => [
    {
      slug: "a/groups",
      title: "Groups, gently",
      readingTime: "7 min read",
    },
    { slug: "a/more", title: "More groups", readingTime: "9 min read" },
  ],
}));
const reads = vi.hoisted(() => ({
  current: [] as { path: string }[] | undefined,
}));
vi.mock("@/lib/reads/use-reads", () => ({
  useAllReads: () => reads.current,
}));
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
  afterEach(cleanup);

  it("lists the articles that teach it beside the text", async () => {
    const taught = { ...CONCEPT, taughtBy: ["a/groups", "a/gone"] };
    render(await ConceptPage({ concept: taught, concepts: [taught] }));
    const side = screen.getByRole("complementary", { name: "Learn it in" });
    const links = within(side).getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "/en/blog/a/groups");
    expect(links[0]).toHaveTextContent("Groups, gently");
  });

  it("says one is enough, and marks none before any is read", async () => {
    reads.current = [];
    const taught = { ...CONCEPT, taughtBy: ["a/groups", "a/more"] };
    render(await ConceptPage({ concept: taught, concepts: [taught] }));
    const side = screen.getByRole("complementary", { name: "Learn it in" });
    expect(side).toHaveTextContent("Any one of these is enough.");
    expect(side).not.toHaveTextContent("· read");
  });

  it("marks what has been read, and says the concept is learned", async () => {
    reads.current = [{ path: "a/more" }];
    const taught = { ...CONCEPT, taughtBy: ["a/groups", "a/more"] };
    render(await ConceptPage({ concept: taught, concepts: [taught] }));
    const side = screen.getByRole("complementary", { name: "Learn it in" });
    expect(side).toHaveTextContent("You’ve learned this.");
    const [unread, read] = within(side).getAllByRole("link");
    expect(unread).not.toHaveTextContent("· read");
    expect(read).toHaveTextContent("9 min read · read");
  });

  it("links to the map, opening on this concept", async () => {
    render(await ConceptPage({ concept: CONCEPT, concepts: [CONCEPT] }));
    expect(
      screen.getByRole("link", { name: "See it on the map" })
    ).toHaveAttribute("href", "/en/concepts?concept=groups");
  });
});
