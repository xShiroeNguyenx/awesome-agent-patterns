import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

const ui = {
  wrap: "max-w-xs rounded-xl bg-slate-950 p-6",
  label: "block text-sm font-medium text-cyan-200 drop-shadow-[0_0_6px_rgba(34,211,238,0.8)]",
  muted: "text-sm text-slate-400",
  keys: "text-xs text-slate-400",
  input:
    "block w-full rounded-md border bg-slate-900 px-3 py-2 text-sm tabular-nums text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2",
  inputOk: "border-cyan-500/40 focus:ring-cyan-400",
  inputBad: "border-fuchsia-400 shadow-[0_0_12px_rgba(232,121,249,0.5)] focus:ring-fuchsia-400",
  errorText: "mt-1 text-sm text-fuchsia-300",
  trigger:
    "flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-md border border-cyan-400 bg-cyan-400/10 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.5)] transition hover:bg-cyan-400/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
  popover:
    "absolute left-0 top-full z-10 mt-2 w-72 rounded-lg border border-cyan-500/50 bg-slate-900 p-3 text-slate-100 shadow-[0_0_18px_rgba(34,211,238,0.35)]",
  navBtn:
    "flex h-8 w-8 items-center justify-center rounded-md border border-fuchsia-400 text-fuchsia-300 hover:bg-fuchsia-400/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 aria-disabled:cursor-not-allowed aria-disabled:opacity-30",
  monthLabel: "text-sm font-semibold text-cyan-200 drop-shadow-[0_0_6px_rgba(34,211,238,0.8)]",
  weekday: "pb-1 text-center text-xs font-medium text-slate-400",
  day:
    "flex h-9 w-9 items-center justify-center text-sm tabular-nums focus:outline-none focus-visible:ring-2 rounded-md border focus-visible:ring-cyan-400",
  dayIdle: "border-transparent text-slate-200 hover:border-cyan-500/50 hover:text-cyan-200",
  dayOn: "border-cyan-400 bg-cyan-400/15 font-semibold text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.6)]",
  dayOff: "cursor-not-allowed border-transparent text-slate-600 line-through",
  dayToday: "underline decoration-fuchsia-400 decoration-2 underline-offset-4",
  result: "text-sm text-slate-200",
};

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WEEK = [1, 2, 3, 4, 5, 6, 0]; // weeks start on Monday

// Fixed sample range so the server and client render the same thing.
const MIN_DATE = new Date(2026, 2, 5);
const MAX_DATE = new Date(2026, 3, 20);

// Pure date helpers — local calendar dates as "YYYY-MM-DD", which also sort as strings.
const pad = (n: number) => String(n).padStart(2, "0");
const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const MIN = toISO(MIN_DATE);
const MAX = toISO(MAX_DATE);

function parseISO(text: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  const date = new Date(y, mo, d);
  // Reject overflow such as 2026-02-31, which Date would silently roll into March.
  return date.getFullYear() === y && date.getMonth() === mo && date.getDate() === d ? date : null;
}

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

function addMonths(d: Date, n: number): Date {
  const lastDay = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate();
  return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), lastDay));
}

const outOfRange = (iso: string) => iso < MIN || iso > MAX;
const clamp = (d: Date) => (toISO(d) < MIN ? MIN_DATE : toISO(d) > MAX ? MAX_DATE : d);
const longLabel = (d: Date) =>
  `${DAY_NAMES[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
const shortLabel = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;

function monthWeeks(year: number, month: number): Array<Array<Date | null>> {
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  const cells: Array<Date | null> = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= count; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: Array<Array<Date | null>> = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export default function DatePickerNeon() {
  const uid = useId();
  const [text, setText] = useState("");
  const [value, setValue] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState<Date>(MIN_DATE); // the day holding the grid's single tab stop
  const [today, setToday] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const gridRef = useRef<HTMLTableElement>(null);
  const moveFocus = useRef(false);

  // "Today" depends on the viewer's clock, so read it after mount — never during render.
  useEffect(() => {
    setToday(toISO(new Date()));
  }, []);

  // Roving focus: after opening or a keyboard move, focus the cursor day.
  useEffect(() => {
    if (!open || !moveFocus.current) return;
    moveFocus.current = false;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-iso="${toISO(cursor)}"]`)?.focus();
  }, [open, cursor]);

  // Close on outside press. Listener lives in an effect and is removed on close/unmount.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (e.target instanceof Node && !rootRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // Typed entry is validated on blur / Enter, not on every keystroke.
  function commit(raw: string) {
    const trimmed = raw.trim();
    if (!trimmed) {
      setValue(null);
      setError(null);
      return;
    }
    const date = parseISO(trimmed);
    if (!date) {
      setValue(null);
      setError("Enter a real date as YYYY-MM-DD, for example 2026-03-16.");
    } else if (outOfRange(toISO(date))) {
      setValue(null);
      setError(`Choose a date from ${shortLabel(MIN_DATE)} to ${shortLabel(MAX_DATE)}.`);
    } else {
      setValue(toISO(date));
      setText(toISO(date));
      setError(null);
    }
  }

  function openCalendar() {
    const start = (value && parseISO(value)) || (today && parseISO(today)) || MIN_DATE;
    setCursor(clamp(start));
    moveFocus.current = true;
    setOpen(true);
  }

  function closeCalendar() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  function pick(date: Date) {
    setValue(toISO(date));
    setText(toISO(date));
    setError(null);
    closeCalendar();
  }

  function onGridKeyDown(e: KeyboardEvent<HTMLTableElement>) {
    const weekday = (cursor.getDay() + 6) % 7;
    let next: Date | null = null;
    if (e.key === "ArrowLeft") next = addDays(cursor, -1);
    else if (e.key === "ArrowRight") next = addDays(cursor, 1);
    else if (e.key === "ArrowUp") next = addDays(cursor, -7);
    else if (e.key === "ArrowDown") next = addDays(cursor, 7);
    else if (e.key === "Home") next = addDays(cursor, -weekday);
    else if (e.key === "End") next = addDays(cursor, 6 - weekday);
    else if (e.key === "PageUp") next = addMonths(cursor, e.shiftKey ? -12 : -1);
    else if (e.key === "PageDown") next = addMonths(cursor, e.shiftKey ? 12 : 1);
    if (!next) return;
    e.preventDefault();
    // Clamping keeps focus on selectable days, so disabled days are never a dead end.
    moveFocus.current = true;
    setCursor(clamp(next));
  }

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const prevOff = toISO(new Date(year, month, 0)) < MIN;
  const nextOff = toISO(new Date(year, month + 1, 1)) > MAX;
  const cursorISO = toISO(cursor);
  const selectedDate = value ? parseISO(value) : null;

  function stepMonth(delta: number) {
    if (delta < 0 ? prevOff : nextOff) return;
    moveFocus.current = false; // keep focus on the arrow button so it can be pressed repeatedly
    setCursor(clamp(addMonths(cursor, delta)));
  }

  return (
    <div className={ui.wrap}>
      <label htmlFor={`${uid}-input`} className={ui.label}>
        Delivery date
      </label>
      <div
        ref={rootRef}
        className="relative mt-1"
        onBlur={(e) => {
          // Tabbing out of the widget closes the popover; a null relatedTarget is handled by the outside-press listener.
          if (open && e.relatedTarget instanceof Node && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
        }}
      >
        <div className="flex gap-2">
          <input
            id={`${uid}-input`}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="YYYY-MM-DD"
            value={text}
            aria-invalid={error ? true : undefined}
            aria-describedby={`${error ? `${uid}-error ` : ""}${uid}-hint`}
            onChange={(e) => setText(e.target.value)}
            onBlur={() => commit(text)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commit(text);
              } else if (e.key === "Escape" && open) {
                e.preventDefault();
                setOpen(false);
              } else if (e.key === "ArrowDown" && !open) {
                e.preventDefault();
                openCalendar();
              }
            }}
            className={`${ui.input} ${error ? ui.inputBad : ui.inputOk}`}
          />
          <button
            ref={triggerRef}
            type="button"
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-label={selectedDate ? `Change date, selected ${longLabel(selectedDate)}` : "Choose date"}
            onClick={() => (open ? setOpen(false) : openCalendar())}
            className={ui.trigger}
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="4.5" width="14" height="12.5" rx="2" />
              <path d="M3 8.5h14M7 2.5v4M13 2.5v4" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {open && (
          <div
            role="dialog"
            aria-label="Choose delivery date"
            className={ui.popover}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                closeCalendar();
              }
            }}
          >
            <div className="flex items-center justify-between">
              <button
                type="button"
                aria-label="Previous month"
                aria-disabled={prevOff}
                onClick={() => stepMonth(-1)}
                className={ui.navBtn}
              >
                <span aria-hidden="true">‹</span>
              </button>
              <h2 id={`${uid}-month`} aria-live="polite" className={ui.monthLabel}>
                {MONTHS[month]} {year}
              </h2>
              <button
                type="button"
                aria-label="Next month"
                aria-disabled={nextOff}
                onClick={() => stepMonth(1)}
                className={ui.navBtn}
              >
                <span aria-hidden="true">›</span>
              </button>
            </div>

            <table
              ref={gridRef}
              role="grid"
              aria-labelledby={`${uid}-month`}
              onKeyDown={onGridKeyDown}
              className="mt-2 w-full border-collapse"
            >
              <thead>
                <tr>
                  {WEEK.map((d) => (
                    <th key={d} scope="col" abbr={DAY_NAMES[d]} className={ui.weekday}>
                      {DAY_NAMES[d].slice(0, 2)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {monthWeeks(year, month).map((week, w) => (
                  <tr key={w}>
                    {week.map((date, i) => {
                      if (!date) return <td key={i} />;
                      const iso = toISO(date);
                      const off = outOfRange(iso);
                      const on = iso === value;
                      return (
                        <td key={i} aria-selected={on} className="p-0.5">
                          <button
                            type="button"
                            data-iso={iso}
                            tabIndex={iso === cursorISO ? 0 : -1}
                            disabled={off}
                            aria-label={off ? `${longLabel(date)}, unavailable` : longLabel(date)}
                            aria-current={iso === today ? "date" : undefined}
                            onClick={() => pick(date)}
                            className={`${ui.day} ${off ? ui.dayOff : on ? ui.dayOn : ui.dayIdle} ${
                              iso === today ? ui.dayToday : ""
                            }`}
                          >
                            {date.getDate()}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className={`mt-2 ${ui.keys}`}>
              Arrows move by day and week, PgUp/PgDn by month, Esc closes.
            </p>
          </div>
        )}
      </div>

      <p id={`${uid}-hint`} className={`mt-1 ${ui.muted}`}>
        Format YYYY-MM-DD. Available {shortLabel(MIN_DATE)} to {shortLabel(MAX_DATE)}.
      </p>
      {error && (
        <p id={`${uid}-error`} role="alert" className={ui.errorText}>
          <span aria-hidden="true">! </span>
          {error}
        </p>
      )}
      <p role="status" className={`mt-3 ${ui.result}`}>
        {selectedDate ? `Selected: ${longLabel(selectedDate)}` : "No date selected."}
      </p>
    </div>
  );
}
