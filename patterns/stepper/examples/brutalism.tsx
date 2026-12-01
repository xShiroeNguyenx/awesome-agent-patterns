import { useEffect, useRef, useState, type FormEvent } from "react";

type PlanId = "starter" | "team" | "business";

interface Values {
  name: string;
  email: string;
  plan: PlanId | "";
}

type Errors = Partial<Record<keyof Values, string>>;

const STEPS = ["Account", "Plan", "Review"] as const;

const PLANS: Array<{ id: PlanId; label: string; detail: string }> = [
  { id: "starter", label: "Starter", detail: "1 project, community support" },
  { id: "team", label: "Team", detail: "10 projects, shared workspaces" },
  { id: "business", label: "Business", detail: "Unlimited projects, priority support" },
];

// Neo-brutalism re-skin: same logic as the standard variant. Every class string lives here; the markup below is identical across variants.
const s = {
  wrap: "bg-yellow-50 p-5",
  panel: "mx-auto max-w-xl p-6 rounded-none border-2 border-black bg-white shadow-[6px_6px_0_0_#000]",
  line: "mx-2 h-0.5 flex-1 bg-black/20",
  lineDone: "mx-2 h-0.5 flex-1 bg-black",
  stepBtn: "flex items-center gap-2 rounded text-sm disabled:cursor-default focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  dotCurrent: "flex h-7 w-7 shrink-0 items-center justify-center text-xs font-semibold rounded-none border-2 border-black bg-yellow-300 text-black shadow-[3px_3px_0_0_#000]",
  dotDone: "flex h-7 w-7 shrink-0 items-center justify-center text-xs font-semibold rounded-none border-2 border-black bg-lime-300 text-black",
  dotTodo: "flex h-7 w-7 shrink-0 items-center justify-center text-xs font-semibold rounded-none border-2 border-black bg-white text-black",
  stepLabel: "font-medium text-black",
  stepLabelCurrent: "font-extrabold uppercase text-black",
  heading: "rounded text-lg font-extrabold uppercase tracking-tight text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  text: "mt-2 text-sm font-medium text-black",
  label: "mb-1 block text-sm font-bold text-black",
  input: "w-full rounded-none border-2 border-black bg-white px-3 py-2 text-sm font-medium text-black placeholder:text-black/50 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2",
  inputInvalid: "bg-pink-100",
  error: "mt-1 text-sm font-bold text-red-700",
  option: "flex cursor-pointer items-start gap-3 p-3 transition rounded-none border-2 border-black focus-within:ring-2 focus-within:ring-black focus-within:ring-offset-2",
  optionIdle: "bg-white hover:bg-yellow-100",
  optionSelected: "bg-lime-300 shadow-[4px_4px_0_0_#000]",
  radio: "mt-1 h-4 w-4 focus:outline-none accent-black",
  optionLabel: "block text-sm font-bold text-black",
  optionDetail: "block text-sm font-medium text-black",
  review: "mt-4 divide-y-2 divide-black border-2 border-black px-4",
  reviewRow: "flex items-center gap-3 py-2.5",
  dt: "w-24 shrink-0 text-sm font-medium text-black",
  dd: "min-w-0 flex-1 truncate text-sm font-bold text-black",
  linkBtn: "text-sm font-bold text-black underline disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  primaryBtn: "inline-flex items-center gap-2 rounded-none border-2 border-black px-3 py-1.5 text-sm font-bold text-black shadow-[4px_4px_0_0_#000] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#000] active:translate-x-0 active:translate-y-0 active:shadow-[2px_2px_0_0_#000] disabled:pointer-events-none disabled:opacity-50 bg-yellow-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  secondaryBtn: "inline-flex items-center gap-2 rounded-none border-2 border-black px-3 py-1.5 text-sm font-bold text-black shadow-[4px_4px_0_0_#000] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#000] active:translate-x-0 active:translate-y-0 active:shadow-[2px_2px_0_0_#000] disabled:pointer-events-none disabled:opacity-50 bg-cyan-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  spinner: "h-4 w-4 animate-spin border-2 border-current border-t-transparent motion-reduce:animate-none rounded-none",
} as const;

// Pure per-step validation gate: returns the errors that block leaving `step`.
function validateStep(step: number, values: Values): Errors {
  const errors: Errors = {};
  if (step === 0) {
    if (values.name.trim() === "") errors.name = "Enter your full name.";
    if (values.email.trim() === "") errors.email = "Enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      errors.email = "Enter an email like user@example.com.";
    }
  }
  if (step === 1 && values.plan === "") errors.plan = "Choose a plan to continue.";
  return errors;
}

export default function StepperBrutalism() {
  const [step, setStep] = useState(0);
  const [furthest, setFurthest] = useState(0);
  const [values, setValues] = useState<Values>({ name: "Sam Rivera", email: "", plan: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const mounted = useRef(false);
  const submitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Move focus to the new step's heading so keyboard and screen-reader users land on the new content.
  // Skipped on first mount so the page doesn't steal focus on load.
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    headingRef.current?.focus();
  }, [step, done]);

  useEffect(() => {
    return () => {
      if (submitTimer.current !== null) clearTimeout(submitTimer.current);
    };
  }, []);

  function goTo(target: number) {
    if (submitting) return;
    setErrors({});
    setStep(target);
  }

  function next() {
    const found = validateStep(step, values);
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) {
      // Send focus to the first invalid control instead of silently refusing to advance.
      formRef.current?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }
    setFurthest((f) => Math.max(f, step + 1));
    setStep(step + 1);
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    if (step < STEPS.length - 1) {
      next();
      return;
    }
    // Simulated request, started from the submit handler.
    setSubmitting(true);
    submitTimer.current = setTimeout(() => {
      setSubmitting(false);
      setDone(true);
    }, 1200);
  }

  function reset() {
    setValues({ name: "", email: "", plan: "" });
    setErrors({});
    setFurthest(0);
    setStep(0);
    setDone(false);
  }

  const planLabel = PLANS.find((p) => p.id === values.plan)?.label ?? "Not chosen";

  if (done) {
    return (
      <div className={s.wrap}>
        <div className={s.panel}>
          <div role="status">
            <h2 ref={headingRef} tabIndex={-1} className={s.heading}>
              Workspace created
            </h2>
            <p className={s.text}>
              We sent a confirmation to {values.email}. You are on the {planLabel} plan.
            </p>
          </div>
          <button type="button" onClick={reset} className={`mt-5 ${s.secondaryBtn}`}>
            Start over
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={s.wrap}>
      <div className={s.panel}>
        <nav aria-label="Progress">
          <ol className="flex items-center">
            {STEPS.map((label, i) => {
              const state = i === step ? "current" : i < step ? "done" : "todo";
              const reachable = i <= furthest && i !== step && !submitting;
              return (
                <li key={label} className={`flex items-center ${i > 0 ? "flex-1" : ""}`}>
                  {i > 0 && <span aria-hidden="true" className={i <= step ? s.lineDone : s.line} />}
                  <button
                    type="button"
                    onClick={() => goTo(i)}
                    disabled={!reachable}
                    aria-current={state === "current" ? "step" : undefined}
                    className={s.stepBtn}
                  >
                    <span
                      aria-hidden="true"
                      className={
                        state === "current" ? s.dotCurrent : state === "done" ? s.dotDone : s.dotTodo
                      }
                    >
                      {state === "done" ? "✓" : i + 1}
                    </span>
                    <span className={state === "current" ? s.stepLabelCurrent : s.stepLabel}>
                      <span className="sr-only">
                        Step {i + 1} of {STEPS.length}
                        {state === "done" ? ", completed" : ""}:{" "}
                      </span>
                      {label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <form ref={formRef} onSubmit={onSubmit} noValidate className="mt-6">
          <h2 ref={headingRef} tabIndex={-1} className={s.heading}>
            {step === 0 && "Your account"}
            {step === 1 && "Choose a plan"}
            {step === 2 && "Review and create"}
          </h2>

          {step === 0 && (
            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="stepper-name" className={s.label}>
                  Full name
                </label>
                <input
                  id="stepper-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={values.name}
                  onChange={(e) => setValues({ ...values, name: e.target.value })}
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={errors.name ? "stepper-name-error" : undefined}
                  className={`${s.input} ${errors.name ? s.inputInvalid : ""}`}
                />
                {errors.name && (
                  <p id="stepper-name-error" className={s.error}>
                    {errors.name}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="stepper-email" className={s.label}>
                  Work email
                </label>
                <input
                  id="stepper-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="user@example.com"
                  value={values.email}
                  onChange={(e) => setValues({ ...values, email: e.target.value })}
                  aria-invalid={errors.email ? true : undefined}
                  aria-describedby={errors.email ? "stepper-email-error" : undefined}
                  className={`${s.input} ${errors.email ? s.inputInvalid : ""}`}
                />
                {errors.email && (
                  <p id="stepper-email-error" className={s.error}>
                    {errors.email}
                  </p>
                )}
              </div>
            </div>
          )}

          {step === 1 && (
            <fieldset
              className="mt-4"
              aria-invalid={errors.plan ? true : undefined}
              aria-describedby={errors.plan ? "stepper-plan-error" : undefined}
            >
              <legend className="sr-only">Plan</legend>
              <div className="space-y-2">
                {PLANS.map((plan) => (
                  <label
                    key={plan.id}
                    className={`${s.option} ${values.plan === plan.id ? s.optionSelected : s.optionIdle}`}
                  >
                    <input
                      type="radio"
                      name="plan"
                      value={plan.id}
                      checked={values.plan === plan.id}
                      onChange={() => {
                        setValues({ ...values, plan: plan.id });
                        setErrors({});
                      }}
                      className={s.radio}
                    />
                    <span>
                      <span className={s.optionLabel}>{plan.label}</span>
                      <span className={s.optionDetail}>{plan.detail}</span>
                    </span>
                  </label>
                ))}
              </div>
              {errors.plan && (
                <p id="stepper-plan-error" role="alert" className={s.error}>
                  {errors.plan}
                </p>
              )}
            </fieldset>
          )}

          {step === 2 && (
            <dl className={s.review}>
              {[
                { term: "Full name", value: values.name, editStep: 0 },
                { term: "Work email", value: values.email, editStep: 0 },
                { term: "Plan", value: planLabel, editStep: 1 },
              ].map((row) => (
                <div key={row.term} className={s.reviewRow}>
                  <dt className={s.dt}>{row.term}</dt>
                  <dd className={s.dd}>{row.value}</dd>
                  <dd>
                    <button
                      type="button"
                      onClick={() => goTo(row.editStep)}
                      disabled={submitting}
                      aria-label={`Edit ${row.term}`}
                      className={s.linkBtn}
                    >
                      Edit
                    </button>
                  </dd>
                </div>
              ))}
            </dl>
          )}

          <div className="mt-6 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => goTo(step - 1)}
              disabled={step === 0 || submitting}
              className={s.secondaryBtn}
            >
              Back
            </button>
            <button type="submit" disabled={submitting} aria-busy={submitting} className={s.primaryBtn}>
              {submitting && <span aria-hidden="true" className={s.spinner} />}
              {step < STEPS.length - 1 ? "Next" : submitting ? "Creating…" : "Create workspace"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
