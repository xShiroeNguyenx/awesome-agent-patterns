import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";

type Command = { id: string; label: string; group: string; shortcut?: string };
type Section = { title: string; items: Command[] };

const COMMANDS: Command[] = [
  { id: "new-project", label: "Create new project", group: "Actions", shortcut: "N" },
  { id: "invite", label: "Invite teammate", group: "Actions" },
  { id: "export", label: "Export report as CSV", group: "Actions" },
  { id: "go-dashboard", label: "Go to Dashboard", group: "Navigation", shortcut: "G D" },
  { id: "go-projects", label: "Go to Projects", group: "Navigation", shortcut: "G P" },
  { id: "go-settings", label: "Go to Settings", group: "Navigation", shortcut: "G S" },
  { id: "theme", label: "Toggle dark theme", group: "Preferences" },
  { id: "shortcuts", label: "Show keyboard shortcuts", group: "Preferences" },
];

const INITIAL_RECENT = ["go-settings", "new-project"];
const MAX_RECENT = 3;

const S = {
  wrap:
    "space-y-3 bg-yellow-50 p-5",
  trigger:
    "inline-flex items-center gap-3 bg-yellow-300 border-2 border-black px-3 py-1.5 text-sm font-bold text-black rounded-none shadow-[4px_4px_0_0_#000] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#000] active:translate-x-0 active:translate-y-0 active:shadow-[2px_2px_0_0_#000] focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  kbd:
    "border-2 border-black bg-white px-1.5 py-0.5 font-mono text-xs font-bold text-black",
  note:
    "text-sm font-bold text-black",
  overlay:
    "fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-[15vh]",
  dialog:
    "w-full max-w-lg overflow-hidden rounded-none border-2 border-black bg-white shadow-[6px_6px_0_0_#000]",
  input:
    "w-full rounded-none border-b-2 border-black bg-white px-4 py-3 text-sm font-bold text-black placeholder:text-neutral-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-black",
  list:
    "max-h-72 overflow-y-auto p-2",
  groupLabel:
    "px-2 pb-1 pt-2 text-xs font-extrabold uppercase tracking-tight text-black",
  option:
    "flex cursor-pointer items-center justify-between gap-3 border-2 px-2 py-2 text-sm font-bold text-black",
  optionActive:
    "border-black bg-pink-400",
  optionIdle:
    "border-transparent",
  empty:
    "px-4 py-8 text-center text-sm font-bold text-black",
  footer:
    "border-t-2 border-black bg-lime-300 px-4 py-2 text-xs font-bold text-black",
};

function groupCommands(commands: Command[]): Section[] {
  const sections: Section[] = [];
  for (const command of commands) {
    const section = sections.find((s) => s.title === command.group);
    if (section) section.items.push(command);
    else sections.push({ title: command.group, items: [command] });
  }
  return sections;
}

// Pure: empty query → recent items first, then everything else; otherwise filter by label.
function buildSections(query: string, recentIds: string[]): Section[] {
  const q = query.trim().toLowerCase();
  if (q) return groupCommands(COMMANDS.filter((c) => c.label.toLowerCase().includes(q)));
  const recent = recentIds
    .map((id) => COMMANDS.find((c) => c.id === id))
    .filter((c): c is Command => c !== undefined);
  const rest = COMMANDS.filter((c) => !recentIds.includes(c.id));
  return [{ title: "Recent", items: recent }, ...groupCommands(rest)].filter((s) => s.items.length > 0);
}

const optionId = (id: string) => `cmdk-option-${id}`;

export default function CommandPaletteBrutalism() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentIds, setRecentIds] = useState<string[]>(INITIAL_RECENT);
  const [lastRun, setLastRun] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const sections = buildSections(query, recentIds);
  const flat = sections.flatMap((s) => s.items);
  const active = flat.length > 0 ? flat[Math.min(activeIndex, flat.length - 1)] : undefined;
  const activeDomId = active ? optionId(active.id) : undefined;

  function openPalette() {
    setQuery("");
    setActiveIndex(0);
    setOpen(true);
  }

  function closePalette() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  function run(command: Command) {
    setLastRun(command.label);
    setRecentIds((prev) => [command.id, ...prev.filter((id) => id !== command.id)].slice(0, MAX_RECENT));
    closePalette();
  }

  // Global Ctrl/Cmd+K toggle and Esc-to-close. Registered in an effect only — SSR-safe.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) closePalette();
        else openPalette();
      } else if (e.key === "Escape" && open) {
        closePalette();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // Focus stays in the input for the palette's whole life; options are never focused.
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  // Keep the active option visible while arrowing through a scrolled list.
  useEffect(() => {
    if (open && activeDomId) document.getElementById(activeDomId)?.scrollIntoView({ block: "nearest" });
  }, [open, activeDomId]);

  function onInputKeyDown(e: ReactKeyboardEvent<HTMLInputElement>) {
    const count = flat.length;
    if (e.key === "Tab") {
      e.preventDefault(); // the input is the only tab stop, so this is the focus trap
    } else if (e.key === "ArrowDown" && count > 0) {
      e.preventDefault();
      setActiveIndex((i) => (Math.min(i, count - 1) + 1) % count);
    } else if (e.key === "ArrowUp" && count > 0) {
      e.preventDefault();
      setActiveIndex((i) => (Math.min(i, count - 1) - 1 + count) % count);
    } else if (e.key === "Home" && count > 0) {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === "End" && count > 0) {
      e.preventDefault();
      setActiveIndex(count - 1);
    } else if (e.key === "Enter" && active) {
      e.preventDefault();
      run(active);
    }
  }

  return (
    <div className={S.wrap}>
      <button ref={triggerRef} type="button" onClick={openPalette} aria-haspopup="dialog" className={S.trigger}>
        <span>Search commands…</span>
        <kbd className={S.kbd}>Ctrl/⌘ K</kbd>
      </button>
      <p className={S.note}>{lastRun ? `Ran: ${lastRun}` : "Press Ctrl+K or ⌘K anywhere on the page."}</p>

      {open && (
        <div className={S.overlay} onClick={closePalette}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            onClick={(e) => e.stopPropagation()}
            className={S.dialog}
          >
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-label="Search commands"
              aria-expanded={flat.length > 0}
              aria-controls="cmdk-listbox"
              aria-autocomplete="list"
              aria-activedescendant={activeDomId}
              autoComplete="off"
              spellCheck={false}
              placeholder="Type a command or search…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={onInputKeyDown}
              className={S.input}
            />

            {/* preventDefault on mousedown keeps focus in the input when a result is clicked */}
            <div
              id="cmdk-listbox"
              role="listbox"
              aria-label="Commands"
              onMouseDown={(e) => e.preventDefault()}
              className={flat.length > 0 ? S.list : "hidden"}
            >
              {sections.map((section) => {
                const labelId = `cmdk-group-${section.title.toLowerCase()}`;
                return (
                  <div key={section.title} role="group" aria-labelledby={labelId}>
                    <div id={labelId} className={S.groupLabel}>
                      {section.title}
                    </div>
                    {section.items.map((command) => {
                      const isActive = command.id === active?.id;
                      return (
                        <div
                          key={command.id}
                          id={optionId(command.id)}
                          role="option"
                          aria-selected={isActive}
                          onMouseMove={() => setActiveIndex(flat.indexOf(command))}
                          onClick={() => run(command)}
                          className={`${S.option} ${isActive ? S.optionActive : S.optionIdle}`}
                        >
                          <span>{command.label}</span>
                          {command.shortcut && <kbd className={S.kbd}>{command.shortcut}</kbd>}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {flat.length === 0 && (
              <p className={S.empty}>No commands match &ldquo;{query.trim()}&rdquo;. Try a shorter search.</p>
            )}
            <p role="status" aria-live="polite" className="sr-only">
              {flat.length === 0 ? "No results" : `${flat.length} results`}
            </p>
            <div className={S.footer}>↑↓ navigate · Enter run · Esc close</div>
          </div>
        </div>
      )}
    </div>
  );
}
