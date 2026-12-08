---
task: user-management
title: User / team management page
patterns: [table, search, filter, bulk-actions, pagination, avatar, badge, dropdown-menu, confirm-dialog, toast, empty-state]
tags: [users, team, members, admin, roles, permissions]
---

## Goal

Let an admin see who has access, find a specific person, and change role or status for one user or
many at once — without ever locking the workspace out of its own admin rights.

## Pattern composition (order matters)

1. **[[table]]** — one row per user: identity, role, status, last active. Selection checkbox in the first column.
2. **[[avatar]]** — image with initials fallback next to name + email; the name is the row's accessible label, not the picture.
3. **[[badge]]** — status (Active / Invited / Suspended) and role. Text plus color, never color alone.
4. **[[search]]** + **[[filter]]** — search by name or email, filter by role and status; both reset to page 1.
5. **[[pagination]]** — page through the filtered set, "Showing X–Y of N".
6. **[[dropdown-menu]]** — per-row actions: change role, resend invite, suspend, remove.
7. **[[bulk-actions]]** — a toolbar that replaces the filter bar while rows are selected: "3 selected · Change role · Suspend · Remove".
8. **[[confirm-dialog]]** — suspend and remove, single or bulk; the dialog states the count and names the users.
9. **[[toast]]** — result feedback, with Undo where the action is reversible.
10. **[[empty-state]]** — *no teammates yet* (Invite CTA) vs *no matches* (clear filters).

## Data/state flow notes

- State: `{ users, query, filters, page, sort, selectedIds: Set, pendingAction, status }`.
- Selection is a set of **ids**, never row indexes — indexes point at different people after a sort or page change.
- The header checkbox selects the current page only; selecting everything that matches the filter is a separate, explicit step that sends the filter to the server instead of a list of ids.
- A menu action sets `pendingAction = { type, ids }`; the confirm dialog reads from it, so single and bulk share one code path.

## Edge cases to not forget

- **Stale selection** — the classic bug: select rows, change the filter, hit Remove, and users no longer on screen are deleted. Clear the selection on filter/search change, or always show the real count.
- **Partial bulk failure**: "8 removed, 2 failed" with the failures listed and still selected — not one generic error toast.
- **Self and last-admin protection**: disable remove/demote on your own row and on the last owner, with the reason shown. Enforce it on the server as well.
- **Invited users** have no avatar, no name and no last-active; the row must still render and offer Resend / Revoke.
- **Removing the last row on a page** steps back one page instead of showing blank.
- **Dropdown inside a scrolling table** gets clipped by `overflow` — render the menu in a portal.
