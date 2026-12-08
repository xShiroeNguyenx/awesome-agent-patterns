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
  wrap: "space-y-4 bg-yellow-50 p-5",
  list: "flex flex-wrap items-center gap-x-2 gap-y-2 border-2 border-black bg-white px-3 py-2 text-sm shadow-[6px_6px_0_0_#000]",
  item: "flex min-w-0 items-center gap-2",
  link: "max-w-[10rem] truncate rounded-none font-bold text-black underline decoration-2 underline-offset-4 transition hover:bg-lime-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-black",
  current: "max-w-[12rem] truncate border-2 border-black bg-yellow-300 px-2 py-0.5 font-extrabold uppercase tracking-tight text-black",
  sep: "select-none font-extrabold text-black",
  ellipsis: "rounded-none border-2 border-black bg-cyan-300 px-2 font-bold text-black transition hover:bg-pink-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  footer: "flex flex-wrap items-center gap-3",
  status: "text-sm font-bold text-black",
  reset: "rounded-none border-2 border-black bg-yellow-300 px-3 py-1.5 text-sm font-bold text-black shadow-[4px_4px_0_0_#000] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#000] active:translate-x-0 active:translate-y-0 active:shadow-[2px_2px_0_0_#000] focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
} as const;

export default function BreadcrumbBrutalism() {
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
