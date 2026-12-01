import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";

const ui = {
  wrap: "max-w-md space-y-3 bg-yellow-50 p-5",
  card: "rounded-none border-2 border-black bg-white p-6 shadow-[6px_6px_0_0_#000]",
  title: "text-lg font-extrabold uppercase tracking-tight text-black",
  muted: "text-sm text-black/70",
  label: "block text-sm font-bold text-black",
  input:
    "mt-1 block w-full rounded-none border-2 bg-white px-3 py-2 text-sm text-black placeholder:text-black/40 focus:outline-none focus:ring-2",
  inputOk: "border-black focus:ring-black",
  inputBad: "border-red-600 focus:ring-red-600",
  errorText: "mt-1 text-sm font-bold text-red-700",
  summary:
    "rounded-none border-2 border-black bg-pink-400 p-4 text-sm text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  summaryLink:
    "font-bold underline hover:no-underline focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  checkbox:
    "h-4 w-4 rounded-none border-2 border-black accent-black focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  button:
    "inline-flex items-center gap-2 rounded-none border-2 border-black bg-yellow-300 px-3 py-1.5 text-sm font-bold text-black shadow-[4px_4px_0_0_#000] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#000] active:translate-x-0 active:translate-y-0 active:shadow-[2px_2px_0_0_#000] focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 disabled:opacity-70",
  spinner:
    "h-4 w-4 animate-spin rounded-full border-2 motion-reduce:animate-none border-black/30 border-t-black",
  success:
    "rounded-none border-2 border-black bg-lime-300 p-6 text-black shadow-[6px_6px_0_0_#000] focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  successText: "mt-1 text-sm text-black",
};

type Field = "name" | "email" | "role" | "message" | "terms";
type Status = "idle" | "submitting" | "success" | "error";
type Errors = Partial<Record<Field, string>>;

interface Values {
  name: string;
  email: string;
  role: string;
  message: string;
  terms: boolean;
}

const FIELDS: Field[] = ["name", "email", "role", "message", "terms"];
const ROLES = ["Designer", "Engineer", "Product manager"];
const EMPTY: Values = { name: "", email: "", role: "", message: "", terms: false };

// Pure rules: the same function runs on blur and on submit (and should run again on the server).
function validate(v: Values): Errors {
  const e: Errors = {};
  if (!v.name.trim()) e.name = "Enter your full name.";
  if (!v.email.trim()) e.email = "Enter your email address.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim()))
    e.email = "Enter an email address in the format user@example.com.";
  if (!v.role) e.role = "Choose your role.";
  if (v.message.trim().length < 10) e.message = "Write at least 10 characters.";
  if (!v.terms) e.terms = "Accept the terms to continue.";
  return e;
}

export default function FormBrutalism() {
  const uid = useId();
  const [values, setValues] = useState<Values>(EMPTY);
  const [touched, setTouched] = useState<Set<Field>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [failNext, setFailNext] = useState(false);
  const [summaryTick, setSummaryTick] = useState(0);
  const summaryRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const errors = validate(values);
  const busy = status === "submitting";
  // Inline errors appear once a field was blurred, or everywhere after a submit attempt.
  const visible = (f: Field) => (submitted || touched.has(f) ? errors[f] : undefined);
  const summary = submitted ? FIELDS.filter((f) => errors[f]) : [];
  const fid = (f: Field) => `${uid}-${f}`;

  function update<K extends Field>(field: K, value: Values[K]) {
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  function control(f: Field, hintId?: string) {
    const error = visible(f);
    const describedBy = [error ? `${fid(f)}-error` : "", hintId ?? ""].filter(Boolean).join(" ");
    return {
      id: fid(f),
      "aria-invalid": error ? true : undefined,
      "aria-describedby": describedBy || undefined,
      onBlur: () => setTouched((prev) => new Set(prev).add(f)),
    };
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setSubmitted(true);
    if (Object.keys(errors).length > 0) {
      setSummaryTick((n) => n + 1); // move focus to the summary, even on a repeated attempt
      return;
    }
    setStatus("submitting");
  }

  function reset() {
    setValues(EMPTY);
    setTouched(new Set());
    setSubmitted(false);
    setStatus("idle");
  }

  // Focus the error summary after a failed submit. Effect only — SSR-safe.
  useEffect(() => {
    if (summaryTick > 0) summaryRef.current?.focus();
  }, [summaryTick]);

  // Simulated request: resolves to success, or to a server error when the demo toggle is on.
  useEffect(() => {
    if (status !== "submitting") return;
    const id = setTimeout(() => setStatus(failNext ? "error" : "success"), 1200);
    return () => clearTimeout(id);
  }, [status, failNext]);

  // Move focus to the outcome (success panel or server error) so it is announced.
  useEffect(() => {
    if (status === "success" || status === "error") resultRef.current?.focus();
  }, [status]);

  if (status === "success") {
    return (
      <div className={ui.wrap}>
        <div ref={resultRef} role="status" tabIndex={-1} className={ui.success}>
          <h2 className="text-lg font-semibold">Request sent</h2>
          <p className={ui.successText}>
            Thanks, {values.name.trim()}. We&apos;ll reply to {values.email.trim()} within two working days.
          </p>
          <button type="button" onClick={reset} className={`mt-4 ${ui.button}`}>
            Send another request
          </button>
        </div>
      </div>
    );
  }

  const cls = (f: Field) => `${ui.input} ${visible(f) ? ui.inputBad : ui.inputOk}`;

  return (
    <div className={ui.wrap}>
      <form noValidate onSubmit={onSubmit} aria-labelledby={`${uid}-title`} className={ui.card}>
        <h2 id={`${uid}-title`} className={ui.title}>
          Request access
        </h2>
        <p className={`mt-1 ${ui.muted}`}>All fields are required.</p>

        {status === "error" && (
          <div ref={resultRef} role="alert" tabIndex={-1} className={`mt-4 ${ui.summary}`}>
            <p className="font-semibold">We couldn&apos;t send your request.</p>
            <p className="mt-1">Nothing was lost — check your connection and submit again.</p>
          </div>
        )}

        {summary.length > 0 && (
          <div
            ref={summaryRef}
            role="alert"
            tabIndex={-1}
            aria-labelledby={`${uid}-summary`}
            className={`mt-4 ${ui.summary}`}
          >
            <h3 id={`${uid}-summary`} className="font-semibold">
              {summary.length === 1 ? "There is 1 problem to fix" : `There are ${summary.length} problems to fix`}
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {summary.map((f) => (
                <li key={f}>
                  <a
                    href={`#${fid(f)}`}
                    className={ui.summaryLink}
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById(fid(f))?.focus();
                    }}
                  >
                    {errors[f]}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        <fieldset disabled={busy} className="mt-4 min-w-0 space-y-4">
          <div>
            <label htmlFor={fid("name")} className={ui.label}>
              Full name
            </label>
            <input
              {...control("name")}
              type="text"
              autoComplete="name"
              required
              value={values.name}
              onChange={(e) => update("name", e.target.value)}
              className={cls("name")}
            />
            <FieldError id={`${fid("name")}-error`} message={visible("name")} />
          </div>

          <div>
            <label htmlFor={fid("email")} className={ui.label}>
              Work email
            </label>
            <input
              {...control("email", `${fid("email")}-hint`)}
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              placeholder="user@example.com"
              value={values.email}
              onChange={(e) => update("email", e.target.value)}
              className={cls("email")}
            />
            <p id={`${fid("email")}-hint`} className={`mt-1 ${ui.muted}`}>
              We only use it to reply to this request.
            </p>
            <FieldError id={`${fid("email")}-error`} message={visible("email")} />
          </div>

          <div>
            <label htmlFor={fid("role")} className={ui.label}>
              Role
            </label>
            <select
              {...control("role")}
              required
              value={values.role}
              onChange={(e) => update("role", e.target.value)}
              className={cls("role")}
            >
              <option value="">Select a role…</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <FieldError id={`${fid("role")}-error`} message={visible("role")} />
          </div>

          <div>
            <label htmlFor={fid("message")} className={ui.label}>
              What do you need access for?
            </label>
            <textarea
              {...control("message", `${fid("message")}-hint`)}
              rows={3}
              required
              value={values.message}
              onChange={(e) => update("message", e.target.value)}
              className={cls("message")}
            />
            <p id={`${fid("message")}-hint`} className={`mt-1 ${ui.muted}`}>
              At least 10 characters.
            </p>
            <FieldError id={`${fid("message")}-error`} message={visible("message")} />
          </div>

          <div>
            <div className="flex items-start gap-2">
              <input
                {...control("terms")}
                type="checkbox"
                required
                checked={values.terms}
                onChange={(e) => update("terms", e.target.checked)}
                className={`mt-0.5 ${ui.checkbox}`}
              />
              <label htmlFor={fid("terms")} className={ui.label}>
                I accept the terms of use
              </label>
            </div>
            <FieldError id={`${fid("terms")}-error`} message={visible("terms")} />
          </div>

          <button type="submit" aria-busy={busy} className={ui.button}>
            {busy && <span aria-hidden="true" className={ui.spinner} />}
            {busy ? "Sending…" : "Send request"}
          </button>
        </fieldset>
      </form>

      <label className={`flex items-center gap-2 ${ui.muted}`}>
        <input
          type="checkbox"
          checked={failNext}
          onChange={(e) => setFailNext(e.target.checked)}
          className={ui.checkbox}
        />
        Demo: make the next submit fail on the server
      </label>
    </div>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className={ui.errorText}>
      <span aria-hidden="true">! </span>
      {message}
    </p>
  );
}
