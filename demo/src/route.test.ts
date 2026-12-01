import { describe, expect, it } from "vitest";
import { formatRoute, parseRoute, type Route } from "./route";

const ids = ["table", "empty-state", "modal"];
const parse = (hash: string) => parseRoute(hash, ids, "table");

describe("parseRoute", () => {
  it("falls back to the default pattern for an empty or unknown hash", () => {
    const fallback = { kind: "pattern", id: "table", variant: "standard", tab: "preview" };
    expect(parse("")).toEqual(fallback);
    expect(parse("#")).toEqual(fallback);
    expect(parse("#/nonsense/here")).toEqual(fallback);
  });

  it("falls back when the pattern id is unknown", () => {
    expect(parse("#/pattern/ghost/glass/code")).toMatchObject({ id: "table", variant: "standard", tab: "preview" });
  });

  it("reads pattern, variant and tab", () => {
    expect(parse("#/pattern/empty-state/neon/code")).toEqual({
      kind: "pattern",
      id: "empty-state",
      variant: "neon",
      tab: "code",
    });
  });

  it("defaults an invalid variant or tab instead of rejecting the link", () => {
    expect(parse("#/pattern/modal/sparkly/nope")).toEqual({
      kind: "pattern",
      id: "modal",
      variant: "standard",
      tab: "preview",
    });
  });

  it("reads the recipes and planner routes", () => {
    expect(parse("#/recipes")).toEqual({ kind: "recipes" });
    expect(parse("#/plan")).toEqual({ kind: "planner", query: "" });
    expect(parse("#/plan?q=user%20management%20page")).toEqual({ kind: "planner", query: "user management page" });
  });

  it("survives a malformed percent-escape", () => {
    expect(parse("#/pattern/%E0%A4%A")).toMatchObject({ kind: "pattern", id: "table" });
  });
});

describe("formatRoute", () => {
  it("keeps default links short", () => {
    expect(formatRoute({ kind: "pattern", id: "table", variant: "standard", tab: "preview" })).toBe("#/pattern/table");
    expect(formatRoute({ kind: "pattern", id: "table", variant: "glass", tab: "preview" })).toBe("#/pattern/table/glass");
    expect(formatRoute({ kind: "pattern", id: "table", variant: "standard", tab: "docs" })).toBe(
      "#/pattern/table/standard/docs"
    );
  });

  it("round-trips every kind of route", () => {
    const routes: Route[] = [
      { kind: "pattern", id: "empty-state", variant: "neumorphism", tab: "code" },
      { kind: "pattern", id: "modal", variant: "standard", tab: "preview" },
      { kind: "recipes" },
      { kind: "planner", query: "" },
      { kind: "planner", query: "checkout & payment / 100%" },
    ];
    for (const route of routes) expect(parse(formatRoute(route))).toEqual(route);
  });
});
