import { beforeEach, describe, expect, it, vi } from "vitest";

const { getPostBySlug } = vi.hoisted(() => ({ getPostBySlug: vi.fn() }));

vi.mock("@/features/posts/actions", () => ({ getPostBySlug }));
vi.mock("@/lib/posts/translations", () => ({
  getAvailablePostLanguages: async () => ["en"],
}));
vi.mock("@/lib/reading-lists", () => ({
  getPostFromReadingList: () => ({ postPath: "series/draft" }),
}));

import { generateMetadata as blogMetadata } from "./(localized)/[lang]/blog/[folder]/[slug]/metadata";
import { generateMetadata as readingListMetadata } from "./(localized)/[lang]/reading-lists/[id]/[post]/metadata";

const pages = {
  blog: () =>
    blogMetadata({
      params: Promise.resolve({ lang: "en", folder: "series", slug: "draft" }),
    }),
  "reading list": () =>
    readingListMetadata({
      params: Promise.resolve({ lang: "en", id: "list", post: "draft" }),
    }),
};

function mockPost(visible?: boolean) {
  getPostBySlug.mockResolvedValue({
    content: "",
    metadata: {
      title: "A post",
      description: "About something",
      date: "2026-12-25",
      author: "someone",
      tags: [],
      visible,
    },
  });
}

describe.each(Object.entries(pages))("%s post metadata", (_, metadata) => {
  beforeEach(() => getPostBySlug.mockReset());

  it("keeps hidden posts out of search engines", async () => {
    mockPost(false);
    expect((await metadata()).robots).toEqual({ index: false, follow: false });
  });

  it.each([undefined, true])(
    "leaves the site's defaults alone when visible is %s",
    async (visible) => {
      mockPost(visible);
      expect(await metadata()).not.toHaveProperty("robots");
    }
  );
});
