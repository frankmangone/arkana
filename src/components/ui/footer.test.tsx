import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Footer } from "./footer";

describe("Footer", () => {
  it("links the blog, reading lists and FAQ, but not the writers page", async () => {
    render(await Footer({ lang: "en" }));

    const hrefs = screen
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));

    expect(hrefs).toEqual(
      expect.arrayContaining(["/en/blog", "/en/reading-lists", "/en/faq"])
    );
    expect(hrefs.some((href) => href?.includes("writers"))).toBe(false);
  });
});
