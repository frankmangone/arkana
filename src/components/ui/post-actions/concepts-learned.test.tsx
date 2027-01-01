// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MAP_STATE_KEY } from "@/lib/concepts/map-state";
import { ConceptsLearned } from "./concepts-learned";

const TAUGHT = [
  { slug: "groups", title: "Groups" },
  { slug: "finite-fields", title: "Finite fields" },
];
const openedMap = () => window.localStorage.setItem(MAP_STATE_KEY, "{}");

describe("ConceptsLearned", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_CONCEPTS_LEARNED", "true");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    window.localStorage.clear();
  });

  it("names the concepts, each linking to its page, and offers the map", () => {
    openedMap();
    render(<ConceptsLearned concepts={TAUGHT} lang="en" />);
    expect(screen.getByText("You learned")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Groups" })).toHaveAttribute(
      "href",
      "/en/concepts/groups"
    );
    expect(
      screen.getByRole("link", { name: "Finite fields" })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See your map" })).toHaveAttribute(
      "href",
      "/en/concepts"
    );
  });

  it("adds nothing to the page when the feature is off", () => {
    vi.stubEnv("NEXT_PUBLIC_CONCEPTS_LEARNED", "");
    openedMap();
    const { container } = render(
      <ConceptsLearned concepts={TAUGHT} lang="en" />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("adds nothing when the article teaches no concept", () => {
    openedMap();
    const { container } = render(<ConceptsLearned concepts={[]} lang="en" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows nothing to a browser that never opened the map", () => {
    const { container } = render(
      <ConceptsLearned concepts={TAUGHT} lang="en" />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("shows nothing for other languages", () => {
    openedMap();
    const { container } = render(
      <ConceptsLearned concepts={TAUGHT} lang="es" />
    );
    expect(container).toBeEmptyDOMElement();
  });
});
