#!/usr/bin/env node

/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs");
const path = require("path");

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8082";

async function main() {
  console.log(`Fetching concepts from ${API_URL}/api/concepts...`);

  const response = await fetch(`${API_URL}/api/concepts`);

  // A backend that does not serve concepts yet means there are none.
  if (!response.ok && response.status !== 404) {
    console.error(`Failed to fetch concepts: HTTP ${response.status}`);
    console.error(await response.text());
    process.exit(1);
  }

  const body = response.ok ? await response.json() : { data: [] };
  if (!Array.isArray(body.data)) {
    console.error("Expected a data array in the /api/concepts response");
    process.exit(1);
  }

  const destPath = path.join(__dirname, "..", "src", "data", "concepts.json");
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.writeFileSync(destPath, JSON.stringify({ concepts: body.data }, null, 2) + "\n");

  console.log(`Wrote ${path.relative(process.cwd(), destPath)} (${body.data.length} concepts).`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
