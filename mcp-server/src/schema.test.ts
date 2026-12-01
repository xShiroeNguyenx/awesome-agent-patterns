import { describe, expect, it } from "vitest";
import {
  findDanglingReferences,
  parsePatternFrontmatter,
  parseRecipeFrontmatter,
  variantFromFile,
} from "./schema.js";

const validPattern = {
  id: "table",
  title: "Data Table",
  category: "data-display",
  when_to_use: "Display many structured rows.",
  tags: ["table"],
  composes: [],
  related: ["pagination"],
  states: ["loading"],
  a11y: ["role=table"],
  stack: "react-ts-tailwind",
};

describe("parsePatternFrontmatter", () => {
  it("accepts complete frontmatter", () => {
    const result = parsePatternFrontmatter(validPattern, "table");
    expect(result.ok).toBe(true);
  });

  it("defaults omitted list fields to empty arrays", () => {
    const { tags, composes, related, states, a11y, ...rest } = validPattern;
    const result = parsePatternFrontmatter(rest, "table");
    expect(result).toMatchObject({ ok: true, value: { tags: [], composes: [], related: [], states: [], a11y: [] } });
  });

  it("rejects a missing category instead of defaulting it, naming file and field", () => {
    const { category, ...rest } = validPattern;
    const result = parsePatternFrontmatter(rest, "table");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.problems).toHaveLength(1);
      expect(result.problems[0]).toContain("patterns/table/pattern.md");
      expect(result.problems[0]).toContain('"category"');
    }
  });

  it("rejects an unknown category", () => {
    const result = parsePatternFrontmatter({ ...validPattern, category: "widgets" }, "table");
    expect(result.ok).toBe(false);
  });

  it("rejects an id that differs from the folder name", () => {
    const result = parsePatternFrontmatter(validPattern, "data-table");
    expect(result).toMatchObject({ ok: false });
    if (!result.ok) expect(result.problems[0]).toContain('does not match folder name "data-table"');
  });

  it("rejects a non-kebab id", () => {
    const result = parsePatternFrontmatter({ ...validPattern, id: "Data Table" }, "Data Table");
    expect(result.ok).toBe(false);
  });

  it("reports every invalid field, not just the first", () => {
    const result = parsePatternFrontmatter({ id: "table" }, "table");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problems.length).toBeGreaterThanOrEqual(4);
  });
});

describe("parseRecipeFrontmatter", () => {
  const valid = { task: "product-list-page", title: "Product list", patterns: ["table"], tags: ["list"] };

  it("accepts a valid recipe", () => {
    expect(parseRecipeFrontmatter(valid, "product-list-page.md").ok).toBe(true);
  });

  it("rejects an empty pattern list", () => {
    const result = parseRecipeFrontmatter({ ...valid, patterns: [] }, "product-list-page.md");
    expect(result.ok).toBe(false);
  });

  it("rejects a task that differs from the file name", () => {
    const result = parseRecipeFrontmatter(valid, "catalog.md");
    expect(result.ok).toBe(false);
  });
});

describe("variantFromFile", () => {
  it("maps style file names to their variant and everything else to standard", () => {
    expect(variantFromFile("glass.tsx")).toBe("glass");
    expect(variantFromFile("neumorphism.tsx")).toBe("neumorphism");
    expect(variantFromFile("Table.tsx")).toBe("standard");
    expect(variantFromFile("DatePicker.tsx")).toBe("standard");
  });
});

describe("findDanglingReferences", () => {
  it("returns nothing when every reference resolves", () => {
    const patterns = [
      { id: "table", composes: [], related: ["pagination"] },
      { id: "pagination", composes: [], related: ["table"] },
    ];
    expect(findDanglingReferences(patterns, [{ task: "list", patterns: ["table", "pagination"] }])).toEqual([]);
  });

  it("reports broken composes, related and recipe references with their source", () => {
    const patterns = [{ id: "crud", composes: ["tabel"], related: ["ghost"] }];
    const problems = findDanglingReferences(patterns, [{ task: "admin", patterns: ["crud", "nope"] }]);
    expect(problems).toEqual([
      { source: "crud", field: "composes", missing: "tabel" },
      { source: "crud", field: "related", missing: "ghost" },
      { source: "admin", field: "recipe.patterns", missing: "nope" },
    ]);
  });
});
