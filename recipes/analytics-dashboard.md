---
task: analytics-dashboard
title: Analytics / KPI dashboard
patterns: [dashboard, header, sidebar, stat-card, chart, table, loading, empty-state, error-state]
tags: [analytics, dashboard, kpi, metrics, charts, reporting]
---

## Goal

Answer "how are we doing, and compared to what?" at a glance for a chosen period, then let the user
drill from the headline numbers into the trend and the underlying rows.

## Pattern composition (order matters)

1. **[[dashboard]]** — the responsive widget grid; it defines the reading order: totals → trends → detail.
2. **[[header]]** — page title plus the **global date-range and segment controls** that drive every widget.
3. **[[sidebar]]** — navigation between reports; collapses on narrow screens so the charts keep their width.
4. **[[stat-card]]** — a row of 3-5 KPIs: value, unit, delta against the previous period, and what the delta is compared to.
5. **[[chart]]** — the trend behind the KPIs. One question per chart; every chart has a title, axis labels and a text summary.
6. **[[table]]** — the breakdown (top pages, top customers) that the chart aggregates; sortable and exportable.
7. **[[loading]]** — a skeleton **per widget**, sized like the final widget so nothing jumps.
8. **[[empty-state]]** — per widget: *no data in this range* (widen the range) vs *nothing tracked yet* (setup CTA).
9. **[[error-state]]** — per widget, inline with Retry. One failed query must not blank the page.

## Data/state flow notes

- Global state `{ range, compareTo, segment }` lives in the URL; each widget derives its own query from it and owns its own `status`.
- Widgets fetch independently and in parallel. Key every request by the filter state and **drop responses for a superseded range**.
- Do the aggregation on the server. Send the timezone and the bucket size (hour / day / week) with the request.
- While refetching, keep the previous numbers visible and dimmed; do not flash back to skeletons on every range change.

## Edge cases to not forget

- **Out-of-order responses** — the classic bug: the user switches 7d → 30d → 7d quickly and the slow 30d response lands last, so the page shows 30-day numbers under a "Last 7 days" label.
- **Zero is not "no data"**: a real `0` renders as 0; a missing bucket renders as a gap. Never draw missing as zero.
- **Delta with a zero baseline** is not `Infinity%` or `NaN%` — show "—" or "New".
- **Incomplete current period**: today's bucket is partial, so mark it or the line always appears to crash at the end.
- **Timezone boundaries**: "today" on the server and in the browser differ; state which one the dashboard uses.
- **Truncated axes** exaggerate change — start bar charts at zero.
- **Color is not the only signal** for up/down: add an arrow and a sign. Give each chart a table alternative for screen readers.
- **Large numbers** need consistent abbreviation (12.4K) with the exact value available on hover and focus.
