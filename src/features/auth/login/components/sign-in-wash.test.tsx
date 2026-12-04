import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { SignInWash } from "./sign-in-wash";

describe("SignInWash", () => {
  it("is a decorative gradient that ignores pointer events", () => {
    const { container } = render(<SignInWash />);
    const el = container.firstElementChild as HTMLElement;
    expect(el.getAttribute("aria-hidden")).toBe("true");
    expect(el.className).toContain("pointer-events-none");
    expect(el.className).toContain("from-primary-100/40");
  });
});
