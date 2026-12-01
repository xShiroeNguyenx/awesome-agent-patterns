// Checks on the real knowledge base in this repo (not fixtures): it loads cleanly, the search
// vocabulary points at real patterns, and default responses stay within a size budget.
import { describe, expect, it } from "vitest";
import { loadContent, loadStyleGuide, packageVersion } from "./loader.js";
import { buildCatalogIndex, planUi } from "./planner.js";
import { renderPattern, renderRecipe, renderStyleGuide } from "./render.js";
import { VARIANTS } from "./schema.js";
import { search, unknownSynonymTargets } from "./search.js";

const content = loadContent();
const index = buildCatalogIndex(content.patterns, content.recipes);
const byId = new Map(content.patterns.map((p) => [p.id, p]));

// A default get_pattern response (guidance + one variant) must stay well under what
// returning every variant used to cost (up to ~68 KB for a single pattern).
const PATTERN_BUDGET_BYTES = 32 * 1024;

describe("knowledge base content", () => {
  it("loads with no skipped files and no broken references", () => {
    expect(content.problems).toEqual([]);
  });

  it("has patterns and recipes", () => {
    expect(content.patterns.length).toBeGreaterThanOrEqual(16);
    expect(content.recipes.length).toBeGreaterThanOrEqual(6);
  });

  it("ships all five style variants for every pattern", () => {
    const incomplete = content.patterns
      .map((p) => ({ id: p.id, missing: VARIANTS.filter((v) => !p.examples.some((e) => e.variant === v)) }))
      .filter((x) => x.missing.length > 0);
    expect(incomplete).toEqual([]);
  });

  it("has exactly one example file per variant", () => {
    const duplicated = content.patterns
      .filter((p) => VARIANTS.some((v) => p.examples.filter((e) => e.variant === v).length > 1))
      .map((p) => p.id);
    expect(duplicated).toEqual([]);
  });

  it("only maps synonyms to patterns that exist", () => {
    expect(unknownSynonymTargets(content.patterns.map((p) => p.id))).toEqual([]);
  });

  it("keeps the default get_pattern response within the size budget", () => {
    const oversized = content.patterns
      .map((p) => ({ id: p.id, bytes: Buffer.byteLength(renderPattern(p), "utf8") }))
      .filter((x) => x.bytes > PATTERN_BUDGET_BYTES);
    expect(oversized).toEqual([]);
  });

  it("never returns more than one variant's code from get_pattern", () => {
    for (const p of content.patterns) {
      const fences = renderPattern(p).match(/^```tsx$/gm) ?? [];
      expect(fences, p.id).toHaveLength(1);
    }
  });

  it("renders a recipe with inline docs without any code", () => {
    for (const r of content.recipes) {
      const out = renderRecipe(r, (id) => byId.get(id), { inline: "docs" });
      expect(out, r.task).not.toContain("### Reference code");
    }
  });

  it("has a style-guide section for every non-standard variant", () => {
    const guide = loadStyleGuide();
    expect(guide).not.toBeNull();
    for (const v of VARIANTS) expect(renderStyleGuide(guide!, v), v).not.toBeNull();
  });

  it("reads a semver version from package.json", () => {
    expect(packageVersion()).toMatch(/^\d+\.\d+\.\d+/);
  });
});

describe("search over the real content", () => {
  const top = (query: string, options = {}) => search(index, query, options).map((h) => h.id);

  it("finds the flagship recipe and its core patterns", () => {
    expect(top("paginated list of products", { kind: "pattern" }).slice(0, 4)).toEqual(
      expect.arrayContaining(["pagination", "table"])
    );
    expect(top("product list page", { kind: "recipe" })[0]).toBe("product-list-page");
  });

  it.each([
    ["popup", "modal"],
    ["snackbar", "toast"],
    ["spinner", "loading"],
    ["sign in form", "login"],
    ["shopping cart payment", "checkout"],
  ])("maps %j to the %s pattern", (query, expected) => {
    expect(top(query, { kind: "pattern" }).slice(0, 2)).toContain(expected);
  });
});

describe("plan_ui over the real content", () => {
  it("plans the flagship task from its recipe in one call", () => {
    const plan = planUi("Create a product list page", content.patterns, content.recipes, { index });
    expect(plan.source).toBe("recipe");
    expect(plan.recipe?.task).toBe("product-list-page");
    expect(plan.patterns.map((p) => p.id)).toEqual(
      expect.arrayContaining(["table", "filter", "pagination", "loading", "empty-state", "error-state"])
    );
    expect(plan.states_to_handle.length).toBeGreaterThan(0);
    expect(plan.a11y_checklist.length).toBeGreaterThan(0);
  });

  it.each([
    ["checkout flow", "checkout-flow"],
    ["crud admin page", "crud-admin-page"],
    ["admin page to manage users", "user-management"],
    ["settings page", "settings-page"],
    ["multi-step signup wizard", "multi-step-form"],
    ["analytics dashboard with KPI cards and charts", "analytics-dashboard"],
    ["mobile navigation drawer", "mobile-app-shell"],
    ["profile page with avatar", "profile-page"],
  ])("plans %j from the %s recipe", (description, task) => {
    const plan = planUi(description, content.patterns, content.recipes, { index });
    expect(plan.recipe?.task).toBe(task);
  });

  // A request that names one component is about that component, not a page containing it.
  it.each([
    ["login form", ["login", "form"]],
    ["empty state for no results", ["empty-state"]],
    ["confirm before deleting a record", ["confirm-dialog"]],
    ["date range picker", ["date-picker"]],
    ["file upload with progress", ["file-upload"]],
  ])("composes %j around the named component", (description, expected) => {
    const plan = planUi(description, content.patterns, content.recipes, { index });
    expect(plan.source).toBe("composed");
    expect(plan.patterns.map((p) => p.id)).toEqual(expect.arrayContaining(expected));
    expect(plan.patterns.length).toBeLessThanOrEqual(5);
  });

  it("only ever plans patterns that exist", () => {
    for (const description of ["dashboard with charts", "settings", "upload files", "a modal", "users table"]) {
      const plan = planUi(description, content.patterns, content.recipes, { index });
      for (const p of plan.patterns) expect(byId.has(p.id), `${description} -> ${p.id}`).toBe(true);
    }
  });
});
