import { describe, expect, it } from "vitest";
import type { Pattern, Recipe } from "./loader.js";
import { availableVariants, renderPattern, renderRecipe, renderStyleGuide } from "./render.js";

const table: Pattern = {
  id: "table",
  title: "Data Table",
  category: "data-display",
  when_to_use: "Display many structured rows.",
  tags: ["table"],
  composes: [],
  related: ["pagination"],
  states: ["loading", "empty"],
  a11y: ["role=table"],
  stack: "react-ts-tailwind",
  body: "## When to use\n\nGUIDANCE-BODY",
  examples: [
    { file: "Table.tsx", variant: "standard", code: "export default function Table() { return 'STANDARD-CODE'; }\n" },
    { file: "glass.tsx", variant: "glass", code: "export default function Glass() { return 'GLASS-CODE'; }\n" },
    { file: "neon.tsx", variant: "neon", code: "export default function Neon() { return 'NEON-CODE'; }\n" },
  ],
};

const recipe: Recipe = {
  task: "list-page",
  title: "List page",
  patterns: ["table", "ghost"],
  tags: ["list"],
  body: "## Goal\n\nRECIPE-BODY",
};
const lookup = (id: string) => (id === "table" ? table : undefined);

describe("renderPattern", () => {
  it("returns guidance plus only the standard variant's code by default", () => {
    const out = renderPattern(table);
    expect(out).toContain("GUIDANCE-BODY");
    expect(out).toContain("STANDARD-CODE");
    expect(out).not.toContain("GLASS-CODE");
    expect(out).not.toContain("NEON-CODE");
    expect(out).toContain("```tsx");
  });

  it("returns the requested variant and names the others", () => {
    const out = renderPattern(table, { variant: "glass" });
    expect(out).toContain("GLASS-CODE");
    expect(out).not.toContain("STANDARD-CODE");
    expect(out).toContain("Other variants: standard, neon");
  });

  it("include=docs omits all code; include=code omits the prose", () => {
    const docs = renderPattern(table, { include: "docs" });
    expect(docs).toContain("GUIDANCE-BODY");
    expect(docs).not.toContain("```");

    const code = renderPattern(table, { include: "code" });
    expect(code).toContain("STANDARD-CODE");
    expect(code).not.toContain("GUIDANCE-BODY");
  });

  it("says which variants exist when the requested one is missing", () => {
    const out = renderPattern(table, { variant: "brutalism" });
    expect(out).toContain('No "brutalism" variant');
    expect(out).toContain("standard, glass, neon");
  });

  it("lists variants in canonical order", () => {
    expect(availableVariants(table)).toEqual(["standard", "glass", "neon"]);
  });
});

describe("renderRecipe", () => {
  it("returns only the recipe by default", () => {
    const out = renderRecipe(recipe, lookup);
    expect(out).toContain("RECIPE-BODY");
    expect(out).toContain("table → ghost");
    expect(out).not.toContain("GUIDANCE-BODY");
  });

  it("inline=docs embeds guidance but no code", () => {
    const out = renderRecipe(recipe, lookup, { inline: "docs" });
    expect(out).toContain("GUIDANCE-BODY");
    expect(out).not.toContain("STANDARD-CODE");
  });

  it("inline=full embeds one variant of code and flags a missing pattern", () => {
    const out = renderRecipe(recipe, lookup, { inline: "full", variant: "neon" });
    expect(out).toContain("NEON-CODE");
    expect(out).not.toContain("STANDARD-CODE");
    expect(out).toContain("(missing pattern: ghost)");
  });
});

describe("renderStyleGuide", () => {
  const guide = [
    "# Variant style specs",
    "",
    "intro",
    "",
    "---",
    "",
    "## brutalism (`brutalism.tsx`)",
    "",
    "- BRUTAL-TOKENS",
    "",
    "## glass (`glass.tsx`)",
    "",
    "- GLASS-TOKENS",
    "",
    "---",
    "",
    "> footer",
  ].join("\n");

  it("returns the whole guide when no variant is given", () => {
    expect(renderStyleGuide(guide)).toContain("intro");
    expect(renderStyleGuide(guide)).toContain("GLASS-TOKENS");
  });

  it("returns just one variant's section", () => {
    const section = renderStyleGuide(guide, "brutalism");
    expect(section).toContain("BRUTAL-TOKENS");
    expect(section).not.toContain("GLASS-TOKENS");
    const glass = renderStyleGuide(guide, "glass");
    expect(glass).toContain("GLASS-TOKENS");
    expect(glass).not.toContain("footer");
  });

  it("returns null for a variant the guide does not cover", () => {
    expect(renderStyleGuide(guide, "neon")).toBeNull();
  });

  it("describes the standard variant, which has no token sheet", () => {
    expect(renderStyleGuide(guide, "standard")).toContain("standard");
  });
});
