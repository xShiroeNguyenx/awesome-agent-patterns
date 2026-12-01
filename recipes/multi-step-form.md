---
task: multi-step-form
title: Multi-step form / wizard
patterns: [stepper, form, date-picker, combobox, file-upload, toast, error-state]
tags: [wizard, multi-step, form, stepper, application, checkout]
---

## Goal

Collect a long or branching set of inputs (application, booking, listing creation) across several
short steps without losing anything the user typed, and submit it exactly once.

## Pattern composition (order matters)

1. **[[stepper]]** — shows where the user is, what is done and what is left. Completed steps are clickable; future steps are not.
2. **[[form]]** — one form per step, validated **on Next**, so errors surface where they can be fixed.
3. **[[date-picker]]** — dates and ranges; constrain min/max at the control, not only in validation.
4. **[[combobox]]** — long or remote option lists (country, customer, category) with type-ahead.
5. **[[file-upload]]** — attachments upload **as soon as they are picked**, not at final submit; the form stores only the returned file ids.
6. **[[toast]]** — "Draft saved" and the final success confirmation.
7. **[[error-state]]** — failed final submit: stay on the review step with every answer intact and a Retry.

## Data/state flow notes

- A single store above the steps: `{ step, values, touchedSteps, uploads, status }`. Step components read and write `values`; they never own it.
- **Do not unmount-and-forget.** Step-local `useState` is how Back wipes the previous step.
- Next = validate current step → persist draft (local storage or server) → `step + 1`. Back never validates and never discards.
- The last step is a **review** of all values with an Edit link per step; Submit sends the whole payload once, with an idempotency key.
- Branching: derive the visible steps from `values`, and drop values of steps that became unreachable before submitting.

## Edge cases to not forget

- **Back clears the form** — the classic bug. Second place: refresh sends the user back to step 1 with nothing.
- **Server-side error on an earlier step** (email already taken, reported at submit): jump to that step, focus the field, show the message there.
- **Next while an upload is still running** — block with a visible reason, or let it finish in the background and block only Submit.
- **Double submit** — disable Submit while pending; the idempotency key covers the retry after a timeout.
- **Date values**: store ISO date strings, not `Date` objects serialized in the user's timezone, or the day shifts by one.
- **Combobox free text**: decide whether a typed value that matches no option is allowed, and validate accordingly.
- **Focus** moves to the step heading on every step change, and the stepper announces "Step 2 of 4".
