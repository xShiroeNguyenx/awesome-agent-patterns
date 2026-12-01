---
id: stepper
title: Stepper / Multi-step Wizard
category: form
when_to_use: Split a long or order-dependent form into a few validated steps that end in a review and a single submit.
tags: [stepper, wizard, multi-step, form, progress, steps, review]
composes: []
related: [form, onboarding, checkout, file-upload, tabs]
states: [editing, invalid, review, submitting, completed]
a11y: [aria-current=step, focus-on-step-change, aria-invalid, aria-describedby, fieldset-legend]
stack: react-ts-tailwind
---

## When to use / when NOT to use

**Use** when a task has three to six stages that depend on each other or would overwhelm a single
screen: account setup in [[onboarding]], a [[checkout]], an import that starts with a [[file-upload]].
Each step asks for one kind of thing, and the last step shows everything before committing.

**Don't use** for a short [[form]] that fits on one screen — splitting five fields into three steps only
adds clicks. Don't use it for sections the user may visit in any order; those are [[tabs]]. If steps
are optional or skippable most of the time, a single page with sections is more honest.

## States to handle

- **editing** — one step is shown; the indicator marks it as current, earlier steps as completed, later ones as not yet reachable.
- **invalid** — Next was pressed with missing or wrong input: stay on the step, show the error beside each field, and move focus to the first invalid one.
- **review** — the final step lists every answer with an Edit link back to its step; nothing has been sent yet.
- **submitting** — the one real submit is running: Submit shows a busy label, Back and Edit are disabled, entered data stays on screen.
- **completed** — the wizard is replaced by a confirmation that says what happened and what comes next.

## UX guidance — Do & Don't

- **Do** show how many steps there are and name them; "Step 2 of 3: Plan" beats an anonymous progress bar.
- **Do** validate on Next, per step, so errors appear next to the fields that caused them.
- **Do** keep every entered value when the user goes Back or jumps to an earlier step.
- **Do** let users return to completed steps from the indicator, but not skip ahead past unvalidated ones.
- **Do** label the last button with the outcome ("Create workspace"), not "Next" or "Finish".
- **Don't** submit data step by step unless the product really saves drafts; one commit at the end is easier to reason about.
- **Don't** disable Next until the step is valid — the user gets no hint about what is missing. Let them press it and explain.

## Accessibility checklist

- The indicator is an ordered list inside `<nav aria-label="Progress">`; the current step has `aria-current="step"`.
- Each step's accessible name includes its position and status ("Step 1 of 3, completed: Account"), not just a number or tick.
- On step change, focus moves to the new step's heading (`tabIndex={-1}`), never on first page load.
- Invalid fields get `aria-invalid` and `aria-describedby` pointing at their message; focus lands on the first invalid field.
- Radio choices sit in a `<fieldset>` with a `<legend>`; a group-level error uses `role="alert"`.
- The submit button exposes `aria-busy` while running, and the completed message is a `role="status"` region.

## Code (React + TS + Tailwind)

See `examples/Stepper.tsx` — a three-step wizard (Account, Plan, Review) with a clickable step
indicator, Back/Next, a pure `validateStep` gate, a review list with Edit links, a simulated submit
(timer started from the submit handler), and a completed screen with "Start over".

## Anti-patterns / common mistakes

- Losing earlier answers when the user presses Back, or resetting the form after a failed submit.
- Unmounting a step without moving focus, leaving keyboard users on `<body>` at the top of the page.
- A step indicator made of unlabelled dots, so nobody knows what is left or how long it will take.
- Letting users jump forward through the indicator and submit steps that were never validated.
- Validating everything only on the final submit, then sending the user back to hunt for the bad step.
- Hiding the review step "to save a click" before an irreversible or paid action.
