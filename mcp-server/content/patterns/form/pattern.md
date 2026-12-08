---
id: form
title: Form with Validation
category: form
when_to_use: Collect structured input with labeled fields, validating inline on blur and again on submit before sending.
tags: [form, validation, input, error-summary, submit, fields]
composes: []
related: [combobox, date-picker, file-upload, stepper, toast, login, settings, crud]
states: [idle, invalid, submitting, success, error]
a11y: [label-for, aria-invalid, aria-describedby, error-summary-focus, aria-busy, visible-focus]
stack: react-ts-tailwind
---

## When to use / when NOT to use

**Use** whenever the user types several values that are sent together: a create/edit screen in
[[crud]], a [[settings]] section, a contact or access request. Richer inputs slot in as fields — a
[[combobox]] for long option lists, a [[date-picker]] for dates, [[file-upload]] for attachments.

**Don't use** one long form for a task with distinct phases — split it with a [[stepper]]. Don't use a
form with a submit button for a single live control (a search box or a filter applies as you type).
Sign-in has its own rules (password managers, lockout copy) — see [[login]].

## States to handle

- **idle** — fields are empty or pre-filled, no errors shown. Never show errors before the user has had a chance to answer.
- **invalid** — a field shows its error under the input after blur; after a submit attempt every invalid field is marked and an error summary appears at the top and takes focus.
- **submitting** — the request is in flight: disable the fields and the button, show a busy label ("Sending…"), and ignore repeat submits.
- **success** — replace the form (or navigate) with a confirmation that says what happens next; for edit-in-place forms a [[toast]] is enough.
- **error** — the server rejected or never received the request: keep every entered value, show the reason above the form, and let the user submit again.

## UX guidance — Do & Don't

- **Do** validate a field when the user leaves it, and re-validate as they type once it has an error so the message clears the moment it's fixed.
- **Do** write errors that say how to fix the problem ("Enter an email address in the format user@example.com"), not "Invalid input".
- **Do** keep the submit button enabled and explain what's wrong on click — a disabled button gives no reason.
- **Do** put hints (format, length) under the label permanently, not in placeholder text that vanishes on typing.
- **Don't** validate on every keystroke of an untouched field — it scolds people mid-word.
- **Don't** clear the form when submission fails, and don't rely on client validation alone; the server must run the same rules.
- **Don't** mark errors with red alone — pair the colour with text (and an icon or prefix).

## Accessibility checklist

- Every control has a visible `<label>` bound with `htmlFor`/`id`; the form itself is named with `aria-labelledby`.
- Invalid fields set `aria-invalid="true"` and reference their error and hint via `aria-describedby`.
- On a failed submit, focus moves to the error summary (`role="alert"`, `tabIndex={-1}`); each entry is a link that focuses its field.
- Use `noValidate` and render your own messages so every browser and screen reader gets the same wording; keep `required`, `type`, and `autoComplete` for semantics and autofill.
- While submitting, the button exposes `aria-busy` and fields are disabled; the outcome (success panel or server error) receives focus so it is announced.
- Focus is always visible, and errors are distinguishable without colour.

## Code (React + TS + Tailwind)

See `examples/Form.tsx` — an access-request form (text, email, select, textarea, checkbox) driven by one
pure `validate()` function. Errors appear per field on blur and for all fields on submit, with a focused,
linked error summary; a simulated request shows the `submitting`, `success`, and server `error` states
(a demo checkbox forces the failure). Focus moves and timers run only in `useEffect`/handlers.

## Anti-patterns / common mistakes

- Placeholder-as-label: the label disappears on input and fails contrast and screen readers.
- Disabling submit until the form is valid, leaving users hunting for the field that blocks them.
- Showing "required" errors on first render, or on every keystroke before the field was ever left.
- Validation scattered through `onChange` handlers instead of one pure function that can be tested and reused on the server.
- Wiping the user's input after a failed request, or allowing double submits because the button stays live.
- A generic "Something is wrong" banner with no field-level message and no focus move, so keyboard users never find the error.
