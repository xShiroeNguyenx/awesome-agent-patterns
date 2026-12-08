---
id: breadcrumb
title: Breadcrumb
category: navigation
when_to_use: Show where the current page sits in a hierarchy and let the user jump back up to any ancestor.
tags: [breadcrumb, breadcrumbs, hierarchy, path, trail, navigation]
composes: []
related: [header, sidebar, tabs, dropdown-menu, pagination]
states: [full, collapsed, expanded]
a11y: [nav-landmark, aria-label, ordered-list, aria-current=page, decorative-separators, focus-on-expand]
stack: react-ts-tailwind
---

## When to use / when NOT to use

**Use** on pages three or more levels deep in a real hierarchy — folders, categories, workspace →
project → settings — placed under the [[header]] and above the page title. It complements a
[[sidebar]]: the sidebar says which area you're in, the breadcrumb says how deep.

**Don't use** on flat sites or top-level pages, to show the user's click history (that's the Back
button), or for steps in a flow. Don't use it to switch between sibling views — that's [[tabs]] — and
don't make it the only navigation on the page.

## States to handle

- **full** — the trail is short enough to show every level: root first, current page last.
- **collapsed** — more than about four levels: keep the root, the parent, and the current page; replace the middle with a single "…" control so the trail stays on one line.
- **expanded** — the user opened "…": all levels are shown inline and focus moves to the first revealed link. With very deep trails, list the hidden levels in a [[dropdown-menu]] instead of expanding inline.

## UX guidance — Do & Don't

- **Do** reflect the site hierarchy, not the route the user happened to take to get here.
- **Do** render the current page as plain text, last in the trail, visually stronger than the links.
- **Do** truncate long labels with an ellipsis and keep the full name available (title/tooltip).
- **Do** always keep the direct parent visible — it is the most used crumb.
- **Do** on narrow screens collapse harder, down to a single "back to parent" link if needed.
- **Don't** let the trail wrap onto several lines and push the page title down.
- **Don't** use icon-only crumbs (a lone home icon needs a text label) or a "You are here:" prefix.
- **Don't** link the current page to itself.

## Accessibility checklist

- Wrap the trail in `<nav aria-label="Breadcrumb">` so it is a named landmark, distinct from the main nav.
- Use an ordered list (`<ol>`/`<li>`): the order is meaningful and the item count is announced.
- Mark the last item with `aria-current="page"`.
- Separators are decorative: `aria-hidden="true"` (or CSS-generated), never read out as "slash".
- The "…" control is a real `<button>` with a descriptive `aria-label` ("Show 3 hidden levels") and `aria-expanded`.
- After expanding, move focus to the first revealed link — the button that had focus no longer exists.
- Links have a visible focus ring; truncated labels still expose their full text.

## Code (React + TS + Tailwind)

See `examples/Breadcrumb.tsx` — a six-level trail in a `nav`/`ol` that collapses to root, "…",
parent, current page. The "…" button expands the hidden levels inline and hands focus to the first
revealed link (in `useEffect`); a "Collapse path" button restores the short form. Links call
`preventDefault` in the demo only — in an app, let them navigate.

## Anti-patterns / common mistakes

- A row of `<span>`s and `>` characters with no `nav`, no list, and separators read aloud by screen readers.
- Building the trail from browser history, so the same page shows different crumbs each visit.
- Making the current page a link, or omitting it so the trail ends at the parent with no `aria-current`.
- Collapsing by hiding the parent and keeping the root — the least useful level survives.
- An "…" that is a non-focusable `<span>`, leaving keyboard users unable to reach the hidden levels.
- Dropping focus on `<body>` after expanding because the focused button was unmounted.
