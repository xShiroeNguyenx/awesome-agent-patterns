// Integrity check: frontmatter validity, example completeness, no dangling references, and a
// search vocabulary that only points at real patterns. Uses the server's own loader and schema,
// so what passes here is exactly what the server will serve.
import { loadContent } from "../mcp-server/src/loader.js";
import { VARIANTS } from "../mcp-server/src/schema.js";
import { unknownSynonymTargets } from "../mcp-server/src/search.js";

const { patterns, recipes, problems: loadProblems } = loadContent();
const problems = [...loadProblems];

for (const p of patterns) {
  for (const variant of VARIANTS) {
    const files = p.examples.filter((e) => e.variant === variant);
    if (files.length === 0 && variant !== "standard") {
      // A missing standard example is already reported by the loader.
      problems.push(`patterns/${p.id}: missing "${variant}" variant (examples/${variant}.tsx)`);
    }
    if (files.length > 1) {
      problems.push(
        `patterns/${p.id}: ${files.length} files for the "${variant}" variant (${files.map((f) => f.file).join(", ")}); expected one`
      );
    }
  }
  // [[id]] links in the prose must resolve too, or the agent is sent to a pattern that does not exist.
  const ids = new Set(patterns.map((x) => x.id));
  for (const match of p.body.matchAll(/\[\[([^\]]+)\]\]/g)) {
    if (!ids.has(match[1])) problems.push(`patterns/${p.id}/pattern.md: link [[${match[1]}]] -> missing pattern`);
  }
}

const patternIds = new Set(patterns.map((p) => p.id));
for (const r of recipes) {
  for (const match of r.body.matchAll(/\[\[([^\]]+)\]\]/g)) {
    if (!patternIds.has(match[1])) problems.push(`recipes/${r.task}.md: link [[${match[1]}]] -> missing pattern`);
  }
}

for (const { word, id } of unknownSynonymTargets(patternIds)) {
  problems.push(`search synonym "${word}" -> missing pattern "${id}" (mcp-server/src/search.ts)`);
}

console.log(`Checked ${patterns.length} patterns, ${recipes.length} recipes.`);
if (problems.length) {
  console.error(`\n❌ ${problems.length} integrity problem(s):`);
  for (const p of problems) console.error("  - " + p);
  process.exit(1);
}
console.log("✅ frontmatter valid; all variants present; no dangling references");
