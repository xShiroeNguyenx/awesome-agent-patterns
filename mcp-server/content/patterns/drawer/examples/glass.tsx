import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";

type Side = "left" | "right";

const NAV_LINKS = ["Dashboard", "Projects", "Team", "Reports", "Settings"];
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex="0"]';

const S = {
  wrap:
    "space-y-3 rounded-2xl bg-gradient-to-br from-sky-400 via-indigo-500 to-fuchsia-500 p-6",
  trigger:
    "rounded-xl border border-white/50 bg-white/25 px-3 py-1.5 text-sm font-medium text-white backdrop-blur transition hover:bg-white/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-white",
  note:
    "text-sm text-white/80",
  overlay:
    "fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-sm",
  panel:
    "border border-white/40 bg-white/15 text-white shadow-xl outline-none backdrop-blur-md focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/60",
  header:
    "flex items-center justify-between border-b border-white/30 px-4 py-3",
  title:
    "text-base font-semibold text-white",
  close:
    "rounded-xl px-2 py-1 text-white/80 transition hover:bg-white/25 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white",
  navLink:
    "block rounded-xl px-3 py-2 text-sm text-white/80 transition hover:bg-white/20 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white",
  navLinkCurrent:
    "block rounded-xl bg-white/40 px-3 py-2 text-sm font-medium text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white",
  label:
    "block text-sm font-medium text-white",
  input:
    "mt-1 w-full rounded-xl border border-white/40 bg-white/20 px-3 py-2 text-sm text-white placeholder:text-white/60 backdrop-blur focus:outline-none focus:ring-2 focus:ring-white/60",
  footer:
    "flex justify-end gap-2 border-t border-white/30 px-4 py-3",
  primary:
    "rounded-xl border border-white/50 bg-white/40 px-3 py-1.5 text-sm font-medium text-white backdrop-blur transition hover:bg-white/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-white",
  secondary:
    "rounded-xl border border-white/50 bg-white/10 px-3 py-1.5 text-sm font-medium text-white backdrop-blur transition hover:bg-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-white",
};

export default function DrawerGlass() {
  const [side, setSide] = useState<Side | null>(null);
  const [saved, setSaved] = useState(false);
  const openerRef = useRef<HTMLButtonElement | null>(null);

  function open(next: Side, opener: HTMLButtonElement) {
    openerRef.current = opener; // remember which trigger to give focus back to
    setSaved(false);
    setSide(next);
  }

  function close() {
    setSide(null);
    openerRef.current?.focus();
  }

  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaved(true);
    close();
  }

  return (
    <div className={S.wrap}>
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-haspopup="dialog" onClick={(e) => open("left", e.currentTarget)} className={S.trigger}>
          Open menu
        </button>
        <button type="button" aria-haspopup="dialog" onClick={(e) => open("right", e.currentTarget)} className={S.trigger}>
          Edit profile
        </button>
      </div>
      {saved && (
        <p role="status" className={S.note}>
          Profile saved.
        </p>
      )}

      {side === "left" && (
        <DrawerPanel side="left" title="Menu" onClose={close}>
          <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto p-3">
            {NAV_LINKS.map((link, i) => (
              <a
                key={link}
                href={`#${link.toLowerCase()}`}
                aria-current={i === 0 ? "page" : undefined}
                onClick={(e) => {
                  e.preventDefault(); // demo only: a real app navigates, then closes the drawer
                  close();
                }}
                className={i === 0 ? S.navLinkCurrent : S.navLink}
              >
                {link}
              </a>
            ))}
          </nav>
        </DrawerPanel>
      )}

      {side === "right" && (
        <DrawerPanel side="right" title="Edit profile" onClose={close}>
          <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              <div>
                <label htmlFor="drawer-name" className={S.label}>
                  Full name
                </label>
                <input id="drawer-name" name="name" defaultValue="Alex Example" autoComplete="name" className={S.input} />
              </div>
              <div>
                <label htmlFor="drawer-email" className={S.label}>
                  Email
                </label>
                <input
                  id="drawer-email"
                  name="email"
                  type="email"
                  defaultValue="user@example.com"
                  autoComplete="email"
                  className={S.input}
                />
              </div>
            </div>
            <div className={S.footer}>
              <button type="button" onClick={close} className={S.secondary}>
                Cancel
              </button>
              <button type="submit" className={S.primary}>
                Save
              </button>
            </div>
          </form>
        </DrawerPanel>
      )}
    </div>
  );
}

function DrawerPanel({
  side,
  title,
  onClose,
  children,
}: {
  side: Side;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // On open: move focus in, start the slide, lock page scroll, wire Esc + the Tab trap.
  // Everything touching `document` lives in this effect, so the component stays SSR-safe.
  useEffect(() => {
    const panel = panelRef.current;
    panel?.focus();
    const frame = requestAnimationFrame(() => setShown(true));
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || !panel) return;
      const focusable = panel.querySelectorAll<HTMLElement>(FOCUSABLE);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) {
        e.preventDefault();
        return;
      }
      const current = document.activeElement;
      if (e.shiftKey && (current === first || current === panel)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && current === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const edge = side === "left" ? "left-0" : "right-0";
  const offscreen = side === "left" ? "-translate-x-full" : "translate-x-full";

  return (
    <>
      <div className={S.overlay} onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        tabIndex={-1}
        className={`fixed inset-y-0 ${edge} z-50 flex w-80 max-w-[85vw] flex-col transition-transform duration-200 ease-out motion-reduce:transition-none ${
          shown ? "translate-x-0" : offscreen
        } ${S.panel}`}
      >
        <div className={S.header}>
          <h2 id="drawer-title" className={S.title}>
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close panel" className={S.close}>
            <span aria-hidden="true">✕</span>
          </button>
        </div>
        {children}
      </div>
    </>
  );
}
