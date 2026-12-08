---
id: settings
title: Settings Page
category: page
when_to_use: Let a user review and change account or workspace preferences, grouped into sections that each save on their own.
tags: [settings, preferences, account, configuration, toggle, danger-zone, unsaved-changes]
composes: [form, confirm-dialog]
related: [profile, sidebar, tabs, modal, toast, onboarding]
states: [pristine, dirty, saving, saved, error, confirming-danger]
a11y: [nav-landmark, aria-current, role=switch, labelled-fields, status-feedback, unsaved-warning, confirm-destructive]
stack: react-ts-tailwind
---

## When to use / when NOT to use

**Use** for the place a user comes back to in order to change how the product behaves for them:
profile details, notification preferences, security options, and the rare destructive account
action. Group the options into a handful of named sections and let each one save independently.

**Don't use** it for first-run setup (that is an [[onboarding]] flow with a start and an end), for
showing a person to other people (that is a [[profile]] page), or for managing a list of records
(use [[crud]]). A single preference that belongs next to the thing it affects should live there,
not three clicks away in settings.

## States to handle

- **pristine** — the section matches what is saved; Save and Discard are disabled and no status text is shown.
- **dirty** — a value differs from the saved copy: enable Save and Discard, show "Unsaved changes", and mark the section in the navigation.
- **saving** — the request is in flight: disable the section's fields and buttons and show a busy label on Save.
- **saved** — the saved copy now equals the draft: confirm in place with a quiet "All changes saved" (or a [[toast]]), and clear it as soon as the user edits again.
- **error** — the save failed: keep every typed value, explain it next to the Save button, and leave Save enabled for a retry.
- **confirming-danger** — a destructive action is waiting in a [[confirm-dialog]] that names the target and asks the user to type its name.

## UX guidance — Do & Don't

- **Do** pick one save model per page. Either every section has an explicit Save, or every control saves instantly; mixing them makes users unsure what has been applied.
- **Do** compare the draft to the saved copy to decide "dirty". A flag set on first keystroke stays on after the user types the old value back.
- **Do** warn before edits are lost: on switching section, and on closing or reloading the tab.
- **Do** validate on Save and move focus to the first invalid field, with the message tied to that field.
- **Do** put destructive actions last, in their own visually separate zone, behind a confirmation that states the consequence.
- **Don't** use one page-wide Save for unrelated sections; a failure in one blocks all the others.
- **Don't** use a toggle for something that only applies after pressing Save unless the Save button is right there; a switch reads as "takes effect now".
- **Don't** hide the outcome. A save with no visible confirmation gets clicked three times.

## Accessibility checklist

- Section navigation is a `<nav>` with an accessible name; the active item carries `aria-current`, and a section with unsaved edits says so in text, not only with a dot.
- Every input has a visible `<label>`; invalid fields set `aria-invalid` and point to their message with `aria-describedby`.
- Toggles are `<button role="switch">` with `aria-checked`, named by their visible label and described by their hint; the on/off state is also shown by position and text, not color alone.
- Save progress and success go to a `role="status"` region; a failed save uses `role="alert"`.
- Fields are disabled as a group (`<fieldset disabled>`) while saving, and the Save button sets `aria-busy`.
- Confirmation dialogs use `role="alertdialog"` with `aria-modal`, a labelled title and description, focus moved in and trapped, ESC to cancel, and focus returned to the opener (see [[modal]]).
- All controls show a visible focus ring and work with the keyboard alone.

## Code (React + TS + Tailwind)

See `examples/Settings.tsx` — four sections (Profile, Notifications, Security, Danger zone) behind a
section nav. A small `useSection` hook keeps a saved copy and a draft per section and derives
`dirty` with a pure comparison; Save simulates a request with saving / saved / error feedback (a
demo checkbox forces the next save to fail). Leaving a dirty section opens a discard confirmation,
a `beforeunload` listener (attached in `useEffect`) covers tab close, toggles are real
`role="switch"` buttons, and deleting the workspace requires typing its name. The dialog, switch
and text field are minimal inline versions of [[confirm-dialog]] and [[form]] primitives.

## Anti-patterns / common mistakes

- Auto-saving some controls and requiring Save for others on the same page.
- A "dirty" boolean that never resets, so Save stays enabled when nothing has changed.
- Switching section or route and silently discarding the user's edits.
- A checkbox or `<div onClick>` styled as a toggle with no `role="switch"` and no keyboard support.
- Clearing the form after a failed save, forcing the user to type everything again.
- A one-click "Delete account" button sitting beside ordinary settings with no confirmation.
- Reading `window` or registering `beforeunload` during render instead of in an effect, which breaks server rendering.
