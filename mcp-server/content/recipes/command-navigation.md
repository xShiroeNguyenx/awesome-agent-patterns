---
task: command-navigation
title: Command palette navigation (Ctrl+K)
patterns: [command-palette, header, sidebar, search]
tags: [command-palette, ctrl-k, keyboard, shortcuts, navigation, quick-search]
---

## Goal

Let keyboard-first users reach any page, record or action from anywhere in the app with one
shortcut, without replacing the visible navigation that everyone else relies on.

## Pattern composition (order matters)

1. **[[command-palette]]** — the Ctrl/Cmd+K dialog: one input, grouped results (Pages, Recent, Actions, Records), full arrow-key and Enter operation.
2. **[[header]]** — hosts the visible trigger: a search-looking button showing the shortcut hint. The shortcut alone is undiscoverable.
3. **[[sidebar]]** — remains the primary navigation; the palette's "Pages" group is generated **from the same route config**, never a second hand-maintained list.
4. **[[search]]** — the remote record search inside the palette: debounced, cancellable, with its own loading and no-results rows.

## Data/state flow notes

- A single command registry: `{ id, title, group, keywords, shortcut?, perform, when? }`. Navigation items are derived from the sidebar config; features register their own actions.
- State: `{ open, query, activeIndex, remoteResults, remoteStatus }`.
- Local commands filter synchronously on every keystroke; remote results stream in below them. **Never block the local list on the network.**
- `activeIndex` resets to 0 whenever the result list changes.
- Selecting a command closes the palette first, then runs `perform()`. Destructive commands still go through their normal confirmation.
- `when` hides commands the user has no permission for — the same check the sidebar uses.

## Edge cases to not forget

- **Enter runs the wrong command** — the classic bug: remote results arrive and reorder the list just as the user presses Enter. Keep local matches pinned on top and do not move the highlighted row.
- **Shortcut conflicts**: Ctrl+K is taken in some browsers and inside rich-text editors (insert link). Decide who wins when focus is in an editor.
- **Global key listener firing while typing**: single-key shortcuts must ignore inputs, textareas and contenteditable.
- **IME composition**: do not treat Enter as "run" while `event.isComposing` — otherwise Vietnamese, Japanese and Chinese input is unusable.
- **Focus**: trap it inside the dialog, close on Escape, and return focus to the element that was focused before opening.
- **Stale async results** for a previous query must be dropped.
- **Mobile**: no hardware keyboard, so the header trigger is the only entry; open it as a full-screen sheet.
- **Empty query** shows recent and suggested commands, not a blank box.
- Use the combobox/listbox ARIA pattern with `aria-activedescendant` so screen readers hear the highlighted row.
