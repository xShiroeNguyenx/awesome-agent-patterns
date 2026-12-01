import { describe, expect, it } from "vitest";
import { buildIndex, queryTerms, search, stem, suggestIds, tokenize, type SearchDoc } from "./search.js";

function doc(id: string, title: string, tags: string, body = "", kind: SearchDoc["kind"] = "pattern"): SearchDoc {
  return {
    kind,
    id,
    title,
    category: kind === "pattern" ? "feedback" : undefined,
    summary: title,
    fields: [
      { text: id, weight: 10 },
      { text: title, weight: 6 },
      { text: tags, weight: 5 },
      { text: body, weight: 1 },
    ],
  };
}

const docs: SearchDoc[] = [
  doc("modal", "Modal Dialog", "modal overlay", "Blocks the page for a short task. Offer a cancel button."),
  doc("toast", "Toast", "toast message", "Transient confirmation of an action. Offer an undo."),
  doc("pagination", "Pagination", "pagination pages", "Split a long list of results into pages."),
  doc("table", "Data Table", "table data rows", "Display a list of structured rows of products."),
  doc("filter", "Filter Panel", "filter facets", "Narrow a list of results."),
  doc("product-list-page", "Product list page", "catalog ecommerce", "", "recipe"),
];
const index = buildIndex(docs);
const ids = (query: string, options = {}) => search(index, query, options).map((h) => h.id);

describe("stem / tokenize / queryTerms", () => {
  it("brings plural and verb forms together", () => {
    expect(stem("filters")).toBe("filter");
    expect(stem("filtering")).toBe("filter");
    expect(stem("categories")).toBe("category");
    expect(stem("class")).toBe("class");
  });

  it("splits hyphenated ids into words", () => {
    expect(tokenize("empty-state")).toEqual(["empty", "state"]);
  });

  it("drops stopwords and duplicates from a query", () => {
    expect(queryTerms("Create a list of the products for a list")).toEqual(["list", "product"]);
  });
});

describe("search", () => {
  it("ranks the pattern named by the query first", () => {
    expect(ids("modal")[0]).toBe("modal");
    expect(ids("data table")[0]).toBe("table");
  });

  it("returns nothing for a query made only of stopwords", () => {
    expect(search(index, "a of the")).toEqual([]);
  });

  it("does not match a query word inside a longer unrelated word", () => {
    // "age" is a substring of "page"/"pages"/"pagination" but is not any of those words.
    expect(search(index, "age")).toEqual([]);
    // "ask" is inside "task".
    expect(search(index, "ask")).toEqual([]);
  });

  it("matches inflected forms of the same word", () => {
    expect(ids("filtering")).toContain("filter");
    expect(ids("paginated results")[0]).toBe("pagination");
  });

  it("resolves synonyms to the pattern they mean", () => {
    expect(ids("popup")).toEqual(["modal"]);
    expect(ids("snackbar")).toEqual(["toast"]);
  });

  it("weights a rare word above one that appears in most documents", () => {
    // Both words match only in a body (same field weight). "results" is in two bodies,
    // "undo" in one, so the document holding the rarer word must rank first.
    const hits = search(index, "results undo", { kind: "pattern" });
    expect(hits.map((h) => h.id)).toEqual(["toast", "filter", "pagination"]);
    expect(hits[0].score).toBeGreaterThan(hits[1].score);
  });

  it("searches recipes too and can be restricted by kind", () => {
    expect(ids("catalog")).toContain("product-list-page");
    expect(ids("catalog", { kind: "pattern" })).not.toContain("product-list-page");
    expect(search(index, "product", { kind: "recipe" }).every((h) => h.kind === "recipe")).toBe(true);
  });

  it("filters by category and honours the limit", () => {
    expect(search(index, "list results pages", { category: "navigation" })).toEqual([]);
    expect(search(index, "list results pages", { limit: 2 })).toHaveLength(2);
  });

  it("reports which terms matched", () => {
    const [hit] = search(index, "modal unicorn");
    expect(hit.id).toBe("modal");
    expect(hit.matched_terms).toEqual(["modal"]);
  });
});

describe("suggestIds", () => {
  const known = ["table", "toast", "modal", "empty-state", "error-state"];

  it("suggests the closest id for a typo", () => {
    expect(suggestIds("tabel", known)[0]).toBe("table");
    expect(suggestIds("modl", known)[0]).toBe("modal");
  });

  it("suggests ids containing the input", () => {
    expect(suggestIds("empty", known)).toContain("empty-state");
  });

  it("suggests nothing for something unrelated", () => {
    expect(suggestIds("zzzzzzzz", known)).toEqual([]);
  });
});
