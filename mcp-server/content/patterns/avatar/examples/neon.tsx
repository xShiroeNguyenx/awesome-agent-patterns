import { useEffect, useState } from "react";

// Style tokens for this variant. Behaviour below is identical across variants.
const T = {
  wrap: "space-y-6 rounded-xl bg-slate-950 p-6",
  toggleOn: "rounded-md border border-cyan-400 bg-cyan-400/20 px-3 py-1.5 text-sm font-medium text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.5)]",
  toggleOff: "rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:border-cyan-500/50 hover:text-cyan-200",
  focus: "focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950",
  heading: "text-xs font-semibold uppercase tracking-wide text-cyan-300",
  name: "text-sm font-medium text-slate-100",
  sub: "text-sm text-slate-400",
  shape: "rounded-full",
  fallback: "border border-cyan-400 bg-slate-900 font-semibold text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.5)]",
  image: "border border-cyan-400 bg-slate-900 object-cover",
  stackRing: "ring-2 ring-slate-950",
  overflow: "border border-fuchsia-400 bg-slate-900 font-semibold text-fuchsia-300 shadow-[0_0_12px_rgba(232,121,249,0.5)]",
  dotBase: "absolute bottom-0 right-0 rounded-full ring-2 ring-slate-950",
  dotOnline: "bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.9)]",
  dotAway: "border-2 border-fuchsia-400 bg-slate-950",
  dotOffline: "bg-slate-600",
};

type Size = "sm" | "md" | "lg";
type Presence = "online" | "away" | "offline";

interface Person {
  id: number;
  name: string;
  email: string;
  /** Optional photo. When missing or failing to load, initials are shown instead. */
  src?: string;
  presence: Presence;
}

/** Tiny inline portrait so nothing is fetched from the network. */
function portrait(bg: string, fg: string): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">` +
    `<rect width="40" height="40" fill="${bg}"/>` +
    `<circle cx="20" cy="15" r="7" fill="${fg}"/>` +
    `<path d="M6 40c0-9 6-14 14-14s14 5 14 14z" fill="${fg}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const PEOPLE: Person[] = [
  { id: 1, name: "Alex Rivera", email: "alex@example.com", src: portrait("#bae6fd", "#0369a1"), presence: "online" },
  { id: 2, name: "Sam Lee", email: "sam@example.com", presence: "away" },
  { id: 3, name: "Jordan Park", email: "jordan@example.com", src: portrait("#fde68a", "#b45309"), presence: "offline" },
  { id: 4, name: "Taylor Quinn", email: "taylor@example.com", presence: "online" },
  { id: 5, name: "Morgan Diaz", email: "morgan@example.com", src: portrait("#ddd6fe", "#6d28d9"), presence: "online" },
  { id: 6, name: "Casey Brooks", email: "casey@example.com", presence: "offline" },
  { id: 7, name: "Robin", email: "robin@example.com", presence: "away" },
];

const SIZES: Record<Size, { box: string; text: string; dot: string }> = {
  sm: { box: "h-8 w-8", text: "text-xs", dot: "h-2.5 w-2.5" },
  md: { box: "h-10 w-10", text: "text-sm", dot: "h-3 w-3" },
  lg: { box: "h-14 w-14", text: "text-lg", dot: "h-3.5 w-3.5" },
};

const PRESENCE_LABEL: Record<Presence, string> = { online: "Online", away: "Away", offline: "Offline" };

/** "Alex Rivera" -> "AR", "Robin" -> "R". At most two letters. */
function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (first + last).toUpperCase();
}

const MAX_STACK = 4;

export default function AvatarNeon() {
  // Demo switch: pretend every photo URL is broken to show the initials fallback.
  const [broken, setBroken] = useState(false);
  const visible = PEOPLE.slice(0, MAX_STACK);
  const overflow = PEOPLE.length - visible.length;

  return (
    <div className={T.wrap}>
      <button
        type="button"
        aria-pressed={broken}
        onClick={() => setBroken((v) => !v)}
        className={`${broken ? T.toggleOn : T.toggleOff} ${T.focus}`}
      >
        Simulate broken images
      </button>

      <section className="space-y-2">
        <h3 className={T.heading}>Sizes</h3>
        <div className="flex items-center gap-4">
          {(["sm", "md", "lg"] as Size[]).map((size) => (
            <Avatar key={size} person={PEOPLE[0]} size={size} forceBroken={broken} />
          ))}
          {(["sm", "md", "lg"] as Size[]).map((size) => (
            <Avatar key={size} person={PEOPLE[1]} size={size} forceBroken={broken} />
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h3 className={T.heading}>With status</h3>
        <ul className="space-y-3">
          {PEOPLE.slice(0, 3).map((p) => (
            <li key={p.id} className="flex items-center gap-3">
              {/* The name is right next to it, so the avatar itself is decorative here. */}
              <Avatar person={p} size="md" forceBroken={broken} showPresence decorative />
              <div className="min-w-0">
                <p className={`truncate ${T.name}`}>{p.name}</p>
                <p className={`truncate ${T.sub}`}>{p.email}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h3 className={T.heading}>Group</h3>
        <ul aria-label={`Project members, ${PEOPLE.length} people`} className="flex -space-x-2">
          {visible.map((p) => (
            <li key={p.id} className={`${T.shape} ${T.stackRing}`}>
              <Avatar person={p} size="md" forceBroken={broken} />
            </li>
          ))}
          {overflow > 0 && (
            <li
              className={`flex ${SIZES.md.box} ${SIZES.md.text} items-center justify-center ${T.shape} ${T.stackRing} ${T.overflow}`}
            >
              <span aria-hidden="true">+{overflow}</span>
              <span className="sr-only">and {overflow} more</span>
            </li>
          )}
        </ul>
      </section>
    </div>
  );
}

function Avatar({
  person,
  size,
  forceBroken = false,
  showPresence = false,
  decorative = false,
}: {
  person: Person;
  size: Size;
  forceBroken?: boolean;
  showPresence?: boolean;
  /** True when the person's name is already rendered as text beside the avatar. */
  decorative?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const s = SIZES[size];

  // A new src deserves a fresh attempt.
  useEffect(() => setFailed(false), [person.src]);

  const showImage = Boolean(person.src) && !failed && !forceBroken;

  return (
    <span className={`relative inline-flex shrink-0 ${s.box}`}>
      {showImage ? (
        <img
          src={person.src}
          alt={decorative ? "" : person.name}
          onError={() => setFailed(true)}
          className={`h-full w-full ${T.shape} ${T.image}`}
        />
      ) : (
        <span
          role={decorative ? undefined : "img"}
          aria-label={decorative ? undefined : person.name}
          aria-hidden={decorative ? true : undefined}
          className={`flex h-full w-full select-none items-center justify-center ${T.shape} ${s.text} ${T.fallback}`}
        >
          <span aria-hidden="true">{initials(person.name)}</span>
        </span>
      )}
      {showPresence && (
        <span title={PRESENCE_LABEL[person.presence]} className={`${T.dotBase} ${s.dot} ${PRESENCE_DOT[person.presence]}`}>
          <span className="sr-only">{PRESENCE_LABEL[person.presence]}</span>
        </span>
      )}
    </span>
  );
}

// Presence differs by fill AND shape (solid / hollow / muted), plus a text alternative.
const PRESENCE_DOT: Record<Presence, string> = {
  online: T.dotOnline,
  away: T.dotAway,
  offline: T.dotOffline,
};
