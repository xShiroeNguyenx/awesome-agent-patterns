import { useEffect, useRef, useState } from "react";

// Style tokens (brutalism: thick black borders, hard offset shadows). The component logic below is identical in every variant.
const S = {
  wrap: "bg-yellow-50 p-5 text-black",
  title: "font-extrabold uppercase tracking-tight text-black",
  focus: "focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  navActive: "rounded-none border-2 border-black bg-lime-300 font-bold text-black shadow-[3px_3px_0_0_#000]",
  nav: "rounded-none border-2 border-black bg-white font-bold text-black hover:bg-yellow-100",
  dot: "rounded-none bg-pink-500 ring-2 ring-black",
  panel: "rounded-none border-2 border-black bg-white shadow-[6px_6px_0_0_#000]",
  dangerPanel: "rounded-none border-2 border-black bg-pink-200 shadow-[6px_6px_0_0_#000]",
  heading: "font-extrabold uppercase tracking-tight text-black",
  dangerText: "font-extrabold uppercase tracking-tight text-black",
  muted: "text-neutral-700",
  label: "font-bold text-black",
  input:
    "rounded-none border-2 border-black bg-white px-3 py-2 text-black placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-black disabled:opacity-60 aria-[invalid=true]:bg-pink-100",
  alert: "rounded-none border-2 border-black bg-pink-300 font-bold text-black",
  divider: "border-black",
  ok: "font-bold text-green-800",
  btnSecondary:
    "rounded-none border-2 border-black px-3 py-1.5 font-bold text-black shadow-[4px_4px_0_0_#000] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#000] active:translate-x-0 active:translate-y-0 active:shadow-[2px_2px_0_0_#000] focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 bg-cyan-300",
  btnPrimary:
    "rounded-none border-2 border-black px-3 py-1.5 font-bold text-black shadow-[4px_4px_0_0_#000] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#000] active:translate-x-0 active:translate-y-0 active:shadow-[2px_2px_0_0_#000] focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 bg-yellow-300",
  spinner: "rounded-none border-2 border-black border-t-transparent",
  text: "font-medium text-black",
  btnDanger:
    "rounded-none border-2 border-black px-3 py-1.5 font-bold text-black shadow-[4px_4px_0_0_#000] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#000] active:translate-x-0 active:translate-y-0 active:shadow-[2px_2px_0_0_#000] focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 bg-pink-400",
  check: "h-4 w-4 accent-black",
  err: "font-bold text-red-700",
  trackOn: "rounded-none border-2 border-black bg-lime-300",
  track: "rounded-none border-2 border-black bg-white",
  knob: "rounded-none bg-black",
  overlay: "bg-black/40",
  dialog: "rounded-none border-2 border-black bg-white shadow-[6px_6px_0_0_#000]",
};

type FormId = "profile" | "notifications" | "security";
type SectionId = FormId | "danger";
type SaveStatus = { section: FormId; kind: "saving" | "saved" | "error" } | null;

const SECTIONS: { id: SectionId; label: string; blurb: string }[] = [
  { id: "profile", label: "Profile", blurb: "How you appear to teammates." },
  { id: "notifications", label: "Notifications", blurb: "Choose what we email you about." },
  { id: "security", label: "Security", blurb: "Protect how you sign in." },
  { id: "danger", label: "Danger zone", blurb: "Irreversible actions for this workspace." },
];

const WORKSPACE = "demo-workspace";
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// Pure dirty check: a section is dirty when any draft value differs from the saved one.
function sameValues<T extends object>(a: T, b: T): boolean {
  return (Object.keys(a) as (keyof T)[]).every((k) => a[k] === b[k]);
}

// One saved copy + one draft copy per section, so each section saves on its own.
function useSection<T extends object>(initial: T) {
  const [saved, setSaved] = useState<T>(initial);
  const [draft, setDraft] = useState<T>(initial);
  return {
    draft,
    dirty: !sameValues(saved, draft),
    patch: (p: Partial<T>) => setDraft((d) => ({ ...d, ...p })),
    reset: () => setDraft(saved),
    commit: () => setSaved(draft),
  };
}

export default function SettingsBrutalism() {
  const profile = useSection({ name: "Alex Doe", email: "user@example.com", bio: "Designs things at example.com." });
  const notifications = useSection({ mentions: true, weeklyDigest: false, productNews: false });
  const security = useSection({ twoFactor: false, loginAlerts: true, timeout: "30" });
  const forms = { profile, notifications, security };

  const [active, setActive] = useState<SectionId>("profile");
  const [pendingNav, setPendingNav] = useState<SectionId | null>(null);
  const [status, setStatus] = useState<SaveStatus>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [failNext, setFailNext] = useState(false);
  const [dangerOpen, setDangerOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const deleteRef = useRef<HTMLButtonElement>(null);
  const restoreRef = useRef<HTMLButtonElement>(null);
  const prevDeleted = useRef(false);

  const dirty: Record<SectionId, boolean> = {
    profile: profile.dirty,
    notifications: notifications.dirty,
    security: security.dirty,
    danger: false,
  };
  const anyDirty = profile.dirty || notifications.dirty || security.dirty;
  const current = SECTIONS.find((s) => s.id === active) ?? SECTIONS[0];
  const formId: FormId | null = active === "danger" ? null : active;
  const sectionStatus = status && status.section === active ? status.kind : null;
  const saving = sectionStatus === "saving";
  const nameError = profile.draft.name.trim() ? "" : "Enter your name.";
  const emailError = EMAIL_RE.test(profile.draft.email) ? "" : "Enter a valid email address.";

  // Simulated request. Fields are disabled while saving, so the draft can't change under the timer.
  useEffect(() => {
    if (!status || status.kind !== "saving") return;
    const section = status.section;
    const id = setTimeout(() => {
      if (failNext) {
        setStatus({ section, kind: "error" });
        return;
      }
      forms[section].commit();
      setStatus({ section, kind: "saved" });
    }, 900);
    return () => clearTimeout(id);
  }, [status]);

  // Warn before the tab is closed or reloaded with unsaved edits. Effect only: SSR-safe.
  useEffect(() => {
    if (!anyDirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [anyDirty]);

  // Simulated delete request.
  useEffect(() => {
    if (!deleting) return;
    const id = setTimeout(() => {
      setDeleting(false);
      setDangerOpen(false);
      setDeleted(true);
    }, 1000);
    return () => clearTimeout(id);
  }, [deleting]);

  // The button that opened the dialog is swapped out afterwards, so place focus on its replacement.
  useEffect(() => {
    if (deleted) restoreRef.current?.focus();
    else if (prevDeleted.current) deleteRef.current?.focus();
    prevDeleted.current = deleted;
  }, [deleted]);

  function requestSection(id: SectionId) {
    if (id === active || saving) return;
    if (dirty[active]) {
      setPendingNav(id); // unsaved-changes warning instead of silently dropping edits
      return;
    }
    setShowErrors(false);
    setActive(id);
  }

  function discardAndGo() {
    if (formId) forms[formId].reset();
    if (pendingNav) setActive(pendingNav);
    setPendingNav(null);
    setShowErrors(false);
    setStatus(null);
  }

  function save(id: FormId) {
    if (id === "profile" && (nameError || emailError)) {
      setShowErrors(true);
      document.getElementById(nameError ? "settings-name" : "settings-email")?.focus();
      return;
    }
    setShowErrors(false);
    setStatus({ section: id, kind: "saving" });
  }

  function discard(id: FormId) {
    forms[id].reset();
    setShowErrors(false);
    setStatus(null);
  }

  function closeDanger() {
    if (!deleting) setDangerOpen(false);
  }

  let statusText = "";
  if (saving) statusText = "Saving…";
  else if (dirty[active]) statusText = "Unsaved changes";
  else if (sectionStatus === "saved") statusText = "All changes saved";

  return (
    <div className={S.wrap}>
      <h1 className={`text-lg ${S.title}`}>Settings</h1>

      <div className="mt-4 grid gap-4 sm:grid-cols-[11rem_1fr]">
        <nav aria-label="Settings sections">
          <ul className="flex gap-2 overflow-x-auto p-1 sm:flex-col">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  aria-current={s.id === active ? "page" : undefined}
                  onClick={() => requestSection(s.id)}
                  className={`flex w-full items-center justify-between gap-2 whitespace-nowrap px-3 py-2 text-left text-sm font-medium transition ${S.focus} ${
                    s.id === active ? S.navActive : S.nav
                  }`}
                >
                  <span>{s.label}</span>
                  {dirty[s.id] && (
                    <>
                      <span aria-hidden="true" className={`h-2 w-2 shrink-0 ${S.dot}`} />
                      <span className="sr-only">(unsaved changes)</span>
                    </>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <section
          aria-labelledby="settings-section-title"
          className={`min-w-0 p-5 ${formId ? S.panel : S.dangerPanel}`}
        >
          <h2 id="settings-section-title" className={`text-base ${formId ? S.heading : S.dangerText}`}>
            {current?.label}
          </h2>
          <p className={`mt-1 text-sm ${S.muted}`}>{current?.blurb}</p>

          {formId ? (
            <form
              noValidate
              className="mt-4"
              onSubmit={(e: React.FormEvent) => {
                e.preventDefault();
                save(formId);
              }}
            >
              <fieldset disabled={saving} className="m-0 min-w-0 space-y-4 border-0 p-0">
                {formId === "profile" && (
                  <>
                    <TextField
                      id="settings-name"
                      label="Display name"
                      value={profile.draft.name}
                      error={showErrors ? nameError : ""}
                      onChange={(name) => profile.patch({ name })}
                    />
                    <TextField
                      id="settings-email"
                      label="Email"
                      type="email"
                      value={profile.draft.email}
                      error={showErrors ? emailError : ""}
                      onChange={(email) => profile.patch({ email })}
                    />
                    <div>
                      <label htmlFor="settings-bio" className={`block text-sm ${S.label}`}>
                        Bio
                      </label>
                      <textarea
                        id="settings-bio"
                        rows={3}
                        value={profile.draft.bio}
                        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => profile.patch({ bio: e.target.value })}
                        className={`mt-1 w-full text-sm ${S.input}`}
                      />
                    </div>
                  </>
                )}

                {formId === "notifications" && (
                  <>
                    <SwitchRow
                      id="settings-mentions"
                      label="Mentions"
                      hint="Email me when someone mentions me."
                      checked={notifications.draft.mentions}
                      onChange={(mentions) => notifications.patch({ mentions })}
                    />
                    <SwitchRow
                      id="settings-digest"
                      label="Weekly digest"
                      hint="A Monday summary of workspace activity."
                      checked={notifications.draft.weeklyDigest}
                      onChange={(weeklyDigest) => notifications.patch({ weeklyDigest })}
                    />
                    <SwitchRow
                      id="settings-news"
                      label="Product news"
                      hint="Occasional updates about new features."
                      checked={notifications.draft.productNews}
                      onChange={(productNews) => notifications.patch({ productNews })}
                    />
                  </>
                )}

                {formId === "security" && (
                  <>
                    <SwitchRow
                      id="settings-2fa"
                      label="Two-factor authentication"
                      hint="Ask for a code from your authenticator app at sign-in."
                      checked={security.draft.twoFactor}
                      onChange={(twoFactor) => security.patch({ twoFactor })}
                    />
                    <SwitchRow
                      id="settings-alerts"
                      label="Sign-in alerts"
                      hint="Email me about sign-ins from a new device."
                      checked={security.draft.loginAlerts}
                      onChange={(loginAlerts) => security.patch({ loginAlerts })}
                    />
                    <div>
                      <label htmlFor="settings-timeout" className={`block text-sm ${S.label}`}>
                        Sign me out after
                      </label>
                      <select
                        id="settings-timeout"
                        value={security.draft.timeout}
                        onChange={(e: React.ChangeEvent<HTMLSelectElement>) => security.patch({ timeout: e.target.value })}
                        className={`mt-1 w-full text-sm [&>option]:text-slate-900 ${S.input}`}
                      >
                        <option value="15">15 minutes of inactivity</option>
                        <option value="30">30 minutes of inactivity</option>
                        <option value="60">1 hour of inactivity</option>
                      </select>
                    </div>
                  </>
                )}
              </fieldset>

              {sectionStatus === "error" && (
                <p role="alert" className={`mt-4 px-3 py-2 text-sm ${S.alert}`}>
                  We couldn&apos;t save your changes. Nothing was lost, so you can try again.
                </p>
              )}

              <div className={`mt-5 flex flex-wrap items-center justify-end gap-3 border-t pt-4 ${S.divider}`}>
                <p role="status" className={`mr-auto text-sm ${sectionStatus === "saved" && !dirty[active] ? S.ok : S.muted}`}>
                  {statusText}
                </p>
                <button
                  type="button"
                  onClick={() => discard(formId)}
                  disabled={!dirty[active] || saving}
                  className={`text-sm ${S.btnSecondary}`}
                >
                  Discard
                </button>
                <button
                  type="submit"
                  disabled={!dirty[active] || saving}
                  aria-busy={saving}
                  className={`inline-flex items-center gap-2 text-sm ${S.btnPrimary}`}
                >
                  {saving && (
                    <span aria-hidden="true" className={`h-4 w-4 animate-spin motion-reduce:animate-none ${S.spinner}`} />
                  )}
                  {saving ? "Saving…" : "Save changes"}
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              {deleted ? (
                <>
                  <p role="status" className={`text-sm ${S.text}`}>
                    {WORKSPACE} is scheduled for deletion.
                  </p>
                  <button
                    ref={restoreRef}
                    type="button"
                    onClick={() => setDeleted(false)}
                    className={`text-sm ${S.btnSecondary}`}
                  >
                    Restore workspace
                  </button>
                </>
              ) : (
                <>
                  <div>
                    <p className={`text-sm font-medium ${S.text}`}>Delete this workspace</p>
                    <p className={`text-sm ${S.muted}`}>
                      Removes every project, member and file. This can&apos;t be undone.
                    </p>
                  </div>
                  <button
                    ref={deleteRef}
                    type="button"
                    onClick={() => {
                      setConfirmText("");
                      setDangerOpen(true);
                    }}
                    className={`text-sm ${S.btnDanger}`}
                  >
                    Delete workspace…
                  </button>
                </>
              )}
            </div>
          )}
        </section>
      </div>

      <label className={`mt-4 flex items-center gap-2 text-xs ${S.muted}`}>
        <input
          type="checkbox"
          checked={failNext}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFailNext(e.target.checked)}
          className={S.check}
        />
        Demo: make the next save fail
      </label>

      {pendingNav && (
        <Dialog
          title="Discard unsaved changes?"
          description={`Your edits to ${current?.label ?? "this section"} haven't been saved yet.`}
          onClose={() => setPendingNav(null)}
        >
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={() => setPendingNav(null)} className={`text-sm ${S.btnSecondary}`}>
              Keep editing
            </button>
            <button type="button" onClick={discardAndGo} className={`text-sm ${S.btnDanger}`}>
              Discard changes
            </button>
          </div>
        </Dialog>
      )}

      {dangerOpen && (
        <Dialog
          title={`Delete ${WORKSPACE}?`}
          description="This permanently removes the workspace and everything in it."
          onClose={closeDanger}
        >
          <form
            className="mt-4"
            onSubmit={(e: React.FormEvent) => {
              e.preventDefault();
              if (confirmText === WORKSPACE) setDeleting(true);
            }}
          >
            <label htmlFor="settings-confirm" className={`block text-sm ${S.label}`}>
              Type <span className="font-mono">{WORKSPACE}</span> to confirm
            </label>
            <input
              id="settings-confirm"
              value={confirmText}
              autoComplete="off"
              disabled={deleting}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setConfirmText(e.target.value)}
              className={`mt-1 w-full text-sm ${S.input}`}
            />
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={closeDanger} disabled={deleting} className={`text-sm ${S.btnSecondary}`}>
                Cancel
              </button>
              <button
                type="submit"
                disabled={confirmText !== WORKSPACE || deleting}
                aria-busy={deleting}
                className={`inline-flex items-center gap-2 text-sm ${S.btnDanger}`}
              >
                {deleting && (
                  <span aria-hidden="true" className={`h-4 w-4 animate-spin motion-reduce:animate-none ${S.spinner}`} />
                )}
                {deleting ? "Deleting…" : "Delete workspace"}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}

function TextField({
  id,
  label,
  value,
  error,
  type = "text",
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  error: string;
  type?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className={`block text-sm ${S.label}`}>
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
        className={`mt-1 w-full text-sm ${S.input}`}
      />
      {error && (
        <p id={`${id}-error`} className={`mt-1 text-sm ${S.err}`}>
          {error}
        </p>
      )}
    </div>
  );
}

// A real switch: a button with role="switch" + aria-checked, so Space/Enter and screen readers just work.
function SwitchRow({
  id,
  label,
  hint,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p id={`${id}-label`} className={`text-sm font-medium ${S.text}`}>
          {label}
        </p>
        <p id={`${id}-hint`} className={`text-sm ${S.muted}`}>
          {hint}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span aria-hidden="true" className={`w-6 text-right text-xs ${S.muted}`}>
          {checked ? "On" : "Off"}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          aria-labelledby={`${id}-label`}
          aria-describedby={`${id}-hint`}
          onClick={() => onChange(!checked)}
          className={`relative inline-flex h-6 w-11 items-center transition disabled:opacity-60 ${S.focus} ${
            checked ? S.trackOn : S.track
          }`}
        >
          <span
            aria-hidden="true"
            className={`inline-block h-4 w-4 transition ${S.knob} ${checked ? "translate-x-6" : "translate-x-1"}`}
          />
        </button>
      </div>
    </div>
  );
}

// Minimal inline confirm dialog: focus moves in, Tab is trapped, ESC closes, focus returns to the opener.
function Dialog({
  title,
  description,
  onClose,
  children,
}: {
  title: string;
  description: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    ref.current?.focus();
    return () => opener?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab" || !ref.current) return;
      const items = Array.from(
        ref.current.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled])"),
      );
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      const focused = document.activeElement;
      if (e.shiftKey && (focused === first || focused === ref.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && focused === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${S.overlay}`} onClick={onClose}>
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="settings-dialog-title"
        aria-describedby="settings-dialog-desc"
        tabIndex={-1}
        onClick={(e: React.MouseEvent) => e.stopPropagation()}
        className={`w-full max-w-md p-6 ${S.focus} ${S.dialog}`}
      >
        <h2 id="settings-dialog-title" className={`text-lg ${S.heading}`}>
          {title}
        </h2>
        <p id="settings-dialog-desc" className={`mt-2 text-sm ${S.muted}`}>
          {description}
        </p>
        {children}
      </div>
    </div>
  );
}
