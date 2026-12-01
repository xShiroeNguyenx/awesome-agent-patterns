---
id: bulk-actions
title: Bulk Actions (multi-select toolbar)
category: data-display
when_to_use: Let users tick several rows of a list or table and apply one action to all of them from a contextual toolbar.
tags: [bulk-actions, multi-select, batch, selection, checkbox, toolbar, select-all]
composes: [confirm-dialog]
related: [table, pagination, crud, toast, filter, dropdown-menu]
states: [none-selected, some-selected, page-selected, all-selected, confirming, empty]
a11y: [labelled-checkboxes, indeterminate-header, group-aria-label, aria-live-count, alertdialog-confirm, focus-after-action]
stack: react-ts-tailwind
---

## When to use / when NOT to use

**Use** when people routinely apply the same action to many records: archive, delete, assign, tag,
export. It sits on top of a [[table]] or list, usually alongside [[pagination]] and [[filter]], and
is a core part of a [[crud]] screen.

**Don't use** when only one row is ever acted on (a per-row button or [[dropdown-menu]] is enough),
when the list is short enough that single actions cost nothing, or for actions that need different
input per row. Don't add checkboxes "just in case"; an empty selection column is noise.

## States to handle

- **none-selected** — the bar shows the list title and count; no bulk actions are offered.
- **some-selected** — the bar becomes the contextual toolbar ("3 selected" + actions + Clear); the header checkbox is indeterminate.
- **page-selected** — every row on the current page is ticked: offer "Select all N" so the user can extend to rows on other pages.
- **all-selected** — the whole result set is selected; say so explicitly and offer Clear selection.
- **confirming** — a destructive action is waiting in a [[confirm-dialog]] that restates the exact count.
- **empty** — nothing left to select (e.g. after deleting everything): show an empty message, not a bare table.

## UX guidance — Do & Don't

- **Do** keep the count visible at all times and make it include selections on other pages.
- **Do** swap the toolbar into the space of the existing header so the rows don't jump when it appears.
- **Do** keep the selection when the page changes; clear it when the filter or search changes.
- **Do** confirm destructive actions with the count and a verb label ("Delete 3 members"), and offer undo via a [[toast]] for reversible ones such as archive.
- **Do** report partial failure honestly ("7 archived, 2 failed") and leave the failed rows selected.
- **Don't** make the header checkbox silently select rows the user can't see; that needs the explicit "Select all N" step.
- **Don't** hide the selected rows' own state: highlight them as well as ticking the box.

## Accessibility checklist

- Every row checkbox is a native `<input type="checkbox">` with a label naming the row ("Select Alex Doe").
- The header checkbox is labelled for its real scope ("Select all members on this page") and shows the mixed state via the `indeterminate` DOM property, set through a ref in an effect.
- The actions are grouped (`role="group"` + `aria-label="Bulk actions"`) and are real buttons with visible focus.
- The selection count is announced through a polite live region; the result of an action ("3 members archived.") is a `role="status"` message.
- The destructive confirmation is `role="alertdialog"` with `aria-modal`, a labelled title and description, initial focus on Cancel, ESC to cancel, and focus trapped between its buttons.
- When the toolbar disappears (clear, archive, delete), focus moves to the labelled list region rather than being dropped; cancelling the dialog returns focus to the Delete button.
- Selected state is not colour-only: the checked box carries it, the row tint is reinforcement.

## Code (React + TS + Tailwind)

See `examples/BulkActions.tsx` — a 12-row member list paged four at a time. It starts with two rows
ticked (toolbar + indeterminate header visible), keeps the selection across pages, offers "Select all
12 members" once a page is fully ticked, archives in place, and deletes through an alert dialog. The
example selects by id because all rows are local; against a server, send an "all rows matching this
filter" flag instead of a list of ids.

## Anti-patterns / common mistakes

- Setting `indeterminate` as a JSX attribute: it is a property, so the mixed state never renders.
- A header checkbox that selects the whole dataset while labelled as "select all", so a delete removes hundreds of unseen rows.
- A toolbar that pushes the table down when it appears, moving the row under the pointer.
- Dropping the selection on page change, so cross-page bulk work is impossible.
- Running a destructive bulk action with no confirmation, or confirming with a vague "Are you sure?" that omits the count.
- Disabling bulk buttons with no selection instead of hiding them, leaving a row of dead controls with no explanation.
