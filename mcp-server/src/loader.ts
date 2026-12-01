// Filesystem loading of patterns, recipes and the style guide. All parsing and validation
// rules live in schema.ts; this file only reads files and reports what it could not load.
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import matter from "gray-matter";
import {
  findDanglingReferences,
  parsePatternFrontmatter,
  parseRecipeFrontmatter,
  variantFromFile,
  type PatternMeta,
  type RecipeMeta,
  type Variant,
} from "./schema.js";

const here = dirname(fileURLToPath(import.meta.url));

function firstExisting(candidates: string[]): string {
  for (const c of candidates) {
    if (existsSync(c)) return c;
  }
  return candidates[candidates.length - 1];
}

// Resolve content from (1) an explicit env override, (2) the repo checkout (dev /
// running from source), or (3) content bundled into the published npm package
// (mcp-server/content, created by scripts/bundle-content.mjs at pack time).
const PATTERNS_DIR =
  process.env.AAP_PATTERNS_DIR ??
  firstExisting([
    resolve(here, "..", "..", "patterns"), // dev:       <root>/patterns
    resolve(here, "..", "content", "patterns"), // published: mcp-server/content/patterns
  ]);
const RECIPES_DIR =
  process.env.AAP_RECIPES_DIR ??
  firstExisting([resolve(here, "..", "..", "recipes"), resolve(here, "..", "content", "recipes")]);

export const paths = { PATTERNS_DIR, RECIPES_DIR };

/** Package version, read from package.json so it can never drift from the published one. */
export function packageVersion(): string {
  const require = createRequire(import.meta.url);
  const pkg = require("../package.json") as { version?: unknown };
  if (typeof pkg.version !== "string") throw new Error("mcp-server/package.json has no version");
  return pkg.version;
}

export interface PatternExample {
  file: string;
  variant: Variant;
  code: string;
}

export interface Pattern extends PatternMeta {
  body: string;
  examples: PatternExample[];
}

export interface Recipe extends RecipeMeta {
  body: string;
}

export interface Content {
  patterns: Pattern[];
  recipes: Recipe[];
  /** Human-readable reasons a file was skipped or a reference is broken. Empty when healthy. */
  problems: string[];
}

function readExamples(patternDir: string): PatternExample[] {
  const examplesDir = join(patternDir, "examples");
  if (!existsSync(examplesDir)) return [];
  return readdirSync(examplesDir)
    .filter((f) => /\.(tsx?|jsx?)$/.test(f))
    .sort()
    .map((file) => ({
      file,
      variant: variantFromFile(file),
      code: readFileSync(join(examplesDir, file), "utf8"),
    }));
}

/** Read and validate everything under the given directories. Invalid files are skipped and reported. */
export function readContent(patternsDir: string, recipesDir: string): Content {
  const problems: string[] = [];
  const patterns: Pattern[] = [];
  const recipes: Recipe[] = [];

  if (!existsSync(patternsDir)) {
    problems.push(`patterns directory not found: ${patternsDir}`);
  } else {
    for (const folder of readdirSync(patternsDir).sort()) {
      const patternDir = join(patternsDir, folder);
      if (!statSync(patternDir).isDirectory()) continue;
      const mdPath = join(patternDir, "pattern.md");
      if (!existsSync(mdPath)) {
        problems.push(`patterns/${folder}: missing pattern.md`);
        continue;
      }
      const parsed = matter(readFileSync(mdPath, "utf8"));
      const meta = parsePatternFrontmatter(parsed.data, folder);
      if (!meta.ok) {
        problems.push(...meta.problems);
        continue;
      }
      const examples = readExamples(patternDir);
      if (!examples.some((e) => e.variant === "standard")) {
        problems.push(`patterns/${folder}: no standard example component in examples/`);
      }
      patterns.push({ ...meta.value, body: parsed.content.trim(), examples });
    }
  }

  if (!existsSync(recipesDir)) {
    problems.push(`recipes directory not found: ${recipesDir}`);
  } else {
    for (const file of readdirSync(recipesDir).sort()) {
      if (!file.endsWith(".md")) continue;
      const parsed = matter(readFileSync(join(recipesDir, file), "utf8"));
      const meta = parseRecipeFrontmatter(parsed.data, file);
      if (!meta.ok) {
        problems.push(...meta.problems);
        continue;
      }
      recipes.push({ ...meta.value, body: parsed.content.trim() });
    }
  }

  for (const ref of findDanglingReferences(patterns, recipes)) {
    problems.push(`"${ref.source}".${ref.field} -> missing pattern "${ref.missing}"`);
  }

  return { patterns, recipes, problems };
}

let cache: Content | null = null;

/** The server's content, loaded once per process. */
export function loadContent(): Content {
  cache ??= readContent(PATTERNS_DIR, RECIPES_DIR);
  return cache;
}

export function loadPatterns(): Pattern[] {
  return loadContent().patterns;
}

export function loadRecipes(): Recipe[] {
  return loadContent().recipes;
}

export function getPattern(id: string): Pattern | undefined {
  return loadPatterns().find((p) => p.id === id);
}

export function getRecipe(task: string): Recipe | undefined {
  return loadRecipes().find((r) => r.task === task);
}

let styleGuideCache: string | null | undefined;

/** Raw text of patterns/STYLES.md, or null when the file is absent. */
export function loadStyleGuide(): string | null {
  if (styleGuideCache === undefined) {
    const file = join(PATTERNS_DIR, "STYLES.md");
    styleGuideCache = existsSync(file) ? readFileSync(file, "utf8") : null;
  }
  return styleGuideCache;
}
