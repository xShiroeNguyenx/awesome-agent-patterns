import { useEffect, useRef, useState } from "react";

interface Post {
  id: number;
  author: string;
  title: string;
  minutes: number;
}

type Status = "idle" | "loading-more" | "load-error" | "end-of-list";

const PAGE_SIZE = 5;
const TOTAL = 20;
const AUTHORS = ["Alex Doe", "Sam Lee", "Jo Park", "Robin Roe"];
const TOPICS = ["Release notes", "Design review", "Weekly digest", "Incident recap", "Roadmap update"];

// Stand-in for a paged API: deterministic and offline. Swap for a real cursor/offset request.
function makePage(offset: number): Post[] {
  const count = Math.max(0, Math.min(PAGE_SIZE, TOTAL - offset));
  return Array.from({ length: count }, (_, i) => {
    const n = offset + i;
    return {
      id: n + 1,
      author: AUTHORS[n % AUTHORS.length],
      title: `${TOPICS[n % TOPICS.length]} #${n + 1}`,
      minutes: 2 + ((n * 3) % 7),
    };
  });
}

const cls = {
  wrap: "space-y-3 bg-yellow-50 p-5",
  controls: "flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-bold text-black",
  check: "h-4 w-4 rounded-none border-2 border-black accent-black focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  count: "ml-auto border-2 border-black bg-lime-300 px-2 py-0.5 font-bold tabular-nums text-black",
  note: "text-sm font-bold text-black",
  scroller: "max-h-80 overflow-y-auto rounded-none border-2 border-black bg-white shadow-[6px_6px_0_0_#000] focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  list: "divide-y-2 divide-black",
  item: "flex items-center gap-3 px-4 py-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:bg-yellow-300 focus-visible:ring-black",
  avatar: "flex h-9 w-9 shrink-0 items-center justify-center text-sm rounded-none border-2 border-black bg-pink-400 font-extrabold text-black",
  itemTitle: "truncate font-extrabold uppercase tracking-tight text-black",
  itemMeta: "text-sm font-medium text-black/70",
  footer: "space-y-3 border-t-2 border-black bg-cyan-300 px-4 py-4 text-center",
  loadBtn: "inline-flex items-center gap-2 bg-yellow-300 rounded-none border-2 border-black px-3 py-1.5 text-sm font-bold text-black shadow-[4px_4px_0_0_#000] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#000] active:translate-x-0 active:translate-y-0 active:shadow-[2px_2px_0_0_#000] focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  loadBtnBusy: "cursor-progress opacity-70",
  spinner: "h-4 w-4 animate-spin rounded-full border-2 motion-reduce:animate-none border-black/30 border-t-black",
  error: "border-2 border-black bg-pink-400 px-3 py-1.5 text-sm font-bold text-black",
  end: "text-sm font-extrabold uppercase tracking-tight text-black",
};

export default function InfiniteScrollBrutalism() {
  const [items, setItems] = useState<Post[]>(() => makePage(0));
  const [status, setStatus] = useState<Status>("idle");
  const [autoLoad, setAutoLoad] = useState(false);
  const [failNext, setFailNext] = useState(false);
  const [observerSupported, setObserverSupported] = useState(true);
  const [announcement, setAnnouncement] = useState("");
  const [focusId, setFocusId] = useState<number | null>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const focusItemRef = useRef<HTMLLIElement>(null);
  const viaButtonRef = useRef(false);

  const busy = status === "loading-more";

  function requestMore(viaButton: boolean) {
    if (status === "loading-more" || status === "end-of-list") return;
    viaButtonRef.current = viaButton;
    setStatus("loading-more");
  }

  // Feature-detect in an effect so the server render never touches browser globals.
  useEffect(() => {
    setObserverSupported(typeof IntersectionObserver !== "undefined");
  }, []);

  // Simulated page fetch (timer, no network). Appends, never replaces.
  useEffect(() => {
    if (status !== "loading-more") return;
    const timer = setTimeout(() => {
      if (failNext) {
        setFailNext(false);
        setStatus("load-error");
        return;
      }
      const next = makePage(items.length);
      const shown = items.length + next.length;
      setItems([...items, ...next]);
      setStatus(shown >= TOTAL ? "end-of-list" : "idle");
      setAnnouncement(`Loaded ${next.length} more posts. Showing ${shown} of ${TOTAL}.`);
      // Button-initiated loads move focus to the first new item so keyboard users continue from there.
      if (viaButtonRef.current && next.length > 0) setFocusId(next[0].id);
    }, 900);
    return () => clearTimeout(timer);
  }, [status, failNext, items]);

  useEffect(() => {
    if (focusId !== null) focusItemRef.current?.focus();
  }, [focusId]);

  // Optional enhancement: auto-load when the sentinel nears the viewport. Only armed while idle,
  // so an error never turns into a silent retry loop.
  useEffect(() => {
    if (!autoLoad || status !== "idle") return;
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          viaButtonRef.current = false;
          setStatus("loading-more");
        }
      },
      { root: scrollerRef.current, rootMargin: "120px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [autoLoad, status]);

  return (
    <div className={cls.wrap}>
      <div className={cls.controls}>
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={autoLoad && observerSupported}
            disabled={!observerSupported}
            onChange={(e) => setAutoLoad(e.target.checked)}
            className={cls.check}
          />
          Auto-load on scroll
        </label>
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={failNext}
            onChange={(e) => setFailNext(e.target.checked)}
            className={cls.check}
          />
          Fail next load (demo)
        </label>
        <span className={cls.count}>
          Showing {items.length} of {TOTAL}
        </span>
      </div>
      {!observerSupported && (
        <p className={cls.note}>Auto-load isn&apos;t available in this browser. Use the Load more button.</p>
      )}

      <div ref={scrollerRef} role="region" aria-label="Latest posts" tabIndex={0} className={cls.scroller}>
        <ul aria-busy={busy} className={cls.list}>
          {items.map((post) => (
            <li
              key={post.id}
              ref={post.id === focusId ? focusItemRef : undefined}
              tabIndex={post.id === focusId ? -1 : undefined}
              className={cls.item}
            >
              <span aria-hidden="true" className={cls.avatar}>
                {post.author
                  .split(" ")
                  .map((part) => part[0])
                  .join("")}
              </span>
              <div className="min-w-0">
                <p className={cls.itemTitle}>{post.title}</p>
                <p className={cls.itemMeta}>
                  {post.author} · {post.minutes} min read
                </p>
              </div>
            </li>
          ))}
        </ul>
        <div ref={sentinelRef} aria-hidden="true" className="h-px" />
        <div className={cls.footer}>
          {status === "load-error" && (
            <p role="alert" className={cls.error}>
              Couldn&apos;t load more posts. Your list is unchanged.
            </p>
          )}
          {status === "end-of-list" ? (
            <p className={cls.end}>You&apos;ve reached the end. All {TOTAL} posts are loaded.</p>
          ) : (
            <button
              type="button"
              onClick={() => requestMore(true)}
              aria-disabled={busy}
              className={`${cls.loadBtn} ${busy ? cls.loadBtnBusy : ""}`}
            >
              {busy && <span aria-hidden="true" className={cls.spinner} />}
              {busy ? "Loading more…" : status === "load-error" ? "Retry" : "Load more"}
            </button>
          )}
        </div>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
