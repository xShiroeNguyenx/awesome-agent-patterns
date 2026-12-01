---
task: notifications-inbox
title: Notifications inbox
patterns: [notification-center, tabs, badge, infinite-scroll, empty-state, loading]
tags: [notifications, inbox, bell, alerts, unread, activity]
---

## Goal

Give the user one place to see what happened while they were away, tell read from unread at a
glance, and jump straight to the thing each notification is about.

## Pattern composition (order matters)

1. **[[notification-center]]** — the bell in the header and the panel (or full page) it opens, newest first, grouped by day.
2. **[[badge]]** — the unread count on the bell, capped ("99+"), and an unread dot on each unread item.
3. **[[tabs]]** — All / Unread / Mentions, each with its own count and its own list state.
4. **[[loading]]** — skeleton rows on first open; an inline loader at the end of the list for older pages.
5. **[[infinite-scroll]]** — load older notifications by cursor as the user scrolls inside the panel.
6. **[[empty-state]]** — *all caught up* on Unread is a good outcome, written differently from *no notifications yet*.

## Data/state flow notes

- State: `{ itemsByTab, cursorByTab, unreadCount, status }`. `unreadCount` is its own server value, **not** `items.filter(unread).length` — only one page is loaded.
- Opening the panel marks notifications as *seen* (clears the bell badge); clicking one marks it *read*. These are two different flags.
- Mark-as-read is optimistic: update the item and decrement the count immediately, revert both if the request fails.
- New items arrive by push or polling and are **prepended**; older items are **appended** by cursor. De-duplicate by id, since both paths can deliver the same item.
- The scroll container is the panel, so the intersection observer's `root` must be the panel, not the viewport.

## Edge cases to not forget

- **Badge count drifting from the list** — the classic bug: the bell says 3, the Unread tab is empty. Reconcile `unreadCount` from the server after every bulk action and on reconnect.
- **Mark all as read** must apply on the server to everything, not only to the rows currently loaded.
- **Item disappears mid-click**: on the Unread tab, marking an item read removes it from under the cursor. Keep it in place until the tab is left or refreshed.
- **New item arriving while the user is scrolled down** must not shift the list; show a "New notifications" pill instead.
- **Deleted or inaccessible target**: the notification still opens somewhere sensible, with a clear "no longer available".
- **Other tabs and devices**: reading on one should clear the badge on the others on the next focus or sync.
- **Zero unread** shows no badge at all — not a "0".
- **Accessibility**: the bell's label includes the count ("Notifications, 3 unread"); new arrivals are announced politely, not on every poll.
