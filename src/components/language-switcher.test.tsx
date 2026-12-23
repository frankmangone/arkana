import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  usePathname: () => "/en/blog",
  useRouter: () => ({ push: vi.fn() }),
}));

import { LanguageSwitcher } from "./language-switcher";

describe("LanguageSwitcher", () => {
  it("offers English and Spanish, not Portuguese", () => {
    render(<LanguageSwitcher />);
    fireEvent.keyDown(screen.getByRole("button"), { key: "Enter" });
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent)
    ).toEqual(["English", "Español"]);
  });
});
