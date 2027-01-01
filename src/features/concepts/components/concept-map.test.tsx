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

  const chooseGoal = (slug: string) =>
    fireEvent.change(screen.getByRole("combobox", { name: "Choose a goal" }), {
      target: { value: slug },
    });
  const spot = (title: string) => {
    const [, x, y] = node(title)
      .getAttribute("transform")!
      .match(/translate\((\S+) (\S+)\)/)!;
    return { x: Number(x), y: Number(y) };
  };

  it("lays the way to a goal out in columns, learned concepts included", () => {
    reads.current = [{ path: "series/groups" }];
    render(<ConceptMap concepts={CONCEPTS} />);
    chooseGoal("schnorr");
    expect(spot("Groups").x).toBeLessThan(spot("Discrete logarithm").x);
    expect(spot("Discrete logarithm").x).toBeLessThan(
      spot("Schnorr protocol").x
    );
    expect(spot("Groups").y).toBe(spot("Schnorr protocol").y);
    // Many steps can be taken in any order, so the map numbers none.
    expect(node("Schnorr protocol")).not.toHaveTextContent(/\d/);
    // Long names take two lines, to fit between the columns.
    expect(node("Discrete logarithm").querySelectorAll("tspan")).toHaveLength(2);
  });

  it("holds the path still, and keeps the free layout for afterwards", () => {
    render(<ConceptMap concepts={CONCEPTS} />);
    press(node("Groups"));
    fireEvent.click(panel().getByRole("button", { name: "Pin" }));
    closePanel();
    const free = node("Groups").getAttribute("transform");
    const pins = () =>
      JSON.parse(window.localStorage.getItem(MAP_STATE_KEY)!).pins;
    const pinned = pins();

    chooseGoal("schnorr");
    const held = node("Groups").getAttribute("transform");
    expect(held).not.toBe(free);
    press(node("Groups"), 40);
    fireEvent.doubleClick(node("Groups"));
    expect(node("Groups")).toHaveAttribute("transform", held);
    press(node("Groups"));
    expect(
      panel().queryByRole("button", { name: /^Pin/ })
    ).not.toBeInTheDocument();
    expect(
      panel().queryByRole("button", { name: "Hide" })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Reset layout" })
    ).not.toBeInTheDocument();
    expect(pins()).toEqual(pinned);

    closePanel();
    fireEvent.click(
      panel().getByRole("button", { name: "Drop this goal" })
    );
    expect(node("Groups")).toHaveAttribute("transform", free);
  });

  it("shows the map around a concept off the path, until closed", () => {
    render(
      <ConceptMap
        concepts={[
          ...CONCEPTS,
          concept("rings", "Rings", { requires: ["groups"] }),
        ]}
      />
    );
    chooseGoal("schnorr");
    expect(shown("Rings")).toBe(false);
    const search = screen.getByRole("combobox", { name: "Search a concept" });
    fireEvent.change(search, { target: { value: "Rings" } });
    fireEvent.submit(search.closest("form")!);
    expect(shown("Rings")).toBe(true);
    expect(shown("Schnorr protocol")).toBe(true);
    const moved = node("Groups").getAttribute("transform");
    closePanel();
    // Back on the path, where the concept just seen now waits underneath.
    expect(node("Groups")).not.toHaveAttribute("transform", moved);
    expect(node("Rings")).toHaveAttribute("opacity", "0.35");
  });

  it("keeps the rest of the map, faded, below the path", () => {
    render(
      <ConceptMap
        concepts={[
          ...CONCEPTS,
          concept("rings", "Rings", { requires: ["groups"] }),
          concept("fields", "Fields", { requires: ["rings"] }),
        ]}
      />
    );
    press(node("Groups"));
    press(node("Rings"));
    closePanel();
    chooseGoal("schnorr");
    for (const title of ["Rings", "Fields"]) {
      expect(node(title)).toHaveAttribute("opacity", "0.35");
      expect(spot(title).y).toBeGreaterThan(spot("Schnorr protocol").y + 80);
    }
    expect(node("Groups")).toHaveAttribute("opacity", "1");
    // Clicking one shows the map around it.
    press(node("Rings"));
    expect(node("Rings")).toHaveAttribute("opacity", "1");
  });

  it("on a phone, starts each arrow below the name it leaves", () => {
    vi.stubGlobal("innerWidth", 390);
    const { container } = render(<ConceptMap concepts={CONCEPTS} />);
    chooseGoal("schnorr");
    expect(spot("Groups").y).toBeLessThan(spot("Discrete logarithm").y);
    const start = container
      .querySelector("path[data-link]")!
      .getAttribute("d")!
      .match(/^M(\S+) (\S+?)L/)!;
    expect(Number(start[2])).toBeGreaterThan(spot("Groups").y + 30);
  });

  it("marks the goal in its own colour", () => {
    render(<ConceptMap concepts={CONCEPTS} />);
    chooseGoal("schnorr");
    const gold = (title: string) =>
      node(title).querySelector('[stroke="var(--goal)"]') !== null;
    expect(node("Schnorr protocol")).toHaveAccessibleName(
      "Schnorr protocol, needs other concepts first, your goal"
    );
    expect(gold("Schnorr protocol")).toBe(true);
    expect(gold("Groups")).toBe(false);
  });

  it("rings only the concept being looked at", () => {
    render(<ConceptMap concepts={CONCEPTS} />);
    const paths = () => node("Groups").querySelectorAll("path").length;
    // Ready to learn is an outline alone, so that it does not look earned.
    expect(paths()).toBe(1);
    press(node("Groups"));
    expect(paths()).toBe(2);
  });

  it("colours the arrows between learned concepts, and greys the rest", () => {
    reads.current = [{ path: "series/groups" }, { path: "series/dlog" }];
    const { container } = render(<ConceptMap concepts={CONCEPTS} />);
    const colour = (link: string) =>
      container
        .querySelector(`[data-link="${link}"]`)!
        .getAttribute("stroke");
    const expectColours = () => {
      expect(colour("groups>dlog")).toBe("var(--primary-700)");
      expect(colour("dlog>schnorr")).toBe("var(--ink-faint)");
    };
    press(node("Discrete logarithm"));
    expectColours();
    closePanel();
    chooseGoal("schnorr");
    expectColours();
  });

  it("shows the route as boxes joined by arrows", () => {
    render(<ConceptMap concepts={CONCEPTS} />);
    chooseGoal("schnorr");
    const steps = panel().getAllByRole("listitem");
    // An arrow leads into every step but the first.
    expect(steps.map((step) => step.querySelectorAll("svg").length)).toEqual([
      0, 1, 1,
    ]);
    const boxes = steps.map((step) => within(step).getByRole("button"));
    expect(boxes[0]).toHaveClass("border", "border-primary-700");
    expect(boxes[1]).toHaveClass("border-rule-strong");
    expect(boxes[2]).toHaveClass("border-[var(--goal)]");
  });

  it("showing all leaves the path", () => {
    render(<ConceptMap concepts={CONCEPTS} />);
    chooseGoal("schnorr");
    const held = node("Groups").getAttribute("transform");
    fireEvent.click(screen.getByRole("button", { name: "Show all" }));
    expect(node("Groups")).not.toHaveAttribute("transform", held);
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
