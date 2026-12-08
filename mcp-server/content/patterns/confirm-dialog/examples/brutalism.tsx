import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";

interface Action {
  id: string;
  trigger: string; // label on the button that opens the dialog
  summary: string; // one line shown next to the trigger
  title: string; // question naming the object
  consequences: string[]; // what is lost, stated plainly
  confirmLabel: string; // the verb, repeated on the danger button
  busyLabel: string;
  doneMessage: string;
  typeToConfirm?: string; // high-risk only: text the user must type
}

const ACTIONS: Action[] = [
  {
    id: "remove-member",
    trigger: "Remove member",
    summary: "Sam Rivera · user@example.com",
    title: "Remove Sam Rivera from the workspace?",
    consequences: ["Sam loses access to all 4 projects immediately.", "You can invite Sam again later."],
    confirmLabel: "Remove member",
    busyLabel: "Removing…",
    doneMessage: "Sam Rivera was removed from the workspace.",
  },
  {
    id: "delete-workspace",
    trigger: "Delete workspace",
    summary: "demo-workspace · 4 projects, 12 members",
    title: "Delete demo-workspace?",
    consequences: [
      "All 4 projects and their files are permanently deleted.",
      "12 members lose access immediately.",
      "This cannot be undone.",
    ],
    confirmLabel: "Delete workspace",
    busyLabel: "Deleting…",
    doneMessage: "demo-workspace was deleted.",
    typeToConfirm: "demo-workspace",
  },
];

// Neo-brutalism re-skin: same logic as the standard variant. Every class string lives here; the markup below is identical across variants.
const s = {
  wrap: "space-y-3 bg-yellow-50 p-5",
  row: "flex flex-wrap items-center justify-between gap-3 p-4 rounded-none border-2 border-black bg-white shadow-[6px_6px_0_0_#000]",
  rowText: "text-sm font-bold text-black",
  trigger: "inline-flex items-center gap-2 rounded-none border-2 border-black px-3 py-1.5 text-sm font-bold text-black shadow-[4px_4px_0_0_#000] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#000] active:translate-x-0 active:translate-y-0 active:shadow-[2px_2px_0_0_#000] disabled:pointer-events-none disabled:opacity-50 bg-pink-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  status: "min-h-[1.25rem] text-sm font-medium text-black",
  overlay: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40",
  dialog: "w-full max-w-md p-6 outline-none rounded-none border-2 border-black bg-white shadow-[6px_6px_0_0_#000]",
  title: "text-lg font-extrabold uppercase tracking-tight text-black",
  consequences: "mt-2 list-disc space-y-1 pl-5 text-sm font-medium text-black",
  label: "mb-1 block text-sm font-bold text-black",
  code: "font-mono font-semibold bg-yellow-300 px-1 text-black",
  input: "w-full rounded-none border-2 border-black bg-white px-3 py-2 text-sm font-medium text-black placeholder:text-black/50 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2",
  cancelBtn: "inline-flex items-center gap-2 rounded-none border-2 border-black px-3 py-1.5 text-sm font-bold text-black shadow-[4px_4px_0_0_#000] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#000] active:translate-x-0 active:translate-y-0 active:shadow-[2px_2px_0_0_#000] disabled:pointer-events-none disabled:opacity-50 bg-cyan-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  dangerBtn: "inline-flex items-center gap-2 rounded-none border-2 border-black px-3 py-1.5 text-sm font-bold text-black shadow-[4px_4px_0_0_#000] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#000] active:translate-x-0 active:translate-y-0 active:shadow-[2px_2px_0_0_#000] disabled:pointer-events-none disabled:opacity-50 bg-pink-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  spinner: "h-4 w-4 animate-spin border-2 border-current border-t-transparent motion-reduce:animate-none rounded-none",
} as const;

export default function ConfirmDialogBrutalism() {
  const [action, setAction] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current !== null) clearTimeout(timer.current);
    };
  }, []);

  function close() {
    setAction(null);
    setBusy(false);
    triggerRef.current?.focus(); // restore focus to whatever opened the dialog
  }

  function cancel() {
    if (busy) return; // the action is already running; it can no longer be cancelled
    close();
  }

  // Simulated destructive request, started from the confirm handler.
  function confirm() {
    if (!action || busy) return;
    const current = action;
    setBusy(true);
    timer.current = setTimeout(() => {
      setMessage(current.doneMessage);
      close();
    }, 1200);
  }

  return (
    <div className={s.wrap}>
      <ul className="space-y-3">
        {ACTIONS.map((a) => (
          <li key={a.id} className={s.row}>
            <p className={s.rowText}>{a.summary}</p>
            <button
              type="button"
              onClick={(e) => {
                triggerRef.current = e.currentTarget;
                setMessage("");
                setAction(a);
              }}
              className={s.trigger}
            >
              {a.trigger}
            </button>
          </li>
        ))}
      </ul>
      <p role="status" className={s.status}>
        {message}
      </p>
      {action && <ConfirmDialog action={action} busy={busy} onCancel={cancel} onConfirm={confirm} />}
    </div>
  );
}

function ConfirmDialog({
  action,
  busy,
  onCancel,
  onConfirm,
}: {
  action: Action;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const [typed, setTyped] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelHandler = useRef(onCancel);
  useEffect(() => {
    cancelHandler.current = onCancel; // keep Esc pointed at the latest handler without re-binding
  });

  const required = action.typeToConfirm;
  const armed = required === undefined || typed.trim() === required;

  // On open: focus the safest control (never the danger button), lock page scroll, wire Esc.
  // Everything touching `document` lives in this effect, so the component stays SSR-safe.
  useEffect(() => {
    (inputRef.current ?? cancelRef.current)?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") cancelHandler.current();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  // While busy every control is disabled, so park focus on the dialog itself to keep it inside.
  useEffect(() => {
    if (busy) dialogRef.current?.focus();
  }, [busy]);

  // Focus trap: Tab and Shift+Tab cycle through the dialog's enabled controls.
  function onKeyDown(e: ReactKeyboardEvent<HTMLDivElement>) {
    if (e.key !== "Tab") return;
    const nodes = dialogRef.current?.querySelectorAll<HTMLElement>(
      "button:not([disabled]), input:not([disabled])",
    );
    if (!nodes || nodes.length === 0) {
      e.preventDefault();
      return;
    }
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === dialogRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (armed && !busy) onConfirm();
  }

  return (
    <div className={s.overlay} onClick={onCancel}>
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-description"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
        className={s.dialog}
      >
        <h2 id="confirm-dialog-title" className={s.title}>
          {action.title}
        </h2>
        <ul id="confirm-dialog-description" className={s.consequences}>
          {action.consequences.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <form onSubmit={onSubmit} noValidate>
          {required !== undefined && (
            <div className="mt-4">
              <label htmlFor="confirm-dialog-input" className={s.label}>
                Type <span className={s.code}>{required}</span> to confirm
              </label>
              <input
                ref={inputRef}
                id="confirm-dialog-input"
                type="text"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                disabled={busy}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                className={s.input}
              />
            </div>
          )}
          <div className="mt-6 flex justify-end gap-3">
            <button ref={cancelRef} type="button" onClick={onCancel} disabled={busy} className={s.cancelBtn}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={!armed || busy}
              aria-busy={busy}
              className={s.dangerBtn}
            >
              {busy && <span aria-hidden="true" className={s.spinner} />}
              {busy ? action.busyLabel : action.confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
