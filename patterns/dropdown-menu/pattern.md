---
id: dropdown-menu
title: Dropdown Menu (actions menu)
category: navigation
when_to_use: Tuck a short list of secondary actions for one object behind a single trigger button.
tags: [dropdown, menu, actions, kebab, overflow, context-menu, popover]
composes: []
related: [confirm-dialog, table, bulk-actions, combobox, command-palette, header, tooltip]
states: [closed, open, item-active, item-disabled]
a11y: [aria-haspopup, aria-expanded, role=menu, role=menuitem, arrow-keys, esc-close, outside-click-close, restore-focus]
stack: react-ts-tailwind
---

## When to use / when NOT to use

**Use** for 3–8 secondary actions on one object — the "⋯" or "Actions" button on a [[table]] row, a
card, or the account button in a [[header]] — when showing every action as its own button would
crowd the layout.

**Don't use** to pick a value for a form field — that's a native `<select>` or a [[combobox]]; menu
roles tell assistive tech "these are commands", not "this is an input". Don't hide the primary action
in a menu, don't use it for one or two actions (show the buttons), and for a long, searchable command
list use a [[command-palette]]. Actions on many selected rows belong in [[bulk-actions]].

## States to handle

- **closed** — only the trigger is rendered; `aria-expanded="false"`; the menu is not in the DOM.
- **open** — the menu appears next to the trigger, the first enabled item receives focus, and the trigger shows a pressed/open style.
- **item-active** — the item under keyboard focus or the pointer is highlighted; hover and focus share one highlight so there are never two.
- **item-disabled** — muted, not activatable, skipped by the arrow keys, with a short reason ("No permission"); prefer this to removing the item when users expect it to exist.

## UX guidance — Do & Don't

- **Do** label items with a verb ("Rename", "Duplicate") and keep the order stable across objects.
- **Do** put the destructive item last, visually separated, in a danger colour — and route it through a [[confirm-dialog]] rather than acting immediately.
- **Do** close the menu after an item is chosen and return focus to the trigger.
- **Do** keep the menu inside the viewport: flip it above or align to the other edge when there's no room.
- **Don't** open on hover — it misfires on the way past and has no touch or keyboard equivalent.
- **Don't** nest submenus more than one level; past that, use a dialog or a page.
- **Don't** put inputs, toggles with long explanations, or other rich content in a `role="menu"`.

## Accessibility checklist

- The trigger is a `<button>` with `aria-haspopup="menu"`, `aria-expanded`, and `aria-controls` while open; icon-only triggers need an `aria-label`.
- The popup has `role="menu"` labelled by the trigger; items are `role="menuitem"` buttons with `tabIndex={-1}`; dividers are `role="separator"`.
- Enter/Space/click/Arrow Down open on the first item; Arrow Up opens on the last.
- Arrow Up/Down move focus and wrap, Home/End jump to the ends, typing a letter jumps to the next matching item.
- Esc closes and returns focus to the trigger; so does choosing an item. Outside click and Tab close without stealing focus back.
- Disabled items use the `disabled`/`aria-disabled` state, never just grey text.
- Document listeners are attached in an effect only while the menu is open, and removed on close.

## Code (React + TS + Tailwind)

See `examples/DropdownMenu.tsx` — an "Actions" button on a file row opens a five-item menu with one
disabled item and a separated destructive "Delete". It implements `aria-haspopup`/`aria-expanded`,
`role="menu"`/`menuitem`, Arrow/Home/End/type-ahead navigation, Esc and outside-click close, and
focus return to the trigger. The menu is absolutely positioned inside a `relative` wrapper (no
portal); the chosen action is announced in a `role="status"` line.

## Anti-patterns / common mistakes

- Using `role="menu"` for site navigation links or a value picker — it changes how screen readers interact.
- Opening the menu but leaving focus on the trigger, so arrow keys scroll the page instead.
- Forgetting to return focus on Esc, dropping keyboard users at the top of the document.
- A `document` click listener registered during render (breaks SSR) or never removed (leaks, closes other menus).
- Deleting immediately from a menu item that sits one pixel below "Duplicate".
- Clipping the menu inside an `overflow: hidden` table or card so half the items are unreachable.
