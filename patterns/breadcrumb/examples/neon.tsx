import { useEffect, useRef, useState, type MouseEvent } from "react";

interface Crumb {
  label: string;
  href: string;
}

// Root first, current page last.
const TRAIL: Crumb[] = [
  { label: "Home", href: "#home" },
  { label: "Workspaces", href: "#workspaces" },
  { label: "Demo workspace", href: "#demo-workspace" },
  { label: "Projects", href: "#projects" },
  { label: "Website redesign", href: "#website-redesign" },
  { label: "Settings", href: "#settings" },
];

// Longer trails collapse to: root, "…", parent, current page.
const MAX_VISIBLE = 4;
const TAIL = 2;

type Entry = { kind: "crumb"; crumb: Crumb; index: number } | { kind: "ellipsis"; hidden: number };

const styles = {
  wrap: "space-y-4 rounded-xl bg-slate-950 p-6",
  list: "flex flex-wrap items-center gap-x-1.5 gap-y-1 rounded-lg border border-cyan-500/50 bg-slate-900 px-4 py-2.5 text-sm text-slate-100 shadow-[0_0_18px_rgba(34,211,238,0.35)]",
  item: "flex min-w-0 items-center gap-1.5",
  link: "max-w-[10rem] truncate rounded text-slate-400 underline-offset-4 transition hover:text-cyan-200 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
  current: "max-w-[12rem] truncate font-semibold text-cyan-200 drop-shadow-[0_0_6px_rgba(34,211,238,0.8)]",
  sep: "select-none text-cyan-500/50",
  ellipsis: "rounded-md border border-fuchsia-400 px-2 py-0.5 font-semibold text-fuchsia-300 shadow-[0_0_12px_rgba(232,121,249,0.5)] transition hover:bg-fuchsia-400/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
  footer: "flex flex-wrap items-center gap-3",
  status: "text-sm text-slate-400",
  reset: "rounded-md border border-cyan-400 bg-cyan-400/10 px-3 py-1.5 text-sm font-medium text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.5)] transition hover:bg-cyan-400/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
} as const;

export default function BreadcrumbNeon() {
  const [expanded, setExpanded] = useState(false);
  const [lastClicked, setLastClicked] = useState<string | null>(null);
  const firstRevealedRef = useRef<HTMLAnchorElement>(null);
  const ellipsisRef = useRef<HTMLButtonElement>(null);
  const toggledRef = useRef(false);

  const collapsed = !expanded && TRAIL.length > MAX_VISIBLE;
  const lastIndex = TRAIL.length - 1;
  const tailStart = TRAIL.length - TAIL;

  // The control that was clicked unmounts on toggle, so hand focus on: to the first revealed
  // link after expanding, back to "…" after collapsing. Never on first render.
  useEffect(() => {
    if (!toggledRef.current) return;
    if (expanded) firstRevealedRef.current?.focus();
    else ellipsisRef.current?.focus();
  }, [expanded]);

  function toggle(next: boolean) {
    toggledRef.current = true;
    setExpanded(next);
  }

  const entries: Entry[] = [];
  TRAIL.forEach((crumb, index) => {
    if (collapsed && index > 0 && index < tailStart) {
      if (index === 1) entries.push({ kind: "ellipsis", hidden: tailStart - 1 });
      return;
    }
    entries.push({ kind: "crumb", crumb, index });
  });

  // Demo only: a real app lets the link navigate (or calls its router here).
  function onCrumbClick(e: MouseEvent<HTMLAnchorElement>, crumb: Crumb) {
    e.preventDefault();
    setLastClicked(crumb.label);
  }

  return (
    <div className={styles.wrap}>
      <nav aria-label="Breadcrumb">
        <ol className={styles.list}>
          {entries.map((entry, position) => (
            <li key={entry.kind === "crumb" ? entry.crumb.href : "ellipsis"} className={styles.item}>
              {position > 0 && (
                <span aria-hidden="true" className={styles.sep}>
                  /
                </span>
              )}
              {entry.kind === "ellipsis" ? (
                <button
                  ref={ellipsisRef}
                  type="button"
                  aria-expanded={false}
                  aria-label={`Show ${entry.hidden} hidden levels`}
                  onClick={() => toggle(true)}
                  className={styles.ellipsis}
                >
                  …
                </button>
              ) : entry.index === lastIndex ? (
                <span aria-current="page" className={styles.current}>
                  {entry.crumb.label}
                </span>
              ) : (
                <a
                  ref={entry.index === 1 ? firstRevealedRef : undefined}
                  href={entry.crumb.href}
                  title={entry.crumb.label}
                  onClick={(e) => onCrumbClick(e, entry.crumb)}
                  className={styles.link}
                >
                  {entry.crumb.label}
                </a>
              )}
            </li>
          ))}
        </ol>
      </nav>

      <div className={styles.footer}>
        <p role="status" className={styles.status}>
          {lastClicked ? `Would navigate to "${lastClicked}".` : "Select a level to navigate up."}
        </p>
        {expanded && (
          <button type="button" onClick={() => toggle(false)} className={styles.reset}>
            Collapse path
          </button>
        )}
      </div>
    </div>
  );
}
