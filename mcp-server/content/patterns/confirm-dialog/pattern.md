---
id: confirm-dialog
title: Confirm Dialog (destructive action)
category: feedback
when_to_use: Make the user explicitly confirm a destructive or irreversible action, with the consequences spelled out first.
tags: [confirm, dialog, destructive, delete, danger, alertdialog, type-to-confirm]
composes: [modal]
related: [modal, toast, crud, bulk-actions, dropdown-menu, settings]
states: [closed, open, awaiting-input, confirming]
a11y: [role=alertdialog, aria-modal, aria-describedby, initial-focus-safe, focus-trap, esc-cancel, restore-focus]
stack: react-ts-tailwind
---

## When to use / when NOT to use

**Use** right before an action that destroys data or is hard to reverse: deleting a [[crud]] record,
removing a member, a destructive [[bulk-actions]] run, or anything in the danger zone of [[settings]].

**How it differs from [[modal]]:** a modal is a general container for any short blocking task (a form,
a picker, details). A confirm dialog is one specific use of it with stricter rules: it only asks one
yes/no question, it names what will be lost, the confirm button is a danger-styled verb, focus starts
on the safe choice, and it uses `role="alertdialog"` so the consequences are read out on open.

**Don't use** for reversible actions — do the action and offer Undo in a [[toast]] instead. Don't
confirm routine saves or navigation; confirmations that appear constantly get clicked through blind.

## States to handle

- **closed** — only the trigger is visible; it already says what it does ("Delete workspace"), not "Options".
- **open** — title asks the question with the object's name, the body lists consequences, focus is on Cancel.
- **awaiting-input** — high-risk only: the danger button stays disabled until the user types the exact resource name.
- **confirming** — the action is running: danger button shows a busy verb ("Deleting…"), every control is disabled, Esc and overlay click no longer close it.

## UX guidance — Do & Don't

- **Do** name the object and the consequences: "Delete demo-workspace? All 4 projects are permanently deleted."
- **Do** repeat the verb on the confirm button ("Delete workspace") and keep "Cancel" as the other choice.
- **Do** reserve type-to-confirm for the few actions that are irreversible and wide in scope; elsewhere it is friction.
- **Do** report the result after closing — a [[toast]] or status line — and restore focus to the trigger.
- **Don't** label the buttons "Yes / No" or "OK / Cancel"; the user must re-read the question to know which is safe.
- **Don't** make the danger button the default focus or bind Enter to it without typed confirmation.
- **Don't** use a confirm dialog as a substitute for Undo when Undo is feasible.

## Accessibility checklist

- The dialog has `role="alertdialog"`, `aria-modal="true"`, `aria-labelledby` (title) and `aria-describedby` (consequences).
- Initial focus goes to the least destructive control: Cancel, or the type-to-confirm input when present — never the danger button.
- Tab and Shift+Tab are trapped inside the dialog; while busy, focus is parked on the dialog itself.
- Esc, overlay click, and Cancel all cancel — except while the action is running.
- On close, focus returns to the button that opened the dialog.
- The type-to-confirm input has a visible `<label>` that states the exact text to type; danger is conveyed by wording, not colour alone.

## Code (React + TS + Tailwind)

See `examples/ConfirmDialog.tsx` — two triggers share one dialog component: a simple confirm ("Remove
member") and a high-risk one ("Delete workspace") that requires typing the workspace name. It includes
the busy state (timer started from the confirm handler), focus trap, Esc/overlay cancel, scroll lock,
focus restore, and a `role="status"` result line. Listeners and `document` access live in `useEffect`.

## Anti-patterns / common mistakes

- "Are you sure?" with no object and no consequences — it adds a click without adding information.
- Primary-coloured confirm button on the right and focus on it by default, so a stray Enter deletes data.
- Closing the dialog the moment Confirm is clicked, then failing silently in the background.
- Allowing Esc or overlay click to dismiss while the request is in flight, leaving the outcome unknown.
- Type-to-confirm on everything, training users to paste without reading.
- Using `role="dialog"` with the warning text outside `aria-describedby`, so screen readers announce only the title.
