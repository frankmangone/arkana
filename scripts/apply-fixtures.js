#!/usr/bin/env node

/* eslint-disable @typescript-eslint/no-require-imports */
// Copies the dummy content in fixtures/ to where the build reads the real
// content, so CI can build the site without the backend or the VPS.
//
// It refuses to run over existing content: on a dev machine src/data links
// into arkana-content, and the build rewrites the article files there.
const fs = require("fs");
const path = require("path");

const TARGETS = [
  ["fixtures/data", "src/data"],
  ["fixtures/images", "public/images"],
];

// lstat, so that a broken link counts too.
function isTaken(file) {
  return fs.lstatSync(file, { throwIfNoEntry: false }) !== undefined;
}

function applyFixtures(root) {
  const copies = TARGETS.flatMap(([from, to]) =>
    fs.readdirSync(path.join(root, from)).map((name) => ({
      from: path.join(root, from, name),
      to: path.join(root, to, name),
    }))
  );

  const taken = copies.filter(({ to }) => isTaken(to));
  if (taken.length > 0) {
    const list = taken.map(({ to }) => path.relative(root, to)).join(", ");
    throw new Error(`Not overwriting existing content: ${list}`);
  }

  for (const { from, to } of copies) {
    fs.cpSync(from, to, { recursive: true });
  }
}

module.exports = { applyFixtures };

if (require.main === module) {
  try {
    applyFixtures(path.join(__dirname, ".."));
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
