import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SRC_DIR = path.resolve(process.cwd(), "src");
const CATALOGUE = path.resolve(
  process.cwd(),
  ".claude/skills/components/SKILL.md"
);

function componentFiles(dir: string): string[] {
  return readdirSync(path.join(SRC_DIR, dir), { withFileTypes: true }).flatMap(
    (entry) => {
      const relative = `${dir}/${entry.name}`;
      if (entry.isDirectory()) return componentFiles(relative);
      return /\.tsx$/.test(entry.name) && !/\.test\./.test(entry.name)
        ? [relative]
        : [];
    }
  );
}

/** Backticked `components/...` or `features/...` paths, relative to src/. */
function listedPaths(): string[] {
  const markdown = readFileSync(CATALOGUE, "utf8");
  return [...markdown.matchAll(/`((?:components|features)\/[^`\s]*)`/g)].map(
    (match) => match[1]
  );
}

describe("component catalogue", () => {
  it("lists every shared component, by file or by its folder", () => {
    const listed = listedPaths();
    const missing = componentFiles("components").filter(
      (file) =>
        !listed.some(
          (entry) =>
            entry === file || (entry.endsWith("/") && file.startsWith(entry))
        )
    );

    expect(missing).toEqual([]);
  });

  it("does not list anything that no longer exists", () => {
    const stale = listedPaths().filter(
      (entry) => !existsSync(path.join(SRC_DIR, entry))
    );

    expect(stale).toEqual([]);
  });

  // A folder entry such as `components/ui/` would cover everything and make
  // the first check meaningless.
  it("only uses folder entries for one feature's internals", () => {
    const tooBroad = listedPaths().filter((entry) =>
      /^components\/(ui\/)?$/.test(entry)
    );

    expect(tooBroad).toEqual([]);
  });
});
