# Development

How to run, build, and contribute to **awesome-agent-patterns**. If you only want to *use* the
patterns from an AI agent, you don't need any of this — see the
[Install section in the README](README.md#install--connect-it-to-your-ai-agent-mcp).

---

## Quick start

```bash
npm install            # install all workspaces
npm run verify         # every gate below, in order — run this before committing

npm run build          # build the MCP server -> mcp-server/dist
npm run check:types    # typecheck every example component + the server and its tests
npm test               # unit tests (server: vitest in mcp-server/src, demo: demo/src)
npm run check:render   # mount every example in Node (enforces the demo contract)
npm run check:integrity  # frontmatter valid, 5 variants each, no dangling links
npm run build:index    # (re)generate patterns/index.json + recipes/index.json
npm run smoke          # real MCP client against the built server, over stdio and HTTP
npm run build:demo     # typecheck + bundle the demo gallery

npm run dev:demo       # open the demo gallery (Vite dev server)
```

No gate touches a database or the network (the HTTP smoke test binds an ephemeral loopback port).

**What the gates do not cover:** interactive behaviour. The render gate proves each example
*mounts once without throwing*; it does not run effects, timers or event handlers. Click through
the demo when you change an example's logic.

---

## Run the MCP server from a local clone

For development (or before publishing), point your MCP client at the built server instead of the npm
package. Run `npm run build` first, then use a config like the one in
[`.mcp.json.example`](.mcp.json.example):

```jsonc
{
  "mcpServers": {
    "awesome-agent-patterns": {
      "command": "node",
      "args": ["/absolute/path/to/awesome-agent-patterns/mcp-server/dist/index.js"]
    }
  }
}
```

### Over HTTP

```bash
node mcp-server/dist/index.js --http --port 3000    # http://127.0.0.1:3000/mcp
node mcp-server/dist/index.js --help                # all options
```

The HTTP transport is **stateless** Streamable HTTP: `POST /mcp` only, a fresh server per request,
plus `GET /healthz`. It binds to `127.0.0.1` by default and, while bound to loopback, rejects any
`Host` header that does not name loopback. To expose it, pass `--host 0.0.0.0` and put it behind a
reverse proxy that terminates TLS; the server has no authentication because it only serves public,
read-only content. Browser clients need `--cors-origin <origin>`.

---

## How to add a pattern

1. Create `patterns/<id>/pattern.md` following **[patterns/SCHEMA.md](patterns/SCHEMA.md)** (frontmatter + 6 sections).
2. Add `patterns/<id>/examples/<Component>.tsx` — a **default-export component with zero required
   props**, importing only from `react`, Tailwind classes only, SSR-safe initial render.
3. Add the four style variants next to it: `brutalism.tsx`, `glass.tsx`, `neon.tsx`,
   `neumorphism.tsx`, using the tokens in **[patterns/STYLES.md](patterns/STYLES.md)**.
4. Update `composes` / `related` on related patterns (and a recipe if relevant).
5. If people call it by another name, add that word to `SYNONYMS` in
   [`mcp-server/src/search.ts`](mcp-server/src/search.ts).
6. Run `npm run verify`.

The MCP server discovers new patterns automatically on its next start — no server code changes.
Invalid frontmatter is never silently defaulted: `check:integrity` fails naming the file and field,
and a running server skips the file and says so on stderr.

---

## Project layout

```
patterns/<id>/pattern.md + examples/*.tsx   # the knowledge base content
patterns/SCHEMA.md, patterns/STYLES.md      # frontmatter contract, style tokens
recipes/<task>.md                           # task -> ordered pattern set
mcp-server/src/
  schema.ts     # frontmatter contract (zod) + reference checks        — pure
  search.ts     # tokenizer, synonyms, ranked search, id suggestions   — pure
  planner.ts    # description -> pattern set (plan_ui)                  — pure
  render.ts     # markdown rendering of patterns / recipes / styles    — pure
  cli.ts        # argv parsing                                         — pure
  loader.ts     # reads content from disk through schema.ts
  tools.ts      # MCP tools, resources and the prompt
  server.ts     # builds a registered McpServer
  http.ts       # stateless Streamable HTTP transport
  index.ts      # the binary: stdio by default, --http for HTTP
  *.test.ts     # vitest, next to the file under test
demo/src/App.tsx, route.ts                  # the gallery (auto-discovers patterns)
scripts/{build-index,check-integrity,render-check}.ts, smoke-mcp.mjs, smoke-published.mjs
```

`scripts/` and the demo import the server's own `loader` / `search` / `planner` modules, so the
index, the integrity check and the demo's Planner page cannot drift from what the server serves.

---

## CI/CD

Three GitHub Actions workflows ([`.github/workflows/`](.github/workflows/)):

- **CI** (`ci.yml`) — on every push/PR: build server, typecheck, unit tests, render gate, integrity, MCP smoke, demo build.
- **Pages** (`pages.yml`) — on push to `main`: build the demo and deploy to GitHub Pages.
- **Release** (`release.yml`) — on a `v*` tag: checks the tag matches the package version, re-runs the gates, publishes to npm, creates a GitHub Release.

**One-time setup:**

1. **npm publishing** — create an npm [Automation token](https://docs.npmjs.com/creating-and-viewing-access-tokens), then add it as repo secret **`NPM_TOKEN`** (Settings → Secrets and variables → Actions).
2. **Pages** — Settings → Pages → Source = **GitHub Actions**.

**Cut a release** — the order matters: commit and push `main` first, tag afterwards. Tagging before
the push makes CI build the old commit with the old version.

```bash
# 1. bump "version" in package.json, mcp-server/package.json and demo/package.json, update CHANGELOG.md
# 2. commit + push main
git push origin main
# 3. only then tag
git tag v1.0.0
git push origin v1.0.0      # triggers npm publish + GitHub Release
```
