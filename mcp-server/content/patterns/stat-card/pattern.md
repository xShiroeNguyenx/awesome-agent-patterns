---
id: stat-card
title: Stat Card / KPI Tile
category: data-display
when_to_use: Surface a handful of headline numbers with their change vs the previous period at the top of a dashboard or report.
tags: [stat, kpi, metric, tile, sparkline, delta, dashboard]
composes: [loading]
related: [dashboard, chart, error-state, empty-state, badge, tooltip]
states: [loading, error, no-data, populated]
a11y: [dl-semantics, delta-not-colour-only, sparkline-text-alternative, aria-busy, role=alert]
stack: react-ts-tailwind
---

## When to use / when NOT to use

**Use** for the three to six numbers a reader checks first on a [[dashboard]]: one label, one value, how it
moved against a named comparison period, and optionally a tiny trend line. A stat card answers "how are we
doing?" at a glance and links onward to the detail.

**Don't use** when the reader needs to compare many points or see the shape of the data — that is a
[[chart]]. Don't use tiles for more than about six metrics (it becomes a [[table]]), and don't wrap a
plain count in a card just to fill space; a number without a comparison rarely deserves a tile.

## States to handle

- **loading** — skeleton tiles with the same footprint as real ones (see [[loading]]), so the row does not jump when data lands; the region is marked busy and announces "Loading metrics".
- **error** — the request failed: say so in the tile row and offer Retry (see [[error-state]]). Never show stale or zeroed numbers as if they were current.
- **no-data** — the query succeeded but there is nothing for this period: show an em dash with "No data for this period", and omit the delta and sparkline. This is not the same as a real `0`.
- **populated** — label, value, delta badge with direction icon and the comparison period, optional sparkline.

## UX guidance — Do & Don't

- **Do** name the comparison period next to the delta ("vs previous 30 days"). A bare "+12%" is meaningless.
- **Do** separate direction from sentiment: churn going down is good news. Decide "good/bad" per metric, not from the sign.
- **Do** format values for humans (`$48,200`, `2.1%`) and use tabular figures so digits don't shift between refreshes.
- **Do** keep every tile the same structure and height; put the most important metric first.
- **Don't** signal the delta with red/green alone — pair the colour with an arrow and a signed number.
- **Don't** give sparklines axes, gridlines or legends; they show shape only. If the reader needs values, link to the chart.
- **Don't** show a delta when the previous period is zero or missing; "+∞%" and "NaN%" are bugs, not data.

## Accessibility checklist

- Mark the row up as a description list (`dl` with `dt` label and `dd` value) so label and value are programmatically associated.
- The delta is conveyed three ways: an arrow shape, a signed number, and a visually hidden sentence ("Up 12.4% vs previous 30 days") for screen readers.
- Each sparkline is `role="img"` with an `aria-label` describing the trend in words; if it adds nothing beyond the delta, hide it with `aria-hidden` instead.
- While loading, set `aria-busy` on the region and expose a `role="status"` message; skeleton blocks are `aria-hidden`.
- The error message uses `role="alert"`, and Retry is a real, focusable button with a visible focus ring.
- Text on tinted delta chips still meets 4.5:1 contrast.

## Code (React + TS + Tailwind)

See `examples/StatCard.tsx` — a responsive row of four KPI tiles with a state switcher (populated / loading /
error / no-data), per-metric "good direction", an arrow + signed delta with a screen-reader sentence, and a
hand-rolled inline SVG sparkline computed by a pure `sparkPoints` function.

## Anti-patterns / common mistakes

- Colour-only deltas: green and red text with no arrow or sign, unreadable for colour-blind users and in greyscale.
- Treating "up" as always good, so a rising churn or error rate is painted green.
- Rendering `0` (or the last cached value) when the request failed or returned no rows.
- A spinner in place of the tiles, causing layout shift when the numbers arrive.
- Sparklines that share no scale or period with the delta beside them, so the two tell different stories.
- Truncating the value ("$48,2…") instead of abbreviating it properly ("$48.2K").
