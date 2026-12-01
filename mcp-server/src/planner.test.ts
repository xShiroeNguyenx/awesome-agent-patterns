import { describe, expect, it } from "vitest";
import { planUi } from "./planner.js";

function pattern(
  id: string,
  category: string,
  extra: Partial<{ tags: string[]; composes: string[]; states: string[]; a11y: string[]; title: string }> = {}
) {
  return {
    id,
    title: extra.title ?? id,
    category: category as never,
    when_to_use: `Use ${id}.`,
    tags: extra.tags ?? [id],
    composes: extra.composes ?? [],
    states: extra.states ?? [],
    a11y: extra.a11y ?? [],
  };
}

const patterns = [
  pattern("table", "data-display", { states: ["loading", "empty", "error", "populated"], a11y: ["role=table"] }),
  pattern("filter", "data-display", { a11y: ["labels"] }),
  pattern("pagination", "data-display", { a11y: ["aria-current"] }),
  pattern("loading", "feedback", { tags: ["loading", "skeleton"] }),
  pattern("empty-state", "feedback"),
  pattern("error-state", "feedback"),
  pattern("modal", "feedback", { a11y: ["focus-trap"] }),
  pattern("toast", "feedback"),
  pattern("crud", "page", { composes: ["table", "modal", "toast"], tags: ["crud", "admin"], states: ["loading"] }),
  pattern("header", "navigation"),
];

const recipes = [
  {
    task: "product-list-page",
    title: "Product list / catalog page",
    patterns: ["table", "filter", "pagination", "loading", "empty-state", "error-state"],
    tags: ["list", "catalog", "ecommerce", "products"],
  },
  {
    task: "app-shell",
    title: "Application shell",
    patterns: ["header"],
    tags: ["layout", "shell"],
  },
];

describe("planUi", () => {
  it("uses the curated recipe when its name covers the request, keeping the recipe's order", () => {
    const plan = planUi("Create a product list page", patterns, recipes);
    expect(plan.source).toBe("recipe");
    expect(plan.recipe).toEqual({ task: "product-list-page", title: "Product list / catalog page" });
    expect(plan.patterns.map((p) => p.id)).toEqual([
      "table",
      "filter",
      "pagination",
      "loading",
      "empty-state",
      "error-state",
    ]);
    expect(plan.next_steps[0]).toContain('"task": "product-list-page"');
  });

  it("collects the states and a11y concerns of every chosen pattern, without duplicates", () => {
    const plan = planUi("product catalog", patterns, recipes);
    expect(plan.states_to_handle).toEqual(["loading", "empty", "error", "populated"]);
    expect(plan.a11y_checklist).toEqual(["role=table", "labels", "aria-current"]);
  });

  it("composes a plan from search when no recipe fits, pulling in what a composite is built from", () => {
    const plan = planUi("crud screen for invoices", patterns, recipes);
    expect(plan.source).toBe("composed");
    expect(plan.recipe).toBeUndefined();
    const ids = plan.patterns.map((p) => p.id);
    expect(ids).toContain("crud");
    expect(ids).toEqual(expect.arrayContaining(["table", "modal", "toast"]));
    expect(plan.patterns.find((p) => p.id === "modal")?.reason).toBe('composed by "crud"');
  });

  it("adds the async-state patterns when a chosen pattern declares those states", () => {
    const plan = planUi("crud screen for invoices", patterns, recipes);
    const ids = plan.patterns.map((p) => p.id);
    // crud + table declare loading / empty / error.
    expect(ids).toEqual(expect.arrayContaining(["loading", "empty-state", "error-state"]));
  });

  it("orders a composed plan page-level first and feedback last", () => {
    const plan = planUi("crud screen for invoices", patterns, recipes);
    const ids = plan.patterns.map((p) => p.id);
    expect(ids[0]).toBe("crud");
    expect(ids.indexOf("table")).toBeLessThan(ids.indexOf("modal"));
  });

  it("does not add async-state patterns for a pattern that never loads data", () => {
    const local = [
      pattern("date-picker", "form", { states: ["empty", "invalid", "error"] }),
      pattern("empty-state", "feedback"),
      pattern("error-state", "feedback"),
    ];
    const plan = planUi("date picker", local, []);
    expect(plan.patterns.map((p) => p.id)).toEqual(["date-picker"]);
  });

  it("drops weak body-only matches from a composed plan", () => {
    const noisy = [
      pattern("file-upload", "form", { tags: ["upload", "file"] }),
      { ...pattern("onboarding", "page"), body: "Let the user upload a file later." },
    ];
    const plan = planUi("file upload", noisy, []);
    expect(plan.patterns.map((p) => p.id)).toEqual(["file-upload"]);
  });

  it("does not pick a recipe because it contains a pattern the request names", () => {
    // "table" is in the product-list-page recipe's pattern list, but the request is about a table.
    const plan = planUi("table with sticky columns", patterns, recipes);
    expect(plan.source).toBe("composed");
    expect(plan.patterns[0].id).toBe("table");
  });

  it("matches inflected words when judging recipe fit", () => {
    const plan = planUi("listing of products in a catalog", patterns, recipes);
    expect(plan.recipe?.task).toBe("product-list-page");
  });

  it("does not pick a recipe on generic words like 'page' alone", () => {
    const plan = planUi("modal page", patterns, recipes);
    expect(plan.source).toBe("composed");
    expect(plan.patterns.map((p) => p.id)).toContain("modal");
  });

  it("says so when nothing matches, and points at list_patterns", () => {
    const plan = planUi("quantum flux capacitor", patterns, recipes);
    expect(plan.source).toBe("none");
    expect(plan.patterns).toEqual([]);
    expect(plan.next_steps[0]).toContain("list_patterns");
  });

  it("is deterministic", () => {
    const a = planUi("admin crud with a modal", patterns, recipes);
    const b = planUi("admin crud with a modal", patterns, recipes);
    expect(a).toEqual(b);
  });
});
