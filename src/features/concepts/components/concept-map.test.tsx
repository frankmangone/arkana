// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { initialLayout, type Point } from "@/lib/concepts/layout";
import { MAP_STATE_KEY } from "@/lib/concepts/map-state";
import type { Concept } from "@/lib/concepts/types";
import { ConceptMap as PlacedMap } from "./concept-map";

const reads = vi.hoisted(() => ({
  current: [] as { path: string }[] | undefined,
}));
vi.mock("@/lib/reads/use-reads", () => ({
  useAllReads: () => reads.current,
}));

// What Next says the address holds. On an in-app click it is ahead of
// window.location, which changes only after the page has rendered.
const address = vi.hoisted(() => ({ search: "" }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(address.search),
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

/** The map, placed as the page places it unless told otherwise. */
function ConceptMap({
  concepts,
  start = initialLayout(concepts),
  articles,
}: {
  concepts: Concept[];
  start?: Record<string, Point>;
  articles?: Record<string, string>;
}) {
  return <PlacedMap concepts={concepts} start={start} articles={articles} />;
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
  fireEvent[end === "up" ? "pointerUp" : "pointerCancel"](
    element,
    at(10 + move)
  );
}

describe("ConceptMap", () => {
  beforeEach(() => {
    reads.current = [];
    address.search = "";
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
    chooseGoal("schnorr");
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
    const field = screen.getByRole("combobox", { name: "Search a concept" });
    fireEvent.change(field, { target: { value: "dlp" } });
    fireEvent.submit(field.closest("form")!);
    expect(
      panel().getByRole("heading", { name: "Discrete logarithm" })
    ).toBeInTheDocument();
    expect(
      panel().getByRole("link", { name: "Read about it" })
    ).toHaveAttribute("href", "/en/concepts/dlog");
  });

  it("opens on the concept named in the address", () => {
    address.search = "concept=schnorr";
    render(<ConceptMap concepts={CONCEPTS} />);
    expect(
      panel().getByRole("heading", { name: "Schnorr protocol" })
    ).toBeInTheDocument();
  });

  it("offers a few of the articles that teach the selected concept", () => {
    const taught = [
      concept("groups", "Groups", {
        taughtBy: ["a/one", "a/gone", "a/two", "a/three", "a/four"],
      }),
    ];
    const articles = {
      "a/one": "First",
      "a/two": "Second",
      "a/three": "Third",
      "a/four": "Fourth",
    };
    render(<ConceptMap concepts={taught} articles={articles} />);
    press(node("Groups"));
    expect(panel().getByRole("link", { name: "First" })).toHaveAttribute(
      "href",
      "/en/blog/a/one"
    );
    expect(panel().getByRole("link", { name: "Third" })).toBeInTheDocument();
    expect(panel().queryByRole("link", { name: "Fourth" })).toBeNull();
  });

  it("can turn the contour lines off, and remembers it", () => {
    const first = render(<ConceptMap concepts={CONCEPTS} />);
    const lines = (within: HTMLElement) =>
      within.querySelectorAll("[data-contours]").length;
    const toggle = () => screen.getByRole("button", { name: "Contours" });
    expect(lines(first.container)).toBeGreaterThan(0);
    expect(toggle()).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(toggle());
    expect(lines(first.container)).toBe(0);
    first.unmount();

    const again = render(<ConceptMap concepts={CONCEPTS} />);
    expect(toggle()).toHaveAttribute("aria-pressed", "false");
    expect(lines(again.container)).toBe(0);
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
    expect(panel().getByRole("button", { name: "Pinned" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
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

  const finger = (pointerId: number, x: number) => ({
    clientX: x,
    clientY: 100,
    pointerId,
    pointerType: "touch",
  });
  const drawn = () =>
    screen.getByLabelText("Concept map").querySelector(":scope > g")!;
  const viewed = () => {
    const [x, y, k] = drawn()
      .getAttribute("transform")!
      .match(/-?[\d.]+/g)!
      .map(Number);
    return { x, y, k };
  };

  it("zooms around the fingers on a pinch, without picking anything", () => {
    render(<ConceptMap concepts={CONCEPTS} />);
    const map = screen.getByLabelText("Concept map");
    const before = viewed();
    fireEvent.pointerDown(node("Groups"), finger(1, 100));
    fireEvent.pointerDown(map, finger(2, 200));
    fireEvent.pointerMove(map, finger(1, 50));
    fireEvent.pointerMove(map, finger(2, 250));
    const after = viewed();
    expect(after.k).toBeCloseTo(before.k * 2);
    // What was between the fingers stays between them.
    expect((150 - after.x) / after.k).toBeCloseTo((150 - before.x) / before.k);
    expect((100 - after.y) / after.k).toBeCloseTo((100 - before.y) / before.k);

    fireEvent.pointerUp(map, finger(2, 250));
    fireEvent.pointerMove(map, finger(1, 10));
    fireEvent.pointerUp(map, finger(1, 10));
    expect(viewed()).toEqual(after);
    expect(
      panel().queryByRole("heading", { name: "Groups" })
    ).not.toBeInTheDocument();
  });

  it("keeps panning when a finger that began on a concept changes hands", () => {
    render(<ConceptMap concepts={CONCEPTS} />);
    const start = viewed();
    fireEvent.pointerDown(node("Groups"), finger(1, 100));
    fireEvent.pointerMove(node("Groups"), finger(1, 120));
    // Capture moves from the concept to the map, and the concept says so.
    fireEvent.lostPointerCapture(node("Groups"), finger(1, 120));
    fireEvent.pointerMove(node("Groups"), finger(1, 200));
    expect(viewed().x - start.x).toBeCloseTo(100);
  });

  const holding = (test: () => void) => () => {
    vi.useFakeTimers();
    try {
      test();
    } finally {
      vi.useRealTimers();
    }
  };
  const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
  const at = (title: string) => node(title).getAttribute("transform");

  it(
    "moves a concept by touch after it is held",
    holding(() => {
      render(<ConceptMap concepts={CONCEPTS} />);
      const map = screen.getByLabelText("Concept map");
      const before = { view: viewed(), node: at("Groups") };
      fireEvent.pointerDown(node("Groups"), finger(1, 100));
      // A finger is never quite still.
      fireEvent.pointerMove(node("Groups"), finger(1, 107));
      wait(400);
      fireEvent.pointerMove(map, finger(1, 180));
      expect(at("Groups")).not.toBe(before.node);
      expect(viewed()).toEqual(before.view);
      fireEvent.pointerUp(map, finger(1, 180));
    })
  );

  it(
    "pans on a swipe from a concept, and zooms on a second finger, without lifting it",
    holding(() => {
      render(<ConceptMap concepts={CONCEPTS} />);
      const map = screen.getByLabelText("Concept map");
      const start = viewed();
      const where = at("Groups");
      fireEvent.pointerDown(node("Groups"), finger(1, 100));
      fireEvent.pointerMove(node("Groups"), finger(1, 140));
      wait(400);
      fireEvent.pointerMove(map, finger(1, 200));
      expect(viewed().x - start.x).toBeCloseTo(100);
      expect(at("Groups")).toBe(where);
      fireEvent.pointerUp(map, finger(1, 200));

      fireEvent.pointerDown(node("Groups"), finger(1, 100));
      fireEvent.pointerDown(map, finger(2, 200));
      wait(400);
      fireEvent.pointerMove(map, finger(2, 250));
      expect(at("Groups")).toBe(where);
    })
  );

  const shown = (title: string) =>
    screen.queryByRole("button", { name: new RegExp(`^${title},`) }) !== null;
  const closePanel = () => fireEvent.keyDown(window, { key: "Escape" });

  it("keeps what was explored, also after a reload", () => {
    const { unmount } = render(<ConceptMap concepts={CONCEPTS} />);
    expect(node("Schnorr protocol")).toHaveAttribute("opacity", "0.45");
    press(node("Groups"));
    press(node("Discrete logarithm"));
    press(node("Groups"));
    closePanel();
    expect(node("Schnorr protocol")).toHaveAttribute("opacity", "1");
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

  const search = (title: string) => {
    const field = screen.getByRole("combobox", { name: "Search a concept" });
    fireEvent.change(field, { target: { value: title } });
    fireEvent.submit(field.closest("form")!);
  };
  // A goal is picked from the concept's own panel.
  const chooseGoal = (slug: string) => {
    search(CONCEPTS.find((candidate) => candidate.slug === slug)!.title);
    const shut = screen.queryByRole("button", { name: /^Show panel/ });
    if (shut) fireEvent.click(shut);
    fireEvent.click(panel().getByRole("button", { name: "Make this my goal" }));
    closePanel();
  };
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
    expect(node("Discrete logarithm").querySelectorAll("tspan")).toHaveLength(
      2
    );
  });

  const where = (title: string) => node(title).getAttribute("transform");
  const WIDER = [
    ...CONCEPTS,
    concept("rings", "Rings", { requires: ["groups"] }),
  ];

  it("draws the path over the rest of the map", () => {
    render(<ConceptMap concepts={WIDER} />);
    press(node("Groups"));
    search("Schnorr protocol");
    closePanel();
    press(node("Schnorr protocol"));
    fireEvent.click(panel().getByRole("button", { name: "Make this my goal" }));
    closePanel();
    expect(node("Rings")).toHaveAttribute("opacity", "0.18");
    expect(node("Groups")).toHaveAttribute("opacity", "1");
  });

  // Real motion, stepped frame by frame.
  const inMotion = () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.useFakeTimers();
  };
  const frames = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
  const goTo = (title: string) => {
    press(node(title));
    fireEvent.click(panel().getByRole("button", { name: "Make this my goal" }));
    closePanel();
  };
  const dropIt = () =>
    fireEvent.click(panel().getByRole("button", { name: "Drop this goal" }));

  it("glides the path into its columns, and lets go of it again", () => {
    inMotion();
    render(<ConceptMap concepts={CONCEPTS} />);
    const free = spot("Groups");
    goTo("Schnorr protocol");
    frames(50);
    const under = spot("Groups");
    frames(6000);
    const column = spot("Groups");
    expect(column.y).toBeCloseTo(spot("Schnorr protocol").y, 0);
    // A few frames in, it is on its way and not there yet.
    expect(Math.abs(under.x - free.x)).toBeGreaterThan(1);
    expect(Math.abs(under.x - column.x)).toBeGreaterThan(5);

    dropIt();
    expect(spot("Groups").x).toBeCloseTo(column.x, 0);
    frames(6000);
    expect(Math.abs(spot("Groups").x - column.x)).toBeGreaterThan(5);
    vi.useRealTimers();
  });

  it("eases the view to a new goal instead of jumping", () => {
    inMotion();
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 800,
      bottom: 600,
      width: 800,
      height: 600,
      toJSON: () => ({}),
    });
    const { container } = render(<ConceptMap concepts={CONCEPTS} />);
    const view = () =>
      container
        .querySelector('[aria-label="Concept map"] > g')!
        .getAttribute("transform");
    const before = view();
    goTo("Schnorr protocol");
    frames(50);
    const under = view();
    frames(6000);
    expect(under).not.toBe(before);
    expect(under).not.toBe(view());
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("leaves a route on the map once its goal is dropped", () => {
    render(<ConceptMap concepts={CONCEPTS} />);
    goTo("Schnorr protocol");
    expect(shown("Discrete logarithm")).toBe(true);
    dropIt();
    expect(shown("Discrete logarithm")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Clear explored" }));
    expect(shown("Discrete logarithm")).toBe(false);
  });

  it("marks the concepts of a path as pinned, while it is the goal", () => {
    render(<ConceptMap concepts={CONCEPTS} />);
    goTo("Schnorr protocol");
    for (const title of ["Groups", "Schnorr protocol"]) {
      expect(node(title)).toHaveAccessibleName(/pinned/);
      expect(node(title).querySelector(".lucide-pin")).not.toBeNull();
    }
    dropIt();
    expect(node("Groups")).not.toHaveAccessibleName(/pinned/);
    expect(node("Groups").querySelector(".lucide-pin")).toBeNull();
  });

  it("dims everything behind a path, topic names included", () => {
    const { container } = render(<ConceptMap concepts={WIDER} />);
    press(node("Groups"));
    closePanel();
    const topic = () =>
      [...container.querySelectorAll("g.pointer-events-none")].map((group) =>
        group.getAttribute("opacity")
      );
    expect(topic()).toContain("1");
    goTo("Discrete logarithm");
    expect(node("Rings")).toHaveAttribute("opacity", "0.18");
    expect(node("Schnorr protocol")).toHaveAttribute("opacity", "0.18");
    expect(
      container.querySelector('[data-link="groups>rings"]')!.closest("g")
    ).toHaveAttribute("opacity", "0.12");
    expect(new Set(topic())).toEqual(new Set(["0.35"]));
  });

  it("keeps the path while looking at a concept off it", () => {
    const { container } = render(<ConceptMap concepts={WIDER} />);
    chooseGoal("schnorr");
    const held = where("Groups");
    press(node("Rings"));
    expect(where("Groups")).toBe(held);
    expect(node("Rings")).toHaveAttribute("opacity", "1");
    // Its own link shows, to a concept that is on the path.
    expect(
      container.querySelector('[data-link="groups>rings"]')
    ).toBeInTheDocument();
  });

  it("lets the concepts of a path be dragged, until the layout is reset", () => {
    render(<ConceptMap concepts={CONCEPTS} />);
    chooseGoal("schnorr");
    const pins = () =>
      JSON.parse(window.localStorage.getItem(MAP_STATE_KEY)!).pins;
    const column = where("Groups");
    const apart = () => spot("Schnorr protocol").x - spot("Groups").x;
    const width = apart();
    const others = where("Schnorr protocol");
    press(node("Groups"), 40);
    expect(where("Groups")).not.toBe(column);
    expect(where("Schnorr protocol")).toBe(others);
    // The path places them itself, so there is nothing to pin.
    fireEvent.doubleClick(node("Groups"));
    expect(pins()).toEqual({});
    press(node("Groups"));
    expect(
      panel().queryByRole("button", { name: /^Pin/ })
    ).not.toBeInTheDocument();
    expect(
      panel().queryByRole("button", { name: "Hide" })
    ).not.toBeInTheDocument();
    closePanel();
    fireEvent.click(screen.getByRole("button", { name: "Reset layout" }));
    expect(apart()).toBeCloseTo(width);
    expect(spot("Groups").y).toBeCloseTo(spot("Schnorr protocol").y);
  });

  it("joins a path with one straight stroke per arrow", () => {
    const { container } = render(<ConceptMap concepts={CONCEPTS} />);
    chooseGoal("schnorr");
    const strokes = [...container.querySelectorAll("path[data-link]")];
    expect(strokes).toHaveLength(2);
    for (const stroke of strokes) {
      expect(stroke.getAttribute("d")).toMatch(/^M\S+ \S+L\S+ \S+$/);
    }
  });

  it("on a phone, starts each arrow at the concept it leaves", () => {
    vi.stubGlobal("innerWidth", 390);
    const { container } = render(<ConceptMap concepts={CONCEPTS} />);
    chooseGoal("schnorr");
    expect(spot("Groups").y).toBeLessThan(spot("Discrete logarithm").y);
    const start = container
      .querySelector("path[data-link]")!
      .getAttribute("d")!
      .match(/^M(\S+) (\S+?)L/)!;
    expect(Number(start[2])).toBeCloseTo(spot("Groups").y);
  });

  it("has its controls on the map, with no goal menu", () => {
    render(<ConceptMap concepts={CONCEPTS} />);
    expect(
      screen.queryByRole("combobox", { name: "Choose a goal" })
    ).not.toBeInTheDocument();
    const corner = screen.getByRole("toolbar", { name: "Map controls" });
    for (const name of ["Contours", "Reset layout"]) {
      expect(within(corner).getByRole("button", { name })).toBeInTheDocument();
    }
    expect(
      within(corner).getByRole("combobox", { name: "Search a concept" })
    ).toBeInTheDocument();
  });

  it("marks the goal in its own colour", () => {
    render(<ConceptMap concepts={CONCEPTS} />);
    chooseGoal("schnorr");
    const gold = (title: string) =>
      node(title).querySelector('[stroke="var(--goal)"]') !== null;
    expect(node("Schnorr protocol")).toHaveAccessibleName(
      "Schnorr protocol, needs other concepts first, your goal, pinned"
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
      container.querySelector(`[data-link="${link}"]`)!.getAttribute("stroke");
    const expectColours = () => {
      // Darkened, so that a map with everything learned does not glare.
      expect(colour("groups>dlog")).toContain("color-mix");
      expect(colour("groups>dlog")).toContain("var(--primary-700)");
      expect(colour("dlog>schnorr")).toBe("var(--ink-faint)");
    };
    press(node("Discrete logarithm"));
    // The links of the concept being looked at stay bright.
    expect(colour("groups>dlog")).toBe("var(--primary-700)");
    closePanel();
    expectColours();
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

  it("shows faint destinations, without arrows, until a goal is chosen", () => {
    const { container } = render(<ConceptMap concepts={CONCEPTS} />);
    expect(node("Schnorr protocol")).toHaveAccessibleName(
      "Schnorr protocol, needs other concepts first, somewhere to head to"
    );
    expect(node("Schnorr protocol")).toHaveAttribute("opacity", "0.45");
    expect(container.querySelectorAll("[data-link]")).toHaveLength(0);
    chooseGoal("dlog");
    // They stay once on the way somewhere, as part of the map.
    expect(node("Schnorr protocol")).toHaveAttribute("opacity", "0.18");
  });

  it("keeps destinations from pushing the rest around", () => {
    const where = () => node("Groups").getAttribute("transform");
    const { unmount } = render(<ConceptMap concepts={CONCEPTS} />);
    const among = where();
    unmount();

    window.localStorage.setItem(
      MAP_STATE_KEY,
      JSON.stringify({ pins: {}, goals: [], revealed: [], hidden: ["schnorr"] })
    );
    render(<ConceptMap concepts={CONCEPTS} />);
    expect(shown("Schnorr protocol")).toBe(false);
    expect(where()).toBe(among);
  });

  it("ends the route panel with a way to drop the goal", () => {
    render(<ConceptMap concepts={CONCEPTS} />);
    chooseGoal("dlog");
    chooseGoal("schnorr");
    const buttons = panel().getAllByRole("button");
    const drop = panel().getByRole("button", { name: "Drop this goal" });
    // Below everything, the other goals included.
    expect(buttons.at(-1)).toBe(drop);
    expect(drop).toHaveClass("bg-destructive");
    expect(drop.parentElement).toHaveClass("mt-auto", "pt-8");
    expect(drop.querySelector("svg")).not.toBeNull();
  });

  it("has settled by the time it is framed, and does not drift after", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.useFakeTimers();
    render(<ConceptMap concepts={CONCEPTS} />);
    const where = () => node("Groups").getAttribute("transform");
    const arrived = where();
    act(() => void vi.advanceTimersByTime(5000));
    expect(where()).toBe(arrived);
    vi.useRealTimers();
  });

  it("unpins everything from a corner of the map", () => {
    render(<ConceptMap concepts={CONCEPTS} />);
    const unpin = () => screen.queryByRole("button", { name: "Unpin all" });
    expect(unpin()).not.toBeInTheDocument();
    for (const title of ["Groups", "Schnorr protocol"]) {
      fireEvent.doubleClick(node(title));
    }
    fireEvent.click(unpin()!);
    expect(
      JSON.parse(window.localStorage.getItem(MAP_STATE_KEY)!).pins
    ).toEqual({});
    expect(node("Groups")).not.toHaveAccessibleName(/pinned/);
    expect(unpin()).not.toBeInTheDocument();
  });

  const toggle = (name: string | RegExp) =>
    fireEvent.click(panel().getByRole("button", { name }));
  const showing = (heading: string) =>
    panel().queryByRole("heading", { name: heading }) !== null;

  it("puts the side panel away from its own edge, and brings it back for a concept", () => {
    render(<ConceptMap concepts={CONCEPTS} />);
    expect(showing("What next?")).toBe(true);
    toggle("Hide panel");
    expect(showing("What next?")).toBe(false);
    toggle(/^Show panel/);
    expect(showing("What next?")).toBe(true);
    toggle("Hide panel");
    press(node("Groups"));
    expect(showing("Groups")).toBe(true);
  });

  it("on a phone, waits at the foot of the map until opened", () => {
    vi.stubGlobal("innerWidth", 390);
    render(<ConceptMap concepts={CONCEPTS} />);
    const bar = () => panel().getByRole("button", { name: /panel/ });
    expect(bar()).toHaveTextContent("What next?");
    expect(bar()).toHaveAttribute("aria-expanded", "false");
    expect(showing("What next?")).toBe(false);

    // Looking around the map is not covered over: the bar says what is picked.
    press(node("Groups"));
    expect(showing("Groups")).toBe(false);
    expect(bar()).toHaveTextContent("Groups");

    toggle("Show panel: Groups");
    expect(showing("Groups")).toBe(true);
    expect(bar()).toHaveAttribute("aria-expanded", "true");
  });

  it("on a phone, gets out of the way of a newly chosen path", () => {
    vi.stubGlobal("innerWidth", 390);
    render(<ConceptMap concepts={CONCEPTS} />);
    press(node("Schnorr protocol"));
    toggle(/^Show panel/);
    toggle("Make this my goal");
    expect(
      panel().getByRole("button", { name: /^Show panel/ })
    ).toHaveTextContent("Route to Schnorr protocol");
  });

  it("starts from the places it is given", () => {
    const at = (x: number) =>
      Object.fromEntries(CONCEPTS.map(({ slug }, i) => [slug, { x, y: i }]));
    const where = (x: number) => {
      const { unmount } = render(
        <ConceptMap concepts={CONCEPTS} start={at(x)} />
      );
      const transform = node("Groups").getAttribute("transform")!;
      unmount();
      window.localStorage.clear();
      return Number(transform.match(/translate\((-?[\d.]+)/)![1]);
    };
    expect(where(3000)).toBeGreaterThan(where(-3000));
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
