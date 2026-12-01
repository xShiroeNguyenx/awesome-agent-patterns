// Generate patterns/index.json and recipes/index.json for the demo gallery. Run via `tsx`.
// Reads through the server's loader so the demo shows exactly what the server serves.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadContent, paths } from "../mcp-server/src/loader.js";

const { patterns, recipes, problems } = loadContent();

if (problems.length) {
  console.error(`❌ ${problems.length} content problem(s) — index not written:`);
  for (const p of problems) console.error("  - " + p);
  process.exit(1);
}

const patternIndex = patterns.map(({ body, examples, ...meta }) => ({
  ...meta,
  examples: examples.map((e) => e.file),
}));
const recipeIndex = recipes.map(({ body, ...meta }) => meta);

writeFileSync(join(paths.PATTERNS_DIR, "index.json"), JSON.stringify(patternIndex, null, 2) + "\n");
writeFileSync(join(paths.RECIPES_DIR, "index.json"), JSON.stringify(recipeIndex, null, 2) + "\n");
console.log(`Wrote patterns/index.json (${patternIndex.length}) and recipes/index.json (${recipeIndex.length}).`);
