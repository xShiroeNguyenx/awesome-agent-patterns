---
task: settings-page
title: Settings / preferences page
patterns: [settings, tabs, form, toast, confirm-dialog]
tags: [settings, preferences, account, config, options]
---

## Goal

Let a user review and change account or app configuration, grouped into sections, with an
unambiguous answer to "did that save?" and a guarded path for the irreversible actions.

## Pattern composition (order matters)

1. **[[settings]]** — the page frame: section nav + one content panel, each section a titled group with a one-line description.
2. **[[tabs]]** — switch sections (Profile / Security / Notifications / Billing). The active tab lives in the URL so a section is linkable and survives refresh.
3. **[[form]]** — one form **per section**, each with its own Save. Never one giant form with a single Save at the bottom of the page.
4. **[[toast]]** — "Changes saved" after a successful save; field-level errors stay inline in the form.
5. **[[confirm-dialog]]** — gate the danger zone (delete account, revoke tokens, leave workspace) and the "discard unsaved changes?" prompt.

## Data/state flow notes

- Per section: `{ saved, draft, status, errors }`, with `dirty = !deepEqual(saved, draft)`.
- Pick **one save model per control type** and keep it: toggles autosave (optimistic, revert + toast on failure); text fields save explicitly. Mixing the two inside one section is what makes users distrust the page.
- Save is enabled only when `dirty && valid`; on success set `saved = draft` so the form goes clean again.
- Send only the changed fields (PATCH), so two sections saving close together do not overwrite each other.

## Edge cases to not forget

- **Unsaved changes lost on tab switch** — the classic bug. Either keep each section's draft mounted, or block the switch with a **[[confirm-dialog]]**. Guard browser back / tab close too.
- **Secrets are write-only**: never pre-fill a password or API key input. Show "Set" / last four characters and a Replace action.
- **Sensitive changes** (email, password, 2FA) require the current password again, even inside an open session.
- **Failed autosave on a toggle** must flip the toggle back; a toggle showing a state the server rejected is a lie.
- **Danger zone** sits last, visually separated, and the confirm names the exact thing being destroyed (type-to-confirm for account deletion).
- **Permission-locked settings** are shown disabled with the reason, not hidden — otherwise users hunt for a setting that exists.
