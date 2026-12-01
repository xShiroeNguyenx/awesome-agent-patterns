---
id: date-picker
title: Date Picker
category: form
when_to_use: Let the user enter a single calendar date by typing it or picking it from a month grid, optionally limited to a min/max range.
tags: [date, calendar, picker, datepicker, input, popover]
composes: []
related: [form, filter, combobox, modal]
states: [empty, open, selected, invalid, disabled-days]
a11y: [role=dialog, role=grid, roving-tabindex, keyboard-nav, aria-invalid, esc-close, restore-focus]
stack: react-ts-tailwind
---

## When to use / when NOT to use

**Use** as a field in a [[form]] or a [[filter]] when the date is near today and the weekday or the
surrounding days matter: delivery date, booking, due date, report start.

**Don't use** a calendar for dates the user already knows by heart and that are far away — a date of
birth is faster as three plain fields (day, month, year). For a fixed set of choices ("Last 7 days",
"This month") use a [[combobox]] or segmented buttons. On mobile-only products, prefer the native
`<input type="date">`. The popover is not a [[modal]]: it must never block the rest of the form.

## States to handle

- **empty** — the input shows the expected format as hint text; the calendar opens on today (or the nearest allowed day).
- **open** — a popover with the month grid, previous/next month controls, and one day holding focus; the page behind stays usable.
- **selected** — the chosen day is filled in the grid, written into the input in the documented format, and the popover closes with focus back on the trigger.
- **invalid** — typed text isn't a real date or is outside the range: mark the input and say which format or range is expected. Validate on blur/Enter, not per keystroke.
- **disabled-days** — days before `min` or after `max` are visibly unavailable, not clickable, and skipped by keyboard navigation; month arrows stop at the range edges.

## UX guidance — Do & Don't

- **Do** always allow typing — the calendar is an accelerator, not the only way in.
- **Do** show the accepted format and the allowed range next to the field, permanently.
- **Do** use an unambiguous format (`YYYY-MM-DD` or a spelled-out month); `03/04/2026` means two different days to two different users.
- **Do** mark today and the selected day differently, and close the popover right after a pick.
- **Don't** compute "today" during render — read the clock in an effect so server and client output match.
- **Don't** parse with `new Date(string)` and trust it: `2026-02-31` silently rolls over to March. Parse the parts and check they round-trip.
- **Don't** store or compare dates as UTC timestamps for a calendar-day field; a local date shifted by timezone lands on the wrong day.

## Accessibility checklist

- The input has a visible label, format hint via `aria-describedby`, and `aria-invalid` plus an announced error when the value is rejected.
- The trigger is a real button with `aria-haspopup="dialog"`, `aria-expanded`, and a name that includes the current selection.
- The popover is a labeled `role="dialog"`; Esc closes it and focus returns to the trigger. Outside press and tabbing away also close it.
- The month is a `role="grid"` table with weekday column headers; exactly one day is tabbable (roving `tabIndex`), and each day's name is the full date.
- Arrows move by day/week, Home/End to week start/end, PageUp/PageDown by month (with Shift by year); focus never lands on a disabled day.
- The selected cell has `aria-selected="true"`, today has `aria-current="date"`, and the month heading is `aria-live` so month changes are announced.

## Code (React + TS + Tailwind)

See `examples/DatePicker.tsx` — a "Delivery date" field with a typed `YYYY-MM-DD` input validated on
blur/Enter, a calendar button that opens a non-modal dialog with a Monday-first month grid, full grid
keyboard support, and a fixed sample `min`/`max` range whose out-of-range days are disabled. Date math
lives in small pure helpers; `document` listeners and "today" are only touched inside `useEffect`.

## Anti-patterns / common mistakes

- A read-only input that forces everyone through the calendar, including keyboard and screen reader users.
- A grid of unlabeled `div`s: no grid role, day names read as bare numbers, every day in the tab order.
- Calling `new Date()` in render, causing hydration mismatches and a "today" that differs between server and client.
- Disabled days that still take focus or silently accept clicks, or month arrows that lead into fully disabled months.
- Rendering the popover in a portal with no focus return, so closing it drops keyboard users at the top of the page.
- Treating the picked date as a UTC instant, which shows the previous or next day for users in other timezones.
