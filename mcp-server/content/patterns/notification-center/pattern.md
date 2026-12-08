---
id: notification-center
title: Notification Center / Inbox
category: feedback
when_to_use: Give users a persistent, reviewable inbox of things that happened while they were away, opened from a bell with an unread count.
tags: [notifications, inbox, bell, unread, badge, activity, mark-as-read]
composes: [badge, empty-state]
related: [toast, header, dropdown-menu, drawer, settings]
states: [closed, open, unread, all-read, empty]
a11y: [bell-label-with-count, aria-expanded, dialog-label, esc-close, restore-focus, unread-not-colour-only, aria-live-updates]
stack: react-ts-tailwind
---

## When to use / when NOT to use

**Use** for events the user may need to come back to: mentions, replies, assignments, finished
background jobs, billing and security notices. It lives in the [[header]] as a bell with a [[badge]],
and opens a panel (or a [[drawer]] on small screens).

**Don't use** it as the only channel for something that needs action right now, and don't confuse it
with a [[toast]]. A toast is *transient*: it confirms the action the user just took, disappears on its
own, and is gone for good. The notification center is *persistent*: entries arrive asynchronously,
keep a read/unread state, and stay until the user deals with them. An event that matters later belongs
in the inbox (optionally with a toast as the live heads-up); "Saved" belongs only in a toast.

## States to handle

- **closed** — only the bell is visible; it shows the unread count (cap at "9+") and no badge at zero.
- **open** — the panel lists notifications newest first, grouped under Today / Yesterday / Earlier, with All and Unread filters.
- **unread** — unread entries are marked by a filled dot, bold title and hidden "Unread" text; each can be marked read, or all at once.
- **all-read** — the badge disappears and "Mark all as read" becomes unavailable (but stays focusable).
- **empty** — nothing to show: distinguish "No unread notifications, you're all caught up" (with a way back to All) from "No notifications yet" using an [[empty-state]].

## UX guidance — Do & Don't

- **Do** group by time and show a timestamp on every entry; relative for recent, absolute for old.
- **Do** make read state explicit and reversible (mark read *and* mark unread).
- **Do** lead each entry with who/what and make the whole entry go to the source when it has one.
- **Do** link to notification preferences in [[settings]] so users can turn the volume down.
- **Don't** mark everything read just because the panel was opened; users open it to triage.
- **Don't** count things the user has already seen elsewhere, or let the badge grow without bound.
- **Don't** put marketing in the inbox; one promo teaches people to ignore the bell.

## Accessibility checklist

- The bell is a `<button>` whose accessible name includes the count ("Notifications, 3 unread"); the visual badge is `aria-hidden`.
- The bell exposes `aria-expanded`, `aria-haspopup="dialog"` and `aria-controls`; the panel is a labelled, non-modal `role="dialog"`.
- Opening moves focus into the panel; ESC, the Close button and a press outside close it, and ESC/Close return focus to the bell.
- Unread is never colour-only: filled vs hollow dot, bold title, and visually hidden "Unread:" text.
- Filters are toggle buttons with `aria-pressed` inside a labelled group; groups are sections labelled by their heading.
- Per-entry buttons name their target ("Mark "Invoice paid" as read"); changes are announced in a polite live region.
- When an action removes the focused entry (marking read while filtered to Unread), focus moves to the panel instead of being lost.
- Document listeners are attached in an effect and removed on cleanup.

## Code (React + TS + Tailwind)

See `examples/NotificationCenter.tsx` — a mock header bar with a bell and unread badge that toggles an
anchored panel: six sample notifications grouped by time, All/Unread filters, per-entry mark
read/unread, "Mark all as read", and the caught-up empty state. The panel starts open so the gallery
shows it; start it closed in a real header.

## Anti-patterns / common mistakes

- Using a toast for something the user must be able to find again an hour later.
- A badge that is the only unread signal, or unread shown purely by a tinted background.
- An icon-only bell with no accessible name, or a name that omits the count.
- Clearing the unread count on open, so nothing is left to triage after a glance.
- Attaching the outside-press and ESC listeners during render, breaking SSR and leaking handlers.
- An unbounded list with no grouping, filters or "mark all", which turns the inbox into a second backlog.
