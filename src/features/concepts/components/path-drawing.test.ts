import { describe, expect, it } from "vitest";
import { pathLine } from "./path-drawing";

describe("the arrows of a path", () => {
  it("runs straight between neighbouring columns", () => {
    const line = pathLine({ x: 0, y: 0 }, [], { x: 100, y: 100 }, false);
    expect(line.d).toBe("M0 0L100 100");
    expect(line.head).toEqual({ x: 50, y: 50, angle: 45 });
  });

  it("stays level while it passes a column", () => {
    const across = pathLine(
      { x: 0, y: 0 },
      [{ x: 190, y: 80 }],
      { x: 380, y: 0 },
      false
    );
    expect(across.d).toBe("M0 0L120 80L260 80L380 0");
    const down = pathLine(
      { x: 0, y: 0 },
      [{ x: 80, y: 140 }],
      { x: 0, y: 280 },
      true
    );
    expect(down.d).toBe("M0 0L80 120L80 200L0 280");
  });
});
