---
id: file-upload
title: File Upload
category: form
when_to_use: Let users attach one or more files by dropping or browsing, with per-file progress, validation, and recovery.
tags: [upload, file, dropzone, drag-and-drop, attachment, progress, form]
composes: []
related: [form, toast, error-state, avatar, profile]
states: [idle, dragging, uploading, success, error, invalid]
a11y: [keyboard-browse-button, role=progressbar, role=alert, aria-live, labelled-actions]
stack: react-ts-tailwind
---

## When to use / when NOT to use

**Use** whenever the user hands you files: attachments inside a [[form]], documents for a [[crud]] record,
or a picture on a [[profile]] page. The pattern covers selection, client-side validation, transfer
progress, and what happens when a transfer fails.

**Don't use** a full drop zone for a single small image where a button next to the [[avatar]] is enough.
Don't use it for bulk imports that need column mapping or a preview step — that is a [[stepper]] with an
upload as its first step. If files are optional and rare, a plain "Attach file" button is less noise.

## States to handle

- **idle** — the drop zone states what is accepted (types, max size) before the user picks anything.
- **dragging** — a file is over the zone: change border and background and switch the copy to "Drop files to upload".
- **uploading** — each file has its own row with name, size, a progress bar, and a Cancel action.
- **success** — the row reads "Uploaded", the bar disappears, and Remove stays available.
- **error** — the transfer failed: keep the row, say why in plain words, and offer Retry next to Remove.
- **invalid** — the file was rejected before upload (wrong type, too large): list every rejected file with its reason; valid files from the same batch still upload.

## UX guidance — Do & Don't

- **Do** always pair the drop zone with a real Browse button; drag and drop is an enhancement, not the only path.
- **Do** print the constraints (types, size limit) up front, and repeat the exact limit in the rejection message.
- **Do** track progress per file, and let one file fail without blocking or discarding the others.
- **Do** keep failed rows visible with Retry; a [[toast]] alone disappears before the user can act on it.
- **Don't** clear the whole list when one file is invalid, or reject silently.
- **Don't** trust the `accept` attribute or the extension as security — the server must validate type and size again.
- **Don't** start the parent form's submit while uploads are still running; disable it or say what is pending.

## Accessibility checklist

- Browse is a native `<button>` that opens the hidden `<input type="file">`; the drop zone itself is never the only control.
- The constraint hint is tied to the Browse button with `aria-describedby`.
- Each bar has `role="progressbar"` with `aria-valuenow/min/max` and an `aria-label` naming its file.
- Rejections render in a `role="alert"` region; completion and failure are announced once through an `aria-live="polite"` region (not on every progress tick).
- Row actions carry the file name in `aria-label` ("Remove quarterly-report.pdf"), and focus moves to Browse after a row is removed.
- Status is never colour-only: every row has a text status next to the bar.

## Code (React + TS + Tailwind)

See `examples/FileUpload.tsx` — a drop zone with a Browse button, type/size validation as a pure
function, a file list with per-file progress bars, Cancel/Remove/Retry, and a rejection alert. Uploads
are simulated with timers started from event handlers (no network); "Add sample files" feeds in one
valid, one wrong-type, and one oversized file so every state is reachable without a file picker.

## Anti-patterns / common mistakes

- A drop zone built from a clickable `<div>` with no button, so keyboard and screen-reader users cannot upload at all.
- One global progress bar for a batch, which hides which file is slow or failed.
- Validating only after the upload finishes, wasting the user's time on a file that was always too large.
- Not resetting the input's `value` after selection, so picking the same file again fires no `change` event.
- Leaving upload timers or requests running after the row is removed or the component unmounts.
- Reporting failure as "Something went wrong" with no reason and no Retry.
