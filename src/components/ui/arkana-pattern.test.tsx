import { describe, it, expect, vi, afterEach } from "vitest";
import { render } from "@testing-library/react";
import { ArkanaPattern, type ArkanaElements } from "./arkana-pattern";

// jsdom has no canvas, so record what would be drawn, in grid units of a
// 16px canvas.
function drawWith(flags: Partial<ArkanaElements>) {
  const lines: number[][] = [];
  let from: number[] = [];
  const context = {
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    moveTo: (x: number, y: number) => {
      from = [x, y];
    },
    lineTo: (x: number, y: number) => {
      lines.push([...from, x, y]);
    },
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    context as unknown as CanvasRenderingContext2D
  );

  const elements: ArkanaElements = {
    left: false,
    right: false,
    top: false,
    bottom: false,
    top_left_ray: false,
    top_right_ray: false,
    bottom_left_ray: false,
    bottom_right_ray: false,
    top_left_left_side: false,
    top_top_left_side: false,
    top_top_right_side: false,
    top_right_right_side: false,
    bottom_right_right_side: false,
    bottom_bottom_right_side: false,
    bottom_bottom_left_side: false,
    bottom_left_left_side: false,
    central_diagonal_1: false,
    central_diagonal_2: false,
    ...flags,
  };
  render(<ArkanaPattern elements={elements} canvasSize={16} />);
  return { lines, fill: context.fill };
}

describe("ArkanaPattern", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("draws a line for each flag that is on", () => {
    const { lines } = drawWith({ left: true, top: true });

    expect(lines).toContainEqual([0, 8, 4, 8]);
    expect(lines).toContainEqual([8, 0, 8, 4]);
    expect(lines).not.toContainEqual([16, 8, 12, 8]);
  });

  it("draws a centre diagonal when its flag is on", () => {
    const { lines, fill } = drawWith({ central_diagonal_2: true });

    expect(lines).toContainEqual([10, 6, 6, 10]);
    expect(lines).not.toContainEqual([6, 6, 10, 10]);
    expect(fill).not.toHaveBeenCalled();
  });

  it("fills the centre diamond when both diagonals are off", () => {
    const { lines, fill } = drawWith({});

    expect(fill).toHaveBeenCalled();
    expect(lines).not.toContainEqual([6, 6, 10, 10]);
    expect(lines).not.toContainEqual([10, 6, 6, 10]);
  });
});
