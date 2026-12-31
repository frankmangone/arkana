import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import enDictionary from "@/lib/dictionaries/en.json";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const mockUseSearch = vi.fn();
vi.mock("@/lib/api/hooks", () => ({
  useUnifiedSearch: (params: unknown) => mockUseSearch(params),
}));

// No debounce: the panel follows the input immediately.
vi.mock("@/hooks/use-debounced-value", () => ({
  useDebouncedValue: <T,>(value: T) => value,
}));

vi.mock("@/components/ui/tinted-thumbnail", () => ({
  TintedThumbnail: () => null,
}));

// Canvas glyph: jsdom has no 2D context.
vi.mock("@/components/ui/arkana-pattern", () => ({
  ArkanaPattern: () => null,
}));

import { HeroSearch } from "./hero-search";

const hit = {
  id: "1",
  path: "series/alpha",
  title: "Alpha",
  excerpt: "about <em>merkle</em> trees",
  thumbnail: "/a.png",
};

const searchBox = () =>
  screen.getByRole("searchbox", { name: enDictionary.search.placeholder });

function renderSearch() {
  return render(
    <HeroSearch
      lang="en"
      dictionary={enDictionary}
      publishedPaths={["series/alpha"]}
    />
  );
}

describe("HeroSearch", () => {
  beforeEach(() => {
    push.mockReset();
    mockUseSearch.mockReturnValue({
      data: { pages: [{ hits: [hit], estimatedTotalHits: 7 }] },
      isFetching: false,
      isError: false,
    });
  });

  it("shows matching articles and a link to all the results", async () => {
    renderSearch();
    await userEvent.type(searchBox(), "merkle");
    expect(
      screen.getByRole("link", { name: /Alpha/ }).getAttribute("href")
    ).toBe("/en/blog/series/alpha");
    expect(
      screen
        .getByRole("link", { name: "See all 7 results" })
        .getAttribute("href")
    ).toBe("/en/blog?q=merkle");
  });

  it("leaves out hits for articles that are not published", async () => {
    mockUseSearch.mockReturnValue({
      data: {
        pages: [
          {
            hits: [
              { ...hit, id: "2", path: "series/draft", title: "Draft" },
              hit,
            ],
            estimatedTotalHits: 2,
          },
        ],
      },
      isFetching: false,
      isError: false,
    });
    renderSearch();
    await userEvent.type(searchBox(), "merkle");
    expect(screen.queryByRole("link", { name: /Draft/ })).toBeNull();
    expect(screen.getByRole("link", { name: /Alpha/ })).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "See all 1 results" })
    ).toBeTruthy();
  });

  const allArticles = () =>
    screen.getByRole("link", { name: enDictionary.home.moreArticles.viewAll });

  it("says so when no article matches, and offers the whole blog", async () => {
    mockUseSearch.mockReturnValue({
      data: { pages: [{ hits: [], estimatedTotalHits: 0 }] },
      isFetching: false,
      isError: false,
    });
    renderSearch();
    await userEvent.type(searchBox(), "quux");
    expect(screen.getByText('No articles found for "quux"')).toBeTruthy();
    expect(allArticles().getAttribute("href")).toBe("/en/blog");
  });

  it("does not claim there are no articles when the search fails", async () => {
    mockUseSearch.mockReturnValue({
      data: undefined,
      isFetching: false,
      isError: true,
    });
    renderSearch();
    await userEvent.type(searchBox(), "merkle");
    expect(screen.getByText(enDictionary.search.unavailable)).toBeTruthy();
    expect(screen.queryByText(/No articles found/)).toBeNull();
    expect(allArticles().getAttribute("href")).toBe("/en/blog?q=merkle");
  });

  it("opens the blog search on Enter", async () => {
    renderSearch();
    await userEvent.type(searchBox(), "zk proofs{Enter}");
    expect(push).toHaveBeenCalledWith("/en/blog?q=zk%20proofs");
  });

  it("clears the term with the clear button", async () => {
    renderSearch();
    await userEvent.type(searchBox(), "merkle");
    await userEvent.click(
      screen.getByRole("button", { name: enDictionary.search.clear })
    );
    expect((searchBox() as HTMLInputElement).value).toBe("");
    expect(screen.queryByRole("link", { name: /Alpha/ })).toBeNull();
  });

  it("closes the results when focus leaves the search", async () => {
    renderSearch();
    await userEvent.type(searchBox(), "merkle");
    await userEvent.click(document.body);
    expect(screen.queryByRole("link", { name: /Alpha/ })).toBeNull();
  });
});
