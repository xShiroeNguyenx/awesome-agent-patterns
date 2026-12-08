---
id: combobox
title: Combobox / Autocomplete Select
category: form
when_to_use: Let the user pick one value from a long or remote list by typing to filter and choosing with keyboard or mouse.
tags: [combobox, autocomplete, select, typeahead, listbox, picker]
composes: []
related: [form, search, filter, dropdown-menu, command-palette, loading]
states: [closed, open, loading, no-results, selected]
a11y: [role=combobox, role=listbox, aria-activedescendant, aria-expanded, keyboard-nav, live-region]
stack: react-ts-tailwind
---

## When to use / when NOT to use

**Use** as a field in a [[form]] or a [[filter]] bar when there are too many options to scan (roughly
more than 10–15) or when options come from a server: countries, assignees, tags, products.

**Don't use** for a handful of options — a native `<select>` or radio group is faster and works better
on mobile. Don't use it for free-text lookup that navigates to results (that's [[search]]), for a list
of actions (that's a [[dropdown-menu]]), or for app-wide commands ([[command-palette]]).

## States to handle

- **closed** — just a text input with a toggle; shows the committed value or a placeholder.
- **open** — the list is shown under the input, filtered by the typed text, with one option highlighted.
- **loading** — options are being fetched: show an inline "Searching…" row inside the popup (see [[loading]]), keep the input editable, and drop responses for outdated queries.
- **no-results** — nothing matches: say so, echo the query, and suggest a fix; don't just close the popup.
- **selected** — a value is committed: the input shows its label, the popup closes, and clearing is one action away.

## UX guidance — Do & Don't

- **Do** keep DOM focus in the input the whole time; arrows move a visual highlight, typing keeps filtering.
- **Do** support ↓/↑ (open, then move, wrapping), Enter (commit the highlighted option), Esc (close; a second Esc clears), and Tab (leave the field).
- **Do** debounce remote queries and cancel stale ones so a slow early response can't overwrite a newer one.
- **Do** show all options again when the user reopens a field that already has a value.
- **Don't** leave typed text that isn't a real option in the field on blur — commit an exact match or revert, so the form never submits a value that only looks selected.
- **Don't** let Enter submit the surrounding form while the popup is open with a highlighted option.
- **Don't** steal focus on option click (handle `mousedown` with `preventDefault`), or the blur closes the list before the click lands.

## Accessibility checklist

- The input has `role="combobox"`, a visible label, `aria-expanded`, `aria-controls` pointing at the list, and `aria-autocomplete="list"`.
- The popup is `role="listbox"` with `role="option"` children; the highlighted option is referenced by `aria-activedescendant` and has `aria-selected="true"`.
- Arrow keys, Enter, and Esc work as described; the highlighted option is scrolled into view.
- Result count, "Searching…", and "No results" are announced through an always-mounted `aria-live="polite"` region; the list sets `aria-busy` while loading.
- The toggle button is out of the tab order (`tabIndex={-1}`) with an accessible name; the clear button is reachable and labeled.
- Focus ring on the input is visible; highlight is not conveyed by colour alone in low-contrast themes (use fill + weight).

## Code (React + TS + Tailwind)

See `examples/Combobox.tsx` — a "Country" combobox over inline sample data: type-to-filter with a
simulated debounced async search (stale requests cancelled in the effect cleanup), a `loading` row,
a `no-results` message, arrow/Enter/Esc handling, commit-or-revert on blur, and a clear button.

## Anti-patterns / common mistakes

- Moving real focus into the list items, so typing stops filtering and screen readers lose the input.
- A `div` with click handlers and no `role="combobox"`/`listbox`/`option`, invisible to assistive tech.
- Racing requests: rendering whichever response arrives last instead of the one for the current query.
- Closing the popup on no results, leaving the user unsure whether anything happened.
- Using it for 4 options where a native select would do, or rebuilding the native select badly on mobile.
- Accepting arbitrary text as a value when the field is meant to be a strict choice.
