import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import {
  readReadingPositions,
  saveReadingPosition,
} from "@/lib/reads/reading-positions";
import { ResumeReading } from "./resume-reading";

const VIEWPORT = 1000;
const LINE = 250; // a quarter of the way down the screen
const BLOCKS = 10;
const BLOCK_HEIGHT = 300; // the body is 3000px: 2000px can be scrolled through
const LABEL = "Resume where you left off";

let scrollY = 0;
// Height gained by every block from SHIFT_FROM on, as when images above load.
let shift = 0;
const SHIFT_FROM = 3;
const scrollToSpy = vi.fn();
let reducedMotion = false;

function scrollTo(y: number) {
  scrollY = y;
  act(() => {
    window.dispatchEvent(new Event("scroll"));
  });
}

// A scroll ends: browsers say so with an event, or else a timer stands in.
function finishScroll() {
  act(() => {
    window.dispatchEvent(new Event("scrollend"));
    vi.advanceTimersByTime(1100);
  });
}

function renderPage(path = "blog/a") {
  return render(
    <>
      <div data-post-body>
        <aside style={{ position: "absolute" }} data-rail />
        {Array.from({ length: BLOCKS }, (_, i) => (
          <p key={i} data-block={i} />
        ))}
      </div>
      <ResumeReading path={path} label={LABEL} />
    </>
  );
}

function rectOf(element: HTMLElement) {
  if ("postBody" in element.dataset) {
    return { top: -scrollY, height: BLOCKS * BLOCK_HEIGHT + shift };
  }
  const index = Number(element.dataset.block);
  const top =
    index * BLOCK_HEIGHT + (index >= SHIFT_FROM ? shift : 0) - scrollY;
  return { top, height: BLOCK_HEIGHT };
}

describe("ResumeReading", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    scrollY = 0;
    shift = 0;
    reducedMotion = false;
    scrollToSpy.mockReset();
    window.location.hash = "";
    Object.defineProperty(window, "innerHeight", {
      value: VIEWPORT,
      configurable: true,
    });
    Object.defineProperty(window, "scrollY", {
      get: () => scrollY,
      configurable: true,
    });
    window.scrollTo = scrollToSpy as unknown as typeof window.scrollTo;
    window.matchMedia = ((query: string) => ({
      matches: reducedMotion && query.includes("reduce"),
    })) as unknown as typeof window.matchMedia;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        return rectOf(this) as DOMRect;
      }
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe("remembering the position", () => {
    it("saves the block the reader is at once they stop scrolling", () => {
      renderPage();
      scrollTo(1000); // line at 1250: block 4 (1200-1500), a sixth of the way down
      expect(readReadingPositions()).toEqual({});
      act(() => {
        vi.advanceTimersByTime(600);
      });
      const saved = readReadingPositions()["blog/a"];
      expect(saved.block).toBe(4);
      expect(saved.offset).toBeCloseTo(1 / 6);
    });

    it("counts only the text's own blocks, not ones laid out beside it", () => {
      renderPage();
      scrollTo(300); // line at 550: block 1, though the absolute rail comes first
      act(() => {
        vi.advanceTimersByTime(600);
      });
      expect(readReadingPositions()["blog/a"].block).toBe(1);
    });

    it("saves at once when the page is being left", () => {
      renderPage();
      scrollTo(1000);
      act(() => {
        window.dispatchEvent(new Event("pagehide"));
      });
      expect(readReadingPositions()["blog/a"].block).toBe(4);
    });

    it("saves at once when the tab is hidden", () => {
      renderPage();
      scrollTo(1000);
      Object.defineProperty(document, "visibilityState", {
        value: "hidden",
        configurable: true,
      });
      act(() => {
        document.dispatchEvent(new Event("visibilitychange"));
      });
      Object.defineProperty(document, "visibilityState", {
        value: "visible",
        configurable: true,
      });
      expect(readReadingPositions()["blog/a"].block).toBe(4);
    });

    it("saves when the reader navigates away within the site", () => {
      const { unmount } = renderPage();
      scrollTo(1000);
      // The page is already gone when the effect is cleaned up.
      vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
        top: 0,
        height: 0,
      } as DOMRect);
      unmount();
      expect(readReadingPositions()["blog/a"].block).toBe(4);
    });

    it("saves nothing for a reader who never scrolled", () => {
      const { unmount } = renderPage();
      act(() => {
        vi.advanceTimersByTime(5000);
      });
      unmount();
      expect(readReadingPositions()).toEqual({});
    });

    it("does not save a spot too near the top to be worth resuming", () => {
      renderPage();
      scrollTo(60); // 3% through
      act(() => {
        vi.advanceTimersByTime(600);
      });
      expect(readReadingPositions()).toEqual({});
    });

    it("forgets the position once the reader reaches the end, and stops saving", () => {
      saveReadingPosition("blog/a", { block: 2, offset: 0 });
      renderPage();
      scrollTo(2000);
      act(() => {
        vi.advanceTimersByTime(600);
      });
      expect(readReadingPositions()).toEqual({});

      scrollTo(1000);
      act(() => {
        vi.advanceTimersByTime(600);
      });
      expect(readReadingPositions()).toEqual({});
    });
  });

  describe("the resume button", () => {
    // Block 6 starts 1800px down, so it sits on the line at scrollY 1550.
    const SAVED = { block: 6, offset: 0 };
    const TARGET_Y = 1550;

    beforeEach(() => {
      saveReadingPosition("blog/a", SAVED);
    });

    it("offers to resume a post left partway", () => {
      renderPage();
      expect(screen.getByRole("button", { name: LABEL })).toBeTruthy();
    });

    it("offers nothing for a post with no saved position", () => {
      renderPage("blog/other");
      expect(screen.queryByRole("button")).toBeNull();
    });

    it("offers nothing when the post no longer has the saved block", () => {
      saveReadingPosition("blog/a", { block: 99, offset: 0 });
      renderPage();
      expect(screen.queryByRole("button")).toBeNull();
    });

    it("scrolls to the saved position when clicked, then goes away", () => {
      renderPage();
      fireEvent.click(screen.getByRole("button"));
      expect(scrollToSpy).toHaveBeenCalledWith({
        top: TARGET_Y,
        behavior: "smooth",
      });
      expect(screen.queryByRole("button")).toBeNull();
    });

    it("jumps instead of gliding for readers who prefer reduced motion", () => {
      reducedMotion = true;
      renderPage();
      fireEvent.click(screen.getByRole("button"));
      expect(scrollToSpy).toHaveBeenCalledWith({
        top: TARGET_Y,
        behavior: "auto",
      });
    });

    it("corrects course if images loading on the way moved the spot", () => {
      renderPage();
      fireEvent.click(screen.getByRole("button"));
      scrollY = TARGET_Y; // the glide ends here...
      shift = 200; // ...but images above the spot loaded meanwhile
      finishScroll();
      expect(scrollToSpy).toHaveBeenLastCalledWith({
        top: TARGET_Y + 200,
        behavior: "auto",
      });
      expect(scrollToSpy).toHaveBeenCalledTimes(2);
    });

    it("leaves the reader where they landed when the spot did not move", () => {
      renderPage();
      fireEvent.click(screen.getByRole("button"));
      scrollY = TARGET_Y;
      finishScroll();
      expect(scrollToSpy).toHaveBeenCalledTimes(1);
    });

    it("does not pull the reader back if they took over the scrolling", () => {
      renderPage();
      fireEvent.click(screen.getByRole("button"));
      scrollY = 400;
      shift = 200;
      act(() => {
        window.dispatchEvent(new Event("wheel"));
      });
      finishScroll();
      expect(scrollToSpy).toHaveBeenCalledTimes(1);
    });

    it("does not correct course on another page, once the reader has left", () => {
      const { unmount } = renderPage();
      fireEvent.click(screen.getByRole("button"));
      unmount();
      shift = 200;
      finishScroll();
      expect(scrollToSpy).toHaveBeenCalledTimes(1);
    });

    it("is not offered when the link points at a section of the page", () => {
      window.location.hash = "#section";
      renderPage();
      expect(screen.queryByRole("button")).toBeNull();
    });

    it("is not offered when the reader is already at the saved position", () => {
      scrollY = 1500;
      renderPage();
      expect(screen.queryByRole("button")).toBeNull();
    });

    it("goes away as soon as the reader scrolls on their own", () => {
      renderPage();
      scrollTo(100);
      expect(screen.queryByRole("button")).toBeNull();
    });

    it("fades away if ignored", () => {
      renderPage();
      act(() => {
        vi.advanceTimersByTime(8000);
      });
      expect(screen.queryByRole("button")).toBeNull();
    });

    it("keeps the saved position when ignored, for the next visit", () => {
      renderPage();
      act(() => {
        vi.advanceTimersByTime(8000);
      });
      expect(readReadingPositions()).toEqual({ "blog/a": SAVED });
    });
  });
});
