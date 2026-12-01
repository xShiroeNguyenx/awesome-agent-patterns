// Frontmatter contracts for patterns and recipes. Pure: no filesystem access.
// The loader, the integrity script and the index builder all validate through here,
// so a malformed file fails loudly in one place instead of being silently defaulted.
import { z } from "zod";

export const CATEGORIES = [
  "primitive",
  "feedback",
  "data-display",
  "form",
  "navigation",
  "page",
  "auth",
  "commerce",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const VARIANTS = ["standard", "brutalism", "glass", "neon", "neumorphism"] as const;
export type Variant = (typeof VARIANTS)[number];

const kebab = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "must be kebab-case (lowercase letters, digits, hyphens)");
const nonEmpty = z.string().trim().min(1, "must not be empty");
const stringList = z.array(z.string().trim().min(1)).default([]);

export const patternFrontmatterSchema = z.object({
  id: kebab,
  title: nonEmpty,
  category: z.enum(CATEGORIES),
  when_to_use: nonEmpty,
  tags: stringList,
  composes: z.array(kebab).default([]),
  related: z.array(kebab).default([]),
  states: stringList,
  a11y: stringList,
  stack: nonEmpty,
});
export type PatternMeta = z.infer<typeof patternFrontmatterSchema>;

export const recipeFrontmatterSchema = z.object({
  task: kebab,
  title: nonEmpty,
  patterns: z.array(kebab).min(1, "must list at least one pattern"),
  tags: stringList,
});
export type RecipeMeta = z.infer<typeof recipeFrontmatterSchema>;

export type Parsed<T> = { ok: true; value: T } | { ok: false; problems: string[] };

function formatIssues(source: string, error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const field = issue.path.length ? issue.path.join(".") : "(frontmatter)";
    return `${source}: "${field}" ${issue.message}`;
  });
}

/** Validate pattern frontmatter. `folder` is the directory name the id must equal. */
export function parsePatternFrontmatter(data: unknown, folder: string): Parsed<PatternMeta> {
  const source = `patterns/${folder}/pattern.md`;
  const result = patternFrontmatterSchema.safeParse(data);
  if (!result.success) return { ok: false, problems: formatIssues(source, result.error) };
  if (result.data.id !== folder) {
    return { ok: false, problems: [`${source}: id "${result.data.id}" does not match folder name "${folder}"`] };
  }
  return { ok: true, value: result.data };
}

/** Validate recipe frontmatter. `file` is the file name; the task must equal it minus `.md`. */
export function parseRecipeFrontmatter(data: unknown, file: string): Parsed<RecipeMeta> {
  const source = `recipes/${file}`;
  const result = recipeFrontmatterSchema.safeParse(data);
  if (!result.success) return { ok: false, problems: formatIssues(source, result.error) };
  const expected = file.replace(/\.md$/, "");
  if (result.data.task !== expected) {
    return { ok: false, problems: [`${source}: task "${result.data.task}" does not match file name "${expected}"`] };
  }
  return { ok: true, value: result.data };
}

/** Which style variant an example file holds, from its file name. */
export function variantFromFile(file: string): Variant {
  const base = file.replace(/\.[^.]+$/, "").toLowerCase();
  return (VARIANTS as readonly string[]).includes(base) && base !== "standard" ? (base as Variant) : "standard";
}

export interface ReferenceProblem {
  source: string;
  field: string;
  missing: string;
}

/** Ids referenced by composes / related / recipe patterns that do not resolve to a pattern. */
export function findDanglingReferences(
  patterns: Array<Pick<PatternMeta, "id" | "composes" | "related">>,
  recipes: Array<Pick<RecipeMeta, "task" | "patterns">>
): ReferenceProblem[] {
  const ids = new Set(patterns.map((p) => p.id));
  const problems: ReferenceProblem[] = [];
  for (const p of patterns) {
    for (const ref of p.composes) if (!ids.has(ref)) problems.push({ source: p.id, field: "composes", missing: ref });
    for (const ref of p.related) if (!ids.has(ref)) problems.push({ source: p.id, field: "related", missing: ref });
  }
  for (const r of recipes) {
    for (const ref of r.patterns) {
      if (!ids.has(ref)) problems.push({ source: r.task, field: "recipe.patterns", missing: ref });
    }
  }
  return problems;
}
