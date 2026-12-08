# Changelog

All notable changes to this project. Versions follow [semver](https://semver.org/); the version is
the one in `mcp-server/package.json` (the published npm package).

## 1.0.1

### Fixed

- **The server starts when a host builds only the `mcp-server` folder.** Managed MCP hosting
  builds the package folder from a commit, and `patterns/` and `recipes/` are not there. The
  bundled copy in `mcp-server/content/` was generated only at pack time, so the hosted server
  found no patterns and exited with code 1. The copy is now committed, and `bundle-content` keeps
  it when the sources are not beside it instead of deleting it first. The npm package is
  unchanged apart from its version.

### Added

- **`npm run check:bundle`**, run by `verify` and CI, fails when `mcp-server/content/` differs from
  `patterns/` + `recipes/`. Refresh the copy with `npm run bundle:content -w mcp-server`.

## 1.0.0

A rework of the MCP server around what an agent actually spends: tokens and round-trips. The tool
surface changed, so this is a major version.

### Breaking

- **`get_pattern` returns one style variant, not all five.** Pass `variant`
  (`standard` | `brutalism` | `glass` | `neon` | `neumorphism`, default `standard`). The default
  response now averages about 12 KB (largest: 29 KB); returning every variant averaged 47 KB and
  reached 124 KB for the largest pattern.
- **`search_patterns` is replaced by `search`**, which covers recipes as well as patterns.
- **`get_recipe`'s `inline_patterns: boolean` is replaced by `inline: "none" | "docs" | "full"`.**
  `"docs"` appends each pattern's guidance without code; `"full"` also appends one variant's code.
- **`list_patterns`, `list_recipes` and `search` return an object** (`{ count, patterns }`,
  `{ count, recipes }`, `{ query, hits }`) rather than a bare JSON array.
- **An unknown pattern or recipe id is an error result** (`isError: true`) instead of a normal
  text response.
- **Invalid frontmatter is no longer defaulted.** A pattern with a missing or unknown `category`,
  an `id` that differs from its folder, or any other invalid field is skipped by the server (with
  the reason on stderr) and fails `check:integrity`. Previously it was served as `uncategorized`.

### Added

- **`plan_ui`** — describe a screen in plain English and get the pattern set to build it from: a
  curated recipe when one fits, otherwise patterns found by search plus the primitives they
  compose. Returns the UI states and accessibility concerns to cover and the next calls to make.
  Deterministic; no model call.
- **`get_style`** — the Tailwind tokens of a visual style, for restyling existing code without
  fetching another full variant.
- **Streamable HTTP transport** — `--http [--port] [--host] [--cors-origin] [--allowed-host]`.
  Stateless (`POST /mcp`, `GET /healthz`), loopback by default with a Host-header check.
  `--help` and `--version` flags.
- **22 new patterns**, each with all five style variants: `form`, `combobox`, `date-picker`,
  `file-upload`, `stepper`, `tabs`, `breadcrumb`, `dropdown-menu`, `command-palette`, `drawer`,
  `tooltip`, `stat-card`, `chart`, `avatar`, `badge`, `infinite-scroll`, `bulk-actions`,
  `confirm-dialog`, `notification-center`, `settings`, `profile`, `onboarding`. 38 patterns and
  190 example components in total.
- **A `form` category.**
- **11 new recipes**: `settings-page`, `multi-step-form`, `user-management`,
  `analytics-dashboard`, `search-results-page`, `profile-page`, `onboarding-flow`,
  `order-detail-page`, `notifications-inbox`, `command-navigation`, `mobile-app-shell`. 17 in total.
- **Search that ranks**: whole-word matching with light stemming, stopwords, rarity weighting, a
  synonym table ("popup" → modal, "wizard" → stepper), and `kind` / `category` / `limit` filters.
- **Structured output**: list, search and plan tools declare an `outputSchema` and return
  `structuredContent`. Every tool is annotated read-only.
- **Server `instructions`**, resources (`pattern://<id>`, `recipe://<task>`) and a `build-page`
  prompt.
- "Did you mean" suggestions for a mistyped id.
- `category` filter on `list_patterns`.
- Demo gallery: pattern filter, shareable links to any pattern / variant / tab, dark mode, a
  Planner page running the same planner as `plan_ui`, a mobile layout, and per-example code
  splitting (the main bundle went from about 1 MB to about 240 KB).
- Unit tests (vitest) for the server and the demo router, and an `npm run verify` that runs every
  gate.

### Changed

- The server version reported to clients is read from `package.json` instead of being hardcoded.
- The 16 original patterns link to the new ones through `related`.
- `check:integrity` also checks `[[id]]` links in pattern and recipe bodies, that every pattern has
  all five variants, and that search synonyms point at real patterns.
- The smoke test covers every tool, the resources and the prompt, over both stdio and HTTP.
- The release workflow refuses to publish when the tag does not match the package version, and
  runs the unit tests.
- Requires `@modelcontextprotocol/sdk` ^1.29.

## 0.1.0

Initial release: 16 patterns × 5 style variants, 6 recipes, 5 tools over stdio, demo gallery.
