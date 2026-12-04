import { describe, it, expect } from "vitest";
import {
  bodyProgress,
  positionAtLine,
  scrollYForPosition,
} from "./scroll-progress";

const rect = (top: number, height: number) => ({ top, height });

describe("bodyProgress", () => {
  it("is 0 while the top of the body is at or below the top of the screen", () => {
    expect(bodyProgress(rect(0, 3000), 1000)).toBe(0);
    expect(bodyProgress(rect(400, 3000), 1000)).toBe(0);
  });

  it("is 1 once the end of the body reaches the bottom of the screen", () => {
    expect(bodyProgress(rect(-2000, 3000), 1000)).toBe(1);
    expect(bodyProgress(rect(-2500, 3000), 1000)).toBe(1);
  });

  it("is the fraction scrolled in between", () => {
    expect(bodyProgress(rect(-1000, 3000), 1000)).toBe(0.5);
  });

  it("is 1 for a body that fits on one screen", () => {
    expect(bodyProgress(rect(0, 800), 1000)).toBe(1);
  });
});

// Three blocks, 100px apart, at the top of the screen.
const blocks = [rect(0, 100), rect(100, 300), rect(400, 100)];

describe("positionAtLine", () => {
  it("is the block the line crosses, and how far down that block it is", () => {
    expect(positionAtLine(blocks, 250)).toEqual({ block: 1, offset: 0.5 });
    expect(positionAtLine(blocks, 450)).toEqual({ block: 2, offset: 0.5 });
  });

  it("is the start of the first block while the line is above all of them", () => {
    expect(
      positionAtLine(
        blocks.map((b) => rect(b.top + 50, b.height)),
        10
      )
    ).toEqual({
      block: 0,
      offset: 0,
    });
  });

  it("is the end of the last block once the line is past all of them", () => {
    expect(positionAtLine(blocks, 900)).toEqual({ block: 2, offset: 1 });
  });

  it("is null when there are no blocks", () => {
    expect(positionAtLine([], 250)).toBeNull();
  });
});

describe("scrollYForPosition", () => {
  it("is the page offset that puts the position on the line", () => {
    // Blocks as above, with the page scrolled 700px: block 1 is at 100 + 700.
    const scrolled = blocks.map((b) => rect(b.top - 700, b.height));
    expect(
      scrollYForPosition({ block: 1, offset: 0.5 }, scrolled, 250, 700)
    ).toBe(100 + 150 - 250 + 0);
  });

  it("round-trips with positionAtLine", () => {
    const scrollY = 40;
    const onScreen = blocks.map((b) => rect(b.top - scrollY, b.height));
    const position = positionAtLine(onScreen, 230)!;
    const y = scrollYForPosition(position, onScreen, 230, scrollY);
    expect(y).toBeCloseTo(scrollY);
  });

  it("is undefined when the position's block no longer exists", () => {
    expect(
      scrollYForPosition({ block: 7, offset: 0 }, blocks, 250, 0)
    ).toBeUndefined();
  });
});
