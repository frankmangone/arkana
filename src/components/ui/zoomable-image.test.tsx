import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { ZoomableImage } from "./zoomable-image";

function caption(title: string): HTMLElement {
  const { container } = render(
    <ZoomableImage src="/images/a.webp" alt="a" title={title} />
  );
  return container.querySelector("figcaption") as HTMLElement;
}

describe("ZoomableImage captions", () => {
  it("typesets the LaTeX between dollar signs", () => {
    const element = caption("The curve $y^2 = x^3 + 7$ over the reals");

    expect(element.querySelector(".katex")).not.toBeNull();
    expect(element.textContent).toContain("The curve ");
    expect(element.textContent).toContain(" over the reals");
    expect(element.textContent).not.toContain("$");
  });

  it("leaves everything else as written", () => {
    expect(caption("*panic*").textContent).toBe("*panic*");
    expect(caption("#Exhausted").textContent).toBe("#Exhausted");
    expect(caption("1. A list? [zoom]").textContent).toBe("1. A list?");
    expect(caption("It costs $5").textContent).toBe("It costs $5");
    expect(caption("From $5 to $10").textContent).toBe("From $5 to $10");
  });
});
