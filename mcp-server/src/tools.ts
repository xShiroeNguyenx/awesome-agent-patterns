import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getPattern, getRecipe, loadPatterns, loadRecipes, loadStyleGuide, type Pattern } from "./loader.js";
import { buildCatalogIndex, planUi } from "./planner.js";
import { availableVariants, renderPattern, renderRecipe, renderStyleGuide } from "./render.js";
import { CATEGORIES, VARIANTS } from "./schema.js";
import { search, suggestIds, type SearchIndex } from "./search.js";

// Every tool only reads bundled content: nothing is written, nothing leaves the process.
const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;

function text(value: string) {
  return { content: [{ type: "text" as const, text: value }] };
}

function failure(message: string) {
  return { content: [{ type: "text" as const, text: message }], isError: true };
}

/** A JSON result: machine-readable in structuredContent, mirrored as text for clients that ignore it. */
function json<T extends Record<string, unknown>>(value: T) {
  return { content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }], structuredContent: value };
}

function unknownId(kind: string, given: string, known: string[]): string {
  const close = suggestIds(given, known);
  const hint = close.length ? ` Did you mean: ${close.join(", ")}?` : "";
  return `No ${kind} "${given}".${hint} Known: ${known.join(", ")}`;
}

let indexCache: SearchIndex | null = null;
function catalogIndex(): SearchIndex {
  indexCache ??= buildCatalogIndex(loadPatterns(), loadRecipes());
  return indexCache;
}

function patternListItem(p: Pattern) {
  return {
    id: p.id,
    title: p.title,
    category: p.category,
    when_to_use: p.when_to_use,
    tags: p.tags,
  };
}

const variantInput = z
  .enum(VARIANTS)
  .optional()
  .describe("Visual style of the reference code. Default 'standard' (clean, production-ready).");

export function registerTools(server: McpServer): void {
  server.registerTool(
    "plan_ui",
    {
      title: "Plan a UI from a description",
      description:
        "START HERE. Give a plain-English description of the screen or feature to build (e.g. " +
        "'admin page to manage users', 'checkout with saved cards'). Returns the pattern set to " +
        "assemble it from — a curated recipe when one fits, otherwise patterns found by search plus " +
        "the primitives they compose — with the UI states and accessibility concerns to cover, and " +
        "the exact next calls. Matching is keyword-based on English terms: translate the request first.",
      inputSchema: {
        description: z.string().min(1).describe("What to build, in plain English UI terms."),
        max_patterns: z
          .number()
          .int()
          .min(1)
          .max(15)
          .optional()
          .describe("Upper bound on directly matched patterns when no recipe fits. Default 8."),
      },
      outputSchema: {
        source: z.enum(["recipe", "composed", "none"]),
        recipe: z.object({ task: z.string(), title: z.string() }).optional(),
        patterns: z.array(
          z.object({
            id: z.string(),
            title: z.string(),
            category: z.string(),
            when_to_use: z.string(),
            reason: z.string(),
          })
        ),
        states_to_handle: z.array(z.string()),
        a11y_checklist: z.array(z.string()),
        other_recipes: z.array(z.object({ task: z.string(), title: z.string() })),
        next_steps: z.array(z.string()),
      },
      annotations: READ_ONLY,
    },
    async ({ description, max_patterns }) => {
      const plan = planUi(description, loadPatterns(), loadRecipes(), {
        maxPatterns: max_patterns,
        index: catalogIndex(),
      });
      return json({ ...plan });
    }
  );

  server.registerTool(
    "search",
    {
      title: "Search patterns and recipes",
      description:
        "Ranked keyword search across patterns and recipes (ids, titles, tags, when-to-use, docs), " +
        "with common synonyms ('popup' finds modal, 'wizard' finds stepper). Returns lightweight " +
        "hits; fetch detail with get_pattern / get_recipe. Use English keywords.",
      inputSchema: {
        query: z.string().min(1).describe("Keywords, e.g. 'paginated list of products'."),
        kind: z.enum(["all", "pattern", "recipe"]).optional().describe("Restrict to one kind. Default 'all'."),
        category: z.enum(CATEGORIES).optional().describe("Only patterns in this category."),
        limit: z.number().int().min(1).max(25).optional().describe("Max hits. Default 8."),
      },
      outputSchema: {
        query: z.string(),
        hits: z.array(
          z.object({
            kind: z.enum(["pattern", "recipe"]),
            id: z.string(),
            title: z.string(),
            category: z.string().optional(),
            summary: z.string(),
            score: z.number(),
            matched_terms: z.array(z.string()),
          })
        ),
      },
      annotations: READ_ONLY,
    },
    async ({ query, kind, category, limit }) => {
      // A category only exists on patterns, so filtering by one implies searching patterns.
      const effectiveKind = category ? "pattern" : kind;
      const hits = search(catalogIndex(), query, { kind: effectiveKind, category, limit });
      return json({ query, hits });
    }
  );

  server.registerTool(
    "list_patterns",
    {
      title: "List UI patterns",
      description:
        "Lightweight index of every UI pattern (id, title, category, one-line when-to-use, tags). " +
        "Scan it, then call get_pattern for detail. Optionally filter by category.",
      inputSchema: {
        category: z.enum(CATEGORIES).optional().describe("Only patterns in this category."),
      },
      outputSchema: {
        count: z.number(),
        patterns: z.array(
          z.object({
            id: z.string(),
            title: z.string(),
            category: z.string(),
            when_to_use: z.string(),
            tags: z.array(z.string()),
          })
        ),
      },
      annotations: READ_ONLY,
    },
    async ({ category }) => {
      const patterns = loadPatterns()
        .filter((p) => !category || p.category === category)
        .map(patternListItem);
      return json({ count: patterns.length, patterns });
    }
  );

  server.registerTool(
    "get_pattern",
    {
      title: "Get a UI pattern",
      description:
        "Full guidance for one pattern (when-to-use, states, UX do/don't, accessibility, " +
        "anti-patterns) plus React + TypeScript + Tailwind reference code for ONE style variant " +
        "(default 'standard'). Use include='docs' to skip the code or include='code' to skip the prose.",
      inputSchema: {
        id: z.string().describe("Pattern id, e.g. 'table', 'toast', 'pagination'."),
        variant: variantInput,
        include: z
          .enum(["both", "docs", "code"])
          .optional()
          .describe("'both' (default) = guidance + code, 'docs' = guidance only, 'code' = code only."),
      },
      annotations: READ_ONLY,
    },
    async ({ id, variant, include }) => {
      const p = getPattern(id);
      if (!p) return failure(unknownId("pattern", id, loadPatterns().map((x) => x.id)));
      const wanted = variant ?? "standard";
      if (include !== "docs" && !p.examples.some((e) => e.variant === wanted)) {
        return failure(
          `Pattern "${id}" has no "${wanted}" variant. Available: ${availableVariants(p).join(", ") || "(none)"}.`
        );
      }
      return text(renderPattern(p, { variant: wanted, include }));
    }
  );

  server.registerTool(
    "list_recipes",
    {
      title: "List page recipes",
      description:
        "List curated task recipes (e.g. 'product-list-page'). Each maps a common UI task to an " +
        "ordered set of patterns to compose.",
      outputSchema: {
        count: z.number(),
        recipes: z.array(
          z.object({
            task: z.string(),
            title: z.string(),
            patterns: z.array(z.string()),
            tags: z.array(z.string()),
          })
        ),
      },
      annotations: READ_ONLY,
    },
    async () => {
      const recipes = loadRecipes().map(({ task, title, patterns, tags }) => ({ task, title, patterns, tags }));
      return json({ count: recipes.length, recipes });
    }
  );

  server.registerTool(
    "get_recipe",
    {
      title: "Get a page recipe",
      description:
        "A recipe: the ordered pattern set for a task plus composition, data-flow notes and edge " +
        "cases. inline='docs' appends each pattern's guidance (no code); inline='full' also appends " +
        "one variant of each pattern's code — large, prefer get_pattern per pattern you implement.",
      inputSchema: {
        task: z.string().describe("Recipe task id, e.g. 'product-list-page'."),
        inline: z
          .enum(["none", "docs", "full"])
          .optional()
          .describe("'none' (default) = recipe only, 'docs' = + each pattern's guidance, 'full' = + code."),
        variant: variantInput,
      },
      annotations: READ_ONLY,
    },
    async ({ task, inline, variant }) => {
      const r = getRecipe(task);
      if (!r) return failure(unknownId("recipe", task, loadRecipes().map((x) => x.task)));
      return text(renderRecipe(r, getPattern, { inline, variant }));
    }
  );

  server.registerTool(
    "get_style",
    {
      title: "Get a visual style's design tokens",
      description:
        "Tailwind class tokens (surfaces, buttons, inputs, selected state) for a visual style: " +
        "brutalism, glass, neon or neumorphism. Use it to restyle code you already have instead of " +
        "fetching another full variant. Omit `variant` for the whole style guide.",
      inputSchema: {
        variant: z.enum(VARIANTS).optional().describe("One style. Omit for the complete guide."),
      },
      annotations: READ_ONLY,
    },
    async ({ variant }) => {
      const guide = loadStyleGuide();
      if (guide === null) return failure("The style guide (patterns/STYLES.md) is not available in this installation.");
      const section = renderStyleGuide(guide, variant);
      if (section === null) return failure(`The style guide has no section for "${variant}".`);
      return text(section);
    }
  );
}

export function registerResources(server: McpServer): void {
  server.registerResource(
    "pattern",
    new ResourceTemplate("pattern://{id}", {
      list: async () => ({
        resources: loadPatterns().map((p) => ({
          uri: `pattern://${p.id}`,
          name: p.id,
          title: p.title,
          description: p.when_to_use,
          mimeType: "text/markdown",
        })),
      }),
    }),
    {
      title: "UI pattern",
      description: "Guidance plus the standard-variant reference code for one pattern.",
      mimeType: "text/markdown",
    },
    async (uri, { id }) => {
      const key = Array.isArray(id) ? id[0] : id;
      const p = getPattern(key);
      if (!p) throw new Error(unknownId("pattern", key, loadPatterns().map((x) => x.id)));
      return { contents: [{ uri: uri.href, mimeType: "text/markdown", text: renderPattern(p) }] };
    }
  );

  server.registerResource(
    "recipe",
    new ResourceTemplate("recipe://{task}", {
      list: async () => ({
        resources: loadRecipes().map((r) => ({
          uri: `recipe://${r.task}`,
          name: r.task,
          title: r.title,
          description: `Patterns: ${r.patterns.join(" → ")}`,
          mimeType: "text/markdown",
        })),
      }),
    }),
    {
      title: "Page recipe",
      description: "Ordered pattern set plus composition notes for one task.",
      mimeType: "text/markdown",
    },
    async (uri, { task }) => {
      const key = Array.isArray(task) ? task[0] : task;
      const r = getRecipe(key);
      if (!r) throw new Error(unknownId("recipe", key, loadRecipes().map((x) => x.task)));
      return { contents: [{ uri: uri.href, mimeType: "text/markdown", text: renderRecipe(r, getPattern) }] };
    }
  );
}

export function registerPrompts(server: McpServer): void {
  server.registerPrompt(
    "build-page",
    {
      title: "Build a page from proven patterns",
      description: "Plan and build a UI screen from the pattern knowledge base instead of inventing it.",
      argsSchema: {
        task: z.string().describe("What to build, e.g. 'a product list page with filters'."),
        variant: z.string().optional().describe("Visual style: standard, brutalism, glass, neon or neumorphism."),
      },
    },
    ({ task, variant }) => ({
      messages: [
        {
          role: "user" as const,
          content: {
            type: "text" as const,
            text: [
              `Build this UI: ${task}`,
              "",
              "Use the awesome-agent-patterns MCP server rather than designing from scratch:",
              "1. Call plan_ui with an English description of the task.",
              "2. If it returns a recipe, call get_recipe for it with inline=\"docs\".",
              `3. Call get_pattern for each pattern you will implement${variant ? ` with variant="${variant}"` : ""}.`,
              "4. Assemble the screen from those patterns, adapting the reference code to this codebase's conventions.",
              "5. Before finishing, confirm every entry in states_to_handle and a11y_checklist is covered, and say which are not.",
            ].join("\n"),
          },
        },
      ],
    })
  );
}
