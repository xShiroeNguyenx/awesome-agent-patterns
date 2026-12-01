// End-to-end MCP smoke test: spawn the built server over stdio, then over HTTP on an ephemeral
// port, and exercise every tool, the resources and the prompt through a real MCP client.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const serverPath = resolve(here, "..", "mcp-server", "dist", "index.js");
const pkg = JSON.parse(readFileSync(resolve(here, "..", "mcp-server", "package.json"), "utf8"));

const EXPECTED_TOOLS = ["plan_ui", "search", "list_patterns", "get_pattern", "list_recipes", "get_recipe", "get_style"];
// Default get_pattern = guidance + ONE variant. Returning all five used to reach ~68 KB.
const PATTERN_BUDGET_BYTES = 32 * 1024;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
const bytes = (s) => Buffer.byteLength(s, "utf8");
const textOf = (result) => result.content[0].text;

async function exercise(client, label) {
  const info = client.getServerVersion();
  assert(info?.version === pkg.version, `${label}: server reports version ${info?.version}, package.json says ${pkg.version}`);
  assert((client.getInstructions() ?? "").includes("plan_ui"), `${label}: server instructions missing`);

  const { tools } = await client.listTools();
  const names = tools.map((t) => t.name);
  for (const name of EXPECTED_TOOLS) assert(names.includes(name), `${label}: tool ${name} missing`);
  for (const t of tools) assert(t.annotations?.readOnlyHint === true, `${label}: tool ${t.name} is not marked read-only`);

  const list = await client.callTool({ name: "list_patterns", arguments: {} });
  const patterns = list.structuredContent.patterns;
  const ids = patterns.map((p) => p.id);
  assert(list.structuredContent.count === ids.length && ids.includes("table"), `${label}: list_patterns malformed`);

  const filtered = await client.callTool({ name: "list_patterns", arguments: { category: "feedback" } });
  assert(
    filtered.structuredContent.patterns.length > 0 && filtered.structuredContent.patterns.every((p) => p.category === "feedback"),
    `${label}: list_patterns category filter failed`
  );

  // get_pattern: one variant only, within budget.
  const table = textOf(await client.callTool({ name: "get_pattern", arguments: { id: "table" } }));
  assert(table.includes("Data Table"), `${label}: get_pattern(table) missing title`);
  assert((table.match(/^```tsx$/gm) ?? []).length === 1, `${label}: get_pattern returned more than one code block`);
  let largest = { id: "", size: 0 };
  for (const id of ids) {
    const size = bytes(textOf(await client.callTool({ name: "get_pattern", arguments: { id } })));
    if (size > largest.size) largest = { id, size };
    assert(size <= PATTERN_BUDGET_BYTES, `${label}: get_pattern(${id}) is ${size} bytes, over the ${PATTERN_BUDGET_BYTES} budget`);
  }

  const glass = textOf(await client.callTool({ name: "get_pattern", arguments: { id: "table", variant: "glass" } }));
  assert(glass.includes("glass.tsx") && glass.includes("backdrop-blur"), `${label}: variant=glass did not return the glass code`);
  const docsOnly = textOf(await client.callTool({ name: "get_pattern", arguments: { id: "table", include: "docs" } }));
  assert(!docsOnly.includes("```"), `${label}: include=docs still returned code`);

  const missing = await client.callTool({ name: "get_pattern", arguments: { id: "tabel" } });
  assert(missing.isError === true, `${label}: unknown pattern id was not reported as an error`);
  assert(textOf(missing).includes("Did you mean: table"), `${label}: unknown pattern id gave no suggestion`);

  const recipesRes = await client.callTool({ name: "list_recipes", arguments: {} });
  const recipes = recipesRes.structuredContent.recipes;
  const flagship = recipes.find((r) => r.task === "product-list-page");
  assert(flagship, `${label}: product-list-page recipe missing`);

  // Flagship flow in two calls: plan_ui -> get_recipe(inline docs).
  const plan = (await client.callTool({ name: "plan_ui", arguments: { description: "Create a product list page" } }))
    .structuredContent;
  assert(plan.source === "recipe" && plan.recipe?.task === "product-list-page", `${label}: plan_ui did not pick the flagship recipe`);
  for (const id of ["table", "filter", "pagination", "loading", "empty-state", "error-state"]) {
    assert(plan.patterns.some((p) => p.id === id), `${label}: plan_ui plan is missing ${id}`);
  }
  assert(plan.states_to_handle.length > 0 && plan.a11y_checklist.length > 0, `${label}: plan_ui checklists empty`);

  const recipeDocs = textOf(
    await client.callTool({ name: "get_recipe", arguments: { task: "product-list-page", inline: "docs" } })
  );
  assert(recipeDocs.includes("Accessibility checklist") && !recipeDocs.includes("```tsx"), `${label}: inline=docs wrong`);
  const recipeFull = textOf(
    await client.callTool({ name: "get_recipe", arguments: { task: "product-list-page", inline: "full" } })
  );
  assert(
    (recipeFull.match(/^```tsx$/gm) ?? []).length === flagship.patterns.length,
    `${label}: inline=full should embed exactly one code block per pattern`
  );

  const composed = (await client.callTool({ name: "plan_ui", arguments: { description: "quantum flux capacitor" } }))
    .structuredContent;
  assert(composed.source === "none" && composed.patterns.length === 0, `${label}: plan_ui invented a plan for nonsense`);

  const hits = (await client.callTool({ name: "search", arguments: { query: "paginated list of products" } }))
    .structuredContent.hits;
  assert(hits.length > 0 && hits.some((h) => h.id === "pagination"), `${label}: search missed pagination`);
  const popup = (await client.callTool({ name: "search", arguments: { query: "popup", kind: "pattern" } }))
    .structuredContent.hits;
  assert(popup[0]?.id === "modal", `${label}: synonym "popup" did not find modal`);

  const style = textOf(await client.callTool({ name: "get_style", arguments: { variant: "neon" } }));
  assert(style.includes("neon") && !style.includes("## glass"), `${label}: get_style(neon) returned the wrong section`);

  const { resources } = await client.listResources();
  assert(resources.some((r) => r.uri === "pattern://table"), `${label}: pattern://table resource missing`);
  assert(resources.some((r) => r.uri === "recipe://product-list-page"), `${label}: recipe resource missing`);
  const read = await client.readResource({ uri: "pattern://table" });
  assert(read.contents[0].text.includes("Data Table"), `${label}: reading pattern://table failed`);

  const { prompts } = await client.listPrompts();
  assert(prompts.some((p) => p.name === "build-page"), `${label}: build-page prompt missing`);
  const prompt = await client.getPrompt({ name: "build-page", arguments: { task: "a settings page" } });
  assert(prompt.messages[0].content.text.includes("plan_ui"), `${label}: build-page prompt malformed`);

  console.log(
    `  ${label}: v${info.version}, ${names.length} tools, ${ids.length} patterns, ${recipes.length} recipes; ` +
      `largest default get_pattern = ${largest.id} (${(largest.size / 1024).toFixed(1)} KB)`
  );
  return { patterns: ids.length, recipes: recipes.length };
}

// --- stdio ---
console.log("stdio transport");
const stdio = new Client({ name: "smoke-test", version: "1.0.0" });
await stdio.connect(new StdioClientTransport({ command: process.execPath, args: [serverPath] }));
const counts = await exercise(stdio, "stdio");
await stdio.close();

// --- HTTP on an ephemeral port: the server prints the URL it actually bound ---
console.log("http transport");
const child = spawn(process.execPath, [serverPath, "--http", "--port", "0"], { stdio: ["ignore", "ignore", "pipe"] });
try {
  const url = await new Promise((resolveUrl, rejectUrl) => {
    let stderr = "";
    const timer = setTimeout(() => rejectUrl(new Error(`http server did not report its URL within 15s. stderr:\n${stderr}`)), 15000);
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
      const match = stderr.match(/listening on (http:\/\/\S+\/mcp)/);
      if (match) {
        clearTimeout(timer);
        resolveUrl(match[1]);
      }
    });
    child.once("exit", (code) => {
      clearTimeout(timer);
      rejectUrl(new Error(`http server exited early (code ${code}). stderr:\n${stderr}`));
    });
  });
  const http = new Client({ name: "smoke-test", version: "1.0.0" });
  await http.connect(new StreamableHTTPClientTransport(new URL(url)));
  const httpCounts = await exercise(http, "http");
  await http.close();
  assert(
    httpCounts.patterns === counts.patterns && httpCounts.recipes === counts.recipes,
    "stdio and http transports served different content"
  );
} finally {
  child.removeAllListeners("exit");
  child.kill();
}

console.log(`\n✅ smoke ok (${counts.patterns} patterns, ${counts.recipes} recipes, stdio + http, flagship flow verified)`);
process.exit(0);
