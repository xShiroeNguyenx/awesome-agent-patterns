---
id: avatar
title: Avatar
category: primitive
when_to_use: Represent a person or account with a photo that falls back to initials, optionally with a presence dot or stacked into a group.
tags: [avatar, user, profile-picture, initials, presence, status, avatar-group]
composes: []
related: [profile, header, badge, tooltip, dropdown-menu, table, notification-center]
states: [image, fallback, with-status, group-overflow]
a11y: [alt-text, decorative-when-named, status-text-alternative, overflow-count-announced, colour-not-only]
stack: react-ts-tailwind
---

## When to use / when NOT to use

**Use** wherever a person or account needs a compact visual identity: the account menu in a [[header]],
author cells in a [[table]], comment threads, a [[profile]] page, or a stack showing who is on a project.

**Don't use** an avatar as the only identifier in a dense list — initials collide ("AR" twice) and photos
are not readable to everyone; keep the name beside it. Don't use the presence dot for anything other than
presence; counts and labels belong to a [[badge]].

## States to handle

- **image** — the photo loaded: cropped to the avatar shape with `object-cover` and a neutral background behind it while it decodes.
- **fallback** — no photo, or the photo failed to load: show one or two initials on a tinted background with identical size and shape, so nothing shifts.
- **with-status** — a presence dot anchored to the corner, separated from the image by a ring, with a text alternative.
- **group-overflow** — a stacked group shows the first few members and collapses the rest into a "+N" tile of the same size.

## UX guidance — Do & Don't

- **Do** offer a small fixed size scale (e.g. 32 / 40 / 56 px) and scale the initials and dot with it.
- **Do** derive initials deterministically (first letter of first and last word, max two) and handle single names.
- **Do** switch to the fallback on the image's `error` event and retry only when the source changes.
- **Do** cap a stacked group at three to five faces and make "+N" lead somewhere (a [[tooltip]] or list) in a real product.
- **Don't** let a broken-image icon or an empty circle show; the fallback is part of the component, not an edge case.
- **Don't** distinguish presence by hue alone — vary the shape too (solid, hollow, muted).
- **Don't** hotlink third-party avatar services without consent; that leaks who is viewing whom.

## Accessibility checklist

- A standalone avatar names the person: `alt="Full name"` on the image, or `role="img"` with `aria-label` on the initials fallback (the initials themselves are `aria-hidden`).
- When the name is printed right beside it, the avatar is decorative: `alt=""` / `aria-hidden`, so the name is not read twice.
- The presence dot carries visually hidden text ("Online", "Away", "Offline") and differs by shape as well as colour.
- A group is a labelled list (`ul` with `aria-label` giving the total); the "+N" tile reads as "and N more", not "plus three".
- An avatar that opens a menu is wrapped in a real `button` with an accessible name and visible focus ring; the image alone is never the click target.
- Initials meet 4.5:1 contrast against their background.

## Code (React + TS + Tailwind)

See `examples/Avatar.tsx` — an `Avatar` with three sizes, inline data-URI portraits (nothing loads from the
network), an `onError` initials fallback with a "Simulate broken images" toggle, presence dots with text
alternatives, and a stacked group capped at four with a "+N" overflow tile.

## Anti-patterns / common mistakes

- No `onError` handling, so a deleted photo renders the browser's broken-image glyph.
- `alt="avatar"` or `alt="profile picture"` — it should be the person's name, or empty when the name is adjacent.
- A fallback with a different size or shape from the image, causing layout shift when the photo fails.
- A presence dot that is a coloured circle with no text alternative.
- Random background colours regenerated on every render, so the same user changes colour between screens.
- Rendering all 40 members of a team in a stack instead of capping with "+N".
