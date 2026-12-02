# @shiroe_nguyen/awesome-agent-patterns-mcp

[![mcprush](https://img.shields.io/endpoint?url=https%3A%2F%2Fmcprush.com%2Fbadge%2Fawesome-agent-patterns-mcp%2Fshields.json)](https://mcprush.com/to/awesome-agent-patterns-mcp?ref=badge)

MCP server that exposes a **UI/UX pattern knowledge base** — 38 patterns × 5 style variants and
17 task recipes — to AI coding agents. Instead of inventing UI from scratch, an agent asked for
"a product list page" gets the proven pattern set, the states to handle and the accessibility
checklist, then the reference code. Part of
[awesome-agent-patterns](https://github.com/xShiroeNguyenx/awesome-agent-patterns).

## Use it

Add to your MCP client (e.g. Claude Code `.mcp.json`):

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

On Windows wrap it in `cmd /c`: `"command": "cmd", "args": ["/c", "npx", "-y", "@shiroe_nguyen/awesome-agent-patterns-mcp"]`.

The package is self-contained — the pattern/recipe content is bundled, so no extra setup is needed.

### Over HTTP

```bash
npx -y @shiroe_nguyen/awesome-agent-patterns-mcp --http --port 3000
# -> http://127.0.0.1:3000/mcp   (health check: GET /healthz)
```

Stateless Streamable HTTP (`POST /mcp`). Binds to `127.0.0.1` by default and, on loopback, rejects
`Host` headers that do not name loopback. `--host 0.0.0.0` exposes it — put it behind a TLS proxy;
there is no authentication because the content is public and read-only. Run with `--help` for
`--cors-origin` and `--allowed-host`.

## Tools

All tools are read-only.

| Tool | Input | Returns |
|---|---|---|
| `plan_ui` | `{ description, max_patterns? }` | **start here** — pattern set for a described screen, states + a11y to cover, next calls |
| `search` | `{ query, kind?, category?, limit? }` | ranked matches across patterns and recipes, with synonyms |
| `list_patterns` | `{ category? }` | lightweight index (id, title, category, when-to-use, tags) |
| `get_pattern` | `{ id, variant?, include? }` | guidance + code for one style variant (default `standard`) |
| `list_recipes` | — | tasks → ordered pattern sets |
| `get_recipe` | `{ task, inline?, variant? }` | a recipe; `inline: "docs" \| "full"` appends the patterns |
| `get_style` | `{ variant? }` | Tailwind tokens for brutalism / glass / neon / neumorphism |

Resources: `pattern://<id>`, `recipe://<task>`. Prompt: `build-page`.

`plan_ui` and `search` match English keywords; they do not translate.

## Upgrading from 0.x

- `search_patterns` → `search` (also covers recipes).
- `get_recipe { inline_patterns: true }` → `get_recipe { inline: "full" }`.
- `get_pattern` returns one variant (pass `variant`) instead of all five.
- `list_patterns`, `list_recipes` and `search` return an object (`{ count, patterns }`,
  `{ count, recipes }`, `{ query, hits }`) in `structuredContent` and as text, not a bare array.
- An unknown id is now an error result (`isError: true`) with a "did you mean" suggestion.

See the [main repo](https://github.com/xShiroeNguyenx/awesome-agent-patterns) for the full docs,
the changelog, the demo gallery, and how to add a pattern.

License: MIT
