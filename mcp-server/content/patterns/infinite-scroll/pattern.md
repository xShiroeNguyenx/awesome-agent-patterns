---
id: infinite-scroll
title: Infinite Scroll / Load More
category: data-display
when_to_use: Append further pages to a browsable feed in place, with a Load more button as the baseline and auto-load on scroll as an opt-in enhancement.
tags: [infinite-scroll, load-more, feed, lazy-loading, intersection-observer, append, cursor]
composes: [loading, error-state]
related: [pagination, empty-state, search, filter]
states: [idle, loading-more, load-error, end-of-list]
a11y: [load-more-button, aria-live-count, aria-busy, focus-first-new-item, no-auto-retry]
stack: react-ts-tailwind
---

## When to use / when NOT to use

**Use** for open-ended, chronological or ranked content that people *browse* rather than look things
up in: activity feeds, timelines, comment threads, image galleries. Start with an explicit
**Load more** button; add auto-load on scroll only when uninterrupted skimming is the whole point.

**Don't use** when users need to reach a specific item, compare positions, share or return to "page
7", or see a footer: that is [[pagination]]. Prefer [[pagination]] for a [[table]] of records, for
[[search]] results people refine with a [[filter]], and anywhere the total and "where am I" matter.
Never combine both controls on one list. The very first page still needs its own [[loading]],
[[empty-state]] and [[error-state]]; this pattern only covers page two onward.

## States to handle

- **idle** — items are shown and more exist: the Load more button is visible below the last item, with a "Showing X of N" count.
- **loading-more** — a request for the next page is in flight: keep existing items in place, show a busy row/label at the bottom, mark the list `aria-busy`, and ignore repeat triggers.
- **load-error** — the next page failed: keep everything already loaded, say so inline at the bottom, and offer Retry. Auto-load stays paused until the user retries.
- **end-of-list** — nothing left: replace the button with an explicit "You've reached the end" line so the list doesn't look stalled.

## UX guidance — Do & Don't

- **Do** append: never replace or reorder items the user has already scrolled past.
- **Do** show progress ("Showing 10 of 20") and a definite end, so the list has a shape.
- **Do** fetch with a cursor ("items after this id"), not an offset, so inserts don't duplicate or skip rows.
- **Do** restore the loaded items and scroll position when the user comes back from a detail page.
- **Don't** auto-load when a footer, or any control below the list, must stay reachable; use the button.
- **Don't** auto-load forever: after a few pages, fall back to the button so users can stop.
- **Don't** retry a failed page automatically in a loop; it hammers the server and hides the failure.

## Accessibility checklist

- A real `<button>` loads the next page; scrolling alone is never the only way to get more content.
- Announce each batch in a polite live region (`role="status"`): "Loaded 5 more posts. Showing 10 of 20."
- Set `aria-busy="true"` on the list while loading; keep the button focusable (`aria-disabled`, not `disabled`) so focus isn't dropped.
- After a button-initiated load, move focus to the first new item (`tabIndex={-1}`) so keyboard users continue where the new content starts. Don't move focus on auto-load.
- The load failure is exposed with `role="alert"` and the retry is a button in the same place.
- A scrollable container is focusable (`tabIndex={0}`) and labelled (`role="region"` + `aria-label`), with a visible focus ring.
- Create the `IntersectionObserver` inside an effect, guard for its absence, and disconnect on cleanup.

## Code (React + TS + Tailwind)

See `examples/InfiniteScroll.tsx` — a 20-item feed in a labelled scroll region that appends pages of
five. Load more is the baseline; the "Auto-load on scroll" toggle arms an `IntersectionObserver` on a
sentinel (created in `useEffect`, disabled with a note when unsupported). "Fail next load" exercises
the **load-error** state with Retry. Fetching is simulated with a timer in an effect; there is no
network call.

## Anti-patterns / common mistakes

- Scroll-only loading with no button: unusable by keyboard and screen reader, and the footer becomes unreachable.
- Constructing `IntersectionObserver` (or reading `window`) during render, which crashes server rendering.
- Leaving the observer armed after an error, so the sentinel fires a retry storm.
- Swapping the whole list for a spinner while page two loads, losing the user's place.
- No end-of-list message, so the last page looks like a hung request.
- Offset paging a live feed, producing duplicated or skipped items as new ones arrive.
