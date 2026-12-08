import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

interface MenuAction {
  id: string;
  label: string;
  hint?: string;
  disabled?: boolean;
  destructive?: boolean;
  separatorBefore?: boolean;
}

const ACTIONS: MenuAction[] = [
  { id: "rename", label: "Rename" },
  { id: "duplicate", label: "Duplicate" },
  { id: "share", label: "Share", hint: "No permission", disabled: true },
  { id: "archive", label: "Move to archive" },
  { id: "delete", label: "Delete", destructive: true, separatorBefore: true },
];

// Indexes reachable with the arrow keys: disabled items are skipped.
const ENABLED = ACTIONS.map((a, i) => (a.disabled ? -1 : i)).filter((i) => i >= 0);
const FIRST = ENABLED[0] ?? 0;
const LAST = ENABLED[ENABLED.length - 1] ?? 0;

const styles = {
  wrap: "min-h-[19rem] space-y-4 rounded-xl bg-slate-950 p-6",
  card: "flex items-center justify-between gap-4 rounded-lg border border-cyan-500/50 bg-slate-900 p-4 text-slate-100 shadow-[0_0_18px_rgba(34,211,238,0.35)]",
  title: "text-sm font-semibold text-cyan-200 drop-shadow-[0_0_6px_rgba(34,211,238,0.8)]",
  meta: "text-sm text-slate-400",
  trigger: "inline-flex items-center gap-1.5 rounded-md border border-cyan-400 bg-cyan-400/10 px-3 py-1.5 text-sm font-medium text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.5)] transition hover:bg-cyan-400/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
  triggerOpen: "bg-cyan-400/20",
  menu: "absolute right-0 top-full z-20 mt-2 w-56 rounded-lg border border-cyan-500/50 bg-slate-900 p-1 text-slate-100 shadow-[0_0_18px_rgba(34,211,238,0.35)]",
  item: "flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm focus:outline-none",
  itemDefault: "text-slate-200 hover:bg-cyan-400/10 hover:text-cyan-200 focus:bg-cyan-400/10 focus:text-cyan-200",
  itemDestructive: "text-fuchsia-300 hover:bg-fuchsia-400/10 focus:bg-fuchsia-400/10 focus:shadow-[0_0_12px_rgba(232,121,249,0.5)]",
  itemDisabled: "cursor-not-allowed text-slate-600",
  hint: "text-xs",
  separator: "my-1 h-px bg-cyan-500/30",
  status: "text-sm text-slate-400",
} as const;

export default function DropdownMenuNeon() {
  const baseId = useId();
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(FIRST);
  const [message, setMessage] = useState("No action yet.");
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function openMenu(index: number) {
    setActiveIndex(index);
    setOpen(true);
  }

  // Esc and item selection return focus to the trigger; outside click and Tab do not.
  function closeMenu(restoreFocus: boolean) {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  }

  function select(action: MenuAction) {
    if (action.disabled) return;
    setMessage(
      action.destructive
        ? `"${action.label}" chosen — ask for confirmation before deleting.`
        : `"${action.label}" chosen.`,
    );
    closeMenu(true);
  }

  // Focus follows the active item (real DOM focus, not aria-activedescendant).
  useEffect(() => {
    if (open) itemRefs.current[activeIndex]?.focus();
  }, [open, activeIndex]);

  // Outside click closes. Listener lives in an effect, only while open — SSR-safe.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (e.target instanceof Node && !rootRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function onTriggerKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      openMenu(FIRST);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      openMenu(LAST);
    }
  }

  function onMenuKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const pos = ENABLED.indexOf(activeIndex);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex(ENABLED[(pos + 1) % ENABLED.length] ?? FIRST);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex(ENABLED[(pos - 1 + ENABLED.length) % ENABLED.length] ?? LAST);
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveIndex(FIRST);
    } else if (e.key === "End") {
      e.preventDefault();
      setActiveIndex(LAST);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation(); // don't also close a surrounding dialog
      closeMenu(true);
    } else if (e.key === "Tab") {
      setOpen(false); // let focus move on naturally
    } else if (e.key.length === 1 && e.key !== " " && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // Type-ahead: jump to the next enabled item starting with the typed character.
      const char = e.key.toLowerCase();
      const order = [...ENABLED.slice(pos + 1), ...ENABLED.slice(0, pos + 1)];
      const match = order.find((i) => ACTIONS[i]?.label.toLowerCase().startsWith(char));
      if (match !== undefined) setActiveIndex(match);
    }
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <div>
          <p className={styles.title}>quarterly-report.pdf</p>
          <p className={styles.meta}>Edited by user@example.com</p>
        </div>
        <div ref={rootRef} className="relative">
          <button
            ref={triggerRef}
            type="button"
            id={`${baseId}-trigger`}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-controls={open ? `${baseId}-menu` : undefined}
            onClick={() => (open ? closeMenu(false) : openMenu(FIRST))}
            onKeyDown={onTriggerKeyDown}
            className={`${styles.trigger} ${open ? styles.triggerOpen : ""}`}
          >
            Actions
            <span aria-hidden="true">▾</span>
          </button>
          {open && (
            <div
              role="menu"
              id={`${baseId}-menu`}
              aria-labelledby={`${baseId}-trigger`}
              onKeyDown={onMenuKeyDown}
              className={styles.menu}
            >
              {ACTIONS.map((action, i) => (
                <div key={action.id} role="none">
                  {action.separatorBefore && <div role="separator" className={styles.separator} />}
                  <button
                    ref={(el) => {
                      itemRefs.current[i] = el;
                    }}
                    type="button"
                    role="menuitem"
                    tabIndex={-1}
                    disabled={action.disabled}
                    onClick={() => select(action)}
                    onMouseEnter={() => {
                      if (!action.disabled) setActiveIndex(i);
                    }}
                    className={`${styles.item} ${
                      action.disabled
                        ? styles.itemDisabled
                        : action.destructive
                          ? styles.itemDestructive
                          : styles.itemDefault
                    }`}
                  >
                    {action.label}
                    {action.hint && <span className={styles.hint}>{action.hint}</span>}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <p role="status" className={styles.status}>
        {message}
      </p>
    </div>
  );
}
