---
task: onboarding-flow
title: New-user onboarding flow
patterns: [onboarding, stepper, form, loading, toast]
tags: [onboarding, welcome, first-run, setup, signup, getting-started]
---

## Goal

Take a brand-new account from "just signed up" to its first useful result in as few steps as
possible, asking only for what the product cannot work without.

## Pattern composition (order matters)

1. **[[onboarding]]** — the full-screen, distraction-free frame: no app navigation, one primary action per screen, a visible Skip.
2. **[[stepper]]** — progress across 3-5 steps. Show the real count; "Step 2 of 4" is a promise.
3. **[[form]]** — one small question group per step (workspace name, role, first integration) with sensible defaults pre-filled.
4. **[[loading]]** — the provisioning moment ("Creating your workspace…") with staged messages for anything longer than a couple of seconds.
5. **[[toast]]** — a single welcome confirmation once the user lands in the app; not one per step.

## Data/state flow notes

- Progress is stored **on the server per account**: `{ currentStep, completedSteps, skippedSteps, completedAt }`. Local storage alone restarts the flow on the next device.
- A route guard decides: `completedAt` empty → onboarding; otherwise → app. Deep links into the app are remembered and restored after finishing.
- Save each step when the user leaves it, so quitting halfway loses nothing.
- Skip marks the step skipped, not complete; skipped items come back later as a dismissible checklist inside the app.
- The final step creates real resources — make that call idempotent, because users retry and refresh on a slow provisioning screen.

## Edge cases to not forget

- **Onboarding shown again to an existing user** — the classic bug: a new browser, a cleared cache or a second device replays the whole flow because completion lived only on the client.
- **Invited users** join an existing workspace: skip the workspace-creation steps instead of making them create a second one.
- **Refresh on the provisioning screen** must resume the wait, not start a second workspace.
- **Provisioning failure** needs a Retry that keeps every answer already given.
- **Every step is skippable unless it is truly required**; a forced survey before any value is where signups are lost.
- **Back** keeps the answers already given.
- **The first screen after onboarding** must not be a blank app — land on something pre-populated or a guided first action.
- **Focus** moves to the new step heading on each transition; step-change animation respects `prefers-reduced-motion`.
