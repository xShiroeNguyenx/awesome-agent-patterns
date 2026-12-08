---
task: profile-page
title: User profile page
patterns: [profile, avatar, tabs, form, file-upload, toast]
tags: [profile, account, user, avatar, bio, edit-profile]
---

## Goal

Show a person's identity and activity, and let the owner edit their own details and photo. The same
page serves two audiences: the owner (editable) and everyone else (read-only).

## Pattern composition (order matters)

1. **[[profile]]** — the page layout: identity header (photo, name, role, key facts) above the content area.
2. **[[avatar]]** — large photo with initials fallback; for the owner it is also the entry point to change the photo.
3. **[[tabs]]** — Overview / Activity / Edit; the active tab is in the URL. The Edit tab exists only for the owner.
4. **[[form]]** — editable fields (display name, bio, links, timezone) with inline validation and a character counter on the bio.
5. **[[file-upload]]** — pick → crop → preview → upload for the photo; validate type and size **before** uploading.
6. **[[toast]]** — "Profile updated"; an upload failure offers Retry while the old photo stays in place.

## Data/state flow notes

- State: `{ profile, draft, isOwner, avatarUpload: { previewUrl, progress, status }, status }`.
- `isOwner` comes from the session **on the server**; the client flag only decides what to render, never what is allowed.
- The photo saves independently of the text form — a slow upload must not block saving the bio, and vice versa.
- Preview with `URL.createObjectURL` and revoke it when replaced or unmounted.
- After a successful save, update every place the identity is shown (header menu, comments), not just this page.

## Edge cases to not forget

- **Old avatar still showing after upload** — the classic bug: the new file is served from the same URL and the browser keeps the cached one. Use a versioned URL or a content hash.
- **Broken or missing image** falls back to initials instead of a broken-image icon; a name with no letters still needs a fallback glyph.
- **Huge or wrong files**: a 12 MB phone photo, a HEIC, an SVG. Reject or convert on the client and enforce again on the server; never render an uploaded SVG inline.
- **Unsaved edits** when switching tabs or navigating away — warn, or keep the draft.
- **Private fields** (email, phone) must be absent from the response for non-owners, not merely hidden in the UI.
- **Long names and bios**: wrap or truncate, and escape user text — a profile is the most common stored-XSS surface.
- **Profile not found or deactivated** gets a real not-found view, not an empty shell with "undefined".
- **Remove photo** needs its own action; do not make uploading a blank image the only way back to initials.
