---
id: onboarding
title: Onboarding Flow
category: page
when_to_use: Guide a new user from first sign-in to a usable product through a few short steps and a setup checklist.
tags: [onboarding, first-run, welcome, wizard, setup, checklist, progress, getting-started]
composes: [stepper, form]
related: [login, dashboard, empty-state, settings]
states: [welcome, step, step-invalid, skipped, checklist, finished]
a11y: [focus-on-step-change, aria-current-step, labelled-fields, error-announcement, role=progressbar, native-checkbox]
stack: react-ts-tailwind
---

## When to use / when NOT to use

**Use** right after sign-up or first [[login]], when the product cannot be useful until a few
things exist: a workspace name, a role, a first teammate. Ask only for what unlocks the first
valuable screen, then hand the rest to a checklist the user can finish at their own pace.

**Don't use** it to tour features the user has not asked about, or to collect data you can ask for
later in [[settings]]. A product that works with zero setup needs a good [[empty-state]], not a
wizard. Don't re-run the flow for returning users, and don't use it for a general multi-step form;
that is a plain [[stepper]].

## States to handle

- **welcome** — one sentence on what happens next and how long it takes, a primary "Get started", and a visible way to skip all of it.
- **step** — one question per screen with a step list, "Step 2 of 3", Back, and a primary Continue.
- **step-invalid** — Continue was pressed with a required answer missing: stay on the step, explain next to the field, and move focus to it.
- **skipped** — an optional step was skipped: move on without an error and leave that task open in the checklist.
- **checklist** — every setup task with done / not done, a progress count, and a shortcut back into any unfinished step.
- **finished** — a short confirmation and exactly one obvious next action (open the [[dashboard]]), whether or not every task is complete.

## UX guidance — Do & Don't

- **Do** keep it to three to five steps and say so up front; a visible end is what keeps people going.
- **Do** mark optional steps as optional and give them a "Skip for now" that needs no justification.
- **Do** keep earlier answers when the user goes Back, and let the checklist reopen a skipped step.
- **Do** persist completion (server-side in a real app) so the checklist survives a reload and never asks twice.
- **Do** end on an action, not a celebration: the last screen's primary button takes the user into the product.
- **Don't** block the product behind optional setup, or disable Continue without saying what is missing.
- **Don't** ask for information you will not use in the first session.
- **Don't** show progress that lies; count tasks actually done, not screens seen.

## Accessibility checklist

- On every screen change, move focus to the new heading (`tabIndex={-1}`) so keyboard and screen-reader users start at the top of the new step.
- The step list is an `<ol>`; the current item has `aria-current="step"` and completed items say "completed" in text, not only with a check mark.
- Every field has a `<label>`; a choice group is a `<fieldset>` with a `<legend>` and native radio inputs.
- Validation messages use `role="alert"` and are linked with `aria-describedby`; the field sets `aria-invalid`.
- Checklist progress is a `role="progressbar"` with `aria-valuenow`, `aria-valuemax` and a readable `aria-valuetext`.
- Tasks the user ticks off are native checkboxes with labels; buttons that reopen a step name the task they open.
- Skip, Back and Continue are real buttons, reachable in a sensible order, with visible focus.

## Code (React + TS + Tailwind)

See `examples/Onboarding.tsx` — a welcome screen, three steps (workspace name, role, optional
teammate invites) with a step list and validation, a "Skip for now" on the optional step, then a
setup checklist whose completion lives in component state: finished steps are ticked
automatically, skipped ones offer **Set up** to reopen that step, and two later tasks are
checkboxes. A segmented progress bar counts completed tasks, and the finished screen leads with
**Open dashboard**. The step list and fields are minimal inline versions of [[stepper]] and [[form]].

## Anti-patterns / common mistakes

- A long carousel of feature slides before the user has done anything.
- No skip, so the only way out of an optional step is to enter fake data.
- A disabled Continue button with no hint about what is missing.
- Losing every answer when the user presses Back or reloads.
- A checklist that marks tasks done because the screen was viewed, not because the work happened.
- Ending on "You're all set!" with no button, leaving the user to find their own way in.
- Replacing the screen without moving focus, so screen-reader users stay on a button that no longer exists.
