// Copy patterns/ + recipes/ into mcp-server/content/ so the package folder is self-contained:
// the published npm package and hosts that build only mcp-server/ both read this copy (the
// loader falls back to it when no repo checkout is beside it). The copy is committed;
// `npm run check:bundle` at the repo root fails when it drifts from the sources.
// Runs automatically via the "prepack" script before `npm pack` / `npm publish`.
import { cpSync, rmSync, mkdirSync, existsSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const pkgRoot = resolve(here, ".."); // mcp-server/
const repoRoot = resolve(pkgRoot, ".."); // repo root
const contentDir = join(pkgRoot, "content");
const NAMES = ["patterns", "recipes"];

// Check the sources before deleting anything: packed from the mcp-server folder alone there are
// no sources, and the committed copy is then the content to ship, so keep it.
const missing = NAMES.filter((name) => !existsSync(join(repoRoot, name)));
if (missing.length) {
  if (NAMES.every((name) => existsSync(join(contentDir, name)))) {
    console.log(`bundle-content: ${missing.join(" + ")} not found beside mcp-server; keeping the committed content/`);
    process.exit(0);
  }
  throw new Error(`bundle-content: source not found: ${missing.map((n) => join(repoRoot, n)).join(", ")}`);
}

rmSync(contentDir, { recursive: true, force: true });
mkdirSync(contentDir, { recursive: true });

for (const name of NAMES) {
  cpSync(join(repoRoot, name), join(contentDir, name), {
    recursive: true,
    // skip the generated index.json artifacts; the server builds its index in-memory
    filter: (s) => !s.endsWith("index.json"),
  });
}

console.log("bundle-content: copied patterns + recipes into mcp-server/content");
