---
id: badge
title: Badge / Status Pill
category: primitive
when_to_use: Label an item with a short status, show an unread count on a control, or render a removable tag.
tags: [badge, pill, status, tag, chip, count, label, notification-dot]
composes: []
related: [table, filter, avatar, notification-center, stat-card, combobox, tabs]
states: [status, count, count-overflow, removable, empty]
a11y: [colour-not-only, count-announced, remove-button-label, focus-after-remove, role=status]
stack: react-ts-tailwind
---

## When to use / when NOT to use

**Use** a status pill to tag a row or card with one short state ("Active", "Failed") in a [[table]] or
list; a count badge to show how many unseen items sit behind a control such as [[notification-center]]
or [[tabs]]; and a removable chip for applied [[filter]] values or multi-select choices in a [[combobox]].

**Don't use** a badge for a message that needs reading or acting on — that is a [[toast]] or an inline
alert. Don't make a status pill clickable (use a button), and don't use badges as decoration: if
everything has one, none of them mean anything.

## States to handle

- **status** — a pill with an icon and a one- or two-word label in one of five tones: success, warning, danger, info, neutral.
- **count** — a small number anchored to the corner of its control; hidden entirely at zero.
- **count-overflow** — above the cap the badge shows "99+" while assistive technology still gets the exact number.
- **removable** — a chip with a labelled remove button; removing it moves focus to a neighbour and announces the change.
- **empty** — every chip has been removed: say so and offer a way back instead of leaving a blank gap.

## UX guidance — Do & Don't

- **Do** pair every tone with a distinct icon and a text label; colour is reinforcement, never the message.
- **Do** keep labels short, in sentence case, and consistent across the product ("Failed" everywhere, not "Error" in one place).
- **Do** map tones to meaning once (danger = needs action, warning = at risk, neutral = inactive) and reuse the mapping.
- **Do** cap counts ("99+") so the badge keeps its size, and drop the badge at zero.
- **Do** make the remove target at least 24 by 24 px and separate it from the chip label.
- **Don't** put more than two or three badges on one item; prioritise.
- **Don't** use a count badge for numbers the user must read exactly — print those in the content.

## Accessibility checklist

- Status is never colour-only: each tone has its own icon shape plus visible text; the icon is `aria-hidden` because the text already says it.
- Pill text meets 4.5:1 contrast on its tinted background.
- The visual count ("99+") is `aria-hidden`; the control's accessible name includes the real number and what it counts ("Alerts, 128 new alerts").
- Each remove control is a real `button` with `aria-label="Remove <tag>"`, a visible focus ring, and also responds to Backspace/Delete.
- After removal, focus moves to the next chip's remove button (or the restore action when none are left) — it never drops to `<body>`.
- A polite `role="status"` live region announces what was removed and how many remain.

## Code (React + TS + Tailwind)

See `examples/Badge.tsx` — five status pills with per-tone inline SVG icons, count badges on buttons with a
pure `formatCount` "99+" cap and screen-reader text, and a removable tag list with focus hand-off (managed in
`useEffect`), a live announcement, and an empty state with "Restore tags".

## Anti-patterns / common mistakes

- Red/amber/green dots or pills with no icon or text, indistinguishable for colour-blind users.
- A count badge that renders "0", or grows to "12843" and covers its button.
- The remove "×" as a bare character or `div` with a click handler: no name, no keyboard access.
- Removing a chip and losing focus, forcing keyboard users to start again from the top of the page.
- Using `aria-live` on the count badge so every increment interrupts the user.
- One-off badge colours per feature, so the same colour means "new" in one view and "error" in another.
