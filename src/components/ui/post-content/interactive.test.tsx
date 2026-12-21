import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { Post } from "@/lib/types";
import { isValidInteractiveSrc } from "@/components/ui/embed/interactive";
import { PostContent } from "./index";

vi.mock("@/lib/posts/translations", () => ({
  getHiddenPostKeys: async () => new Set<string>(),
}));

async function render(content: string): Promise<string> {
  const post = { content, metadata: { visible: true } } as unknown as Post;
  return renderToStaticMarkup(await PostContent({ post }));
}

describe("<interactive> embeds", () => {
  it("renders the tag as an embed card with its title", async () => {
    const html = await render(
      "Before\n\n<interactive src=\"math/a-post/cube\" title=\"Rubik's cube\" />\n\nAfter"
    );
    expect(html).toContain("Rubik&#x27;s cube");
    expect(html).toContain("View embed fullscreen");
    expect(html).not.toContain("<interactive");
    expect(html).toContain("After");
  });

  it("falls back to a generic label without a title", async () => {
    const html = await render('<interactive src="math/a-post/cube" />');
    expect(html).toContain(">Interactive<");
  });

  it("shows an error instead of loading an invalid source", async () => {
    const html = await render('<interactive src="../../evil" />');
    expect(html).toContain("Invalid interactive embed source");
  });
});

describe("isValidInteractiveSrc", () => {
  it("accepts paths under /embeds/ without an extension", () => {
    expect(isValidInteractiveSrc("math/a-post/base-cube")).toBe(true);
    expect(isValidInteractiveSrc("cube_2")).toBe(true);
  });

  it("rejects traversal, absolute paths, URLs and extensions", () => {
    for (const src of [
      undefined,
      "",
      "../x",
      "math/../x",
      "/math/x",
      "math/x/",
      "https://evil.com/x",
      "//evil.com/x",
      "math/x.js",
    ]) {
      expect(isValidInteractiveSrc(src)).toBe(false);
    }
  });
});
