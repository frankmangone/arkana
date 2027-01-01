// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MAP_STATE_KEY } from "@/lib/concepts/map-state";
import type { Concept } from "@/lib/concepts/types";
import { ConceptMap } from "./concept-map";

const reads = vi.hoisted(() => ({
  current: [] as { path: string }[] | undefined,
}));
vi.mock("@/lib/reads/use-reads", () => ({
  useAllReads: () => reads.current,
}));

function concept(
  slug: string,
  title: string,
  extra: Partial<Concept> = {}
): Concept {
  return {
    slug,
    area: "cryptography",
    requires: [],
    kindOf: null,
    taughtBy: [`series/${slug}`],
    title,
    summary: `About ${title}.`,
    aliases: [],
    body: "",
    ...extra,
  };
}

const CONCEPTS = [
  concept("groups", "Groups", { area: "mathematics" }),
  concept("dlog", "Discrete logarithm", {
    requires: ["groups"],
    aliases: ["DLP"],
  }),
  concept("schnorr", "Schnorr protocol", {
    area: "zero-knowledge",
    requires: ["dlog"],
  }),
];

const node = (title: string) =>
  screen.getByRole("button", { name: new RegExp(`^${title},`) });
const panel = () => within(screen.getByRole("complementary"));

function press(element: Element, move = 0, end: "up" | "cancel" = "up") {
  const at = (x: number) => ({ clientX: x, clientY: 10, pointerId: 1 });
  fireEvent.pointerDown(element, at(10));
  if (move) fireEvent.pointerMove(element, at(10 + move));
  fireEvent[end === "up" ? "pointerUp" : "pointerCancel"](element, at(10 + move));
}

describe("ConceptMap", () => {
  beforeEach(() => {
    reads.current = [];
    // Reduced motion: the layout settles at once.
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
  });
  afterEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
    vi.unstubAllGlobals();
  });

  it("says there are no concepts yet", () => {
    render(<ConceptMap concepts={[]} />);
    expect(screen.getByText("There are no concepts yet")).toBeInTheDocument();
    expect(window.localStorage.getItem(MAP_STATE_KEY)).toBeNull();
  });

  it("shows a loading state while reads are unknown", () => {
    reads.current = undefined;
    render(<ConceptMap concepts={CONCEPTS} />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading your map");
    expect(screen.queryByText(/learned/)).not.toBeInTheDocument();
  });

  it("marks a concept learned from a read article", () => {
    reads.current = [{ path: "series/groups" }];
    render(<ConceptMap concepts={CONCEPTS} />);
    expect(node("Groups")).toHaveAccessibleName("Groups, learned");
    expect(node("Discrete logarithm")).toHaveAccessibleName(
      "Discrete logarithm, you can learn this next"
    );
    expect(screen.getByText("1 of 3 learned")).toBeInTheDocument();
    expect(window.localStorage.getItem(MAP_STATE_KEY)).not.toBeNull();
  });

  it("choosing a goal lists the route in order", () => {
    render(<ConceptMap concepts={CONCEPTS} />);
    fireEvent.change(screen.getByRole("combobox", { name: "Choose a goal" }), {
      target: { value: "schnorr" },
    });
    const steps = panel().getAllByRole("listitem");
    expect(steps.map((step) => step.textContent)).toEqual([
      "Groups",
      "Discrete logarithm",
      "Schnorr protocol",
    ]);
    expect(
      JSON.parse(window.localStorage.getItem(MAP_STATE_KEY)!).goals
    ).toEqual(["schnorr"]);
  });

  it("searching an alias selects the concept", () => {
    render(<ConceptMap concepts={CONCEPTS} />);
    const search = screen.getByRole("combobox", { name: "Search a concept" });
    fireEvent.change(search, { target: { value: "dlp" } });
    fireEvent.submit(search.closest("form")!);
    expect(
      panel().getByRole("heading", { name: "Discrete logarithm" })
    ).toBeInTheDocument();
    expect(
      panel().getByRole("link", { name: "Read about it" })
    ).toHaveAttribute("href", "/en/concepts/dlog");
  });

  it("opens on the concept named in the address", () => {
    window.history.replaceState(null, "", "/?concept=schnorr");
    render(<ConceptMap concepts={CONCEPTS} />);
    expect(
      panel().getByRole("heading", { name: "Schnorr protocol" })
    ).toBeInTheDocument();
  });

  it("pinning is restored on remount", () => {
    const { unmount } = render(<ConceptMap concepts={CONCEPTS} />);
    press(node("Groups"));
    fireEvent.click(panel().getByRole("button", { name: "Pin" }));
    const where = node("Groups").getAttribute("transform");
    unmount();

    render(<ConceptMap concepts={CONCEPTS} />);
    expect(node("Groups")).toHaveAttribute("transform", where);
    press(node("Groups"));
    expect(
      panel().getByRole("button", { name: "Pinned" })
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("a drag does not select", () => {
    render(<ConceptMap concepts={CONCEPTS} />);
    const before = node("Groups").getAttribute("transform");
    press(node("Groups"), 40);
    expect(node("Groups")).not.toHaveAttribute("transform", before);
    expect(
      panel().queryByRole("heading", { name: "Groups" })
    ).not.toBeInTheDocument();
  });

  it("a cancelled pointer ends the drag", () => {
    render(<ConceptMap concepts={CONCEPTS} />);
    press(node("Groups"), 40, "cancel");
    const after = node("Groups").getAttribute("transform");
    fireEvent.pointerMove(node("Groups"), { clientX: 300, clientY: 300 });
    expect(node("Groups")).toHaveAttribute("transform", after);
    expect(
      panel().queryByRole("heading", { name: "Groups" })
    ).not.toBeInTheDocument();
  });

  const shown = (title: string) =>
    screen.queryByRole("button", { name: new RegExp(`^${title},`) }) !== null;
  const closePanel = () => fireEvent.keyDown(window, { key: "Escape" });

  it("keeps what was explored, also after a reload", () => {
    const { unmount } = render(<ConceptMap concepts={CONCEPTS} />);
    expect(shown("Schnorr protocol")).toBe(false);
    press(node("Groups"));
    press(node("Discrete logarithm"));
    press(node("Groups"));
    closePanel();
    expect(shown("Schnorr protocol")).toBe(true);
    unmount();

    render(<ConceptMap concepts={CONCEPTS} />);
    expect(shown("Schnorr protocol")).toBe(true);
  });

  it("hides a concept on demand, until it is reached again", () => {
    render(<ConceptMap concepts={CONCEPTS} />);
    press(node("Groups"));
    press(node("Discrete logarithm"));
    press(node("Schnorr protocol"));
    fireEvent.click(panel().getByRole("button", { name: "Hide" }));
    expect(shown("Schnorr protocol")).toBe(false);
    press(node("Discrete logarithm"));
    expect(shown("Schnorr protocol")).toBe(true);
  });

  it("clears what was explored, keeping pinned concepts", () => {
    render(<ConceptMap concepts={CONCEPTS} />);
    expect(
      screen.queryByRole("button", { name: "Clear explored" })
    ).not.toBeInTheDocument();
    press(node("Groups"));
    press(node("Discrete logarithm"));
    press(node("Schnorr protocol"));
    fireEvent.click(panel().getByRole("button", { name: "Pin" }));
    fireEvent.click(screen.getByRole("button", { name: "Clear explored" }));
    expect(shown("Schnorr protocol")).toBe(true);
    expect(shown("Discrete logarithm")).toBe(false);
  });

  it("selects from the keyboard, and Escape closes", () => {
    render(<ConceptMap concepts={CONCEPTS} />);
    fireEvent.keyDown(node("Groups"), { key: "Enter" });
    expect(
      panel().getByRole("heading", { name: "Groups" })
    ).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(
      panel().queryByRole("heading", { name: "Groups" })
    ).not.toBeInTheDocument();
  });
});
