import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buttonVariants } from "./button";

const SRC_DIR = path.resolve(process.cwd(), "src");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return entry.name === "data" ? [] : sourceFiles(fullPath);
    }
    return /\.tsx?$/.test(entry.name) && !/\.test\./.test(entry.name)
      ? [fullPath]
      : [];
  });
}

describe("buttonVariants", () => {
  it("is the solid primary button unless told otherwise", () => {
    const classes = buttonVariants().split(" ");

    expect(classes).toContain("bg-primary-600");
    expect(classes).toContain("hover:bg-primary-650");
    expect(classes).toContain("text-white");
    expect(buttonVariants()).not.toContain("grad-brand");
  });

  it("offers the call-to-action size the homepage uses", () => {
    const classes = buttonVariants({ size: "xl" }).split(" ");

    expect(classes).toContain("h-12");
    expect(classes).toContain("px-6");
  });

  // `bg-none` only ever existed to paint over the old gradient default with a
  // hand-picked colour, which is how the buttons drifted apart.
  it("is never repainted by hand", () => {
    const offenders = sourceFiles(SRC_DIR)
      .filter((file) => /\bbg-none\b/.test(readFileSync(file, "utf8")))
      .map((file) => path.relative(SRC_DIR, file));

    expect(offenders).toEqual([]);
  });
});
