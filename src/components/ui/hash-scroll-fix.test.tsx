import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { HashScrollFix } from "./hash-scroll-fix";

let sectionTop = 0;
const scrollIntoView = vi.fn();

function setup() {
  render(
    <>
      <HashScrollFix />
      <a href="#rank">Rank</a>
      <a href="https://example.com/#rank">Elsewhere</a>
      <h2 id="rank" style={{ scrollMarginTop: "88px" }}>
        Section
      </h2>
    </>
  );
  const section = document.getElementById("rank")!;
  section.scrollIntoView = scrollIntoView;
  section.getBoundingClientRect = () => ({ top: sectionTop }) as DOMRect;
}

const endScroll = () => window.dispatchEvent(new Event("scrollend"));

describe("HashScrollFix on links within the page", () => {
  beforeEach(() => {
    scrollIntoView.mockClear();
    // jsdom has no scrollend; browsers that do expose the handler property
    Object.defineProperty(window, "onscrollend", {
      value: null,
      configurable: true,
    });
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
      }
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    delete (window as { onscrollend?: unknown }).onscrollend;
  });

  it("corrects a jump that ended away from its section", () => {
    setup();
    sectionTop = -2100;
    fireEvent.click(screen.getByText("Rank"));
    expect(scrollIntoView).not.toHaveBeenCalled();
    endScroll();
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "instant" });
  });

  it("leaves a jump alone when it landed on its section", () => {
    setup();
    sectionTop = 88;
    fireEvent.click(screen.getByText("Rank"));
    endScroll();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("doesn't fight a reader who starts scrolling", () => {
    setup();
    sectionTop = -2100;
    fireEvent.click(screen.getByText("Rank"));
    fireEvent.wheel(window);
    endScroll();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("ignores links to other pages", () => {
    setup();
    sectionTop = -2100;
    fireEvent.click(screen.getByText("Elsewhere"));
    endScroll();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
