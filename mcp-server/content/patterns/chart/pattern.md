---
id: chart
title: Chart Container
category: data-display
when_to_use: Frame any chart with a title, range selector, legend, text alternative and loading/empty/error states, whatever library draws the marks.
tags: [chart, graph, bar-chart, line-chart, legend, data-viz, analytics, svg]
composes: [loading, empty-state, error-state]
related: [stat-card, dashboard, table, filter, date-picker, tabs, tooltip]
states: [loading, empty, error, populated]
a11y: [role=img, text-alternative, data-table-fallback, aria-pressed, colour-not-only, aria-busy]
stack: react-ts-tailwind
---

## When to use / when NOT to use

**Use** whenever a chart appears in a product UI. This pattern is the frame, not the charting library: the
title that says what is plotted, the control that picks the range, the legend, the non-visual alternative,
and what the card shows while there is nothing to plot. Swap the inner SVG for any library and keep the frame.

**Don't use** a chart for one or two numbers — that is a [[stat-card]]. Don't chart data people need to
look up or copy exactly; give them a [[table]]. Never put two y-scales on one plot: split it into two
charts on a [[dashboard]] instead.

## States to handle

- **loading** — a skeleton with the chart's final height (see [[loading]]); the header and range selector stay visible and usable.
- **empty** — the query worked but the range has no data: explain it in the plot area and suggest a next step (see [[empty-state]]). Do not draw empty axes.
- **error** — the request failed: message plus Retry inside the plot area (see [[error-state]]); keep the title so the user knows what failed.
- **populated** — title, subtitle stating unit and range, legend, the plot, and a way to reach the exact values.

## UX guidance — Do & Don't

- **Do** write a title that names the measure and a subtitle that names unit and period ("Visits per day, last 7 days").
- **Do** keep the range selector in the card header and reflect the choice in the subtitle; larger [[filter]] or [[date-picker]] controls belong above a group of charts.
- **Do** start bar charts at zero, use few gridlines, and round the axis maximum to a readable number.
- **Do** show a legend for two or more series and keep each series' colour fixed when the range or filters change.
- **Do** reserve the chart's height in every state so switching ranges never shifts the page.
- **Don't** rely on hover for values: hover readouts are a pointer convenience, and the table view is the complete source.
- **Don't** distinguish series by hue alone — add a second cue (solid vs outlined, direct labels) and test in greyscale.
- **Don't** label every bar or point; label the axis and let the table carry the detail.

## Accessibility checklist

- The plot is a single `role="img"` named by the card title (`aria-labelledby`) and described by a short written summary (`aria-describedby`) of totals and peaks.
- A real data `table` with `caption`, column and row headers is always in the DOM — visually hidden by default, revealed by a "Show data table" toggle button that exposes `aria-pressed`.
- Range options are real buttons in a labelled `role="group"`, each with `aria-pressed`, reachable by Tab with a visible focus ring.
- Series are distinguishable without colour (fill style and legend text), and marks keep at least 3:1 contrast against the surface.
- Loading sets `aria-busy` and a `role="status"` message; errors use `role="alert"`; legend swatches are `aria-hidden`.

## Code (React + TS + Tailwind)

See `examples/Chart.tsx` — a card with title, 7/30/90-day range selector, legend, and a hand-drawn inline SVG
grouped bar chart (pure `niceMax` axis rounding, no chart library). It has a hover readout, a generated
summary, a toggleable data table that stays available to screen readers, and loading / empty / error states.

## Anti-patterns / common mistakes

- A bare `<svg>` or `<canvas>` with no name, summary or table — invisible to assistive technology.
- Tooltips as the only way to read values, which fails on touch and keyboard.
- A spinner that collapses the card, then a chart that pushes the page down when it arrives.
- Empty axes or a flat zero line for "no data", indistinguishable from real zeros.
- Dual y-axes, truncated bar baselines, or 3D effects that distort the comparison.
- Recolouring series when a filter removes one, so "blue" means something different after each click.
- Importing a heavy charting library for one static sparkline-sized chart.
