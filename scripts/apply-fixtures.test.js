// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { applyFixtures } from "./apply-fixtures";

let root;

function write(rel, content) {
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

const exists = (rel) => fs.existsSync(path.join(root, rel));

describe("applyFixtures", () => {
  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "fixtures-"));
    write("fixtures/data/content/en/a/post.md", "post");
    write("fixtures/data/tags.json", "{}");
    write("fixtures/images/fixtures/square.png", "png");
  });

  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  it("copies the data and images where the build reads them", () => {
    applyFixtures(root);

    expect(exists("src/data/content/en/a/post.md")).toBe(true);
    expect(exists("src/data/tags.json")).toBe(true);
    expect(exists("public/images/fixtures/square.png")).toBe(true);
  });

  it("copies nothing when real content is already there", () => {
    write("real-content/mine.md", "mine");
    fs.mkdirSync(path.join(root, "src/data"), { recursive: true });
    fs.symlinkSync(
      path.join(root, "real-content"),
      path.join(root, "src/data/content")
    );

    expect(() => applyFixtures(root)).toThrow(/src\/data\/content/);
    expect(exists("real-content/en")).toBe(false);
    expect(exists("src/data/tags.json")).toBe(false);
  });

  it("treats a broken link as existing content", () => {
    fs.mkdirSync(path.join(root, "src/data"), { recursive: true });
    fs.symlinkSync("nowhere", path.join(root, "src/data/tags.json"));

    expect(() => applyFixtures(root)).toThrow(/src\/data\/tags.json/);
  });
});
