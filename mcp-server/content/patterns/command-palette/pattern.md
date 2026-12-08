---
id: command-palette
title: Command Palette
category: navigation
when_to_use: Give keyboard-first users one Ctrl/Cmd+K launcher to jump to any page or run any action by typing.
tags: [command-palette, cmdk, launcher, shortcut, quick-actions, spotlight, keyboard]
composes: [search]
related: [modal, combobox, dropdown-menu, header, empty-state]
states: [closed, open, filtering, no-results]
a11y: [role=dialog, aria-modal, role=combobox, aria-activedescendant, role=listbox, keyboard-nav, esc-close, restore-focus]
stack: react-ts-tailwind
---

## When to use / when NOT to use

**Use** when the app has more destinations and actions than the [[header]] and [[sidebar]] can show, and
repeat users would rather type than hunt: jump to a page, run "Create project", toggle a preference.
It is an accelerator layered on top of normal navigation, opened with Ctrl/Cmd+K from anywhere.

**Don't use** it as the only way to reach a feature — every command must also exist in visible UI,
because new users never discover a shortcut. Don't use it to search content (records, documents) with
paging and facets; that's a [[search]] page. For choosing one value inside a form use a [[combobox]];
for a handful of actions on one object use a [[dropdown-menu]].

## States to handle

- **closed** — nothing rendered except a visible trigger that shows the shortcut hint; the global shortcut is live.
- **open** — dialog over a dimmed page, input focused and empty, showing recent commands first, then every group; the first item is active.
- **filtering** — each keystroke narrows the list instantly, groups with no matches disappear, and the active item resets to the first result.
- **no-results** — the list is replaced by a short message that echoes the query and suggests a next step; Enter does nothing.

## UX guidance — Do & Don't

- **Do** filter synchronously on a local list; a palette that waits on the network feels broken. Debounce only remote sources.
- **Do** show recent commands on the empty query so the palette is useful before the user types.
- **Do** group results under headings and show each command's own shortcut on the right, so the palette teaches shortcuts.
- **Do** wrap arrow navigation at both ends and keep the active item scrolled into view.
- **Do** close on run, and make Ctrl/Cmd+K a toggle so the same keys dismiss it.
- **Don't** run destructive commands straight from Enter — open a [[confirm-dialog]] first.
- **Don't** steal Ctrl/Cmd+K where it already means something (e.g. "insert link" inside a rich-text editor).
- **Don't** let the active highlight follow a resting mouse; update it on mouse *move* so arrow keys aren't fought by the pointer.

## Accessibility checklist

- The palette is a `role="dialog"` with `aria-modal="true"` and an accessible name.
- The input is a `role="combobox"` with `aria-controls` pointing at the `role="listbox"`, `aria-expanded`, and `aria-activedescendant` naming the active option.
- DOM focus never leaves the input; options are `role="option"` with `aria-selected`, grouped in `role="group"` labelled by their heading.
- ArrowUp/ArrowDown (wrapping), Home/End move the active option; Enter runs it; Esc closes; Tab cannot escape the dialog.
- On close, focus returns to the trigger; the result count / "No results" is announced through a polite live region.
- The active option is distinguished by more than a faint tint, and the input has a visible focus ring.
- The global `keydown` listener is attached in an effect and removed on unmount.

## Code (React + TS + Tailwind)

See `examples/CommandPalette.tsx` — a trigger button plus a global Ctrl/Cmd+K listener (registered in
`useEffect`) toggle an inline fixed-position dialog. A pure `buildSections` function returns recent +
grouped commands for an empty query, or grouped matches otherwise; the input drives
`aria-activedescendant` with the arrow keys, Enter runs the command and promotes it to "Recent", and
Esc or an overlay click closes and restores focus.

## Anti-patterns / common mistakes

- Registering the shortcut during render or at module scope — breaks SSR and leaks listeners; forgetting `preventDefault`, so the browser's own Ctrl+K fires too.
- Moving real DOM focus onto each result, so typing stops working after the first arrow key.
- Highlighting the active row visually but omitting `aria-activedescendant`/`aria-selected`, leaving screen-reader users with a silent list.
- Keeping the previous active index after the query changes, so Enter runs an item the user never saw highlighted.
- A blank panel when nothing matches, instead of an explicit no-results message.
- Hiding features behind the palette only, with no visible trigger or menu equivalent.
