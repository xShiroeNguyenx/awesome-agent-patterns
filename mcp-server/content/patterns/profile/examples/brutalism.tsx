import { useEffect, useRef, useState } from "react";

// Style tokens (brutalism: thick black borders, hard offset shadows). The component logic below is identical in every variant.
const S = {
  wrap: "bg-yellow-50 p-5 text-black",
  focus: "focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  navActive: "rounded-none border-2 border-black bg-lime-300 font-bold text-black shadow-[3px_3px_0_0_#000]",
  nav: "rounded-none border-2 border-black bg-white font-bold text-black hover:bg-yellow-100",
  panel: "rounded-none border-2 border-black bg-white shadow-[6px_6px_0_0_#000]",
  avatar: "rounded-none border-2 border-black bg-pink-400 font-extrabold text-black",
  skeleton: "rounded-none border-2 border-black bg-yellow-200",
  title: "font-extrabold uppercase tracking-tight text-black",
  muted: "text-neutral-700",
  btnPrimary:
    "rounded-none border-2 border-black px-3 py-1.5 font-bold text-black shadow-[4px_4px_0_0_#000] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#000] active:translate-x-0 active:translate-y-0 active:shadow-[2px_2px_0_0_#000] focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 bg-yellow-300",
  badge: "rounded-none border-2 border-black bg-cyan-300 font-bold text-black",
  btnSecondary:
    "rounded-none border-2 border-black px-3 py-1.5 font-bold text-black shadow-[4px_4px_0_0_#000] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#000] active:translate-x-0 active:translate-y-0 active:shadow-[2px_2px_0_0_#000] focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 bg-cyan-300",
  ok: "font-bold text-green-800",
  tabList: "gap-2 border-b-2 border-black",
  tabActive: "rounded-none border-2 border-b-0 border-black bg-pink-400 font-bold text-black",
  tab: "rounded-none border-2 border-b-0 border-transparent font-bold text-black hover:bg-yellow-100",
  heading: "font-extrabold uppercase tracking-tight text-black",
  label: "font-bold text-black",
  input:
    "rounded-none border-2 border-black bg-white px-3 py-2 text-black placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-black disabled:opacity-60 aria-[invalid=true]:bg-pink-100",
  err: "font-bold text-red-700",
  divider: "border-black",
  spinner: "rounded-none border-2 border-black border-t-transparent",
  text: "font-medium text-black",
};

type View = "ready" | "loading" | "not-found" | "error";
type TabId = "overview" | "activity";

interface Person {
  name: string;
  title: string;
  location: string;
  email: string;
  bio: string;
}

const PERSON: Person = {
  name: "Alex Doe",
  title: "Product Designer",
  location: "Remote",
  email: "user@example.com",
  bio: "Works on onboarding and settings. Likes tidy forms and short meetings.",
};

const VIEWS: { id: View; label: string }[] = [
  { id: "ready", label: "Loaded" },
  { id: "loading", label: "Loading" },
  { id: "not-found", label: "Not found" },
  { id: "error", label: "Error" },
];

const TABS: { id: TabId; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "activity", label: "Activity" },
];

const STATS: { label: string; value: string }[] = [
  { label: "Projects", value: "12" },
  { label: "Followers", value: "248" },
  { label: "Joined", value: "2024" },
];

const ACTIVITY: { id: number; text: string; date: string; when: string }[] = [
  { id: 1, text: "Published the Billing redesign", date: "2026-03-02", when: "2 days ago" },
  { id: 2, text: "Commented on Checkout flow", date: "2026-02-27", when: "5 days ago" },
  { id: 3, text: "Joined the Design Systems team", date: "2026-02-10", when: "3 weeks ago" },
];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export default function ProfileBrutalism() {
  const [view, setView] = useState<View>("ready");
  const [retrying, setRetrying] = useState(false);
  const [person, setPerson] = useState<Person>(PERSON);

  // Retry: show the skeleton, then resolve. The switcher's own "Loading" stays put for inspection.
  useEffect(() => {
    if (view !== "loading" || !retrying) return;
    const id = setTimeout(() => {
      setRetrying(false);
      setView("ready");
    }, 1200);
    return () => clearTimeout(id);
  }, [view, retrying]);

  return (
    <div className={S.wrap}>
      <div role="group" aria-label="Preview state" className="flex flex-wrap gap-2">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={view === v.id}
            onClick={() => {
              setRetrying(false);
              setView(v.id);
            }}
            className={`px-3 py-1 text-xs font-medium transition ${S.focus} ${view === v.id ? S.navActive : S.nav}`}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {view === "ready" && <ProfileBody person={person} onSave={setPerson} />}

        {view === "loading" && (
          <div role="status" aria-busy="true" className={`p-5 ${S.panel}`}>
            <span className="sr-only">Loading profile…</span>
            <div aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
              <div className="flex items-center gap-4">
                <div className={`h-16 w-16 shrink-0 ${S.avatar}`} />
                <div className="flex-1 space-y-2">
                  <div className={`h-4 w-40 max-w-full ${S.skeleton}`} />
                  <div className={`h-3 w-56 max-w-full ${S.skeleton}`} />
                </div>
              </div>
              <div className="mt-6 space-y-2">
                <div className={`h-3 w-full ${S.skeleton}`} />
                <div className={`h-3 w-5/6 ${S.skeleton}`} />
                <div className={`h-3 w-2/3 ${S.skeleton}`} />
              </div>
            </div>
          </div>
        )}

        {view === "not-found" && (
          <div className={`p-8 text-center ${S.panel}`}>
            <h1 className={`text-lg ${S.title}`}>Profile not found</h1>
            <p className={`mt-1 text-sm ${S.muted}`}>
              This person may have left the workspace, or the link is out of date.
            </p>
            <button type="button" onClick={() => setView("ready")} className={`mt-4 text-sm ${S.btnPrimary}`}>
              Browse all people
            </button>
          </div>
        )}

        {view === "error" && (
          <div role="alert" className={`p-8 text-center ${S.panel}`}>
            <h1 className={`text-lg ${S.title}`}>We couldn&apos;t load this profile</h1>
            <p className={`mt-1 text-sm ${S.muted}`}>Check your connection and try again.</p>
            <button
              type="button"
              onClick={() => {
                setRetrying(true);
                setView("loading");
              }}
              className={`mt-4 text-sm ${S.btnPrimary}`}
            >
              Retry
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function ProfileBody({ person, onSave }: { person: Person; onSave: (next: Person) => void }) {
  const [tab, setTab] = useState<TabId>("overview");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Person>(person);
  const [saving, setSaving] = useState(false);
  const [showError, setShowError] = useState(false);
  const [following, setFollowing] = useState(false);
  const [notice, setNotice] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);
  const tabRefs = useRef<Record<TabId, HTMLButtonElement | null>>({ overview: null, activity: null });

  const nameError = draft.name.trim() ? "" : "Enter a name.";

  // Simulated save. Fields are disabled while saving, so the draft is stable under the timer.
  useEffect(() => {
    if (!saving) return;
    const id = setTimeout(() => {
      onSave({ ...draft, name: draft.name.trim() });
      setSaving(false);
      setEditing(false);
      setNotice("Profile updated.");
    }, 800);
    return () => clearTimeout(id);
  }, [saving, draft, onSave]);

  // Entering edit mode focuses the first field; leaving it returns focus to the Edit button.
  useEffect(() => {
    if (editing) nameRef.current?.focus();
    else if (wasEditing.current) editRef.current?.focus();
    wasEditing.current = editing;
  }, [editing]);

  function startEdit() {
    setDraft(person);
    setShowError(false);
    setNotice("");
    setTab("overview");
    setEditing(true);
  }

  function cancelEdit() {
    if (saving) return;
    setDraft(person);
    setShowError(false);
    setEditing(false);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (nameError) {
      setShowError(true);
      nameRef.current?.focus();
      return;
    }
    setSaving(true);
  }

  // Tabs keyboard model: arrows / Home / End move selection and focus together.
  function onTabKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const index = TABS.findIndex((t) => t.id === tab);
    let next = index;
    if (e.key === "ArrowRight") next = (index + 1) % TABS.length;
    else if (e.key === "ArrowLeft") next = (index - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = TABS.length - 1;
    else return;
    e.preventDefault();
    const target = TABS[next];
    if (!target) return;
    setTab(target.id);
    tabRefs.current[target.id]?.focus();
  }

  return (
    <div className="space-y-4">
      <header className={`flex flex-wrap items-center gap-4 p-5 ${S.panel}`}>
        <div
          aria-hidden="true"
          className={`flex h-16 w-16 shrink-0 items-center justify-center text-xl font-semibold ${S.avatar}`}
        >
          {initials(person.name)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className={`text-lg ${S.title}`}>{person.name}</h1>
            <span className={`px-2 py-0.5 text-xs font-medium ${S.badge}`}>Admin</span>
          </div>
          <p className={`text-sm ${S.muted}`}>
            {person.title} · {person.location}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={following}
            onClick={() => setFollowing((f) => !f)}
            className={`text-sm ${following ? S.btnSecondary : S.btnPrimary}`}
          >
            {following ? "Following" : "Follow"}
          </button>
          <button
            ref={editRef}
            type="button"
            onClick={startEdit}
            disabled={editing}
            className={`text-sm ${S.btnSecondary}`}
          >
            Edit profile
          </button>
        </div>
      </header>

      <p role="status" className={`text-sm ${S.ok}`}>
        {notice}
      </p>

      <div role="tablist" aria-label="Profile sections" onKeyDown={onTabKeyDown} className={`flex ${S.tabList}`}>
        {TABS.map((t) => (
          <button
            key={t.id}
            ref={(el) => {
              tabRefs.current[t.id] = el;
            }}
            type="button"
            role="tab"
            id={`profile-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`profile-panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            className={`px-3 py-2 text-sm font-medium transition ${S.focus} ${tab === t.id ? S.tabActive : S.tab}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id="profile-panel-overview"
        aria-labelledby="profile-tab-overview"
        hidden={tab !== "overview"}
        tabIndex={0}
        className={`space-y-4 ${S.focus}`}
      >
        <dl className="grid grid-cols-3 gap-3">
          {STATS.map((s) => (
            <div key={s.label} className={`p-3 text-center ${S.panel}`}>
              <dt className={`text-xs ${S.muted}`}>{s.label}</dt>
              <dd className={`text-lg ${S.heading}`}>{s.value}</dd>
            </div>
          ))}
        </dl>

        <section aria-labelledby="profile-details-title" className={`p-5 ${S.panel}`}>
          <h2 id="profile-details-title" className={`text-base ${S.heading}`}>
            Details
          </h2>

          {editing ? (
            <form
              noValidate
              onSubmit={submit}
              onKeyDown={(e: React.KeyboardEvent<HTMLFormElement>) => {
                if (e.key === "Escape") cancelEdit();
              }}
              className="mt-3"
            >
              <fieldset disabled={saving} className="m-0 min-w-0 space-y-3 border-0 p-0">
                <div>
                  <label htmlFor="profile-name" className={`block text-sm ${S.label}`}>
                    Name
                  </label>
                  <input
                    ref={nameRef}
                    id="profile-name"
                    value={draft.name}
                    aria-invalid={showError && nameError ? true : undefined}
                    aria-describedby={showError && nameError ? "profile-name-error" : undefined}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDraft((d) => ({ ...d, name: e.target.value }))}
                    className={`mt-1 w-full text-sm ${S.input}`}
                  />
                  {showError && nameError && (
                    <p id="profile-name-error" className={`mt-1 text-sm ${S.err}`}>
                      {nameError}
                    </p>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="profile-title" className={`block text-sm ${S.label}`}>
                      Role
                    </label>
                    <input
                      id="profile-title"
                      value={draft.title}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDraft((d) => ({ ...d, title: e.target.value }))}
                      className={`mt-1 w-full text-sm ${S.input}`}
                    />
                  </div>
                  <div>
                    <label htmlFor="profile-location" className={`block text-sm ${S.label}`}>
                      Location
                    </label>
                    <input
                      id="profile-location"
                      value={draft.location}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setDraft((d) => ({ ...d, location: e.target.value }))
                      }
                      className={`mt-1 w-full text-sm ${S.input}`}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="profile-bio" className={`block text-sm ${S.label}`}>
                    About
                  </label>
                  <textarea
                    id="profile-bio"
                    rows={3}
                    value={draft.bio}
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setDraft((d) => ({ ...d, bio: e.target.value }))}
                    className={`mt-1 w-full text-sm ${S.input}`}
                  />
                </div>
              </fieldset>
              <div className={`mt-4 flex justify-end gap-2 border-t pt-4 ${S.divider}`}>
                <button type="button" onClick={cancelEdit} disabled={saving} className={`text-sm ${S.btnSecondary}`}>
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  aria-busy={saving}
                  className={`inline-flex items-center gap-2 text-sm ${S.btnPrimary}`}
                >
                  {saving && (
                    <span aria-hidden="true" className={`h-4 w-4 animate-spin motion-reduce:animate-none ${S.spinner}`} />
                  )}
                  {saving ? "Saving…" : "Save"}
                </button>
              </div>
            </form>
          ) : (
            <dl className="mt-3 grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[7rem_1fr]">
              <dt className={S.muted}>Email</dt>
              <dd className={`break-words ${S.text}`}>{person.email}</dd>
              <dt className={S.muted}>Role</dt>
              <dd className={S.text}>{person.title}</dd>
              <dt className={S.muted}>Location</dt>
              <dd className={S.text}>{person.location}</dd>
              <dt className={S.muted}>About</dt>
              <dd className={S.text}>{person.bio}</dd>
            </dl>
          )}
        </section>
      </div>

      <div
        role="tabpanel"
        id="profile-panel-activity"
        aria-labelledby="profile-tab-activity"
        hidden={tab !== "activity"}
        tabIndex={0}
        className={`p-5 ${S.focus} ${S.panel}`}
      >
        <h2 className={`text-base ${S.heading}`}>Recent activity</h2>
        <ol className="mt-3 space-y-3">
          {ACTIVITY.map((a) => (
            <li key={a.id} className={`flex flex-wrap items-baseline justify-between gap-2 border-b pb-3 text-sm last:border-b-0 last:pb-0 ${S.divider}`}>
              <span className={S.text}>{a.text}</span>
              <time dateTime={a.date} className={`text-xs ${S.muted}`}>
                {a.when}
              </time>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
