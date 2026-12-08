---
id: tooltip
title: Tooltip
category: primitive
when_to_use: Add a short, non-essential hint to a control (an icon button's purpose or shortcut) shown on hover and keyboard focus.
tags: [tooltip, hint, hover, popover, help-text, icon-button, describedby]
composes: []
related: [dropdown-menu, badge, form, toast]
states: [hidden, visible]
a11y: [role=tooltip, aria-describedby, focus-visible, esc-dismiss, hoverable, no-interactive-content]
stack: react-ts-tailwind
---

## When to use / when NOT to use

**Use** for a brief supplementary hint on an interactive control: what an icon-only button does, its
keyboard shortcut, or the full value of a truncated label. The UI must still be usable by someone who
never sees the tooltip.

**Don't use** a tooltip for anything the user needs in order to proceed — validation errors and field
requirements belong inline in the [[form]], and status belongs in a [[badge]] or [[toast]]. Don't put
links, buttons, or long text inside one; interactive content needs a popover or [[dropdown-menu]].
Don't attach tooltips to non-focusable elements (plain text, disabled buttons): keyboard and touch
users can never reach them.

## States to handle

- **hidden** — the default. The tooltip element stays in the DOM (so the description is still exposed to assistive tech) but is invisible and ignores the pointer.
- **visible** — shown after a short hover delay (~400ms) or immediately on keyboard focus; stays until the pointer leaves both trigger and tooltip, focus moves away, or Esc is pressed.

## UX guidance — Do & Don't

- **Do** show on hover **and** on focus; a hover-only tooltip is invisible to keyboard users.
- **Do** delay the hover reveal slightly so tooltips don't flicker as the pointer crosses a toolbar, and hide without delay.
- **Do** keep it to a few words, one line where possible, in a high-contrast chip placed next to the trigger without covering it.
- **Do** let the pointer travel onto the tooltip without it closing (no dead gap between trigger and tooltip).
- **Don't** repeat the visible label word for word — add information (the shortcut, the consequence) or leave it out.
- **Don't** rely on it for touch: there is no hover, so essential hints must be visible text.
- **Don't** use the native `title` attribute as the tooltip; it is unstyled, slow, and unreliable for keyboard and screen-reader users.

## Accessibility checklist

- The tooltip has `role="tooltip"` and a stable `id`; the trigger references it with `aria-describedby`.
- The trigger is a focusable control with its own accessible name (`aria-label` on icon buttons) — the tooltip describes, it does not name.
- It appears on keyboard focus as well as hover, and the trigger keeps a visible focus ring.
- Esc dismisses the tooltip without moving focus (WCAG 1.4.13 dismissible).
- The tooltip is hoverable and persistent: it stays while the pointer is over it and does not time out on its own.
- It contains text only — no focusable or interactive children.
- Timers and the `keydown` listener are created in handlers/effects and cleared on unmount.

## Code (React + TS + Tailwind)

See `examples/Tooltip.tsx` — a formatting toolbar of icon buttons, each wrapped by a small
`TooltipButton` that owns `open` state, a 400ms hover timer, immediate show on focus, hide on
blur/leave, and an Esc listener attached only while visible. The tooltip is absolutely positioned
above the trigger inside the same hover target and toggled with `invisible`/`opacity`, so
`aria-describedby` always resolves.

## Anti-patterns / common mistakes

- Hover-only tooltips with no focus handling, or tooltips on elements that can't receive focus at all.
- Relying on the tooltip as an icon button's only accessible name, so the button is unlabeled whenever the tooltip isn't rendered.
- Mounting the tooltip only while visible, so `aria-describedby` points at an id that usually doesn't exist.
- Putting essential instructions, errors, or clickable links inside a tooltip.
- A gap between trigger and tooltip that closes it the moment the pointer moves toward it.
- Leaving the show timer running after unmount or pointer-leave, so a tooltip pops up for a control the user already left.
