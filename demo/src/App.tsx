import {
  Suspense,
  lazy,
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type FormEvent,
  type LazyExoticComponent,
  type ReactNode,
} from "react";
import patternsIndex from "../../patterns/index.json";
import recipesIndex from "../../recipes/index.json";
// The planner is the same pure module the MCP server's plan_ui tool runs.
import { planUi, type UiPlan } from "../../mcp-server/src/planner";
import { buildIndex, search, type SearchDoc } from "../../mcp-server/src/search";
import { formatRoute, parseRoute, TABS, VARIANT_KEYS, type Route, type Tab, type VariantKey } from "./route";

interface PatternMeta {
  id: string;
  title: string;
  category: string;
  when_to_use: string;
  tags: string[];
  composes: string[];
  related: string[];
  states: string[];
  a11y: string[];
  stack: string;
  examples: string[];
}
interface RecipeMeta {
  task: string;
  title: string;
  patterns: string[];
  tags: string[];
}

const patterns = patternsIndex as PatternMeta[];
const recipes = recipesIndex as RecipeMeta[];
const patternIds = patterns.map((p) => p.id);
const patternById = new Map(patterns.map((p) => [p.id, p]));
const DEFAULT_ID = patternById.has("table") ? "table" : patternIds[0];

// Examples, their raw source and the docs are loaded on demand: one chunk per file, so the
// first paint does not pay for every variant of every pattern.
const componentLoaders = import.meta.glob("../../patterns/*/examples/*.tsx") as Record<
  string,
  () => Promise<{ default: ComponentType }>
>;
const sourceLoaders = import.meta.glob("../../patterns/*/examples/*.tsx", {
  query: "?raw",
  import: "default",
}) as Record<string, () => Promise<string>>;
const docLoaders = import.meta.glob("../../patterns/*/pattern.md", {
  query: "?raw",
  import: "default",
}) as Record<string, () => Promise<string>>;

const VARIANT_LABEL: Record<VariantKey, string> = {
  standard: "Standard",
  brutalism: "Brutalism",
  glass: "Glass",
  neon: "Neon",
  neumorphism: "Neumorphism",
};

function idFromPath(path: string): string {
  const m = path.match(/patterns\/([^/]+)\//);
  return m ? m[1] : path;
}
function variantFromPath(path: string): VariantKey {
  const file = (path.split("/").pop() ?? "").replace(/\.tsx$/, "").toLowerCase();
  return file !== "standard" && (VARIANT_KEYS as readonly string[]).includes(file) ? (file as VariantKey) : "standard";
}

// pattern id -> variant -> glob path
const examplePaths = new Map<string, Partial<Record<VariantKey, string>>>();
for (const path of Object.keys(componentLoaders)) {
  const id = idFromPath(path);
  const entry = examplePaths.get(id) ?? {};
  entry[variantFromPath(path)] = path;
  examplePaths.set(id, entry);
}
const docPaths = new Map(Object.keys(docLoaders).map((path) => [idFromPath(path), path]));

const lazyCache = new Map<string, LazyExoticComponent<ComponentType>>();
function lazyExample(path: string): LazyExoticComponent<ComponentType> {
  let component = lazyCache.get(path);
  if (!component) {
    component = lazy(componentLoaders[path]);
    lazyCache.set(path, component);
  }
  return component;
}

const CATEGORY_ORDER = ["page", "navigation", "data-display", "form", "feedback", "auth", "commerce", "primitive"];
const catRank = (c: string) => {
  const i = CATEGORY_ORDER.indexOf(c);
  return i < 0 ? CATEGORY_ORDER.length : i;
};

// Sidebar filter: the server's search over the same fields the index.json carries.
const sidebarIndex = buildIndex(
  patterns.map(
    (p): SearchDoc => ({
      kind: "pattern",
      id: p.id,
      title: p.title,
      category: p.category,
      summary: p.when_to_use,
      fields: [
        { text: p.id, weight: 10 },
        { text: p.title, weight: 6 },
        { text: p.tags.join(" "), weight: 5 },
        { text: p.when_to_use, weight: 3 },
        { text: p.category, weight: 2 },
      ],
    })
  )
);

function stripFrontmatter(md: string): string {
  const m = md.match(/^---[\s\S]*?---\r?\n/);
  return (m ? md.slice(m[0].length) : md).trim();
}

/** Load a text asset on demand. `null` path means there is nothing to load. */
function useText(loader: (() => Promise<string>) | undefined, key: string) {
  const [state, setState] = useState<{ key: string; text?: string; error?: string }>({ key });
  useEffect(() => {
    let cancelled = false;
    if (!loader) {
      setState({ key });
      return;
    }
    setState({ key });
    loader().then(
      (text) => {
        if (!cancelled) setState({ key, text });
      },
      (err: unknown) => {
        if (!cancelled) setState({ key, error: err instanceof Error ? err.message : String(err) });
      }
    );
    return () => {
      cancelled = true;
    };
  }, [loader, key]);
  // A result that belongs to a previous key is stale, not the answer for this one.
  return state.key === key ? state : { key };
}

function readHash(): string {
  return typeof window === "undefined" ? "" : window.location.hash;
}

function useRoute(): [Route, (route: Route) => void] {
  const [route, setRoute] = useState<Route>(() => parseRoute(readHash(), patternIds, DEFAULT_ID));
  useEffect(() => {
    const onHashChange = () => setRoute(parseRoute(readHash(), patternIds, DEFAULT_ID));
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);
  const navigate = (next: Route) => {
    const hash = formatRoute(next);
    if (window.location.hash === hash) setRoute(next);
    else window.location.hash = hash;
  };
  return [route, navigate];
}

type Theme = "light" | "dark";

function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>("light");
  // Read the saved / system preference after mount; storage can be unavailable (private mode).
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem("aap-theme");
    } catch {
      saved = null;
    }
    if (saved === "dark" || saved === "light") setTheme(saved);
    else if (window.matchMedia?.("(prefers-color-scheme: dark)").matches) setTheme("dark");
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);
  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try {
      window.localStorage.setItem("aap-theme", next);
    } catch {
      // Not persisted; the toggle still works for this visit.
    }
  };
  return [theme, toggle];
}

export default function App() {
  const [route, navigate] = useRoute();
  const [theme, toggleTheme] = useTheme();
  const [filter, setFilter] = useState("");
  const [navOpen, setNavOpen] = useState(false);

  const visibleIds = useMemo(() => {
    if (!filter.trim()) return null;
    return new Set(search(sidebarIndex, filter, { limit: patterns.length }).map((h) => h.id));
  }, [filter]);

  const grouped = useMemo(() => {
    const byCat = new Map<string, PatternMeta[]>();
    for (const p of patterns) {
      if (visibleIds && !visibleIds.has(p.id)) continue;
      if (!byCat.has(p.category)) byCat.set(p.category, []);
      byCat.get(p.category)!.push(p);
    }
    return [...byCat.entries()].sort((a, b) => catRank(a[0]) - catRank(b[0]));
  }, [visibleIds]);

  const go = (next: Route) => {
    navigate(next);
    setNavOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {navOpen && (
        <button
          aria-label="Close navigation"
          onClick={() => setNavOpen(false)}
          className="fixed inset-0 z-20 bg-slate-900/50 md:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform dark:border-slate-800 dark:bg-slate-900 md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          navOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="border-b border-slate-200 px-4 py-4 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-sm font-bold tracking-tight">awesome-agent-patterns</h1>
            <button
              onClick={toggleTheme}
              aria-pressed={theme === "dark"}
              className="rounded-md px-2 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-800"
            >
              {theme === "dark" ? "Light" : "Dark"}
            </button>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {patterns.length} patterns · {recipes.length} recipes
          </p>
          <label className="mt-3 block">
            <span className="sr-only">Filter patterns</span>
            <input
              type="search"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter patterns…"
              className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-950"
            />
          </label>
        </div>
        <nav aria-label="Patterns" className="flex-1 overflow-y-auto px-2 py-3">
          <div className="mb-3 space-y-1">
            <NavButton active={route.kind === "planner"} tone="sky" onClick={() => go({ kind: "planner", query: "" })}>
              Planner
            </NavButton>
            <NavButton active={route.kind === "recipes"} tone="sky" onClick={() => go({ kind: "recipes" })}>
              Recipes
            </NavButton>
          </div>
          {grouped.length === 0 && (
            <p className="px-2 py-4 text-sm text-slate-500 dark:text-slate-400">No pattern matches “{filter}”.</p>
          )}
          {grouped.map(([cat, items]) => (
            <div key={cat} className="mb-3">
              <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{cat}</div>
              {items.map((p) => (
                <NavButton
                  key={p.id}
                  active={route.kind === "pattern" && route.id === p.id}
                  onClick={() => go({ kind: "pattern", id: p.id, variant: "standard", tab: "preview" })}
                >
                  {p.title}
                </NavButton>
              ))}
            </div>
          ))}
        </nav>
        <div className="border-t border-slate-200 p-3 dark:border-slate-800">
          <a
            href="https://mcprush.com/to/awesome-agent-patterns-mcp?ref=badge"
            target="_blank"
            rel="noopener noreferrer"
            className="block overflow-hidden rounded-lg ring-1 ring-slate-200 transition hover:ring-slate-400 dark:ring-slate-700"
          >
            <img
              src="https://mcprush.com/badge/awesome-agent-patterns-mcp/card.svg"
              alt="awesome-agent-patterns MCP server"
              width={380}
              height={200}
              loading="lazy"
              className="block h-auto w-full"
            />
          </a>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900 md:hidden">
          <button
            onClick={() => setNavOpen(true)}
            aria-expanded={navOpen}
            className="rounded-md px-2.5 py-1.5 text-sm font-medium ring-1 ring-slate-300 dark:ring-slate-700"
          >
            Menu
          </button>
          <span className="truncate text-sm font-semibold">awesome-agent-patterns</span>
        </div>
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
          {route.kind === "recipes" && <RecipesView navigate={go} />}
          {route.kind === "planner" && <PlannerView query={route.query} navigate={go} />}
          {route.kind === "pattern" && <PatternView route={route} navigate={go} />}
        </div>
      </main>
    </div>
  );
}

function NavButton({
  active,
  tone = "slate",
  onClick,
  children,
}: {
  active: boolean;
  tone?: "slate" | "sky";
  onClick: () => void;
  children: ReactNode;
}) {
  const idle =
    tone === "sky"
      ? "font-medium text-sky-700 hover:bg-sky-50 dark:text-sky-300 dark:hover:bg-slate-800"
      : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800";
  const on =
    tone === "sky" ? "bg-sky-600 font-medium text-white" : "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900";
  return (
    <button
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`block w-full rounded-md px-2 py-1.5 text-left text-sm ${active ? on : idle}`}
    >
      {children}
    </button>
  );
}

function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: "slate" | "sky" | "amber" }) {
  const tones = {
    slate: "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    sky: "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300",
    amber: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  };
  return <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

function PatternLink({ id, navigate }: { id: string; navigate: (r: Route) => void }) {
  if (!patternById.has(id)) return <Badge>{id}</Badge>;
  return (
    <button
      onClick={() => navigate({ kind: "pattern", id, variant: "standard", tab: "preview" })}
      className="rounded bg-sky-100 px-2 py-0.5 text-xs font-medium text-sky-700 hover:bg-sky-200 dark:bg-sky-950 dark:text-sky-300 dark:hover:bg-sky-900"
    >
      {id}
    </button>
  );
}

function PatternView({
  route,
  navigate,
}: {
  route: Extract<Route, { kind: "pattern" }>;
  navigate: (r: Route) => void;
}) {
  const meta = patternById.get(route.id);
  const paths = examplePaths.get(route.id) ?? {};
  const available = VARIANT_KEYS.filter((v) => paths[v]);
  const current: VariantKey = paths[route.variant] ? route.variant : available[0] ?? "standard";
  const examplePath = paths[current];
  const docPath = docPaths.get(route.id);

  const source = useText(
    route.tab === "code" && examplePath ? sourceLoaders[examplePath] : undefined,
    `code:${examplePath ?? ""}`
  );
  const doc = useText(route.tab === "docs" && docPath ? docLoaders[docPath] : undefined, `doc:${docPath ?? ""}`);

  if (!meta) return <p>Unknown pattern.</p>;
  const Example = examplePath ? lazyExample(examplePath) : null;
  const setTab = (tab: Tab) => navigate({ ...route, variant: current, tab });
  const setVariant = (variant: VariantKey) => navigate({ ...route, variant });

  return (
    <div>
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <h2 className="text-2xl font-bold">{meta.title}</h2>
        <Badge tone="sky">{meta.category}</Badge>
        <code className="text-xs text-slate-400">{meta.id}</code>
      </div>
      <p className="mb-4 text-slate-600 dark:text-slate-400">{meta.when_to_use}</p>

      <div className="mb-3 flex flex-wrap gap-1.5">
        {meta.states.map((s) => (
          <Badge key={s}>{s}</Badge>
        ))}
      </div>
      {(meta.composes.length > 0 || meta.related.length > 0) && (
        <div className="mb-4 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
          {meta.composes.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold uppercase tracking-wide">Composes</span>
              {meta.composes.map((id) => (
                <PatternLink key={id} id={id} navigate={navigate} />
              ))}
            </div>
          )}
          {meta.related.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold uppercase tracking-wide">Related</span>
              {meta.related.map((id) => (
                <PatternLink key={id} id={id} navigate={navigate} />
              ))}
            </div>
          )}
        </div>
      )}

      {available.length > 1 && (
        <div className="mb-4 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Variant</span>
          {available.map((v) => (
            <button
              key={v}
              onClick={() => setVariant(v)}
              aria-pressed={current === v}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                current === v
                  ? "bg-fuchsia-600 text-white"
                  : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-800"
              }`}
            >
              {VARIANT_LABEL[v]}
            </button>
          ))}
        </div>
      )}

      <div className="mb-4 flex gap-1 border-b border-slate-200 dark:border-slate-800">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            aria-pressed={route.tab === t}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium capitalize ${
              route.tab === t
                ? "border-slate-900 text-slate-900 dark:border-slate-100 dark:text-slate-100"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {route.tab === "preview" && (
        // Examples are designed on a white surface, so the preview stays white in dark mode.
        <div className="rounded-lg border border-slate-200 bg-white p-6 text-slate-900 dark:border-slate-700">
          {Example ? (
            <Suspense fallback={<p className="text-sm text-slate-500">Loading example…</p>}>
              <Example key={examplePath} />
            </Suspense>
          ) : (
            <p className="text-slate-500">No example for this variant.</p>
          )}
        </div>
      )}
      {route.tab === "code" && (
        <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-950 p-4 text-xs leading-relaxed text-slate-100 dark:border-slate-700">
          <code>{source.error ? `// failed to load source: ${source.error}` : source.text ?? "// loading…"}</code>
        </pre>
      )}
      {route.tab === "docs" && (
        <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-5 text-sm leading-relaxed text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
          {doc.error
            ? `Failed to load docs: ${doc.error}`
            : doc.text !== undefined
              ? stripFrontmatter(doc.text)
              : docPath
                ? "Loading…"
                : "No docs."}
        </pre>
      )}
    </div>
  );
}

function RecipesView({ navigate }: { navigate: (r: Route) => void }) {
  return (
    <div>
      <h2 className="mb-1 text-2xl font-bold">Recipes</h2>
      <p className="mb-6 text-slate-600 dark:text-slate-400">
        Common UI tasks mapped to an ordered set of patterns to compose.
      </p>
      <div className="space-y-4">
        {recipes.map((r) => (
          <div
            key={r.task}
            className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-lg font-semibold">{r.title}</h3>
              <code className="text-xs text-slate-400">{r.task}</code>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {r.patterns.map((p, i) => (
                <span key={p} className="flex items-center gap-1.5">
                  {i > 0 && <span className="text-slate-300 dark:text-slate-600">→</span>}
                  <PatternLink id={p} navigate={navigate} />
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const PLAN_EXAMPLES = ["product list page", "user management admin", "settings page", "multi-step signup wizard"];

function PlannerView({ query, navigate }: { query: string; navigate: (r: Route) => void }) {
  const [draft, setDraft] = useState(query);
  useEffect(() => setDraft(query), [query]);

  const plan: UiPlan | null = useMemo(
    () => (query.trim() ? planUi(query, patterns as Parameters<typeof planUi>[1], recipes) : null),
    [query]
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    navigate({ kind: "planner", query: draft.trim() });
  };

  return (
    <div>
      <h2 className="mb-1 text-2xl font-bold">Planner</h2>
      <p className="mb-4 text-slate-600 dark:text-slate-400">
        Describe a screen and see the pattern set an agent gets from the <code>plan_ui</code> tool. This runs the
        server&apos;s planner in your browser on titles, tags and summaries only; the server also indexes the full
        docs, so its ranking can differ slightly.
      </p>
      <form onSubmit={submit} className="mb-3 flex flex-col gap-2 sm:flex-row">
        <label className="flex-1">
          <span className="sr-only">Describe the UI to build</span>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="e.g. admin page to manage users"
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-900"
          />
        </label>
        <button
          type="submit"
          className="rounded-md bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
        >
          Plan
        </button>
      </form>
      <div className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        <span>Try:</span>
        {PLAN_EXAMPLES.map((example) => (
          <button
            key={example}
            onClick={() => navigate({ kind: "planner", query: example })}
            className="rounded-full px-2.5 py-1 ring-1 ring-slate-300 hover:bg-slate-200 dark:ring-slate-700 dark:hover:bg-slate-800"
          >
            {example}
          </button>
        ))}
      </div>

      {plan && plan.source === "none" && (
        <p className="rounded-lg border border-slate-200 bg-white p-5 text-sm dark:border-slate-800 dark:bg-slate-900">
          Nothing in the knowledge base matches “{query}”. Matching is on English keywords: try naming the kind of
          screen or component.
        </p>
      )}

      {plan && plan.source !== "none" && (
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Badge tone={plan.source === "recipe" ? "sky" : "amber"}>
                {plan.source === "recipe" ? "curated recipe" : "composed from search"}
              </Badge>
              {plan.recipe && (
                <span className="text-sm font-semibold">
                  {plan.recipe.title} <code className="ml-1 text-xs font-normal text-slate-400">{plan.recipe.task}</code>
                </span>
              )}
            </div>
            <ol className="space-y-2">
              {plan.patterns.map((p, i) => (
                <li key={p.id} className="flex gap-3 text-sm">
                  <span className="w-5 shrink-0 text-right tabular-nums text-slate-400">{i + 1}</span>
                  <span className="min-w-0">
                    <PatternLink id={p.id} navigate={navigate} />
                    <span className="ml-2 text-slate-600 dark:text-slate-400">{p.when_to_use}</span>
                    <span className="block text-xs text-slate-400">{p.reason}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Checklist title="States to handle" items={plan.states_to_handle} />
            <Checklist title="Accessibility checklist" items={plan.a11y_checklist} />
          </div>

          {plan.other_recipes.length > 0 && (
            <div className="text-sm text-slate-600 dark:text-slate-400">
              <span className="font-semibold">Other recipes that partly match:</span>{" "}
              {plan.other_recipes.map((r) => r.title).join(" · ")}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Checklist({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-slate-500">None declared by these patterns.</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {items.map((item) => (
            <Badge key={item}>{item}</Badge>
          ))}
        </div>
      )}
    </div>
  );
}
