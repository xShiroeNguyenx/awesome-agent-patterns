import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { loadContent, packageVersion } from "./loader.js";
import { registerPrompts, registerResources, registerTools } from "./tools.js";

const INSTRUCTIONS = [
  "A knowledge base of proven UI/UX patterns (guidance + React/TypeScript/Tailwind reference code)",
  "and recipes that map common screens to an ordered set of patterns.",
  "",
  "When asked to build or change UI, consult it before writing code:",
  "1. plan_ui { description } — get the pattern set, the states to handle and the a11y checklist.",
  "2. get_recipe { task, inline: \"docs\" } when plan_ui names a recipe.",
  "3. get_pattern { id } for each pattern you implement (one style variant per call; default 'standard').",
  "4. get_style { variant } to restyle code into brutalism / glass / neon / neumorphism.",
  "",
  "Reference code is a starting point: adapt it to the target codebase's components and conventions.",
  "All tools are read-only. Queries are matched on English keywords.",
].join("\n");

/** Build a fully registered server. One per connection: stdio makes one, HTTP makes one per request. */
export function createServer(): McpServer {
  const server = new McpServer(
    { name: "awesome-agent-patterns", version: packageVersion() },
    { instructions: INSTRUCTIONS }
  );
  registerTools(server);
  registerResources(server);
  registerPrompts(server);
  return server;
}

/**
 * Load content up front and report anything that was skipped. Returns the problems so the
 * caller decides how loud to be; a server with zero patterns is useless, so that case throws.
 */
export function preloadContent(): string[] {
  const { patterns, problems } = loadContent();
  if (patterns.length === 0) {
    throw new Error(
      `No patterns could be loaded.${problems.length ? " Problems:\n  - " + problems.join("\n  - ") : ""}`
    );
  }
  return problems;
}
