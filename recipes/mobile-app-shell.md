---
task: mobile-app-shell
title: Mobile app shell / responsive navigation
patterns: [header, drawer, breadcrumb, tabs]
tags: [mobile, responsive, navigation, hamburger, drawer, layout]
---

## Goal

Give a small-screen app a navigation frame that always answers "where am I, how do I go back, and
how do I get elsewhere" while leaving nearly the whole viewport to the content.

## Pattern composition (order matters)

1. **[[header]]** — a compact top bar: menu or back button on the left, page title in the middle, at most two actions on the right.
2. **[[drawer]]** — the full navigation behind the menu button, sliding over the content with a scrim; closes on scrim tap, Escape and route change.
3. **[[breadcrumb]]** — collapsed to a **single back link to the parent** at this width; the full trail returns on wider screens.
4. **[[tabs]]** — the 3-5 top-level destinations as a bottom tab bar, or in-page section tabs that scroll horizontally. Not both stacked on one screen.

## Data/state flow notes

- State: `{ drawerOpen, activeTab }` — and `activeTab` is **derived from the route**, never stored separately.
- One navigation config feeds the drawer, the tab bar and the desktop sidebar. Bottom tabs take the top destinations; the rest live in the drawer.
- The header shows the menu button on top-level routes and a back button on nested ones — decide from route depth, not per page by hand.
- Opening the drawer pushes a history entry so the system Back gesture closes it instead of leaving the page.
- Each tab keeps its own scroll position and nested stack; tapping the already-active tab returns to its root.

## Edge cases to not forget

- **Drawer still open after navigating** — the classic bug: the user taps a link, the route changes underneath, and the drawer keeps covering the new page. Close it on every route change.
- **Background scrolls behind the open drawer**: lock body scroll, and restore the exact scroll position on close.
- **`100vh` is wrong on mobile**: the browser's address bar makes a bottom tab bar sit off-screen. Use `100dvh`.
- **Safe areas**: pad the header and the bottom bar with `env(safe-area-inset-*)` so the notch and home indicator do not cover them.
- **On-screen keyboard**: a fixed bottom bar must not ride up over the focused input — hide it while the keyboard is open.
- **Touch targets** are at least 44×44 px; three icons crammed into the header are not.
- **Long titles** truncate with an ellipsis instead of pushing the actions off-screen.
- **Rotating or resizing past the breakpoint** with the drawer open must not leave a scrim and a scroll lock over the desktop layout.
- **Focus**: trap it in the open drawer, return it to the menu button on close, and mark the current destination with `aria-current="page"`.
