---
id: drawer
title: Drawer / Side Panel
category: navigation
when_to_use: Slide a panel in from the screen edge for mobile navigation or a detail/edit view that keeps the page behind it in context.
tags: [drawer, side-panel, sheet, off-canvas, slide-over, mobile-nav, overlay]
composes: []
related: [modal, sidebar, header, form, crud]
states: [closed, open]
a11y: [role=dialog, aria-modal, aria-labelledby, focus-trap, esc-close, restore-focus, scroll-lock]
stack: react-ts-tailwind
---

## When to use / when NOT to use

**Use** for content that is taller than it is wide and benefits from staying next to the page: the
[[sidebar]] navigation collapsed behind a [[header]] menu button on small screens, a row's details in a
[[crud]] list, or a short edit [[form]] where the user wants to glance back at the list underneath.

**Don't use** a drawer for a yes/no decision — that's a [[modal]] or [[confirm-dialog]]. Don't use it
for long multi-step flows or anything that needs a shareable URL; give those a page. On wide screens
don't hide primary navigation in a drawer when a persistent [[sidebar]] fits. Never open a drawer from
inside another drawer.

## States to handle

- **closed** — nothing rendered; the trigger is visible, focusable, and is where focus returns.
- **open** — the panel slides in from its edge over a dimmed overlay, focus moves into it, the page behind stops scrolling, and Tab cycles inside the panel only.

If the panel holds a form, treat unsaved edits as a guard on closing (confirm before discarding) rather
than as a separate visual state.

## UX guidance — Do & Don't

- **Do** pick the edge by meaning: navigation from the start edge (left in LTR), details/edit from the end edge, where the eye already is after clicking a row.
- **Do** offer three ways out: Esc, clicking the overlay, and a visible close button in the panel header.
- **Do** cap the width (`w-80`–`max-w-md`) and use `max-w-[85vw]` so a sliver of page stays visible and tappable on phones.
- **Do** pin the header and the action footer; only the body scrolls.
- **Do** keep the slide short (about 200ms) and drop it under `prefers-reduced-motion`.
- **Don't** close on overlay click when the form inside is dirty without asking first.
- **Don't** put the only copy of critical navigation in a drawer on desktop.
- **Don't** let the page behind scroll or take focus while the drawer is open.

## Accessibility checklist

- The panel has `role="dialog"`, `aria-modal="true"`, and `aria-labelledby` pointing at its visible title.
- Focus moves into the panel on open and is trapped: Tab from the last control wraps to the first, Shift+Tab from the first wraps to the last.
- Esc closes it; so do the overlay and a close button with an accessible name (`aria-label="Close panel"`).
- On close, focus returns to the exact trigger that opened it (remember which one when there are several).
- Background scroll is locked while open and the previous `overflow` value is restored on close.
- Navigation inside is a labelled `<nav>` with `aria-current="page"` on the current link; form fields have real `<label>`s.
- Listeners and `document` access live in an effect, cleaned up on unmount.

## Code (React + TS + Tailwind)

See `examples/Drawer.tsx` — two triggers open the same `DrawerPanel` from different edges: a left
navigation menu and a right "Edit profile" form with a pinned footer. The panel is an inline
`fixed inset-y-0` element (no portal) that slides with a `translate-x` transition, focuses itself on
open, traps Tab, locks body scroll, closes on Esc / overlay / close button, and hands focus back to
the trigger that opened it. It unmounts immediately on close (no exit animation).

## Anti-patterns / common mistakes

- Animating with `left`/`width` instead of `transform`, causing layout thrash and janky slides.
- Rendering the panel off-screen but still mounted and focusable, so keyboard users tab into invisible controls.
- Restoring focus to a hard-coded element instead of the trigger that actually opened the drawer.
- Setting `overflow: hidden` on the body and never restoring it when the drawer unmounts by another route.
- Re-running the focus effect on every parent render (unstable `onClose` in the dependency list), which yanks focus out of the field being typed in.
- Reaching for `createPortal` when an inline fixed-position panel works and keeps the component react-only.
