---
id: tabs
title: Tabs
category: navigation
when_to_use: Switch between a few sibling views of the same object in place, without leaving the page.
tags: [tabs, tablist, tabpanel, segmented, navigation, sections]
composes: [badge]
related: [sidebar, settings, profile, stepper, dropdown-menu]
states: [selected, unselected, disabled, overflow]
a11y: [role=tablist, role=tab, role=tabpanel, aria-selected, roving-tabindex, arrow-keys, home-end]
stack: react-ts-tailwind
---

## When to use / when NOT to use

**Use** for 2–6 peer views of one thing — the sections of a [[settings]] or [[profile]] page, or
"Overview / Members / Invoices" on a workspace — where the user wants one view at a time and the page
context (title, header actions) stays put.

**Don't use** for steps that must happen in order — that's a [[stepper]]. Don't use tabs as top-level app
navigation (use a [[sidebar]] or [[header]]), for content users need to compare side by side, or when
there are so many sections that the row scrolls far off-screen. A tab that triggers an action instead
of showing a panel is a button, not a tab.

## States to handle

- **selected** — exactly one tab is selected; its panel is the only one visible and it is the only tab in the page tab order.
- **unselected** — visible, clickable, reachable with the arrow keys, with a hover affordance; its panel is hidden.
- **disabled** — visibly muted, not activatable, and skipped by the arrow keys; explain why nearby (plan, permission) rather than leaving a dead control.
- **overflow** — when labels don't fit, the tab row scrolls horizontally on one line; never wrap to two rows or shrink the labels.

## UX guidance — Do & Don't

- **Do** keep labels to one or two nouns and keep their order stable between visits.
- **Do** show counts in a [[badge]] only when they help choose a tab ("Invoices 2"), and keep them current.
- **Do** reflect the selected tab in the URL when tabs are a page's main structure, so reload and share keep the view.
- **Do** keep each panel's state (scroll, form input) when the user switches away and back.
- **Don't** mark selection with colour alone — add an underline, fill, or weight change.
- **Don't** nest tab rows inside tab panels; restructure the page instead.
- **Don't** hide a destructive or primary action inside a tab the user may never open.

## Accessibility checklist

- The container has `role="tablist"` and an accessible name (`aria-label` or `aria-labelledby`).
- Each tab is a `<button role="tab">` with `aria-selected` and `aria-controls` pointing at its panel.
- Each panel has `role="tabpanel"`, `aria-labelledby` its tab, and `tabIndex={0}` so Tab moves from the tablist into the content.
- Roving tabindex: the selected tab has `tabIndex={0}`, all others `-1` — the tablist is a single Tab stop.
- Arrow Left/Right move between tabs and wrap; Home/End jump to the first/last; disabled tabs are skipped.
- Selection follows focus (automatic activation) because panels render instantly; switch to manual activation (Enter/Space) if showing a panel triggers a slow load.
- Focus is clearly visible on tabs and on the panel.

## Code (React + TS + Tailwind)

See `examples/Tabs.tsx` — a four-tab workspace view with count badges and one disabled tab. It uses
`role="tablist"`/`tab`/`tabpanel`, roving tabindex, Arrow/Home/End handling that skips the disabled
tab, a horizontally scrolling tab row, and panels that stay mounted (`hidden`) so `aria-controls`
always resolves. Ids come from `useId`, so several instances can share a page.

## Anti-patterns / common mistakes

- Styling a row of `<div onClick>` or links as tabs with no roles — screen readers announce nothing useful.
- Leaving every tab at `tabIndex={0}`, so keyboard users must Tab through all of them to reach the panel.
- Handling arrow keys but forgetting to move DOM focus, so `aria-selected` changes while focus stays behind.
- Unmounting panels on switch and silently discarding a half-filled form.
- Using tabs for a sequential flow, where the user can jump ahead and skip required steps.
- Hard-coded panel ids that collide when the component is rendered twice.
