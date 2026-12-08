---
id: profile
title: Profile Page
category: page
when_to_use: Present one person or account - identity header, primary actions, and tabbed details that the owner can edit in place.
tags: [profile, user, account, avatar, tabs, edit, view-mode, member]
composes: [avatar, badge, tabs, form, loading, error-state]
related: [settings, header, empty-state, toast]
states: [loading, viewing, editing, saving, not-found, error]
a11y: [heading-structure, tablist-keyboard, labelled-fields, focus-on-mode-change, status-feedback, aria-busy]
stack: react-ts-tailwind
---

## When to use / when NOT to use

**Use** for the page that answers "who is this?": a header with [[avatar]], name, role and the one
or two actions that matter (follow, message, edit), then the rest of the information split into a
few [[tabs]] such as overview and activity. The same page serves visitors (read only) and the owner
(can edit).

**Don't use** it for preferences that only the owner ever sees, like notifications or security;
those belong on a [[settings]] page. Don't use a full page when a hover card or a row in a
[[table]] is enough, and don't build a multi-step wizard into it; long edits deserve their own form.

## States to handle

- **loading** — a skeleton shaped like the final layout (avatar circle, two text lines, a block), announced as busy; see [[loading]].
- **viewing** — the default: header, tabs, and details shown as read-only label/value pairs.
- **editing** — the details block swaps to a form pre-filled with the current values; Save and Cancel replace the Edit action.
- **saving** — fields and buttons are disabled and Save shows a busy label until the request resolves; then return to viewing with a confirmation.
- **not-found** — the id does not exist or the viewer may not see it: say so plainly and offer a way onward, not a blank page.
- **error** — loading failed for a reason that may pass: explain it and offer Retry (see [[error-state]]).

## UX guidance — Do & Don't

- **Do** put identity first: avatar, name, role, and a status [[badge]] should be readable without scrolling.
- **Do** keep at most two actions in the header and make the primary one obvious; move the rest to a menu.
- **Do** edit in place for a few short fields, starting from the current values, and make Cancel restore them exactly.
- **Do** tell "not found" apart from "failed to load"; only the second deserves a Retry button.
- **Do** always render a fallback avatar (initials) so a missing image never leaves a hole.
- **Don't** make every field an input all the time; a read view is easier to scan and safer from accidental edits.
- **Don't** reset the active tab or scroll position after a save.
- **Don't** show edit controls to viewers who cannot edit, then reject them on submit.

## Accessibility checklist

- The person's name is the page's `<h1>`; sections below use `<h2>`.
- A decorative initials avatar is `aria-hidden` because the name is right beside it; a photo needs `alt` text.
- Tabs use `role="tablist"` / `role="tab"` / `role="tabpanel"` with `aria-selected`, `aria-controls` and `aria-labelledby`, a roving `tabIndex`, and Arrow / Home / End keys.
- Read-only details are a `<dl>`; edit fields each have a `<label>`, and invalid ones set `aria-invalid` plus `aria-describedby`.
- Entering edit mode moves focus to the first field; saving or cancelling returns it to the Edit button. Escape cancels.
- Toggle actions such as Follow expose `aria-pressed`; the save result is announced through `role="status"`.
- The skeleton container sets `aria-busy` with a text alternative, and the load error uses `role="alert"`.

## Code (React + TS + Tailwind)

See `examples/Profile.tsx` — a header with an initials avatar, name, role badge, a **Follow** toggle
and **Edit profile**; an Overview / Activity tablist with full keyboard support; a Details card
that switches between a `<dl>` read view and a validated edit form with a simulated save; and a
small switcher to preview the **loading** skeleton, **not-found** and **error** (with Retry)
states. Avatar, badge, tabs and the skeleton are minimal inline versions of those patterns.

## Anti-patterns / common mistakes

- A spinner in the middle of an empty page instead of a skeleton, so the layout jumps when data arrives.
- Treating a missing profile as a generic error, or as an endless loading state.
- Edit mode that starts from empty fields, or a Cancel that keeps half of the changes.
- Tabs built from links or `<div>`s with no roles and no arrow-key support.
- Losing focus to the top of the document when the view swaps between read and edit.
- Five equally loud buttons in the header, so no action reads as primary.
