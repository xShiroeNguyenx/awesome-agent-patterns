// Turns a plain-language UI request into a pattern set. Pure and deterministic: no model call,
// only the search index plus the composes graph declared in pattern frontmatter.
import { buildIndex, queryTerms, search, setHasTerm, tokenize, type SearchDoc, type SearchIndex } from "./search.js";
import type { PatternMeta, RecipeMeta } from "./schema.js";

type PlanPattern = Pick<PatternMeta, "id" | "title" | "category" | "when_to_use" | "tags" | "composes" | "states" | "a11y"> & {
  body?: string;
};
type PlanRecipe = RecipeMeta & { body?: string };

export function patternDoc(p: PlanPattern): SearchDoc {
  return {
    kind: "pattern",
    id: p.id,
    title: p.title,
    category: p.category,
    summary: p.when_to_use,
    fields: [
      { text: p.id, weight: 10 },
      { text: p.title, weight: 6 },
      { text: p.tags.join(" "), weight: 5 },
      { text: p.when_to_use, weight: 3 },
      { text: p.category, weight: 2 },
      { text: p.body ?? "", weight: 1 },
    ],
  };
}

export function recipeDoc(r: PlanRecipe): SearchDoc {
  return {
    kind: "recipe",
    id: r.task,
    title: r.title,
    summary: `Patterns: ${r.patterns.join(" → ")}`,
    fields: [
      { text: r.task, weight: 10 },
      { text: r.title, weight: 6 },
      { text: r.tags.join(" "), weight: 5 },
      { text: r.patterns.join(" "), weight: 2 },
      { text: r.body ?? "", weight: 1 },
    ],
  };
}

export function buildCatalogIndex(patterns: PlanPattern[], recipes: PlanRecipe[]): SearchIndex {
  return buildIndex([...patterns.map(patternDoc), ...recipes.map(recipeDoc)]);
}

export interface PlannedPattern {
  id: string;
  title: string;
  category: string;
  when_to_use: string;
  /** Why this pattern is in the plan. */
  reason: string;
}

export interface UiPlan {
  /** "recipe": a curated recipe fits. "composed": assembled from search + the composes graph. "none": nothing matched. */
  source: "recipe" | "composed" | "none";
  recipe?: { task: string; title: string };
  patterns: PlannedPattern[];
  /** Every UI state the chosen patterns say must be handled. */
  states_to_handle: string[];
  /** Every accessibility concern the chosen patterns name. */
  a11y_checklist: string[];
  /** Other recipes that partly match, for the agent to weigh. */
  other_recipes: Array<{ task: string; title: string }>;
  /** The tool calls to make next. */
  next_steps: string[];
}

// Words that say "this is a screen" without saying which one; ignored when judging recipe fit.
const GENERIC_TERMS = new Set(tokenize("page screen view app application ui site website web simple new"));

// Reading order for a composed plan: page-level shells first, feedback/primitives last.
const CATEGORY_ORDER = ["page", "navigation", "auth", "commerce", "data-display", "form", "feedback", "primitive"];
const ASYNC_STATES = ["loading", "empty", "error"];
const ASYNC_PATTERN_FOR: Record<string, string> = { loading: "loading", empty: "empty-state", error: "error-state" };

const DEFAULT_MAX = 8;
/** A composed plan drops pattern hits scoring below this fraction of the best hit. */
const RELEVANCE_CUTOFF = 0.4;
/** Share of the request's specific words a recipe's name/title/tags must cover to be chosen. */
const RECIPE_FIT = 0.6;

export function planUi(
  description: string,
  patterns: PlanPattern[],
  recipes: PlanRecipe[],
  options: { maxPatterns?: number; index?: SearchIndex } = {}
): UiPlan {
  const index = options.index ?? buildCatalogIndex(patterns, recipes);
  const maxPatterns = Math.max(1, options.maxPatterns ?? DEFAULT_MAX);
  const byId = new Map(patterns.map((p) => [p.id, p]));

  const specific = queryTerms(description).filter((t) => !GENERIC_TERMS.has(t));
  const recipeHits = search(index, description, { kind: "recipe", limit: 4 });
  const patternHits = search(index, description, { kind: "pattern", limit: maxPatterns });

  // A recipe "fits" when its own name/title/tags cover a clear majority of the specific words
  // asked for. The patterns a recipe contains do not count: a request that names one component
  // ("login form", "empty state") is about that component, not about a page that includes it.
  const fitting = recipeHits
    .map((hit) => {
      const recipe = recipes.find((r) => r.task === hit.id);
      if (!recipe) return null;
      const named = new Set(tokenize([recipe.task, recipe.title, recipe.tags.join(" ")].join(" ")));
      const covered = specific.filter((t) => setHasTerm(named, t)).length;
      const coverage = specific.length ? covered / specific.length : 0;
      return { recipe, coverage, score: hit.score };
    })
    .filter(
      (x): x is { recipe: PlanRecipe; coverage: number; score: number } => x !== null && x.coverage >= RECIPE_FIT
    )
    .sort((a, b) => b.coverage - a.coverage || b.score - a.score);

  let source: UiPlan["source"];
  let chosenRecipe: PlanRecipe | undefined;
  let planned: PlannedPattern[] = [];

  const describe = (id: string, reason: string): PlannedPattern | null => {
    const p = byId.get(id);
    return p ? { id: p.id, title: p.title, category: p.category, when_to_use: p.when_to_use, reason } : null;
  };

  if (fitting.length > 0) {
    source = "recipe";
    chosenRecipe = fitting[0].recipe;
    planned = chosenRecipe.patterns
      .map((id) => describe(id, `part of recipe "${chosenRecipe!.task}"`))
      .filter((p): p is PlannedPattern => p !== null);
  } else if (patternHits.length > 0) {
    source = "composed";
    // Keep only hits in the same league as the best one: a pattern that merely mentions a query
    // word somewhere in its docs scores a fraction of one that is named by it, and is noise here.
    const strongHits = patternHits.filter((hit) => hit.score >= patternHits[0].score * RELEVANCE_CUTOFF);
    const reasons = new Map<string, string>();
    for (const hit of strongHits) {
      reasons.set(hit.id, `matches "${hit.matched_terms.join(", ")}"`);
    }
    // A composite brings the primitives it is built from.
    for (const hit of strongHits) {
      for (const dep of byId.get(hit.id)?.composes ?? []) {
        if (!reasons.has(dep)) reasons.set(dep, `composed by "${hit.id}"`);
      }
    }
    // A pattern that declares a "loading" state fetches data, so its async states need a real
    // pattern behind them. Without "loading", an "empty" or "error" state means something local
    // (an empty input, a validation error) and the async patterns would be noise.
    const fetching = [...reasons.keys()].filter((id) => byId.get(id)?.states.includes("loading"));
    const fetchingStates = new Set(fetching.flatMap((id) => byId.get(id)?.states ?? []));
    for (const state of ASYNC_STATES) {
      const id = ASYNC_PATTERN_FOR[state];
      if (fetchingStates.has(state) && byId.has(id) && !reasons.has(id)) {
        reasons.set(id, `covers the "${state}" state the patterns above must handle`);
      }
    }
    planned = [...reasons.entries()]
      .map(([id, reason]) => describe(id, reason))
      .filter((p): p is PlannedPattern => p !== null)
      .sort((a, b) => rank(a.category) - rank(b.category));
  } else {
    source = "none";
  }

  const chosen = planned.map((p) => byId.get(p.id)).filter((p): p is PlanPattern => p !== undefined);
  const states = unique(chosen.flatMap((p) => p.states));
  const a11y = unique(chosen.flatMap((p) => p.a11y));

  const otherRecipes = recipeHits
    .filter((hit) => hit.id !== chosenRecipe?.task)
    .slice(0, 3)
    .map((hit) => ({ task: hit.id, title: hit.title }));

  const nextSteps: string[] = [];
  if (source === "recipe" && chosenRecipe) {
    nextSteps.push(`get_recipe { "task": "${chosenRecipe.task}", "inline": "docs" } for composition notes and each pattern's guidance`);
    nextSteps.push(`get_pattern { "id": "<id>" } for the reference code of each pattern you implement`);
  } else if (source === "composed") {
    nextSteps.push(`get_pattern { "id": "<id>" } for each pattern above you decide to use (drop the ones that do not fit)`);
    if (otherRecipes.length) nextSteps.push(`get_recipe for a recipe under other_recipes if one is closer to the task`);
  } else {
    nextSteps.push("list_patterns to scan everything available, or rephrase the description in plain English UI terms");
  }

  return {
    source,
    ...(chosenRecipe ? { recipe: { task: chosenRecipe.task, title: chosenRecipe.title } } : {}),
    patterns: planned,
    states_to_handle: states,
    a11y_checklist: a11y,
    other_recipes: otherRecipes,
    next_steps: nextSteps,
  };
}

function rank(category: string): number {
  const i = CATEGORY_ORDER.indexOf(category);
  return i < 0 ? CATEGORY_ORDER.length : i;
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}
