#!/usr/bin/env node

// Bundles the interactive embeds (see docs/embeds.md).
//
// Sources live in arkana-content/embeds/, symlinked (or, in CI, copied) to
// src/data/embeds, next to the other content. Every .ts/.js file there is
// one embed, except files inside a `lib/` folder, which are shared code.
// Each embed is written to
// public/embeds/<same path>.js; code shared between embeds (three.js, a
// lib/ module) goes to public/embeds/chunks/ and is downloaded once.
//
//   node scripts/build-embeds.mjs          one-off, minified
//   node scripts/build-embeds.mjs --watch  rebuilds on change (restart it
//                                          to pick up a new embed file)

import { build, context } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceLink = path.join(root, "src", "data", "embeds");
const outDir = path.join(root, "public", "embeds");
const watch = process.argv.includes("--watch");

function findEntries(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return entry.name === "lib" ? [] : findEntries(full);
    }
    const isSource =
      /\.(ts|js)$/.test(entry.name) && !entry.name.endsWith(".d.ts");
    return isSource ? [full] : [];
  });
}

if (!fs.existsSync(sourceLink)) {
  console.log("embeds: no src/data/embeds folder, nothing to build");
  process.exit(0);
}

// esbuild resolves symlinks to their real path, so work with the real path
// throughout or the output paths come out relative to the wrong folder.
const sourceDir = fs.realpathSync(sourceLink);
const entryPoints = findEntries(sourceDir);

// Clear out embeds that were renamed or deleted since the last build.
fs.rmSync(outDir, { recursive: true, force: true });

const options = {
  entryPoints,
  outbase: sourceDir,
  outdir: outDir,
  bundle: true,
  splitting: true,
  format: "esm",
  target: "es2020",
  chunkNames: "chunks/[name]-[hash]",
  minify: !watch,
  sourcemap: watch ? "inline" : false,
  // The sources sit outside this repo (in arkana-content), where there is no
  // node_modules, so point package lookups (three, ...) at ours.
  nodePaths: [path.join(root, "node_modules")],
  logLevel: "info",
};

if (watch) {
  const ctx = await context(options);
  await ctx.watch();
  console.log(`embeds: watching ${entryPoints.length} embed(s)`);
} else {
  await build(options);
  console.log(`embeds: built ${entryPoints.length} embed(s)`);
}
