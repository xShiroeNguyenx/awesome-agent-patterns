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
  wrap: "space-y-4 bg-yellow-50 p-5",
  list: "flex gap-2 overflow-x-auto p-1.5",
  tab: "inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-none border-2 border-black px-3 py-1.5 text-sm font-bold uppercase tracking-tight transition focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  tabSelected: "bg-yellow-300 text-black shadow-[4px_4px_0_0_#000]",
  tabIdle: "bg-white text-black hover:bg-lime-300",
  tabDisabled: "cursor-not-allowed border-dashed bg-white text-black/40",
  badge: "rounded-none border-2 border-black px-1.5 text-xs font-bold tabular-nums text-black",
  badgeSelected: "bg-pink-400",
  badgeIdle: "bg-cyan-300",
  panel: "rounded-none border-2 border-black bg-white p-4 shadow-[6px_6px_0_0_#000] focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  heading: "text-base font-extrabold uppercase tracking-tight text-black",
  text: "mt-1 text-sm font-medium text-black",
  rows: "divide-y-2 divide-black",
  row: "flex items-center justify-between gap-4 py-2 text-sm",
  rowTitle: "font-bold text-black",
  rowMeta: "font-medium text-black",
} as const;

// Indexes reachable with the arrow keys: disabled tabs are skipped.
const ENABLED = TABS.map((t, i) => (t.disabled ? -1 : i)).filter((i) => i >= 0);

export default function TabsBrutalism() {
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
