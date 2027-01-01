import { describe, expect, it } from "vitest";
import { pathLine } from "./path-drawing";

describe("the arrows of a path", () => {
  it("runs straight, with its head halfway", () => {
    const line = pathLine({ x: 0, y: 0 }, { x: 100, y: 100 });
    expect(line.d).toBe("M0 0L100 100");
    expect(line.head).toEqual({ x: 50, y: 50, angle: 45 });
  });
});
