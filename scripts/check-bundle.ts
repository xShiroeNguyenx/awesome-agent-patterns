// Bundle check: mcp-server/content/ must be an exact copy of patterns/ + recipes/. The copy is
// committed so hosts that build only the mcp-server folder can serve it, which means an edit to
// the sources is not live there until the copy is refreshed. Fails with the files that differ.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const bundleRoot = join(root, "mcp-server", "content");
const NAMES = ["patterns", "recipes"];

// Same skip rule as mcp-server/scripts/bundle-content.mjs: index.json files are generated.
const skipped = (file: string) => file.endsWith("index.json");

function listFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...listFiles(full));
    else if (!skipped(entry)) out.push(full);
  }
  return out;
}

// Line endings are a checkout setting (core.autocrlf), not content.
const read = (file: string) => readFileSync(file, "utf8").replace(/\r\n/g, "\n");

const problems: string[] = [];
for (const name of NAMES) {
  const srcDir = join(root, name);
  const bundleDir = join(bundleRoot, name);
  if (!existsSync(bundleDir)) {
    problems.push(`mcp-server/content/${name}/ is missing`);
    continue;
  }
  const src = new Map(listFiles(srcDir).map((f) => [relative(srcDir, f).replace(/\\/g, "/"), f]));
  const bundle = new Map(listFiles(bundleDir).map((f) => [relative(bundleDir, f).replace(/\\/g, "/"), f]));
  for (const [rel, file] of src) {
    const copy = bundle.get(rel);
    if (!copy) problems.push(`${name}/${rel}: not in mcp-server/content`);
    else if (read(file) !== read(copy)) problems.push(`${name}/${rel}: differs from mcp-server/content`);
  }
  for (const rel of bundle.keys()) {
    if (!src.has(rel)) problems.push(`mcp-server/content/${name}/${rel}: no longer in ${name}/`);
  }
}

if (problems.length) {
  console.error(`check:bundle — ${problems.length} problem(s):`);
  for (const p of problems) console.error(`  - ${p}`);
  console.error("Refresh the copy with: npm run bundle:content -w mcp-server");
  process.exit(1);
}
console.log("check:bundle — mcp-server/content matches patterns/ + recipes/");
