// URL-hash routing for the gallery, so any pattern / variant / tab can be linked to. Pure.

export const VARIANT_KEYS = ["standard", "brutalism", "glass", "neon", "neumorphism"] as const;
export type VariantKey = (typeof VARIANT_KEYS)[number];

export const TABS = ["preview", "code", "docs"] as const;
export type Tab = (typeof TABS)[number];

export type Route =
  | { kind: "pattern"; id: string; variant: VariantKey; tab: Tab }
  | { kind: "recipes" }
  | { kind: "planner"; query: string };

const isVariant = (v: string | undefined): v is VariantKey => (VARIANT_KEYS as readonly string[]).includes(v ?? "");
const isTab = (t: string | undefined): t is Tab => (TABS as readonly string[]).includes(t ?? "");

function decode(part: string): string {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}

/**
 * Parse a location hash. Unknown or malformed hashes fall back to the given default pattern,
 * and an unknown pattern id falls back too, so a stale link never renders a blank page.
 */
export function parseRoute(hash: string, knownIds: readonly string[], fallbackId: string): Route {
  const fallback: Route = { kind: "pattern", id: fallbackId, variant: "standard", tab: "preview" };
  const [path, queryString = ""] = hash.replace(/^#\/?/, "").split("?");
  const parts = path.split("/").filter(Boolean).map(decode);

  if (parts[0] === "recipes") return { kind: "recipes" };
  if (parts[0] === "plan") {
    const q = new URLSearchParams(queryString).get("q") ?? "";
    return { kind: "planner", query: q };
  }
  if (parts[0] === "pattern" && parts[1] && knownIds.includes(parts[1])) {
    return {
      kind: "pattern",
      id: parts[1],
      variant: isVariant(parts[2]) ? parts[2] : "standard",
      tab: isTab(parts[3]) ? parts[3] : "preview",
    };
  }
  return fallback;
}

/** The hash for a route. Defaults are left out so common links stay short. */
export function formatRoute(route: Route): string {
  if (route.kind === "recipes") return "#/recipes";
  if (route.kind === "planner") {
    return route.query ? `#/plan?q=${encodeURIComponent(route.query)}` : "#/plan";
  }
  const parts = ["pattern", encodeURIComponent(route.id)];
  if (route.variant !== "standard" || route.tab !== "preview") parts.push(route.variant);
  if (route.tab !== "preview") parts.push(route.tab);
  return "#/" + parts.join("/");
}
