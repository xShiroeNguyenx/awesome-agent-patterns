import { useId, useRef, useState, type KeyboardEvent } from "react";

interface TabItem {
  id: string;
  label: string;
  count?: number;
  disabled?: boolean;
}

const TABS: TabItem[] = [
  { id: "overview", label: "Overview" },
  { id: "members", label: "Members", count: 3 },
  { id: "invoices", label: "Invoices", count: 2 },
  { id: "audit", label: "Audit log", disabled: true },
];

const MEMBERS = [
  { name: "Alex Doe", email: "alex@example.com", role: "Owner" },
  { name: "Sam Roe", email: "sam@example.com", role: "Editor" },
  { name: "Kim Poe", email: "kim@example.com", role: "Viewer" },
];

const INVOICES = [
  { number: "INV-0002", period: "February", amount: "$120.00" },
  { number: "INV-0001", period: "January", amount: "$120.00" },
];

const styles = {
  wrap: "space-y-4 rounded-xl bg-slate-950 p-6",
  list: "flex gap-2 overflow-x-auto border-b border-cyan-500/30 p-1.5",
  tab: "inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md border px-3 py-1.5 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
  tabSelected: "border-cyan-400 bg-cyan-400/10 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.5)]",
  tabIdle: "border-transparent text-slate-400 hover:border-cyan-500/40 hover:text-cyan-200",
  tabDisabled: "cursor-not-allowed border-transparent text-slate-600",
  badge: "rounded-full border px-2 py-0.5 text-xs font-semibold tabular-nums",
  badgeSelected: "border-fuchsia-400 text-fuchsia-300 shadow-[0_0_12px_rgba(232,121,249,0.5)]",
  badgeIdle: "border-slate-700 text-slate-400",
  panel: "rounded-lg border border-cyan-500/50 bg-slate-900 p-4 text-slate-100 shadow-[0_0_18px_rgba(34,211,238,0.35)] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
  heading: "text-base font-semibold text-cyan-200 drop-shadow-[0_0_6px_rgba(34,211,238,0.8)]",
  text: "mt-1 text-sm text-slate-400",
  rows: "divide-y divide-cyan-500/20",
  row: "flex items-center justify-between gap-4 py-2 text-sm",
  rowTitle: "font-medium text-slate-100",
  rowMeta: "text-slate-400",
} as const;

// Indexes reachable with the arrow keys: disabled tabs are skipped.
const ENABLED = TABS.map((t, i) => (t.disabled ? -1 : i)).filter((i) => i >= 0);

export default function TabsNeon() {
  const baseId = useId();
  const [selected, setSelected] = useState("overview");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Automatic activation: moving focus with the keyboard also selects the tab.
  function activate(index: number) {
    const tab = TABS[index];
    if (!tab || tab.disabled) return;
    setSelected(tab.id);
    tabRefs.current[index]?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const pos = ENABLED.indexOf(index);
    let next: number | undefined;
    if (e.key === "ArrowRight") next = ENABLED[(pos + 1) % ENABLED.length];
    else if (e.key === "ArrowLeft") next = ENABLED[(pos - 1 + ENABLED.length) % ENABLED.length];
    else if (e.key === "Home") next = ENABLED[0];
    else if (e.key === "End") next = ENABLED[ENABLED.length - 1];
    if (next === undefined) return;
    e.preventDefault();
    activate(next);
  }

  return (
    <div className={styles.wrap}>
      <div role="tablist" aria-label="Workspace sections" className={styles.list}>
        {TABS.map((tab, i) => {
          const isSelected = tab.id === selected;
          const state = tab.disabled ? styles.tabDisabled : isSelected ? styles.tabSelected : styles.tabIdle;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${tab.id}`}
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${tab.id}`}
              // Roving tabindex: only the selected tab is in the page tab order.
              tabIndex={isSelected ? 0 : -1}
              disabled={tab.disabled}
              onClick={() => activate(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={`${styles.tab} ${state}`}
            >
              {tab.label}
              {tab.count !== undefined && (
                <span className={`${styles.badge} ${isSelected ? styles.badgeSelected : styles.badgeIdle}`}>
                  {tab.count}
                  <span className="sr-only"> items</span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {TABS.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${baseId}-panel-${tab.id}`}
          aria-labelledby={`${baseId}-tab-${tab.id}`}
          hidden={tab.id !== selected}
          tabIndex={0}
          className={styles.panel}
        >
          <PanelContent id={tab.id} />
        </div>
      ))}
    </div>
  );
}

function PanelContent({ id }: { id: string }) {
  if (id === "members")
    return (
      <ul className={styles.rows}>
        {MEMBERS.map((m) => (
          <li key={m.email} className={styles.row}>
            <span>
              <span className={styles.rowTitle}>{m.name}</span>{" "}
              <span className={styles.rowMeta}>{m.email}</span>
            </span>
            <span className={styles.rowMeta}>{m.role}</span>
          </li>
        ))}
      </ul>
    );
  if (id === "invoices")
    return (
      <ul className={styles.rows}>
        {INVOICES.map((inv) => (
          <li key={inv.number} className={styles.row}>
            <span>
              <span className={styles.rowTitle}>{inv.number}</span>{" "}
              <span className={styles.rowMeta}>{inv.period}</span>
            </span>
            <span className={styles.rowMeta}>{inv.amount}</span>
          </li>
        ))}
      </ul>
    );
  if (id === "audit")
    return <p className={styles.text}>The audit log is available on a higher plan.</p>;
  return (
    <div>
      <h3 className={styles.heading}>Demo workspace</h3>
      <p className={styles.text}>
        3 members, 2 invoices. Use the arrow keys, Home and End to move between tabs; Tab moves into
        the panel.
      </p>
    </div>
  );
}
