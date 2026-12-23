import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import enDictionary from "@/lib/dictionaries/en.json";
import type { PostPreview } from "@/lib/posts";

vi.mock("@/components/ui/post-card", () => ({
  PostCard: ({ post }: { post: PostPreview }) => (
    <article>{post.title}</article>
  ),
}));
vi.mock("@/components/ui/featured-post-card", () => ({
  FeaturedPostCard: () => null,
}));

import { MoreArticles } from "./latest-articles";

const posts = Array.from({ length: 20 }, (_, index) => ({
  slug: `p/${index}`,
  title: `Post ${index}`,
})) as PostPreview[];

describe("MoreArticles", () => {
  it("shows the twelve posts after the latest one, then a way to all of them", () => {
    render(
      <MoreArticles lang="en" allPosts={posts} dictionary={enDictionary} />
    );
    const shown = screen.getAllByRole("article").map((el) => el.textContent);
    expect(shown).toEqual(posts.slice(1, 13).map((post) => post.title));

    const links = screen.getAllByRole("link", {
      name: enDictionary.home.moreArticles.viewAll,
    });
    expect(links).toHaveLength(2);
    expect(links[1].getAttribute("href")).toBe("/en/blog");
    expect(screen.queryByRole("navigation")).toBeNull();
  });
});
