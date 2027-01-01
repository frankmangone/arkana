// @vitest-environment node
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";

import { conceptsTaughtBy, getConcepts } from "./data";

const dir = mkdtempSync(path.join(tmpdir(), "concepts-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

function raw(slug: string, extra: Record<string, unknown> = {}) {
  return {
    slug,
    area: "cryptography",
    requires: [],
    kindOf: null,
    taughtBy: ["zk/sigma"],
    translations: {
      en: { title: slug.toUpperCase(), summary: "s", aliases: [], body: "b" },
    },
    ...extra,
  };
}

function fileWith(concepts: unknown[]): string {
  const file = path.join(dir, `${Math.random()}.json`);
  writeFileSync(file, JSON.stringify({ concepts }));
  return file;
}

describe("getConcepts", () => {
  it("returns [] when the file is missing", () => {
    expect(getConcepts(path.join(dir, "nope.json"))).toEqual([]);
  });

  it("flattens the en translation", () => {
    expect(getConcepts(fileWith([raw("a")]))).toEqual([
      {
        slug: "a",
        area: "cryptography",
        requires: [],
        kindOf: null,
        taughtBy: ["zk/sigma"],
        title: "A",
        summary: "s",
        aliases: [],
        body: "b",
      },
    ]);
  });

  it("drops links to slugs that are not in the set", () => {
    const untranslated = raw("es-only", { translations: {} });
    const [a] = getConcepts(
      fileWith([
        raw("a", { requires: ["gone", "es-only", "b"], kindOf: "gone" }),
        raw("b"),
        untranslated,
      ])
    );

    expect(a.requires).toEqual(["b"]);
    expect(a.kindOf).toBeNull();
  });
});

describe("conceptsTaughtBy", () => {
  it("returns every concept naming the path", () => {
    const file = fileWith([
      raw("a"),
      raw("b", { taughtBy: ["zk/other"] }),
      raw("c", { taughtBy: ["zk/other", "zk/sigma"] }),
    ]);

    expect(conceptsTaughtBy("zk/sigma", file)).toEqual([
      { slug: "a", title: "A" },
      { slug: "c", title: "C" },
    ]);
  });
});
