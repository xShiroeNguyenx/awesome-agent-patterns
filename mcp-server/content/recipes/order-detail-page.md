---
task: order-detail-page
title: Order / record detail page
patterns: [breadcrumb, badge, table, stat-card, dropdown-menu, confirm-dialog, toast, error-state, loading]
tags: [order, detail, record, invoice, admin, status]
---

## Goal

Show everything about one record (an order, invoice, ticket) on a single screen: where it is in its
lifecycle, what it contains, what it totals, and which actions are allowed right now.

## Pattern composition (order matters)

1. **[[loading]]** — a skeleton shaped like the final page (header, summary tiles, line items) while the record loads.
2. **[[breadcrumb]]** — Orders › #10482. The parent link returns to the list **with its previous filters and page**.
3. **[[badge]]** — the current status next to the title, plus payment and fulfilment status if they move separately.
4. **[[stat-card]]** — the summary strip: total, items, paid, balance due.
5. **[[table]]** — line items with quantity, unit price and line total; subtotal, tax, shipping and grand total in the footer.
6. **[[dropdown-menu]]** — the actions menu: mark as shipped, refund, cancel, download invoice.
7. **[[confirm-dialog]]** — cancel and refund: state the amount and the consequence, and require a reason where the business needs one.
8. **[[toast]]** — the outcome of an action ("Order cancelled").
9. **[[error-state]]** — separate views for *not found*, *no permission* and *failed to load* (Retry).

## Data/state flow notes

- State: `{ order, status, pendingAction, actionStatus }`; the id comes from the route.
- Allowed actions are **derived from the order status** by one pure function (`allowedActions(order)`), used by both the menu and the server.
- After an action, replace `order` with the **server's response**; do not patch the status locally and hope the totals still agree.
- Send the record version (or `updatedAt`) with every mutation so the server can reject a change made against stale data.
- Money is integer minor units plus a currency code; format only at render time.

## Edge cases to not forget

- **Acting on a stale record** — the classic bug: the page has been open for an hour, someone else already shipped the order, and Cancel still goes through. Handle the conflict response by reloading and explaining what changed.
- **Double refund** from a double click or a retry after a timeout — disable while pending and use an idempotency key.
- **Disabled actions explain themselves** ("Cannot cancel: already shipped") instead of silently disappearing.
- **404 vs 403 vs 500** are three different messages; a deleted order must not show an endless skeleton.
- **Totals that do not add up** on screen because of per-line rounding — show the server's totals, never recompute them in the browser.
- **Long orders**: hundreds of line items need paging or virtualisation inside the table, with the totals still visible.
- **Breadcrumb on mobile** collapses to a single back link to the parent.
- **Status badge** uses text plus color, and a status change is announced to screen readers.
