import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";

// Style tokens for this variant. Behaviour below is identical across variants.
const T = {
  wrap: "space-y-6 rounded-xl bg-slate-950 p-6",
  focus: "focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950",
  heading: "text-xs font-semibold uppercase tracking-wide text-cyan-300",
  text: "text-sm text-slate-400",
  pill: "inline-flex items-center gap-1 rounded-md border bg-slate-900 px-2.5 py-0.5 text-xs font-semibold",
  success: "border-emerald-400 text-emerald-300 shadow-[0_0_10px_rgba(52,211,153,0.5)]",
  warning: "border-amber-400 text-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.5)]",
  danger: "border-fuchsia-400 text-fuchsia-300 shadow-[0_0_12px_rgba(232,121,249,0.5)]",
  info: "border-cyan-400 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.5)]",
  neutral: "border-slate-600 text-slate-300",
  navButton: "relative inline-flex items-center rounded-md border border-cyan-400 bg-cyan-400/10 px-3 py-1.5 text-sm font-medium text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.5)] transition hover:bg-cyan-400/20",
  count: "absolute inline-flex h-5 min-w-[1.25rem] items-center justify-center text-[11px] leading-none tabular-nums -right-2 -top-2 rounded-full border border-fuchsia-400 bg-slate-950 px-1.5 font-bold text-fuchsia-300 shadow-[0_0_12px_rgba(232,121,249,0.5)]",
  chip: "inline-flex items-center gap-1 rounded-md border border-cyan-500/50 bg-slate-900 py-0.5 pl-2.5 pr-1 text-sm text-slate-100",
  chipRemove: "inline-flex h-6 w-6 items-center justify-center rounded text-slate-400 transition hover:bg-cyan-400/20 hover:text-cyan-200",
  reset: "rounded-md border border-cyan-400 bg-cyan-400/10 px-3 py-1.5 text-sm font-medium text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.5)] transition hover:bg-cyan-400/20",
};

type Tone = "success" | "warning" | "danger" | "info" | "neutral";

// Each tone has its own icon shape, so the meaning survives greyscale and colour-blindness.
const TONE_ICON: Record<Tone, string> = {
  success: "M2.5 6.5 5 9l4.5-5.5",
  warning: "M6 2.5v4.5M6 9.2v.3",
  danger: "M3 3l6 6M9 3l-6 6",
  info: "M6 5.5v4M6 2.8v.3",
  neutral: "M3 6h6",
};

const STATUSES: Array<{ tone: Tone; label: string }> = [
  { tone: "success", label: "Active" },
  { tone: "warning", label: "Pending review" },
  { tone: "danger", label: "Failed" },
  { tone: "info", label: "In progress" },
  { tone: "neutral", label: "Draft" },
];

const COUNTERS: Array<{ id: string; label: string; count: number; noun: string }> = [
  { id: "inbox", label: "Inbox", count: 7, noun: "unread messages" },
  { id: "alerts", label: "Alerts", count: 128, noun: "new alerts" },
  { id: "tasks", label: "Tasks", count: 0, noun: "open tasks" },
];

const INITIAL_TAGS = ["Design", "Frontend", "Accessibility", "Research"];

/** Cap long counts so the badge never grows wider than its anchor: 128 -> "99+". */
function formatCount(n: number, max = 99): string {
  return n > max ? `${max}+` : String(n);
}

export default function BadgeNeon() {
  const [tags, setTags] = useState<string[]>(INITIAL_TAGS);
  const [announcement, setAnnouncement] = useState("");
  const removeRefs = useRef(new Map<string, HTMLButtonElement>());
  const resetRef = useRef<HTMLButtonElement>(null);
  // Where focus should land after the next render ("" = the reset button).
  const focusNext = useRef<string | null>(null);

  // Removing a chip destroys the focused button, so hand focus to a neighbour.
  useEffect(() => {
    if (focusNext.current === null) return;
    const target = focusNext.current === "" ? resetRef.current : removeRefs.current.get(focusNext.current);
    target?.focus();
    focusNext.current = null;
  }, [tags]);

  function removeTag(tag: string) {
    const index = tags.indexOf(tag);
    const next = tags.filter((t) => t !== tag);
    focusNext.current = next.length === 0 ? "" : next[Math.min(index, next.length - 1)];
    setTags(next);
    setAnnouncement(`Removed ${tag}. ${next.length} ${next.length === 1 ? "tag" : "tags"} left.`);
  }

  function onRemoveKeyDown(e: KeyboardEvent<HTMLButtonElement>, tag: string) {
    if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      removeTag(tag);
    }
  }

  function reset() {
    focusNext.current = INITIAL_TAGS[0];
    setTags(INITIAL_TAGS);
    setAnnouncement("Tags restored.");
  }

  return (
    <div className={T.wrap}>
      <section className="space-y-2">
        <h3 className={T.heading}>Status</h3>
        <div className="flex flex-wrap gap-2">
          {STATUSES.map((s) => (
            <StatusPill key={s.tone} tone={s.tone}>
              {s.label}
            </StatusPill>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h3 className={T.heading}>Count</h3>
        <div className="flex flex-wrap gap-5 pt-2">
          {COUNTERS.map((c) => (
            <button key={c.id} type="button" className={`${T.navButton} ${T.focus}`}>
              {c.label}
              {/* Zero means no badge at all, not a "0" bubble. */}
              {c.count > 0 && (
                <>
                  <span aria-hidden="true" className={T.count}>
                    {formatCount(c.count)}
                  </span>
                  <span className="sr-only">
                    , {c.count} {c.noun}
                  </span>
                </>
              )}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h3 id="badge-tags-heading" className={T.heading}>
          Removable tags
        </h3>
        {tags.length > 0 ? (
          <ul aria-labelledby="badge-tags-heading" className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <li key={tag} className={T.chip}>
                {tag}
                <button
                  type="button"
                  ref={(el) => {
                    if (el) removeRefs.current.set(tag, el);
                    else removeRefs.current.delete(tag);
                  }}
                  aria-label={`Remove ${tag}`}
                  onClick={() => removeTag(tag)}
                  onKeyDown={(e) => onRemoveKeyDown(e, tag)}
                  className={`${T.chipRemove} ${T.focus}`}
                >
                  <svg viewBox="0 0 12 12" aria-hidden="true" className="h-3 w-3 fill-none stroke-current" strokeWidth="1.75" strokeLinecap="round">
                    <path d="M3 3l6 6M9 3l-6 6" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className={T.text}>No tags left.</p>
        )}
        {tags.length < INITIAL_TAGS.length && (
          <button type="button" ref={resetRef} onClick={reset} className={`${T.reset} ${T.focus}`}>
            Restore tags
          </button>
        )}
        <p role="status" className="sr-only">
          {announcement}
        </p>
      </section>
    </div>
  );
}

function StatusPill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={`${T.pill} ${T[tone]}`}>
      <svg
        viewBox="0 0 12 12"
        aria-hidden="true"
        className="h-3 w-3 fill-none stroke-current"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={TONE_ICON[tone]} />
      </svg>
      {children}
    </span>
  );
}
