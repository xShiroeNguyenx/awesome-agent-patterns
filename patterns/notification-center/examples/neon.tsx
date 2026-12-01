import { useEffect, useRef, useState } from "react";

type Group = "Today" | "Yesterday" | "Earlier";
type Filter = "all" | "unread";

interface Notice {
  id: number;
  title: string;
  body: string;
  time: string;
  group: Group;
  read: boolean;
}

const GROUPS: Group[] = ["Today", "Yesterday", "Earlier"];

const INITIAL: Notice[] = [
  { id: 1, title: "New comment on Q3 report", body: "Sam Lee replied to your comment.", time: "5 min ago", group: "Today", read: false },
  { id: 2, title: "Preview build finished", body: "The preview for app.example.com is ready.", time: "1 hr ago", group: "Today", read: false },
  { id: 3, title: "Added to a project", body: "Jo Park added you to Website refresh.", time: "Yesterday, 4:12 PM", group: "Yesterday", read: false },
  { id: 4, title: "Invoice paid", body: "Invoice #1042 was paid in full.", time: "Yesterday, 9:30 AM", group: "Yesterday", read: true },
  { id: 5, title: "Password changed", body: "Your password was updated from a new device.", time: "Mon, 2:05 PM", group: "Earlier", read: true },
  { id: 6, title: "Welcome aboard", body: "Finish setting up your workspace profile.", time: "Last week", group: "Earlier", read: true },
];

const cls = {
  wrap: "relative min-h-[34rem] rounded-xl bg-slate-950 p-6",
  header: "flex items-center justify-between px-4 py-2 rounded-lg border border-cyan-500/50 bg-slate-900 text-slate-100 shadow-[0_0_18px_rgba(34,211,238,0.35)]",
  brand: "text-sm font-semibold text-cyan-200 drop-shadow-[0_0_6px_rgba(34,211,238,0.8)]",
  bell: "relative inline-flex h-10 w-10 items-center justify-center transition rounded-md border focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
  bellIdle: "border-cyan-500/40 bg-cyan-400/5 text-cyan-300 hover:bg-cyan-400/20",
  bellOpen: "border-cyan-400 bg-cyan-400/20 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.5)]",
  badge: "absolute inline-flex min-w-[1.25rem] items-center justify-center px-1 text-xs -right-1.5 -top-1.5 rounded-full border border-fuchsia-400 bg-slate-950 font-semibold leading-5 text-fuchsia-300 shadow-[0_0_12px_rgba(232,121,249,0.5)]",
  panel: "absolute right-0 top-full z-10 w-[22rem] max-w-[calc(100vw-2rem)] mt-3 rounded-lg border border-cyan-500/50 bg-slate-900 text-slate-100 shadow-[0_0_18px_rgba(34,211,238,0.35)] outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
  panelHead: "flex items-center gap-2 border-b border-cyan-500/40 px-4 py-3",
  title: "mr-auto text-base font-semibold text-cyan-200 drop-shadow-[0_0_6px_rgba(34,211,238,0.8)]",
  linkBtn: "rounded px-1 text-sm font-medium text-cyan-300 hover:text-cyan-200 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
  linkBtnDisabled: "cursor-not-allowed opacity-50 hover:no-underline",
  closeBtn: "inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition hover:bg-cyan-400/10 hover:text-cyan-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
  filters: "flex gap-2 border-b border-cyan-500/40 px-4 py-2",
  filterBtn: "rounded-md border border-cyan-500/40 bg-cyan-400/5 px-3 py-1 text-sm font-medium text-cyan-300 transition hover:bg-cyan-400/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
  filterBtnActive: "rounded-md border border-cyan-400 bg-cyan-400/20 px-3 py-1 text-sm font-medium text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.5)] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
  body: "max-h-80 overflow-y-auto",
  groupTitle: "bg-slate-950/60 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-fuchsia-300",
  list: "divide-y divide-cyan-500/20",
  item: "flex items-start gap-3 px-4 py-3",
  itemUnread: "flex items-start gap-3 bg-cyan-400/10 px-4 py-3",
  dotUnread: "mt-1.5 shrink-0 h-2.5 w-2.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.9)]",
  dotRead: "mt-1.5 shrink-0 h-2.5 w-2.5 rounded-full border border-slate-500",
  noticeTitleUnread: "text-sm font-semibold text-cyan-200",
  noticeTitleRead: "text-sm text-slate-300",
  noticeBody: "text-sm text-slate-400",
  time: "mt-0.5 text-xs text-slate-400",
  itemBtn: "shrink-0 rounded px-1.5 py-1 text-xs font-medium text-cyan-300 hover:text-cyan-200 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
  empty: "px-4 py-10 text-center",
  emptyTitle: "font-medium text-cyan-200 drop-shadow-[0_0_6px_rgba(34,211,238,0.8)]",
  emptyText: "mt-1 text-sm text-slate-400",
  emptyBtn: "mt-4 rounded-md border border-cyan-400 bg-cyan-400/10 px-3 py-1.5 text-sm font-medium text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.5)] transition hover:bg-cyan-400/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
};

export default function NotificationCenterNeon() {
  const [items, setItems] = useState<Notice[]>(INITIAL);
  // Open by default so the gallery shows the inbox; a real header starts closed.
  const [open, setOpen] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");
  const [announcement, setAnnouncement] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const focusOnOpenRef = useRef(false);

  const unread = items.filter((item) => !item.read).length;
  const visible = filter === "unread" ? items.filter((item) => !item.read) : items;

  function toggleOpen() {
    focusOnOpenRef.current = !open;
    setOpen(!open);
  }

  function close() {
    setOpen(false);
    bellRef.current?.focus();
  }

  // While open: move focus in (only when the user opened it), close on ESC and on outside press.
  useEffect(() => {
    if (!open) return;
    if (focusOnOpenRef.current) {
      focusOnOpenRef.current = false;
      panelRef.current?.focus();
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (!rootRef.current?.contains(document.activeElement)) return;
      setOpen(false);
      bellRef.current?.focus();
    };
    const onMouseDown = (e: MouseEvent) => {
      if (e.target instanceof Node && !rootRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onMouseDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, [open]);

  function toggleRead(target: Notice) {
    const nowRead = !target.read;
    setItems((prev) => prev.map((item) => (item.id === target.id ? { ...item, read: nowRead } : item)));
    setAnnouncement(`"${target.title}" marked as ${nowRead ? "read" : "unread"}.`);
    // In the Unread filter the row disappears, so keep focus inside the panel.
    if (filter === "unread" && nowRead) panelRef.current?.focus();
  }

  function markAllRead() {
    if (unread === 0) return;
    setItems((prev) => prev.map((item) => ({ ...item, read: true })));
    setAnnouncement(`${unread} ${unread === 1 ? "notification" : "notifications"} marked as read.`);
  }

  function showAll() {
    setFilter("all");
    panelRef.current?.focus();
  }

  return (
    <div className={cls.wrap}>
      <div className={cls.header}>
        <span className={cls.brand}>Workspace</span>
        <div ref={rootRef} className="relative">
          <button
            ref={bellRef}
            type="button"
            onClick={toggleOpen}
            aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-controls="notification-panel"
            className={`${cls.bell} ${open ? cls.bellOpen : cls.bellIdle}`}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
              <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
            </svg>
            {unread > 0 && (
              <span aria-hidden="true" className={cls.badge}>
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </button>

          {open && (
            <div
              ref={panelRef}
              id="notification-panel"
              role="dialog"
              aria-label="Notifications"
              tabIndex={-1}
              className={cls.panel}
            >
              <div className={cls.panelHead}>
                <h2 className={cls.title}>Notifications</h2>
                <button
                  type="button"
                  onClick={markAllRead}
                  aria-disabled={unread === 0}
                  className={`${cls.linkBtn} ${unread === 0 ? cls.linkBtnDisabled : ""}`}
                >
                  Mark all as read
                </button>
                <button type="button" onClick={close} aria-label="Close notifications" className={cls.closeBtn}>
                  <span aria-hidden="true">✕</span>
                </button>
              </div>

              <div role="group" aria-label="Filter notifications" className={cls.filters}>
                <button
                  type="button"
                  aria-pressed={filter === "all"}
                  onClick={() => setFilter("all")}
                  className={filter === "all" ? cls.filterBtnActive : cls.filterBtn}
                >
                  All ({items.length})
                </button>
                <button
                  type="button"
                  aria-pressed={filter === "unread"}
                  onClick={() => setFilter("unread")}
                  className={filter === "unread" ? cls.filterBtnActive : cls.filterBtn}
                >
                  Unread ({unread})
                </button>
              </div>

              <div className={cls.body}>
                {visible.length === 0 ? (
                  <div className={cls.empty}>
                    <p className={cls.emptyTitle}>
                      {filter === "unread" ? "No unread notifications" : "No notifications yet"}
                    </p>
                    <p className={cls.emptyText}>
                      {filter === "unread"
                        ? "You're all caught up."
                        : "Mentions, replies and account alerts will show up here."}
                    </p>
                    {filter === "unread" && (
                      <button type="button" onClick={showAll} className={cls.emptyBtn}>
                        Show all notifications
                      </button>
                    )}
                  </div>
                ) : (
                  GROUPS.map((group) => {
                    const inGroup = visible.filter((item) => item.group === group);
                    if (inGroup.length === 0) return null;
                    const headingId = `notification-group-${group.toLowerCase()}`;
                    return (
                      <section key={group} aria-labelledby={headingId}>
                        <h3 id={headingId} className={cls.groupTitle}>
                          {group}
                        </h3>
                        <ul className={cls.list}>
                          {inGroup.map((item) => (
                            <li key={item.id} className={item.read ? cls.item : cls.itemUnread}>
                              {/* Unread = filled dot + bold title + hidden "Unread" text, never colour alone. */}
                              <span aria-hidden="true" className={item.read ? cls.dotRead : cls.dotUnread} />
                              <div className="min-w-0 flex-1">
                                <p className={item.read ? cls.noticeTitleRead : cls.noticeTitleUnread}>
                                  {!item.read && <span className="sr-only">Unread: </span>}
                                  {item.title}
                                </p>
                                <p className={cls.noticeBody}>{item.body}</p>
                                <p className={cls.time}>{item.time}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleRead(item)}
                                aria-label={`Mark "${item.title}" as ${item.read ? "unread" : "read"}`}
                                className={cls.itemBtn}
                              >
                                {item.read ? "Mark unread" : "Mark read"}
                              </button>
                            </li>
                          ))}
                        </ul>
                      </section>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
