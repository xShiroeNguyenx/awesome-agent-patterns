---
task: search-results-page
title: Search results page
patterns: [search, filter, product-card, infinite-scroll, loading, empty-state, error-state]
tags: [search, results, listing, browse, catalog, facets]
---

## Goal

Take a query, show the best matches as a scannable grid, let the user narrow them with facets and
keep loading more — and bring them back to the same spot when they return from a result.

## Pattern composition (order matters)

1. **[[search]]** — the query box, pre-filled from the URL, with the result count and the query echoed back ("128 results for 'helmet'").
2. **[[filter]]** — facets with counts, plus removable chips for every active filter and a "Clear all".
3. **[[product-card]]** — one result per card; a fixed image aspect ratio so the grid does not reflow as images load.
4. **[[infinite-scroll]]** — append the next page near the bottom of the list, with a visible "Load more" button as fallback.
5. **[[loading]]** — skeleton cards for the first load; a small inline loader at the end of the list for later pages.
6. **[[empty-state]]** — no matches: echo the query, suggest spelling fixes and removing filters, offer popular items.
7. **[[error-state]]** — first-page failure replaces the grid; a **later-page failure appears inline at the end of the list** with Retry and keeps the loaded results.

## Data/state flow notes

- The URL is the source of truth for `{ q, filters, sort }`. State: `{ items, cursor, hasMore, status, loadingMore }`.
- A change to `q`, `filters` or `sort` **replaces** `items` and resets the cursor; reaching the sentinel **appends**.
- Paginate by cursor, not offset — with offsets, items inserted during browsing show up twice.
- Debounce typing, cancel the in-flight request (`AbortController`) and ignore any response whose query no longer matches.
- Guard the sentinel: fetch only when `hasMore && !loadingMore`.

## Edge cases to not forget

- **Old results appended under a new query** — the classic bug: a page-2 response for the previous filter set arrives after the reset and lands in the new list.
- **Duplicate cards** when the observer fires twice; de-duplicate by id as a second line of defence.
- **Back from a detail page** must restore the loaded items and the scroll position, not reload from the top.
- **Unreachable footer**: infinite scroll pushes it away forever. Stop auto-loading after a few pages and switch to the button.
- **Zero results caused by filters** differs from zero results for the query — say which, and offer to drop the filters.
- **Facets that would lead to zero results** are disabled, not hidden, so the layout stays stable.
- **Empty or whitespace query**: decide the behaviour (browse-all or prompt) instead of sending it as a search.
- Announce the new result count in a live region; keyboard focus must not be thrown to the top when items append.
