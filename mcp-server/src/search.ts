// Ranked keyword search over patterns and recipes. Pure: takes documents, returns hits.
//
// Matching is on whole words (after light stemming), never on substrings, so a short query
// word cannot match inside an unrelated longer one. Each query term is weighted by how rare
// it is across the corpus, so a word that appears in every document contributes almost nothing.

export type DocKind = "pattern" | "recipe";

export interface SearchDoc {
  kind: DocKind;
  id: string;
  title: string;
  category?: string;
  summary: string;
  /** Text fields with the weight a match in that field is worth. */
  fields: Array<{ text: string; weight: number }>;
}

export interface SearchHit {
  kind: DocKind;
  id: string;
  title: string;
  category?: string;
  summary: string;
  score: number;
  matched_terms: string[];
}

export interface SearchOptions {
  kind?: DocKind | "all";
  category?: string;
  limit?: number;
}

const STOPWORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "build", "by", "can", "create", "do", "for", "from",
  "has", "have", "how", "i", "in", "is", "it", "its", "make", "me", "my", "need", "of", "on", "or",
  "our", "please", "should", "show", "some", "that", "the", "their", "this", "to", "want", "we",
  "when", "where", "which", "with", "you", "your",
]);

/**
 * Words people use that are not the pattern's own vocabulary, mapped to the pattern ids they mean.
 * Every id here must exist in the knowledge base (enforced by check:integrity and a unit test).
 */
export const SYNONYMS: Record<string, string[]> = {
  popup: ["modal"],
  dialog: ["modal", "confirm-dialog"],
  overlay: ["modal", "drawer"],
  lightbox: ["modal"],
  snackbar: ["toast"],
  alert: ["toast", "error-state"],
  notification: ["toast", "notification-center"],
  inbox: ["notification-center"],
  bell: ["notification-center"],
  spinner: ["loading"],
  skeleton: ["loading"],
  placeholder: ["loading", "empty-state"],
  blank: ["empty-state"],
  failure: ["error-state"],
  retry: ["error-state"],
  grid: ["table", "product-card"],
  datagrid: ["table"],
  list: ["table"],
  rows: ["table"],
  paging: ["pagination"],
  paginated: ["pagination"],
  feed: ["infinite-scroll"],
  lazy: ["infinite-scroll"],
  signin: ["login"],
  signup: ["login"],
  auth: ["login"],
  authentication: ["login"],
  password: ["login"],
  cart: ["checkout"],
  payment: ["checkout"],
  purchase: ["checkout"],
  catalog: ["product-card"],
  navbar: ["header"],
  topbar: ["header"],
  nav: ["header", "sidebar"],
  navigation: ["header", "sidebar", "breadcrumb"],
  menu: ["dropdown-menu", "sidebar"],
  kebab: ["dropdown-menu"],
  actions: ["dropdown-menu", "bulk-actions"],
  admin: ["crud", "dashboard"],
  management: ["crud"],
  manage: ["crud"],
  edit: ["crud", "form"],
  delete: ["confirm-dialog", "crud"],
  destructive: ["confirm-dialog"],
  confirmation: ["confirm-dialog"],
  input: ["form"],
  field: ["form"],
  validation: ["form"],
  autocomplete: ["combobox"],
  typeahead: ["combobox"],
  select: ["combobox"],
  picker: ["date-picker", "combobox"],
  calendar: ["date-picker"],
  date: ["date-picker"],
  upload: ["file-upload"],
  dropzone: ["file-upload"],
  attachment: ["file-upload"],
  wizard: ["stepper"],
  multistep: ["stepper"],
  steps: ["stepper"],
  crumbs: ["breadcrumb"],
  shortcut: ["command-palette"],
  launcher: ["command-palette"],
  spotlight: ["command-palette"],
  sheet: ["drawer"],
  panel: ["drawer"],
  offcanvas: ["drawer"],
  hint: ["tooltip"],
  hover: ["tooltip"],
  kpi: ["stat-card"],
  metric: ["stat-card"],
  metrics: ["stat-card"],
  analytics: ["dashboard", "chart", "stat-card"],
  graph: ["chart"],
  visualization: ["chart"],
  initials: ["avatar"],
  photo: ["avatar"],
  tag: ["badge"],
  chip: ["badge"],
  pill: ["badge"],
  status: ["badge"],
  multiselect: ["bulk-actions"],
  batch: ["bulk-actions"],
  selection: ["bulk-actions"],
  preferences: ["settings"],
  account: ["settings", "profile"],
  welcome: ["onboarding"],
  tour: ["onboarding"],
};

/** Reduce a word to a rough stem so plural / verb forms meet ("filters", "filtering" -> "filter"). */
export function stem(word: string): string {
  let w = word;
  if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.length > 5 && w.endsWith("ing")) w = w.slice(0, -3);
  else if (w.length > 4 && w.endsWith("ed")) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1);
  return w;
}

/** Lowercased word tokens, stemmed. Hyphenated ids yield their parts ("empty-state" -> empty, state). */
export function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).map(stem);
}

/** Query terms worth matching: tokens minus stopwords and duplicates. */
export function queryTerms(query: string): string[] {
  const raw = query.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  const terms = raw.filter((w) => !STOPWORDS.has(w)).map(stem);
  return [...new Set(terms)];
}

// A term matches a token when the stems are equal, or one is a prefix of the other and the
// shared part is long enough to be meaningful ("paginat" ~ "pagination").
function termMatchesToken(term: string, token: string): boolean {
  if (term === token) return true;
  const shorter = term.length <= token.length ? term : token;
  const longer = term.length <= token.length ? token : term;
  return shorter.length >= 5 && longer.startsWith(shorter);
}

interface IndexedDoc {
  doc: SearchDoc;
  fields: Array<{ tokens: Set<string>; weight: number }>;
  allTokens: Set<string>;
}

export interface SearchIndex {
  docs: IndexedDoc[];
  patternIds: Set<string>;
}

export function buildIndex(docs: SearchDoc[]): SearchIndex {
  const indexed = docs.map((doc) => {
    const fields = doc.fields.map((f) => ({ tokens: new Set(tokenize(f.text)), weight: f.weight }));
    const allTokens = new Set<string>();
    for (const f of fields) for (const t of f.tokens) allTokens.add(t);
    return { doc, fields, allTokens };
  });
  return {
    docs: indexed,
    patternIds: new Set(docs.filter((d) => d.kind === "pattern").map((d) => d.id)),
  };
}

/** Whether a set of stemmed tokens contains a query term (exact stem, or a meaningful shared prefix). */
export function setHasTerm(tokens: Set<string>, term: string): boolean {
  if (tokens.has(term)) return true;
  if (term.length < 5) return false;
  for (const token of tokens) if (termMatchesToken(term, token)) return true;
  return false;
}

const SYNONYM_WEIGHT = 8;
const DEFAULT_LIMIT = 8;

export function search(index: SearchIndex, query: string, options: SearchOptions = {}): SearchHit[] {
  const terms = queryTerms(query);
  if (terms.length === 0) return [];
  const kind = options.kind ?? "all";
  const limit = Math.max(1, options.limit ?? DEFAULT_LIMIT);

  // Rarity weight per term, computed over the whole corpus so filters do not change ranking.
  const total = index.docs.length;
  const rarity = new Map<string, number>();
  for (const term of terms) {
    let containing = 0;
    for (const d of index.docs) if (setHasTerm(d.allTokens, term)) containing++;
    rarity.set(term, Math.log(1 + total / (1 + containing)));
  }

  // Raw (unstemmed) query words drive the synonym table, which is keyed by what people type.
  const rawWords = new Set(query.toLowerCase().match(/[a-z0-9]+/g) ?? []);
  const synonymTargets = new Map<string, string[]>();
  for (const word of rawWords) {
    for (const id of SYNONYMS[word] ?? []) {
      if (!index.patternIds.has(id)) continue;
      synonymTargets.set(id, [...(synonymTargets.get(id) ?? []), word]);
    }
  }

  const hits: SearchHit[] = [];
  for (const d of index.docs) {
    if (kind !== "all" && d.doc.kind !== kind) continue;
    if (options.category && d.doc.category !== options.category) continue;

    let score = 0;
    const matched = new Set<string>();
    for (const term of terms) {
      let fieldScore = 0;
      for (const f of d.fields) if (setHasTerm(f.tokens, term)) fieldScore += f.weight;
      if (fieldScore > 0) {
        score += fieldScore * (rarity.get(term) ?? 1);
        matched.add(term);
      }
    }
    if (d.doc.kind === "pattern") {
      for (const word of synonymTargets.get(d.doc.id) ?? []) {
        score += SYNONYM_WEIGHT;
        matched.add(word);
      }
    }
    if (score > 0) {
      hits.push({
        kind: d.doc.kind,
        id: d.doc.id,
        title: d.doc.title,
        ...(d.doc.category ? { category: d.doc.category } : {}),
        summary: d.doc.summary,
        score: Math.round(score * 100) / 100,
        matched_terms: [...matched].sort(),
      });
    }
  }

  return hits
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
    .slice(0, limit);
}

/** Synonym targets that are not real pattern ids. Empty when the table is consistent. */
export function unknownSynonymTargets(patternIds: Iterable<string>): Array<{ word: string; id: string }> {
  const known = new Set(patternIds);
  const unknown: Array<{ word: string; id: string }> = [];
  for (const [word, ids] of Object.entries(SYNONYMS)) {
    for (const id of ids) if (!known.has(id)) unknown.push({ word, id });
  }
  return unknown;
}

/** Closest known ids to a mistyped one, by edit distance and shared prefix. */
export function suggestIds(input: string, known: string[], max = 3): string[] {
  const needle = input.toLowerCase().trim();
  if (!needle) return [];
  const scored = known
    .map((id) => {
      const distance = editDistance(needle, id);
      const contains = id.includes(needle) || needle.includes(id);
      return { id, distance, contains };
    })
    .filter((s) => s.contains || s.distance <= Math.max(2, Math.floor(s.id.length / 3)))
    .sort((a, b) => Number(b.contains) - Number(a.contains) || a.distance - b.distance || a.id.localeCompare(b.id));
  return scored.slice(0, max).map((s) => s.id);
}

function editDistance(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = prev[j];
      prev[j] = Math.min(above + 1, prev[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return prev[b.length];
}
