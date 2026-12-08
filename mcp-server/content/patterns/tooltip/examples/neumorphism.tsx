import { useEffect, useRef, useState } from "react";

type Action = { id: string; label: string; glyph: string; tip: string };

const ACTIONS: Action[] = [
  { id: "bold", label: "Bold", glyph: "B", tip: "Make the selection bold (Ctrl+B)" },
  { id: "italic", label: "Italic", glyph: "I", tip: "Italicise the selection (Ctrl+I)" },
  { id: "underline", label: "Underline", glyph: "U", tip: "Underline the selection (Ctrl+U)" },
];

const SHOW_DELAY_MS = 400;

const S = {
  wrap:
    "space-y-4 rounded-3xl bg-slate-200 p-6 pt-14",
  toolbar:
    "inline-flex gap-3 rounded-2xl bg-slate-200 p-3 shadow-[6px_6px_12px_#b0b6c0,-6px_-6px_12px_#ffffff]",
  button:
    "flex h-9 w-9 items-center justify-center rounded-xl bg-slate-200 text-sm font-semibold text-slate-700 shadow-[3px_3px_6px_#b0b6c0,-3px_-3px_6px_#ffffff] transition active:shadow-[inset_3px_3px_6px_#b0b6c0,inset_-3px_-3px_6px_#ffffff] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500",
  tip:
    "block whitespace-nowrap rounded-xl bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-[3px_3px_6px_#b0b6c0,-3px_-3px_6px_#ffffff]",
  note:
    "text-sm text-slate-600",
};

export default function TooltipNeumorphism() {
  return (
    <div className={S.wrap}>
      <div role="toolbar" aria-label="Text formatting" className={S.toolbar}>
        {ACTIONS.map((action) => (
          <TooltipButton key={action.id} action={action} />
        ))}
      </div>
      <p className={S.note}>Hover a button, or Tab to it. Esc hides the tooltip without moving focus.</p>
    </div>
  );
}

function TooltipButton({ action }: { action: Action }) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tipId = `tooltip-${action.id}`;

  function clearTimer() {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }

  // Hover waits a beat so tooltips don't flash while the pointer crosses the toolbar.
  function showAfterDelay() {
    clearTimer();
    timerRef.current = setTimeout(() => setOpen(true), SHOW_DELAY_MS);
  }

  // Keyboard focus is deliberate, so show immediately.
  function showNow() {
    clearTimer();
    setOpen(true);
  }

  function hide() {
    clearTimer();
    setOpen(false);
  }

  function onPointerLeave() {
    // Stay open if the button still has keyboard focus.
    if (document.activeElement !== buttonRef.current) hide();
  }

  useEffect(() => clearTimer, []);

  // Esc dismisses while visible. Listener lives in an effect — SSR-safe.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") hide();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    // The tooltip sits inside the hover target, so moving the pointer onto it keeps it open.
    <span className="relative inline-flex" onMouseEnter={showAfterDelay} onMouseLeave={onPointerLeave}>
      <button
        ref={buttonRef}
        type="button"
        aria-label={action.label}
        aria-describedby={tipId}
        onFocus={showNow}
        onBlur={hide}
        className={S.button}
      >
        <span aria-hidden="true">{action.glyph}</span>
      </button>
      {/* Always in the DOM so aria-describedby resolves; pb-2 bridges the gap to the trigger. */}
      <span
        className={`absolute bottom-full left-1/2 z-10 -translate-x-1/2 pb-2 transition-opacity duration-100 motion-reduce:transition-none ${
          open ? "opacity-100" : "pointer-events-none invisible opacity-0"
        }`}
      >
        <span id={tipId} role="tooltip" className={S.tip}>
          {action.tip}
        </span>
      </span>
    </span>
  );
}
