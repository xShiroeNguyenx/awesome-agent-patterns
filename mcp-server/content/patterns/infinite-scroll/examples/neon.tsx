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
  wrap: "space-y-3 rounded-xl bg-slate-950 p-6",
  controls: "flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-300",
  check: "h-4 w-4 rounded border-cyan-500/50 bg-slate-900 accent-cyan-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
  count: "ml-auto tabular-nums text-cyan-300 drop-shadow-[0_0_6px_rgba(34,211,238,0.8)]",
  note: "text-sm text-slate-400",
  scroller: "max-h-80 overflow-y-auto rounded-lg border border-cyan-500/50 bg-slate-900 text-slate-100 shadow-[0_0_18px_rgba(34,211,238,0.35)] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
  list: "divide-y divide-cyan-500/20",
  item: "flex items-center gap-3 px-4 py-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:bg-cyan-400/10 focus-visible:ring-cyan-400",
  avatar: "flex h-9 w-9 shrink-0 items-center justify-center text-sm rounded-md border border-fuchsia-400 font-semibold text-fuchsia-300 shadow-[0_0_12px_rgba(232,121,249,0.5)]",
  itemTitle: "truncate font-medium text-slate-100",
  itemMeta: "text-sm text-slate-400",
  footer: "space-y-2 border-t border-cyan-500/20 px-4 py-4 text-center",
  loadBtn: "inline-flex items-center gap-2 rounded-md border border-cyan-400 bg-cyan-400/10 px-3 py-1.5 text-sm font-medium text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.5)] transition hover:bg-cyan-400/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
  loadBtnBusy: "cursor-progress opacity-70",
  spinner: "h-4 w-4 animate-spin rounded-full border-2 motion-reduce:animate-none border-cyan-400/30 border-t-cyan-200",
  error: "text-sm font-medium text-fuchsia-300 drop-shadow-[0_0_6px_rgba(232,121,249,0.8)]",
  end: "text-sm text-slate-400",
};

export default function InfiniteScrollNeon() {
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
