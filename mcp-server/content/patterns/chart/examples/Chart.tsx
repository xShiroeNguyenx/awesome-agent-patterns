import { useId, useState } from "react";

// Style tokens for this variant. Behaviour below is identical across variants.
const T = {
  wrap: "space-y-4",
  switchOn: "rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white transition",
  switchOff: "rounded-md bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-200",
  focus: "focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2",
  card: "rounded-lg border border-slate-200 bg-white p-4 shadow-sm",
  title: "text-base font-semibold text-slate-900",
  subtitle: "text-sm text-slate-500",
  rangeGroup: "inline-flex gap-1 rounded-md bg-slate-100 p-1",
  rangeOn: "rounded bg-white px-2.5 py-1 text-sm font-medium text-slate-900 shadow-sm",
  rangeOff: "rounded px-2.5 py-1 text-sm font-medium text-slate-600 transition hover:text-slate-900",
  legendText: "text-sm text-slate-700",
  swatchA: "bg-sky-600",
  swatchB: "bg-orange-600",
  barA: "fill-sky-600",
  barB: "fill-orange-600",
  grid: "stroke-slate-200",
  axisText: "fill-slate-500 text-[10px]",
  hoverBand: "fill-slate-900/5",
  readout: "text-sm tabular-nums text-slate-600",
  tableToggle: "rounded-md border border-slate-300 bg-white px-2.5 py-1 text-sm font-medium text-slate-700 transition hover:bg-slate-50",
  tableWrap: "mt-3 overflow-x-auto rounded-md border border-slate-200",
  caption: "px-3 py-2 text-left text-xs text-slate-500",
  th: "bg-slate-50 px-3 py-2 text-left font-medium text-slate-600",
  td: "border-t border-slate-100 px-3 py-2 tabular-nums text-slate-700",
  skeleton: "animate-pulse rounded bg-slate-200 motion-reduce:animate-none",
  emptyBox: "flex h-56 flex-col items-center justify-center rounded-md border border-dashed border-slate-300 bg-slate-50 p-6 text-center",
  emptyTitle: "font-medium text-slate-700",
  emptyText: "mt-1 text-sm text-slate-500",
  errorBox: "flex h-56 flex-col items-center justify-center rounded-md border border-red-200 bg-red-50 p-6 text-center",
  errorText: "font-medium text-red-800",
  retry: "mt-3 rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-red-700",
};

type Status = "populated" | "loading" | "empty" | "error";
const STATUSES: Status[] = ["populated", "loading", "empty", "error"];

type RangeId = "7d" | "30d" | "90d";

interface Point {
  label: string;
  a: number;
  b: number;
}

interface Range {
  id: RangeId;
  label: string;
  unit: string;
  points: Point[];
}

const SERIES = { a: "New visitors", b: "Returning visitors" } as const;

const RANGES: Range[] = [
  {
    id: "7d",
    label: "7 days",
    unit: "Day",
    points: [
      { label: "Mon", a: 120, b: 80 },
      { label: "Tue", a: 135, b: 86 },
      { label: "Wed", a: 110, b: 92 },
      { label: "Thu", a: 148, b: 97 },
      { label: "Fri", a: 162, b: 118 },
      { label: "Sat", a: 190, b: 104 },
      { label: "Sun", a: 144, b: 71 },
    ],
  },
  {
    id: "30d",
    label: "30 days",
    unit: "Week",
    points: [
      { label: "Week 1", a: 820, b: 540 },
      { label: "Week 2", a: 910, b: 610 },
      { label: "Week 3", a: 1009, b: 648 },
      { label: "Week 4", a: 960, b: 702 },
    ],
  },
  {
    id: "90d",
    label: "90 days",
    unit: "Month",
    points: [
      { label: "Sep", a: 3200, b: 2100 },
      { label: "Oct", a: 3650, b: 2480 },
      { label: "Nov", a: 3980, b: 2710 },
    ],
  },
];

const fmt = (n: number) => n.toLocaleString("en-US");

/** Round an axis maximum up to 1, 2 or 5 times a power of ten so ticks are readable. */
function niceMax(max: number): number {
  if (max <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(max)));
  const unit = max / pow;
  const step = unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 5 ? 5 : 10;
  return step * pow;
}

/** One-sentence-per-series text alternative: totals and peaks. */
function summarize(points: Point[]): string {
  const part = (key: "a" | "b") => {
    const total = points.reduce((sum, p) => sum + p[key], 0);
    const peak = points.reduce((best, p) => (p[key] > best[key] ? p : best), points[0]);
    return `${SERIES[key]}: ${fmt(total)} in total, peaking at ${fmt(peak[key])} on ${peak.label}.`;
  };
  return `${part("a")} ${part("b")}`;
}

export default function ChartExample() {
  const [status, setStatus] = useState<Status>("populated");
  const [rangeId, setRangeId] = useState<RangeId>("7d");
  const [showTable, setShowTable] = useState(false);
  const titleId = useId();
  const summaryId = useId();

  const range = RANGES.find((r) => r.id === rangeId) ?? RANGES[0];
  const points = status === "empty" ? [] : range.points;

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

      <section aria-labelledby={titleId} aria-busy={status === "loading"} className={T.card}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id={titleId} className={T.title}>
              Site visitors
            </h2>
            <p className={T.subtitle}>Visits per {range.unit.toLowerCase()}, last {range.label}</p>
          </div>
          <div role="group" aria-label="Date range" className={T.rangeGroup}>
            {RANGES.map((r) => (
              <button
                key={r.id}
                type="button"
                aria-pressed={rangeId === r.id}
                onClick={() => setRangeId(r.id)}
                className={`${rangeId === r.id ? T.rangeOn : T.rangeOff} ${T.focus}`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4">
          {status === "loading" ? (
            <div role="status" className="flex h-56 items-end gap-3">
              <span className="sr-only">Loading chart…</span>
              {[40, 65, 50, 80, 60, 90, 55].map((pct, i) => (
                <div key={i} aria-hidden="true" style={{ height: `${pct}%` }} className={`flex-1 ${T.skeleton}`} />
              ))}
            </div>
          ) : status === "error" ? (
            <div role="alert" className={T.errorBox}>
              <p className={T.errorText}>Couldn&apos;t load visitor data.</p>
              <button type="button" onClick={() => setStatus("populated")} className={`${T.retry} ${T.focus}`}>
                Retry
              </button>
            </div>
          ) : points.length === 0 ? (
            <div className={T.emptyBox}>
              <p className={T.emptyTitle}>No visits in the last {range.label}</p>
              <p className={T.emptyText}>Try a longer range, or check back once traffic arrives.</p>
            </div>
          ) : (
            <>
              <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1">
                <li className={`flex items-center gap-2 ${T.legendText}`}>
                  <span aria-hidden="true" className={`h-3 w-3 ${T.swatchA}`} />
                  {SERIES.a}
                </li>
                <li className={`flex items-center gap-2 ${T.legendText}`}>
                  <span aria-hidden="true" className={`h-3 w-3 ${T.swatchB}`} />
                  {SERIES.b}
                </li>
              </ul>

              <BarChart key={range.id} points={points} titleId={titleId} summaryId={summaryId} />
              <p id={summaryId} className="sr-only">
                {summarize(points)}
              </p>

              <div className="mt-3">
                <button
                  type="button"
                  aria-pressed={showTable}
                  onClick={() => setShowTable((v) => !v)}
                  className={`${T.tableToggle} ${T.focus}`}
                >
                  {showTable ? "Hide data table" : "Show data table"}
                </button>
              </div>
              {/* Always in the DOM: visually hidden until toggled, so screen readers get the data either way. */}
              <div className={showTable ? T.tableWrap : "sr-only"}>
                <table className="w-full border-collapse text-sm">
                  <caption className={T.caption}>Site visitors per {range.unit.toLowerCase()}, last {range.label}</caption>
                  <thead>
                    <tr>
                      <th scope="col" className={T.th}>
                        {range.unit}
                      </th>
                      <th scope="col" className={T.th}>
                        {SERIES.a}
                      </th>
                      <th scope="col" className={T.th}>
                        {SERIES.b}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {points.map((p) => (
                      <tr key={p.label}>
                        <th scope="row" className={`${T.td} text-left font-medium`}>
                          {p.label}
                        </th>
                        <td className={T.td}>{fmt(p.a)}</td>
                        <td className={T.td}>{fmt(p.b)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

function BarChart({ points, titleId, summaryId }: { points: Point[]; titleId: string; summaryId: string }) {
  const [active, setActive] = useState<number | null>(null);

  const W = 480;
  const H = 220;
  const left = 40;
  const right = 8;
  const top = 10;
  const bottom = 24;
  const plotW = W - left - right;
  const plotH = H - top - bottom;

  const max = niceMax(Math.max(...points.map((p) => Math.max(p.a, p.b))));
  const ticks = [0, max / 2, max];
  const y = (v: number) => top + plotH - (v / max) * plotH;

  const band = plotW / points.length;
  const gap = 2;
  const barW = Math.min(24, (band - 16 - gap) / 2);
  const hovered = active !== null ? points[active] : undefined;

  return (
    <div>
      <svg
        role="img"
        aria-labelledby={titleId}
        aria-describedby={summaryId}
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        onMouseLeave={() => setActive(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={left} x2={W - right} y1={y(t)} y2={y(t)} strokeWidth="1" className={T.grid} />
            <text x={left - 6} y={y(t)} textAnchor="end" dominantBaseline="middle" className={T.axisText}>
              {fmt(t)}
            </text>
          </g>
        ))}
        {points.map((p, i) => {
          const cx = left + band * i + band / 2;
          return (
            <g key={p.label} onMouseEnter={() => setActive(i)}>
              <rect
                x={left + band * i}
                y={top}
                width={band}
                height={plotH}
                className={active === i ? T.hoverBand : "fill-transparent"}
              />
              <rect x={cx - barW - gap / 2} y={y(p.a)} width={barW} height={y(0) - y(p.a)} className={T.barA} />
              <rect x={cx + gap / 2} y={y(p.b)} width={barW} height={y(0) - y(p.b)} className={T.barB} />
              <text x={cx} y={H - 8} textAnchor="middle" className={T.axisText}>
                {p.label}
              </text>
            </g>
          );
        })}
      </svg>
      {/* Pointer-only convenience; keyboard and screen-reader users get the same numbers from the table. */}
      <p aria-hidden="true" className={`mt-1 min-h-[1.25rem] ${T.readout}`}>
        {hovered
          ? `${hovered.label}: ${SERIES.a} ${fmt(hovered.a)} · ${SERIES.b} ${fmt(hovered.b)}`
          : "Hover a column for exact values."}
      </p>
    </div>
  );
}
