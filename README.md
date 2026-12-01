# awesome-agent-patterns

[![CI](https://github.com/xShiroeNguyenx/awesome-agent-patterns/actions/workflows/ci.yml/badge.svg)](https://github.com/xShiroeNguyenx/awesome-agent-patterns/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@shiroe_nguyen/awesome-agent-patterns-mcp.svg)](https://www.npmjs.com/package/@shiroe_nguyen/awesome-agent-patterns-mcp)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![mcprush](https://img.shields.io/endpoint?url=https%3A%2F%2Fmcprush.com%2Fbadge%2Fawesome-agent-patterns-mcp%2Fshields.json)](https://mcprush.com/to/awesome-agent-patterns-mcp?ref=badge)

> A UI/UX **pattern knowledge base for AI coding agents**, served over **MCP**.
>
> Instead of inventing UI from scratch every time, an agent asked to build *"a product list page"*
> consults this server, pulls the proven patterns (table + filter + pagination + loading +
> empty-state), and assembles the page from them.

🎨 **Live demo gallery:** https://xshiroenguyenx.github.io/awesome-agent-patterns/

<a href="https://mcprush.com/to/awesome-agent-patterns-mcp?ref=badge"><img width="380" height="200" src="https://mcprush.com/badge/awesome-agent-patterns-mcp/card.svg" alt="awesome-agent-patterns MCP server" /></a>

---

## Install — connect it to your AI agent (MCP)

**No clone, no build.** The npm package bundles all pattern content, so it works out of the box.

### One command (Claude Code)

```bash
# macOS / Linux
claude mcp add awesome-agent-patterns -- npx -y @shiroe_nguyen/awesome-agent-patterns-mcp

# Windows — wrap npx in `cmd /c`, otherwise the stdio server spawns unreliably
claude mcp add awesome-agent-patterns -- cmd /c npx -y @shiroe_nguyen/awesome-agent-patterns-mcp
```

That's the whole install — no clone, no build, `npx` fetches and runs the server on first launch.

- **Scope:** defaults to your personal config. Add `--scope project` to write a shared
  [`.mcp.json`](.mcp.json) (committed to git) so your whole team gets it, or `--scope user` for all
  your projects.
- **Verify / remove:** `claude mcp list` · `claude mcp remove awesome-agent-patterns`

### One command (Codex CLI)

```bash
# macOS / Linux
codex mcp add awesome-agent-patterns -- npx -y @shiroe_nguyen/awesome-agent-patterns-mcp

# Windows — wrap npx in `cmd /c`, same as above
codex mcp add awesome-agent-patterns -- cmd /c npx -y @shiroe_nguyen/awesome-agent-patterns-mcp
```

The entry is written to `~/.codex/config.toml` (or a project-scoped `.codex/config.toml`). Manage it
with `codex mcp --help` (`list` / `remove`). The equivalent TOML block, if you'd rather edit by hand:

```toml
[mcp_servers.awesome-agent-patterns]
command = "npx"
args = ["-y", "@shiroe_nguyen/awesome-agent-patterns-mcp"]
```

### Manual config (any MCP client)

If your client isn't Claude Code, add the server to its `mcpServers` config by hand:

```jsonc
{
  "mcpServers": {
    "awesome-agent-patterns": {
      "command": "npx",
      "args": ["-y", "@shiroe_nguyen/awesome-agent-patterns-mcp"]
    }
  }
}
```

> **Windows:** spawning `npx` directly for an MCP stdio server is unreliable — wrap it in `cmd /c`:
> ```jsonc
> { "mcpServers": { "awesome-agent-patterns": {
>   "command": "cmd",
>   "args": ["/c", "npx", "-y", "@shiroe_nguyen/awesome-agent-patterns-mcp"]
> } } }
> ```

**Where to put this config**

| Client | Config location |
|---|---|
| Claude Code | `.mcp.json` in your project root (or user config) |
| Cursor | `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (global) |
| Other MCP clients | wherever the client reads `mcpServers` from |

Restart the client after editing. That's it — no install step, `npx` fetches and runs the server on
first launch.

> Prefer to install globally instead of `npx`-on-demand? Run
> `npm i -g @shiroe_nguyen/awesome-agent-patterns-mcp`, then set `"command"` to
> `awesome-agent-patterns-mcp` with empty `"args"`.

### Remote / HTTP

The same binary also speaks **Streamable HTTP**, for clients that connect to a URL instead of
spawning a process:

```bash
npx -y @shiroe_nguyen/awesome-agent-patterns-mcp --http --port 3000
# -> http://127.0.0.1:3000/mcp   (health check: /healthz)
```

It is stateless (`POST /mcp` only) and binds to loopback unless you pass `--host 0.0.0.0`. See
[DEVELOPMENT.md](DEVELOPMENT.md#over-http) before exposing it; `--help` lists every option.

### What your agent gets

Once connected, the agent has these 7 read-only tools:

| Tool | Input | Returns |
|---|---|---|
| `plan_ui` | `{ description, max_patterns? }` | **start here** — the pattern set for a described screen (a recipe when one fits, otherwise composed from search), plus the UI states and a11y concerns to cover and the next calls to make |
| `search` | `{ query, kind?, category?, limit? }` | ranked matches across patterns **and** recipes, with synonyms ("popup" → modal) |
| `list_patterns` | `{ category? }` | lightweight index (id, title, category, when-to-use, tags) |
| `get_pattern` | `{ id, variant?, include? }` | guidance + React/TS/Tailwind code for **one** style variant (default `standard`); `include: "docs"` or `"code"` for half of it |
| `list_recipes` | — | tasks → ordered pattern sets |
| `get_recipe` | `{ task, inline?, variant? }` | a recipe; `inline: "docs"` appends each pattern's guidance, `"full"` also its code |
| `get_style` | `{ variant? }` | the Tailwind tokens of a visual style, for restyling code you already have |

Also exposed: resources `pattern://<id>` and `recipe://<task>`, and a `build-page` prompt.

**Typical agent flow — two calls to a plan:** `plan_ui("product list page")` → recipe
`product-list-page` with `[table, filter, pagination, loading, empty-state, error-state]`, the
states and a11y checklist → `get_recipe(…, inline: "docs")` → `get_pattern` for each pattern it
implements.

**Responses are sized for agents.** `get_pattern` returns one variant, not five: the default
response averages about 12 KB and the largest pattern is under 29 KB (returning every variant, as
0.x did, would average 47 KB and reach 124 KB).

**Queries are matched on English keywords.** `plan_ui` and `search` do not translate; an agent
working in another language should describe the screen in English when calling them.

### Example prompts to try

Once connected, just describe the screen you want in plain language — the agent pulls the matching
recipe and patterns on its own. No need to name the tools:

| You say… | The agent does… |
|---|---|
| *"Build a product list page with filters and pagination."* | `plan_ui` → recipe `product-list-page` → table · filter · pagination · loading · empty-state · error-state |
| *"Scaffold an admin page to manage users."* | `plan_ui` → recipe `user-management` |
| *"Add a settings page."* | `plan_ui` → recipe `settings-page` |
| *"Make a multi-step signup wizard."* | `plan_ui` → recipe `multi-step-form` |
| *"Analytics dashboard with KPI cards and charts."* | `plan_ui` → recipe `analytics-dashboard` |
| *"Add a login form."* | `plan_ui` → composed: login · form · error-state |
| *"What patterns do you have for loading states?"* | `search({ query: "loading" })` |
| *"Show me the toast pattern in the glass style."* | `get_pattern({ id: "toast", variant: "glass" })` |
| *"Re-skin this table in the neon style."* | `get_style({ variant: "neon" })` |

> 💡 Tip: phrase it as the **outcome** ("a settings page with a sidebar and a form"), not the tool.
> The agent maps your request to a recipe, then assembles the page from the returned patterns.

### Upgrading from 0.x

1.0 changes the tool surface. See [CHANGELOG.md](CHANGELOG.md) for the full list; in short:
`search_patterns` is now `search`, `get_recipe`'s `inline_patterns: true` is now `inline: "full"`,
`get_pattern` returns one variant instead of all five, and the list/search tools return an object
(`{ count, patterns }`, `{ query, hits }`) instead of a bare array.

---

## What's inside

- **38 patterns** (`patterns/<id>/`) — each is a `pattern.md` (when-to-use, states, UX do/don't,
  a11y, anti-patterns) plus a self-contained React + TS + Tailwind reference component.
- **5 style variants per pattern** (190 components total) — every pattern ships a `standard` look
  plus 4 creative re-skins: **brutalism · glass · neon · neumorphism** (see
  [patterns/STYLES.md](patterns/STYLES.md)). The demo has a variant switcher; `get_pattern` takes a
  `variant`.
- **17 recipes** (`recipes/<task>.md`) — curated *task → ordered pattern set* maps. This is what turns
  "build a product list page" into the right six patterns.
- **MCP server** (`mcp-server/`) — exposes the knowledge base to agents via 7 tools, over stdio or
  Streamable HTTP.
- **Demo gallery** (`demo/`) — browse every pattern (live preview / code / docs) and the recipes,
  filter them, link to any pattern + variant, and try the planner in the browser.

| | Patterns |
|---|---|
| page | dashboard, crud, settings, profile, onboarding |
| navigation | header, sidebar, tabs, breadcrumb, dropdown-menu, command-palette, drawer |
| data-display | table, pagination, search, filter, stat-card, chart, infinite-scroll, bulk-actions |
| form | form, combobox, date-picker, file-upload, stepper |
| feedback | loading, toast, modal, empty-state, error-state, confirm-dialog, notification-center |
| auth | login |
| commerce | product-card, checkout |
| primitive | tooltip, avatar, badge |

Recipes: `product-list-page` · `crud-admin-page` · `user-management` · `order-detail-page` ·
`search-results-page` · `analytics-dashboard` · `dashboard-home` · `settings-page` ·
`profile-page` · `multi-step-form` · `onboarding-flow` · `auth-flow` · `checkout-flow` ·
`notifications-inbox` · `command-navigation` · `app-shell` · `mobile-app-shell`

**Stack:** patterns are React + TypeScript + Tailwind CSS · MCP server is TypeScript/Node ·
demo gallery is Vite + React + Tailwind.

---

## Running or contributing to the project

Cloning, building, running the demo, adding patterns, and the CI/CD setup all live in
**[DEVELOPMENT.md](DEVELOPMENT.md)**.

See also **[CHANGELOG.md](CHANGELOG.md)** for what changed in each release,
**[PLAN.md](PLAN.md)** for the original design rationale, **[CHECKLIST.md](CHECKLIST.md)** for the
initial build phases, and **[DECISIONS.md](DECISIONS.md)** for autonomous build decisions.

## License

[MIT](LICENSE) © xShiroeNguyenx
