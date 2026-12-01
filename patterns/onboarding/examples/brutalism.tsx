import { useEffect, useRef, useState } from "react";

// Style tokens (brutalism: thick black borders, hard offset shadows). The component logic below is identical in every variant.
const S = {
  wrap: "bg-yellow-50 p-5 text-black",
  panel: "rounded-none border-2 border-black bg-white shadow-[6px_6px_0_0_#000]",
  focus: "focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  title: "font-extrabold uppercase tracking-tight text-black",
  muted: "text-neutral-700",
  btnPrimary:
    "rounded-none border-2 border-black px-3 py-1.5 font-bold text-black shadow-[4px_4px_0_0_#000] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#000] active:translate-x-0 active:translate-y-0 active:shadow-[2px_2px_0_0_#000] focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 bg-yellow-300",
  link:
    "rounded-none font-bold text-black underline decoration-2 underline-offset-2 hover:bg-yellow-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  stepCurrent: "rounded-none border-2 border-black bg-yellow-300 font-bold text-black shadow-[3px_3px_0_0_#000]",
  stepDone: "rounded-none border-2 border-black bg-lime-300 font-bold text-black",
  stepTodo: "rounded-none border-2 border-black bg-white font-bold text-black",
  text: "font-medium text-black",
  badge: "rounded-none border-2 border-black bg-cyan-300 font-bold text-black",
  label: "font-bold text-black",
  input:
    "rounded-none border-2 border-black bg-white px-3 py-2 text-black placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-black disabled:opacity-60 aria-[invalid=true]:bg-pink-100",
  optionActive:
    "rounded-none border-2 border-black bg-cyan-300 font-bold text-black shadow-[3px_3px_0_0_#000] focus-within:ring-2 focus-within:ring-black focus-within:ring-offset-2",
  option:
    "rounded-none border-2 border-black bg-white font-bold text-black hover:bg-yellow-100 focus-within:ring-2 focus-within:ring-black focus-within:ring-offset-2",
  check: "h-4 w-4 accent-black",
  btnSecondary:
    "rounded-none border-2 border-black px-3 py-1.5 font-bold text-black shadow-[4px_4px_0_0_#000] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#000] active:translate-x-0 active:translate-y-0 active:shadow-[2px_2px_0_0_#000] focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 bg-cyan-300",
  row: "rounded-none border-2 border-black bg-white",
  err: "font-bold text-red-700",
  barFill: "rounded-none border-2 border-black bg-lime-300",
  barTrack: "rounded-none border-2 border-black bg-white",
  ok: "font-bold text-green-800",
};

type Phase = "welcome" | "steps" | "checklist" | "finished";
type TaskId = "workspace" | "role" | "invite" | "project" | "calendar";

const STEPS: { id: TaskId; short: string; title: string; optional: boolean }[] = [
  { id: "workspace", short: "Workspace", title: "Name your workspace", optional: false },
  { id: "role", short: "Role", title: "What do you do?", optional: false },
  { id: "invite", short: "Invite", title: "Invite teammates", optional: true },
];

const ROLES = ["Design", "Engineering", "Product", "Something else"];

// step: index into STEPS for tasks the flow completes; null for tasks the user ticks off later.
const TASKS: { id: TaskId; label: string; step: number | null }[] = [
  { id: "workspace", label: "Name your workspace", step: 0 },
  { id: "role", label: "Tell us your role", step: 1 },
  { id: "invite", label: "Invite teammates", step: 2 },
  { id: "project", label: "Create your first project", step: null },
  { id: "calendar", label: "Connect your calendar", step: null },
];

const NONE_DONE: Record<TaskId, boolean> = {
  workspace: false,
  role: false,
  invite: false,
  project: false,
  calendar: false,
};

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export default function OnboardingBrutalism() {
  const [phase, setPhase] = useState<Phase>("welcome");
  const [stepIndex, setStepIndex] = useState(0);
  const [resumed, setResumed] = useState(false); // true when a step was reopened from the checklist
  const [workspace, setWorkspace] = useState("");
  const [role, setRole] = useState("");
  const [invites, setInvites] = useState<string[]>([]);
  const [inviteInput, setInviteInput] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState<Record<TaskId, boolean>>(NONE_DONE);
  const [opened, setOpened] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const lastScreen = useRef("welcome:0");

  const step = STEPS[stepIndex] ?? STEPS[0];
  const doneCount = TASKS.filter((t) => done[t.id]).length;
  const remaining = TASKS.length - doneCount;

  // Each screen change moves focus to the new heading so keyboard and screen-reader users land on it.
  useEffect(() => {
    const screen = `${phase}:${stepIndex}`;
    if (lastScreen.current === screen) return;
    lastScreen.current = screen;
    headingRef.current?.focus();
  }, [phase, stepIndex]);

  function fail(message: string, focusId?: string) {
    setError(message);
    if (focusId) document.getElementById(focusId)?.focus();
  }

  function advance() {
    setError("");
    if (resumed || stepIndex === STEPS.length - 1) {
      setResumed(false);
      setPhase("checklist");
    } else {
      setStepIndex((i) => i + 1);
    }
  }

  function completeStep(e: React.FormEvent) {
    e.preventDefault();
    if (!step) return;
    if (step.id === "workspace" && !workspace.trim()) {
      fail("Enter a workspace name to continue.", "onboarding-workspace");
      return;
    }
    if (step.id === "role" && !role) {
      fail("Choose a role to continue.");
      return;
    }
    if (step.id === "invite" && invites.length === 0) {
      fail("Add at least one email, or skip this step.", "onboarding-invite");
      return;
    }
    setDone((d) => ({ ...d, [step.id]: true }));
    advance();
  }

  function back() {
    setError("");
    if (resumed) {
      setResumed(false);
      setPhase("checklist");
    } else if (stepIndex === 0) {
      setPhase("welcome");
    } else {
      setStepIndex((i) => i - 1);
    }
  }

  function resume(index: number) {
    setError("");
    setResumed(true);
    setStepIndex(index);
    setPhase("steps");
  }

  function addInvite() {
    const email = inviteInput.trim();
    if (!EMAIL_RE.test(email)) {
      fail("Enter a valid email address, like user@example.com.", "onboarding-invite");
      return;
    }
    if (invites.includes(email)) {
      fail("That email is already on the list.", "onboarding-invite");
      return;
    }
    setInvites((list) => [...list, email]);
    setInviteInput("");
    setError("");
  }

  function restart() {
    setPhase("welcome");
    setStepIndex(0);
    setResumed(false);
    setWorkspace("");
    setRole("");
    setInvites([]);
    setInviteInput("");
    setError("");
    setDone(NONE_DONE);
    setOpened(false);
  }

  return (
    <div className={S.wrap}>
      <div className={`mx-auto max-w-lg p-6 ${S.panel}`}>
        {phase === "welcome" && (
          <div className="text-center">
            <h1 ref={headingRef} tabIndex={-1} className={`text-xl ${S.focus} ${S.title}`}>
              Welcome to Example App
            </h1>
            <p className={`mt-2 text-sm ${S.muted}`}>
              Three short steps, about a minute. Anything optional can wait until later.
            </p>
            <div className="mt-6 flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setStepIndex(0);
                  setPhase("steps");
                }}
                className={`text-sm ${S.btnPrimary}`}
              >
                Get started
              </button>
              <button type="button" onClick={() => setPhase("checklist")} className={`text-sm ${S.link}`}>
                Skip setup for now
              </button>
            </div>
          </div>
        )}

        {phase === "steps" && step && (
          <form noValidate onSubmit={completeStep}>
            <ol className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {STEPS.map((s, i) => {
                const isCurrent = i === stepIndex;
                const isDone = done[s.id] && !isCurrent;
                return (
                  <li key={s.id} aria-current={isCurrent ? "step" : undefined} className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`flex h-7 w-7 items-center justify-center text-xs font-semibold ${
                        isCurrent ? S.stepCurrent : isDone ? S.stepDone : S.stepTodo
                      }`}
                    >
                      {isDone ? "✓" : i + 1}
                    </span>
                    <span className={`text-xs font-medium ${isCurrent ? S.text : S.muted}`}>{s.short}</span>
                    {isDone && <span className="sr-only">(completed)</span>}
                  </li>
                );
              })}
            </ol>

            <p className={`mt-5 flex items-center gap-2 text-xs ${S.muted}`}>
              Step {stepIndex + 1} of {STEPS.length}
              {step.optional && <span className={`px-2 py-0.5 text-xs font-medium ${S.badge}`}>Optional</span>}
            </p>
            <h1 ref={headingRef} tabIndex={-1} className={`mt-1 text-lg ${S.focus} ${S.title}`}>
              {step.title}
            </h1>

            <div className="mt-4">
              {step.id === "workspace" && (
                <div>
                  <label htmlFor="onboarding-workspace" className={`block text-sm ${S.label}`}>
                    Workspace name
                  </label>
                  <input
                    id="onboarding-workspace"
                    value={workspace}
                    placeholder="e.g. Design team"
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? "onboarding-error" : "onboarding-workspace-hint"}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                      setWorkspace(e.target.value);
                      setError("");
                    }}
                    className={`mt-1 w-full text-sm ${S.input}`}
                  />
                  <p id="onboarding-workspace-hint" className={`mt-1 text-xs ${S.muted}`}>
                    You can rename it any time in Settings.
                  </p>
                </div>
              )}

              {step.id === "role" && (
                <fieldset
                  aria-describedby={error ? "onboarding-error" : undefined}
                  className="m-0 grid min-w-0 gap-2 border-0 p-0 sm:grid-cols-2"
                >
                  <legend className="sr-only">Choose your role</legend>
                  {ROLES.map((r) => (
                    <label
                      key={r}
                      className={`flex cursor-pointer items-center gap-2 px-3 py-2 text-sm font-medium transition ${
                        role === r ? S.optionActive : S.option
                      }`}
                    >
                      <input
                        type="radio"
                        name="onboarding-role"
                        value={r}
                        checked={role === r}
                        onChange={() => {
                          setRole(r);
                          setError("");
                        }}
                        className={S.check}
                      />
                      {r}
                    </label>
                  ))}
                </fieldset>
              )}

              {step.id === "invite" && (
                <div>
                  <label htmlFor="onboarding-invite" className={`block text-sm ${S.label}`}>
                    Teammate email
                  </label>
                  <div className="mt-1 flex gap-2">
                    <input
                      id="onboarding-invite"
                      type="email"
                      value={inviteInput}
                      placeholder="user@example.com"
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? "onboarding-error" : undefined}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        setInviteInput(e.target.value);
                        setError("");
                      }}
                      onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                        // Enter adds the email instead of submitting the whole step.
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addInvite();
                        }
                      }}
                      className={`min-w-0 flex-1 text-sm ${S.input}`}
                    />
                    <button type="button" onClick={addInvite} className={`text-sm ${S.btnSecondary}`}>
                      Add
                    </button>
                  </div>
                  <ul aria-label="Invited teammates" aria-live="polite" className="mt-3 space-y-2">
                    {invites.map((email) => (
                      <li key={email} className={`flex items-center justify-between gap-3 px-3 py-2 text-sm ${S.row}`}>
                        <span className={`min-w-0 break-words ${S.text}`}>{email}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${email}`}
                          onClick={() => setInvites((list) => list.filter((x) => x !== email))}
                          className={`text-sm ${S.link}`}
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {error && (
              <p id="onboarding-error" role="alert" className={`mt-3 text-sm ${S.err}`}>
                {error}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={back} className={`text-sm ${S.btnSecondary}`}>
                Back
              </button>
              <div className="flex items-center gap-4">
                {step.optional && (
                  <button type="button" onClick={advance} className={`text-sm ${S.link}`}>
                    Skip for now
                  </button>
                )}
                <button type="submit" className={`text-sm ${S.btnPrimary}`}>
                  {resumed ? "Save" : "Continue"}
                </button>
              </div>
            </div>
          </form>
        )}

        {phase === "checklist" && (
          <div>
            <h1 ref={headingRef} tabIndex={-1} className={`text-lg ${S.focus} ${S.title}`}>
              Finish setting up {workspace.trim() || "your workspace"}
            </h1>
            <p className={`mt-1 text-sm ${S.muted}`}>
              {doneCount} of {TASKS.length} complete
            </p>
            <div
              role="progressbar"
              aria-label="Setup progress"
              aria-valuemin={0}
              aria-valuemax={TASKS.length}
              aria-valuenow={doneCount}
              aria-valuetext={`${doneCount} of ${TASKS.length} tasks complete`}
              className="mt-2 flex gap-1"
            >
              {TASKS.map((t, i) => (
                <span key={t.id} className={`h-2 flex-1 ${i < doneCount ? S.barFill : S.barTrack}`} />
              ))}
            </div>

            <ul className="mt-4 space-y-2">
              {TASKS.map((t) => {
                const isDone = done[t.id];
                const stepToOpen = t.step;
                return (
                  <li key={t.id} className={`flex items-center justify-between gap-3 px-3 py-2 text-sm ${S.row}`}>
                    {stepToOpen === null ? (
                      <label className="flex cursor-pointer items-center gap-3">
                        <input
                          type="checkbox"
                          checked={isDone}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setDone((d) => ({ ...d, [t.id]: e.target.checked }))
                          }
                          className={S.check}
                        />
                        <span className={isDone ? `line-through ${S.muted}` : S.text}>{t.label}</span>
                      </label>
                    ) : (
                      <>
                        <span className="flex items-center gap-3">
                          <span
                            aria-hidden="true"
                            className={`flex h-4 w-4 shrink-0 items-center justify-center text-[10px] leading-none ${
                              isDone ? S.stepDone : S.stepTodo
                            }`}
                          >
                            {isDone ? "✓" : ""}
                          </span>
                          <span className={isDone ? `line-through ${S.muted}` : S.text}>{t.label}</span>
                          <span className="sr-only">{isDone ? "(completed)" : "(not completed)"}</span>
                        </span>
                        {!isDone && (
                          <button
                            type="button"
                            aria-label={`Set up: ${t.label}`}
                            onClick={() => resume(stepToOpen)}
                            className={`text-sm ${S.link}`}
                          >
                            Set up
                          </button>
                        )}
                      </>
                    )}
                  </li>
                );
              })}
            </ul>

            <div className="mt-6 flex justify-end">
              <button type="button" onClick={() => setPhase("finished")} className={`text-sm ${S.btnPrimary}`}>
                {remaining === 0 ? "Finish setup" : "Finish later"}
              </button>
            </div>
          </div>
        )}

        {phase === "finished" && (
          <div className="text-center">
            <h1 ref={headingRef} tabIndex={-1} className={`text-xl ${S.focus} ${S.title}`}>
              {remaining === 0 ? "You're all set" : "You're ready to start"}
            </h1>
            <p className={`mt-2 text-sm ${S.muted}`}>
              {remaining === 0
                ? "Everything is set up. Your workspace is ready."
                : `${remaining} setup ${remaining === 1 ? "task is" : "tasks are"} still open. Pick them up any time from Settings.`}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button type="button" onClick={() => setOpened(true)} className={`text-sm ${S.btnPrimary}`}>
                Open dashboard
              </button>
              <button type="button" onClick={() => setPhase("checklist")} className={`text-sm ${S.btnSecondary}`}>
                Back to checklist
              </button>
            </div>
            <p role="status" className={`mt-3 text-sm ${S.ok}`}>
              {opened ? "Demo: the app would open the dashboard here." : ""}
            </p>
            <button type="button" onClick={restart} className={`mt-2 text-xs ${S.link}`}>
              Restart demo
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
