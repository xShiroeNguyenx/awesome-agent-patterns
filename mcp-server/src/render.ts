// Markdown rendering of patterns, recipes and the style guide for tool responses. Pure.
import { VARIANTS, type Variant } from "./schema.js";
import type { Pattern, Recipe } from "./loader.js";

export type Include = "docs" | "code" | "both";
export type Inline = "none" | "docs" | "full";

function langForFile(file: string): string {
  if (file.endsWith(".tsx") || file.endsWith(".ts")) return "tsx";
  if (file.endsWith(".jsx") || file.endsWith(".js")) return "jsx";
  return "";
}

export function availableVariants(p: Pattern): Variant[] {
  const present = new Set(p.examples.map((e) => e.variant));
  return VARIANTS.filter((v) => present.has(v));
}

export interface RenderPatternOptions {
  variant?: Variant;
  include?: Include;
}

/**
 * One pattern as markdown. Returns the code of exactly one variant (never all of them):
 * shipping every variant in one response multiplies the size for no benefit to the reader.
 */
export function renderPattern(p: Pattern, options: RenderPatternOptions = {}): string {
  const variant = options.variant ?? "standard";
  const include = options.include ?? "both";
  const variants = availableVariants(p);
  const lines: string[] = [];

  lines.push(`# ${p.title}  \`(id: ${p.id})\``);
  lines.push("");
  lines.push(`- **Category:** ${p.category}`);
  lines.push(`- **When to use:** ${p.when_to_use}`);
  if (p.composes.length) lines.push(`- **Composes:** ${p.composes.join(", ")}`);
  if (p.related.length) lines.push(`- **Related:** ${p.related.join(", ")}`);
  if (p.states.length) lines.push(`- **States:** ${p.states.join(", ")}`);
  if (p.a11y.length) lines.push(`- **A11y:** ${p.a11y.join(", ")}`);
  lines.push(`- **Stack:** ${p.stack}`);
  lines.push(`- **Variants available:** ${variants.join(", ") || "(none)"}`);

  if (include !== "code") {
    lines.push("");
    lines.push(p.body);
  }

  if (include !== "docs") {
    const example = p.examples.find((e) => e.variant === variant);
    lines.push("");
    if (example) {
      lines.push(`### Reference code — \`${example.file}\` (variant: ${variant})`);
      lines.push("```" + langForFile(example.file));
      lines.push(example.code.trimEnd());
      lines.push("```");
    } else {
      lines.push(`> No "${variant}" variant for this pattern. Available: ${variants.join(", ") || "(none)"}.`);
    }
    const others = variants.filter((v) => v !== variant);
    if (others.length) {
      lines.push("");
      lines.push(`> Other variants: ${others.join(", ")} — call get_pattern again with \`variant\` to get one.`);
    }
  }

  return lines.join("\n");
}

export interface RenderRecipeOptions {
  inline?: Inline;
  variant?: Variant;
}

export function renderRecipe(
  r: Recipe,
  lookup: (id: string) => Pattern | undefined,
  options: RenderRecipeOptions = {}
): string {
  const inline = options.inline ?? "none";
  const lines: string[] = [];
  lines.push(`# Recipe: ${r.title}  \`(task: ${r.task})\``);
  lines.push("");
  lines.push(`**Patterns (in order):** ${r.patterns.join(" → ")}`);
  lines.push("");
  lines.push(r.body);

  if (inline === "none") {
    lines.push("");
    lines.push(`> Call get_pattern for each id above, or re-run with inline="docs" (guidance only) or inline="full" (guidance + code).`);
    return lines.join("\n");
  }

  for (const id of r.patterns) {
    const p = lookup(id);
    lines.push("\n---\n");
    lines.push(
      p
        ? renderPattern(p, { variant: options.variant, include: inline === "docs" ? "docs" : "both" })
        : `> (missing pattern: ${id})`
    );
  }
  if (inline === "docs") {
    lines.push("\n---\n");
    lines.push(`> Guidance only. Call get_pattern { "id": "<id>" } for the reference code of a pattern.`);
  }
  return lines.join("\n");
}

/**
 * The style guide, or just one variant's section of it. Returns null when the guide has no
 * section for the requested variant, so the caller can report that instead of sending nothing.
 */
export function renderStyleGuide(guide: string, variant?: Variant): string | null {
  if (!variant) return guide.trim();
  if (variant === "standard") {
    return [
      "# Style: standard",
      "",
      "The default look of every pattern's main example file: clean, professional slate/sky,",
      "white surfaces, `rounded-lg`, `border-slate-200`, `focus-visible:ring-2 ring-sky-500`.",
      "It has no token sheet of its own — the standard example of each pattern is the reference.",
    ].join("\n");
  }
  // Sections are "## <variant> (`file`)" and run until the next "## " heading or horizontal rule.
  const lines = guide.split(/\r?\n/);
  const start = lines.findIndex((l) => l.toLowerCase().startsWith(`## ${variant}`));
  if (start < 0) return null;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (lines[i].startsWith("## ") || lines[i].trim() === "---") {
      end = i;
      break;
    }
  }
  return lines.slice(start, end).join("\n").trim();
}
