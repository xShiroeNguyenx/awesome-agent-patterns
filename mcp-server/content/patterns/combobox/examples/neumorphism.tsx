import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

const ui = {
  wrap: "max-w-sm rounded-3xl bg-slate-200 p-6",
  label: "block text-sm font-semibold text-slate-700",
  muted: "text-sm text-slate-600",
  input:
    "block w-full rounded-2xl bg-slate-200 py-2 pl-4 pr-16 text-sm text-slate-700 placeholder:text-slate-500 shadow-[inset_6px_6px_12px_#b0b6c0,inset_-6px_-6px_12px_#ffffff] focus:outline-none focus:ring-2 focus:ring-slate-400",
  iconBtn:
    "flex h-7 w-7 items-center justify-center rounded-full text-slate-600 hover:text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500",
  popover:
    "absolute left-0 right-0 top-full z-10 mt-3 max-h-60 overflow-auto rounded-2xl bg-slate-200 p-2 shadow-[6px_6px_12px_#b0b6c0,-6px_-6px_12px_#ffffff]",
  option: "flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm",
  optionIdle: "text-slate-600",
  optionActive: "font-semibold text-slate-700 shadow-[inset_3px_3px_6px_#b0b6c0,inset_-3px_-3px_6px_#ffffff]",
  optionHint: "text-xs opacity-70",
  message: "flex items-center gap-2 px-3 py-2 text-sm text-slate-600",
  spinner:
    "h-4 w-4 animate-spin rounded-full border-2 motion-reduce:animate-none border-slate-400 border-t-slate-600",
  result: "text-sm text-slate-700",
};

interface Option {
  code: string;
  label: string;
  region: string;
}

const OPTIONS: Option[] = [
  { code: "AU", label: "Australia", region: "Oceania" },
  { code: "BR", label: "Brazil", region: "South America" },
  { code: "CA", label: "Canada", region: "North America" },
  { code: "DK", label: "Denmark", region: "Europe" },
  { code: "EG", label: "Egypt", region: "Africa" },
  { code: "FR", label: "France", region: "Europe" },
  { code: "IN", label: "India", region: "Asia" },
  { code: "JP", label: "Japan", region: "Asia" },
  { code: "KE", label: "Kenya", region: "Africa" },
  { code: "MX", label: "Mexico", region: "North America" },
  { code: "NZ", label: "New Zealand", region: "Oceania" },
  { code: "VN", label: "Vietnam", region: "Asia" },
];

// Pure filter: stands in for the server query in this demo.
function search(term: string): Option[] {
  if (!term) return OPTIONS;
  return OPTIONS.filter((o) => o.label.toLowerCase().includes(term) || o.code.toLowerCase() === term);
}

export default function ComboboxNeumorphism() {
  const uid = useId();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Option | null>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [fetched, setFetched] = useState<{ term: string; items: Option[] }>({ term: "", items: OPTIONS });
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // While the input still shows the committed value, list everything instead of filtering by it.
  const term = selected && query === selected.label ? "" : query.trim().toLowerCase();
  const loading = fetched.term !== term;
  const results = loading ? [] : fetched.items;
  const active = open ? results[activeIndex] : undefined;
  const optionId = (o: Option) => `${uid}-opt-${o.code}`;

  // Simulated async search, debounced. The cleanup drops stale responses when the term changes.
  useEffect(() => {
    if (fetched.term === term) return;
    const id = setTimeout(() => {
      setFetched({ term, items: search(term) });
      setActiveIndex(0);
    }, 350);
    return () => clearTimeout(id);
  }, [term, fetched.term]);

  // Keep the keyboard-highlighted option visible inside the scrolling list.
  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex, results.length]);

  function choose(o: Option) {
    setSelected(o);
    setQuery(o.label);
    setOpen(false);
  }

  function clear() {
    setSelected(null);
    setQuery("");
    setActiveIndex(0);
    inputRef.current?.focus();
  }

  function move(delta: number) {
    if (results.length === 0) return;
    setActiveIndex((i) => (i + delta + results.length) % results.length);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) setOpen(true);
      else move(e.key === "ArrowDown" ? 1 : -1);
    } else if (e.key === "Enter") {
      if (active) {
        e.preventDefault(); // don't submit the surrounding form while picking
        choose(active);
      }
    } else if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        setOpen(false);
      } else if (query) {
        clear();
      }
    }
  }

  // Leaving the field never keeps free text that only looks like a selection.
  function onBlur() {
    setOpen(false);
    if (selected) {
      setQuery(selected.label);
      return;
    }
    const exact = OPTIONS.find((o) => o.label.toLowerCase() === query.trim().toLowerCase());
    if (exact) choose(exact);
    else setQuery("");
  }

  const announcement = !open
    ? ""
    : loading
      ? "Searching…"
      : results.length === 0
        ? `No results for ${query.trim()}`
        : `${results.length} ${results.length === 1 ? "result" : "results"} available`;

  return (
    <div className={ui.wrap}>
      <label id={`${uid}-label`} htmlFor={`${uid}-input`} className={ui.label}>
        Country
      </label>
      <div className="relative mt-1">
        <input
          ref={inputRef}
          id={`${uid}-input`}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${uid}-list`}
          aria-autocomplete="list"
          aria-activedescendant={active ? optionId(active) : undefined}
          aria-describedby={`${uid}-hint`}
          autoComplete="off"
          spellCheck={false}
          placeholder="Search countries…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelected(null);
            setOpen(true);
          }}
          onClick={() => setOpen(true)}
          onKeyDown={onKeyDown}
          onBlur={onBlur}
          className={ui.input}
        />
        <div className="absolute inset-y-0 right-0 flex items-center gap-0.5 pr-1.5">
          {query && (
            <button
              type="button"
              aria-label="Clear selection"
              onMouseDown={(e) => e.preventDefault()}
              onClick={clear}
              className={ui.iconBtn}
            >
              <span aria-hidden="true">✕</span>
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            aria-label="Show countries"
            aria-expanded={open}
            aria-controls={`${uid}-list`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setOpen((v) => !v);
              inputRef.current?.focus();
            }}
            className={ui.iconBtn}
          >
            <span aria-hidden="true">▾</span>
          </button>
        </div>

        {open && (
          // preventDefault on mousedown keeps focus in the input while clicking or scrolling the list.
          <div className={ui.popover} onMouseDown={(e) => e.preventDefault()}>
            {loading && (
              <div className={ui.message}>
                <span aria-hidden="true" className={ui.spinner} />
                Searching…
              </div>
            )}
            {!loading && results.length === 0 && (
              <div className={ui.message}>No countries match &ldquo;{query.trim()}&rdquo;. Check the spelling.</div>
            )}
            <ul
              ref={listRef}
              id={`${uid}-list`}
              role="listbox"
              aria-labelledby={`${uid}-label`}
              aria-busy={loading}
            >
              {results.map((o, i) => {
                const isActive = i === activeIndex;
                return (
                  <li
                    key={o.code}
                    id={optionId(o)}
                    role="option"
                    aria-selected={isActive}
                    data-active={isActive}
                    onMouseEnter={() => setActiveIndex(i)}
                    onClick={() => choose(o)}
                    className={`${ui.option} ${isActive ? ui.optionActive : ui.optionIdle}`}
                  >
                    <span>
                      {o.label}
                      {selected?.code === o.code && <span aria-hidden="true"> ✓</span>}
                    </span>
                    <span className={ui.optionHint}>{o.region}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <p id={`${uid}-hint`} className={`mt-1 ${ui.muted}`}>
        Type to filter. Use ↑ ↓ to move, Enter to select, Esc to close.
      </p>
      {/* Always mounted so screen readers hear result counts as they change. */}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <p className={`mt-3 ${ui.result}`}>
        {selected ? `Selected: ${selected.label} (${selected.code})` : "No country selected."}
      </p>
    </div>
  );
}
