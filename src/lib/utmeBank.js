/**
 * UTME CBT question bank + session helpers.
 *
 * The bank is static: public/utme/index.json lists subjects, and each subject
 * lives in public/utme/<slug>.json (topics, years, passages, questions).
 * Questions whose maths, tables or diagrams can't be shown as plain text carry
 * pre-cropped pictures in public/utme/img/<slug>/ (diagrams are watermarked).
 *
 * Question shape (compact keys keep the files small):
 *   id  "topic-number"      t  topic index        y  exam year
 *   s   stem (markdown **bold**)                   si [file, w, h] stem picture
 *   o   option texts                               oi [[file, w, h] | null] option pictures
 *   a   correct option index                       k  official key when our review differs
 *   e   explanation                                p  passage id     block 1 = whole question is a picture
 */
import { api } from "./api";

const BASE = (import.meta.env.VITE_UTME_BASE || "/utme").replace(/\/$/, "");
const cache = new Map();

export const ENGLISH = "use-of-english";
/** JAMB UTME: English 60, every other subject 40; 180 questions in 2 hours. */
export const JAMB_COUNT = (slug) => (slug === ENGLISH ? 60 : 40);
export const JAMB_SECONDS_PER_QUESTION = 7200 / 180;

export function imgUrl(slug, file) {
  return `${BASE}/img/${slug}/${file}`;
}

export async function loadIndex() {
  if (cache.has("index")) return cache.get("index");
  const p = fetch(`${BASE}/index.json`).then((r) => {
    if (!r.ok) throw new Error("The question bank couldn't load. Check your connection and try again.");
    return r.json();
  });
  cache.set("index", p);
  p.catch(() => cache.delete("index"));
  return p;
}

export async function loadSubject(slug) {
  if (cache.has(slug)) return cache.get(slug);
  const p = fetch(`${BASE}/${slug}.json`).then((r) => {
    if (!r.ok) throw new Error("This subject couldn't load. Check your connection and try again.");
    return r.json();
  });
  cache.set(slug, p);
  p.catch(() => cache.delete(slug));
  return p;
}

function shuffle(arr, rnd = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Keep passage questions together and in order, so comprehension reads properly. */
function groupByPassage(list) {
  const groups = [];
  const byPassage = new Map();
  for (const q of list) {
    if (q.p == null) { groups.push([q]); continue; }
    if (!byPassage.has(q.p)) { const g = []; byPassage.set(q.p, g); groups.push(g); }
    byPassage.get(q.p).push(q);
  }
  return groups;
}

/**
 * Pick questions for one subject.
 *  mode "topic": only the chosen topics (all topics when none chosen), shuffled
 *  mode "year":  one exam year, in paper order (topic order inside the year)
 *  mode "mixed": anything in the subject, shuffled
 */
export function pickQuestions(subject, { mode, topics = [], year, count, shuffleOptions = false }) {
  let pool = subject.questions;
  if (mode === "topic" && topics.length) {
    const set = new Set(topics.map(Number));
    pool = pool.filter((q) => set.has(q.t));
  }
  if (mode === "year" && year) pool = pool.filter((q) => q.y === Number(year));
  let picked;
  if (mode === "year") {
    picked = pool.slice(0, count || pool.length);
  } else {
    const groups = shuffle(groupByPassage(pool));
    picked = [];
    for (const g of groups) {
      if (picked.length >= count) break;
      // take a whole passage set when it fits; otherwise take what still fits
      picked.push(...g.slice(0, Math.max(0, count - picked.length)));
    }
  }
  return picked.map((q) => {
    const item = { ...q, slug: subject.slug, key: `${subject.slug}:${q.id}` };
    if (shuffleOptions && !q.block && !q.oi && q.o.length >= 2 && !q.o.some(looksPositional)) {
      const order = shuffle(q.o.map((_, i) => i));
      item.o = order.map((i) => q.o[i]);
      item.a = order.indexOf(q.a);
      if (q.k != null) item.k = order.indexOf(q.k);
    }
    return item;
  });
}

/** "All of the above" style options must keep their place. */
function looksPositional(text) {
  return /\b(all|none|both) of the (above|options|foregoing)\b|^(a|b|c|d) and (b|c|d|e)\b|\babove\b/i.test(text || "");
}

export function scoreSession(session, answers) {
  const per = session.subjects.map((s) => {
    const qs = session.questions.filter((q) => q.slug === s.slug);
    const correct = qs.filter((q) => answers[q.key] === q.a).length;
    return { slug: s.slug, name: s.name, total: qs.length, correct, score: qs.length ? Math.round((correct / qs.length) * 100) : 0 };
  });
  const total = per.reduce((n, s) => n + s.total, 0);
  const correct = per.reduce((n, s) => n + s.correct, 0);
  return { per, total, correct, score: per.reduce((n, s) => n + s.score, 0), maxScore: per.length * 100 };
}

export function formatClock(sec) {
  if (sec == null) return "--:--";
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

// ── in-progress session (survives a refresh) ────────────────────────────────
const LIVE_KEY = "ac.utme.live";
export const liveSession = {
  get() {
    try { return JSON.parse(sessionStorage.getItem(LIVE_KEY) || "null"); } catch { return null; }
  },
  set(v) {
    try { sessionStorage.setItem(LIVE_KEY, JSON.stringify(v)); } catch { /* storage full: keep going in memory */ }
  },
  clear() { sessionStorage.removeItem(LIVE_KEY); },
};

// ── history (API, with a local fallback when offline) ───────────────────────
const LOCAL_KEY = "ac.utme.history";
function localHistory() {
  try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]"); } catch { return []; }
}

export const utmeApi = {
  async list() {
    try {
      return await api("/utme/attempts?pageSize=30");
    } catch (e) {
      if (e.status) throw e;
      const items = localHistory();
      return { items, total: items.length, stats: null, offline: true, error: e.message };
    }
  },
  async save(body) {
    try {
      return await api("/utme/attempts", { method: "POST", body: JSON.stringify(body) });
    } catch (e) {
      if (e.status) throw e;
      const row = { ...body, id: `local-${Date.now()}`, createdAt: new Date().toISOString(), local: true,
        total: body.subjects.reduce((n, s) => n + s.total, 0), correct: body.subjects.reduce((n, s) => n + s.correct, 0),
        score: body.subjects.reduce((n, s) => n + s.score, 0), maxScore: body.subjects.length * 100 };
      delete row.answers;
      localStorage.setItem(LOCAL_KEY, JSON.stringify([row, ...localHistory()].slice(0, 30)));
      return row;
    }
  },
  remove(id) {
    if (String(id).startsWith("local-")) {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(localHistory().filter((r) => r.id !== id)));
      return Promise.resolve({ ok: true });
    }
    return api(`/utme/attempts/${id}`, { method: "DELETE" });
  },
};
