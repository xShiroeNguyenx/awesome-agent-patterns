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
  wrap: "relative min-h-[34rem] bg-yellow-50 p-5",
  header: "flex items-center justify-between rounded-none border-2 border-black bg-white px-4 py-2 shadow-[6px_6px_0_0_#000]",
  brand: "text-sm font-extrabold uppercase tracking-tight text-black",
  bell: "relative inline-flex h-10 w-10 items-center justify-center transition rounded-none border-2 border-black text-black shadow-[4px_4px_0_0_#000] focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  bellIdle: "bg-yellow-300 hover:bg-yellow-200",
  bellOpen: "bg-pink-400",
  badge: "absolute inline-flex min-w-[1.25rem] items-center justify-center px-1 text-xs -right-2 -top-2 border-2 border-black bg-white font-extrabold leading-4 text-black",
  panel: "absolute right-0 top-full z-10 w-[22rem] max-w-[calc(100vw-2rem)] mt-3 rounded-none border-2 border-black bg-white shadow-[6px_6px_0_0_#000] outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  panelHead: "flex items-center gap-2 border-b-2 border-black bg-lime-300 px-4 py-3",
  title: "mr-auto text-base font-extrabold uppercase tracking-tight text-black",
  linkBtn: "px-1 text-sm font-bold text-black underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-black",
  linkBtnDisabled: "cursor-not-allowed opacity-50",
  closeBtn: "inline-flex h-8 w-8 items-center justify-center rounded-none border-2 border-black bg-white font-bold text-black transition hover:bg-pink-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  filters: "flex gap-2 px-4 py-2",
  filterBtn: "rounded-none border-2 border-black bg-white px-3 py-1 text-sm font-bold text-black transition hover:bg-yellow-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  filterBtnActive: "rounded-none border-2 border-black bg-yellow-300 px-3 py-1 text-sm font-bold text-black shadow-[3px_3px_0_0_#000] focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  body: "max-h-80 overflow-y-auto",
  groupTitle: "border-y-2 border-black bg-cyan-300 px-4 py-1.5 text-xs font-extrabold uppercase tracking-tight text-black",
  list: "divide-y-2 divide-black",
  item: "flex items-start gap-3 bg-white px-4 py-3",
  itemUnread: "flex items-start gap-3 bg-yellow-100 px-4 py-3",
  dotUnread: "mt-1.5 shrink-0 h-3 w-3 border-2 border-black bg-pink-400",
  dotRead: "mt-1.5 shrink-0 h-3 w-3 border-2 border-black bg-white",
  noticeTitleUnread: "text-sm font-extrabold text-black",
  noticeTitleRead: "text-sm font-medium text-black",
  noticeBody: "text-sm text-black/80",
  time: "mt-0.5 text-xs font-bold text-black/60",
  itemBtn: "shrink-0 rounded-none border-2 border-black bg-white px-1.5 py-0.5 text-xs font-bold text-black transition hover:bg-cyan-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  empty: "px-4 py-10 text-center",
  emptyTitle: "font-extrabold uppercase tracking-tight text-black",
  emptyText: "mt-1 text-sm font-bold text-black",
  emptyBtn: "mt-4 bg-yellow-300 rounded-none border-2 border-black px-3 py-1.5 text-sm font-bold text-black shadow-[4px_4px_0_0_#000] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#000] active:translate-x-0 active:translate-y-0 active:shadow-[2px_2px_0_0_#000] focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
};

export default function NotificationCenterBrutalism() {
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
