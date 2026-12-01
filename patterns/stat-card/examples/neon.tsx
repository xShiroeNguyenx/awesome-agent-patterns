import { useState } from "react";

// Style tokens for this variant. Behaviour below is identical across variants.
const T = {
  wrap: "space-y-4 rounded-xl bg-slate-950 p-6",
  switchOn: "rounded-md border border-cyan-400 bg-cyan-400/20 px-3 py-1.5 text-sm font-medium text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.5)]",
  switchOff: "rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:border-cyan-500/50 hover:text-cyan-200",
  focus: "focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950",
  heading: "text-sm font-semibold text-cyan-200 drop-shadow-[0_0_6px_rgba(34,211,238,0.8)]",
  period: "text-sm text-slate-400",
  tile: "rounded-lg border border-cyan-500/50 bg-slate-900 p-4 text-slate-100 shadow-[0_0_18px_rgba(34,211,238,0.35)]",
  label: "text-sm font-medium text-slate-400",
  value: "mt-1 text-2xl font-semibold tabular-nums text-cyan-200 drop-shadow-[0_0_6px_rgba(34,211,238,0.8)]",
  deltaBase: "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold tabular-nums",
  good: "border-cyan-400 bg-cyan-400/10 text-cyan-200",
  bad: "border-fuchsia-400 bg-fuchsia-400/10 text-fuchsia-300",
  flat: "border-slate-600 text-slate-300",
  sub: "text-xs text-slate-400",
  spark: "stroke-cyan-400 drop-shadow-[0_0_4px_rgba(34,211,238,0.8)]",
  sparkDot: "fill-fuchsia-400",
  skeleton: "animate-pulse rounded bg-slate-800 motion-reduce:animate-none",
  errorBox: "rounded-lg border border-fuchsia-400 bg-slate-900 p-4 shadow-[0_0_12px_rgba(232,121,249,0.5)]",
  errorText: "text-sm font-medium text-fuchsia-300",
  retry: "mt-2 rounded-md border border-cyan-400 bg-cyan-400/10 px-3 py-1.5 text-sm font-medium text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.5)] transition hover:bg-cyan-400/20",
};

type Status = "populated" | "loading" | "error" | "no-data";
const STATUSES: Status[] = ["populated", "loading", "error", "no-data"];

interface Stat {
  id: string;
  label: string;
  value: string;
  /** Percent change vs the previous period. 0 means unchanged. */
  deltaPct: number;
  /** Which direction is good news: revenue up is good, churn up is bad. */
  goodWhen: "up" | "down";
  /** Oldest to newest, one point per day. */
  trend: number[];
}

const STATS: Stat[] = [
  { id: "revenue", label: "Revenue", value: "$48,200", deltaPct: 12.4, goodWhen: "up", trend: [31, 34, 33, 38, 41, 44, 48] },
  { id: "signups", label: "New signups", value: "1,284", deltaPct: -3.1, goodWhen: "up", trend: [210, 204, 198, 190, 187, 181, 176] },
  { id: "churn", label: "Churn rate", value: "2.1%", deltaPct: -8.0, goodWhen: "down", trend: [2.6, 2.5, 2.5, 2.4, 2.3, 2.2, 2.1] },
  { id: "tickets", label: "Open tickets", value: "37", deltaPct: 0, goodWhen: "down", trend: [36, 39, 37, 35, 38, 36, 37] },
];

const PERIOD = "vs previous 30 days";

type Direction = "up" | "down" | "flat";

function direction(deltaPct: number): Direction {
  if (deltaPct > 0) return "up";
  if (deltaPct < 0) return "down";
  return "flat";
}

/** "good" | "bad" | "flat" — decoupled from direction so "churn down" reads as good. */
function tone(stat: Stat): "good" | "bad" | "flat" {
  const dir = direction(stat.deltaPct);
  if (dir === "flat") return "flat";
  return dir === stat.goodWhen ? "good" : "bad";
}

function deltaSentence(deltaPct: number): string {
  const dir = direction(deltaPct);
  if (dir === "flat") return `No change ${PERIOD}`;
  return `${dir === "up" ? "Up" : "Down"} ${Math.abs(deltaPct).toFixed(1)}% ${PERIOD}`;
}

/** Map values onto an SVG polyline inside a w x h box with a small inset. */
function sparkPoints(values: number[], w: number, h: number, inset = 3): Array<[number, number]> {
  if (values.length === 0) return [];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const step = values.length > 1 ? (w - inset * 2) / (values.length - 1) : 0;
  return values.map((v, i) => [inset + i * step, h - inset - ((v - min) / span) * (h - inset * 2)]);
}

export default function StatCardNeon() {
  const [status, setStatus] = useState<Status>("populated");

  return (
    <div className={T.wrap}>
      <div role="group" aria-label="Demo state" className="flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={status === s}
            onClick={() => setStatus(s)}
            className={`${status === s ? T.switchOn : T.switchOff} ${T.focus}`}
          >
            {s}
          </button>
        ))}
      </div>

      <section aria-labelledby="stat-card-heading" aria-busy={status === "loading"}>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="stat-card-heading" className={T.heading}>
            Key metrics
          </h2>
          <p className={T.period}>Last 30 days</p>
        </div>

        {status === "error" ? (
          <div role="alert" className={T.errorBox}>
            <p className={T.errorText}>Couldn&apos;t load metrics.</p>
            <button type="button" onClick={() => setStatus("populated")} className={`${T.retry} ${T.focus}`}>
              Retry
            </button>
          </div>
        ) : (
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STATS.map((stat) =>
              status === "loading" ? (
                <TileSkeleton key={stat.id} />
              ) : (
                <StatTile key={stat.id} stat={stat} hasData={status === "populated"} />
              ),
            )}
          </dl>
        )}
        {status === "loading" && (
          <p role="status" className="sr-only">
            Loading metrics…
          </p>
        )}
      </section>
    </div>
  );
}

function StatTile({ stat, hasData }: { stat: Stat; hasData: boolean }) {
  if (!hasData) {
    return (
      <div className={T.tile}>
        <dt className={T.label}>{stat.label}</dt>
        <dd className={T.value}>
          <span aria-hidden="true">—</span>
          <span className="sr-only">No data</span>
        </dd>
        <dd className={`mt-2 ${T.sub}`}>No data for this period</dd>
      </div>
    );
  }

  const dir = direction(stat.deltaPct);
  const toneClass = { good: T.good, bad: T.bad, flat: T.flat }[tone(stat)];
  const sign = dir === "up" ? "+" : dir === "down" ? "−" : "";

  return (
    <div className={T.tile}>
      <dt className={T.label}>{stat.label}</dt>
      <dd className={T.value}>{stat.value}</dd>
      <dd className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className={`${T.deltaBase} ${toneClass}`}>
          <DirectionIcon dir={dir} />
          <span aria-hidden="true">
            {sign}
            {Math.abs(stat.deltaPct).toFixed(1)}%
          </span>
          <span className="sr-only">{deltaSentence(stat.deltaPct)}</span>
        </span>
        <span aria-hidden="true" className={T.sub}>
          {PERIOD}
        </span>
      </dd>
      <dd className="mt-3">
        <Sparkline values={stat.trend} label={stat.label} />
      </dd>
    </div>
  );
}

/** Direction is carried by shape (arrow up / arrow down / dash), never by colour alone. */
function DirectionIcon({ dir }: { dir: Direction }) {
  const path = dir === "up" ? "M6 2.5 10 8H2z" : dir === "down" ? "M6 9.5 2 4h8z" : "M2 5h8v2H2z";
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" className="h-3 w-3 fill-current">
      <path d={path} />
    </svg>
  );
}

function Sparkline({ values, label }: { values: number[]; label: string }) {
  const w = 120;
  const h = 32;
  const pts = sparkPoints(values, w, h);
  if (pts.length < 2) return null;
  const last = pts[pts.length - 1];
  const first = values[0];
  const end = values[values.length - 1];
  const shape = end > first ? "rising" : end < first ? "falling" : "flat";

  return (
    <svg
      role="img"
      aria-label={`${label} trend over the last ${values.length} days: ${shape}, from ${first} to ${end}`}
      viewBox={`0 0 ${w} ${h}`}
      className="h-8 w-[120px]"
    >
      <polyline
        points={pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}
        fill="none"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={T.spark}
      />
      <circle cx={last[0]} cy={last[1]} r="2.5" className={T.sparkDot} />
    </svg>
  );
}

function TileSkeleton() {
  return (
    <div aria-hidden="true" className={T.tile}>
      <div className={`h-4 w-24 ${T.skeleton}`} />
      <div className={`mt-2 h-7 w-28 ${T.skeleton}`} />
      <div className={`mt-3 h-4 w-36 ${T.skeleton}`} />
      <div className={`mt-3 h-8 w-[120px] ${T.skeleton}`} />
    </div>
  );
}
