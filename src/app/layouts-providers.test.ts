import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Every layout renders a Navbar, whose sign-in button needs SignInProvider.
// A layout that mounts AuthProvider but not SignInProvider crashes its pages.
const LAYOUTS = ["(root)/layout.tsx", "(localized)/[lang]/layout.tsx"];

describe("root layouts", () => {
  it.each(LAYOUTS)("%s provides sign-in alongside auth", (layout) => {
    const source = readFileSync(join(__dirname, layout), "utf8");
    expect(source).toContain("<AuthProvider>");
    expect(source).toContain("<SignInProvider>");
  });
});
