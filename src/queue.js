// Decides which card comes next. Pure functions.
import { statusOf, MINUTE } from './srs.js';

const LEVEL_ORDER = { A1: 0, A2: 1, B1: 2, B2: 3, C1: 4, C2: 5 };

/** Undirected graph of related words (A related to B ⇒ B related to A). */
export function buildRelationGraph(entries) {
  const ids = new Set(entries.map((e) => e.id));
  const graph = new Map(entries.map((e) => [e.id, new Set()]));
  for (const e of entries) {
    for (const r of e.related || []) {
      if (!ids.has(r) || r === e.id) continue;
      graph.get(e.id).add(r);
      graph.get(r).add(e.id);
    }
  }
  return graph;
}

export function relatedIds(graph, id) {
  return [...(graph.get(id) || [])];
}

/**
 * A word only counts as "learned" with evidence: it has left the learning
 * phase and was answered correctly at least twice.
 */
export function isLearned(state) {
  return !!state && state.phase === 'review' && state.correct >= 2;
}

/** Bonus for words in the user's own IT fields (chosen in Settings). */
export const FIELD_BONUS = 3;

/**
 * Orders new (never seen) words: words from the user's chosen IT fields and
 * words connected to already learned/seen words come first, then easier
 * levels, then curated order.
 */
export function orderNewWords(entries, progress, graph, preferredFields = [], introducedToday = []) {
  const index = new Map(entries.map((e, i) => [e.id, i]));
  const preferred = new Set(preferredFields);
  const byId = new Map(entries.map((e) => [e.id, e]));
  const score = (id) => {
    let s = preferred.has(byId.get(id)?.category) ? FIELD_BONUS : 0;
    for (const r of graph.get(id) || []) {
      const p = progress.get(r);
      if (isLearned(p)) s += 2;
      else if (p && p.phase !== 'new') s += 1;
    }
    return s;
  };
  const ordered = entries
    .filter((e) => !progress.get(e.id) || progress.get(e.id).phase === 'new')
    .map((e) => ({ e, s: score(e.id), l: LEVEL_ORDER[e.level] ?? 9 }))
    .sort((a, b) => b.s - a.s || a.l - b.l || index.get(a.e.id) - index.get(b.e.id))
    .map((x) => x.e);
  if (preferred.size === 0) return ordered;

  // Fields chosen: the field with the fewest new words today comes next, so
  // fields take turns; and after every 3 words from the user's fields, one
  // word from the other categories (workplace German is useful for everyone).
  // `introducedToday` = categories of the new words already started today.
  const today = new Map();
  for (const c of introducedToday) today.set(c, (today.get(c) || 0) + 1);
  const mineToday = introducedToday.filter((c) => preferred.has(c)).length;
  const restToday = introducedToday.length - mineToday;

  const buckets = new Map([...preferred].map((c, i) => [c, { c, i, list: [] }]));
  const rest = [];
  for (const e of ordered) (buckets.get(e.category)?.list || rest).push(e);
  const fields = [...buckets.values()]
    .filter((b) => b.list.length)
    .sort((a, b) => (today.get(a.c) || 0) - (today.get(b.c) || 0) || a.i - b.i);
  const mine = [];
  for (let i = 0; fields.some((b) => i < b.list.length); i++) {
    for (const b of fields) if (i < b.list.length) mine.push(b.list[i]);
  }

  const result = [];
  let m = 0;
  let r = 0;
  let mineCount = mineToday;
  let restCount = restToday;
  while (m < mine.length || r < rest.length) {
    const restTurn = (restCount + 1) * PREFERRED_PER_GENERAL <= mineCount;
    if ((restTurn && r < rest.length) || m >= mine.length) {
      result.push(rest[r++]);
      restCount++;
    } else {
      result.push(mine[m++]);
      mineCount++;
    }
  }
  return result;
}

/** With chosen fields: 3 words from the user's fields, then 1 general word. */
export const PREFERRED_PER_GENERAL = 3;

/**
 * Builds the study queue.
 * Order: due learning cards → due difficult cards → other due reviews
 * (most overdue first) → new words (limited by the daily goal).
 * If nothing is left, learning cards due within `learnAheadMs` are offered.
 */
export function buildQueue(entries, progress, opts) {
  const {
    now,
    newLimit = 10,
    newSeenToday = 0,
    category = null,
    graph = buildRelationGraph(entries),
    learnAheadMs = 20 * MINUTE,
    preferredFields = [],
    introducedToday = [],
    orderNew = null, // optional custom ordering of new cards (e.g. sentences)
  } = opts;
  const pool = category ? entries.filter((e) => e.category === category) : entries;

  const learning = [];
  const difficult = [];
  const reviews = [];
  const ahead = [];
  for (const e of pool) {
    const p = progress.get(e.id);
    if (!p || p.phase === 'new') continue;
    if (p.due <= now) {
      if (p.phase === 'learning') learning.push({ e, p });
      else if (statusOf(p) === 'difficult') difficult.push({ e, p });
      else reviews.push({ e, p });
    } else if (p.phase === 'learning' && p.due <= now + learnAheadMs) {
      ahead.push({ e, p });
    }
  }
  const byDue = (a, b) => a.p.due - b.p.due;
  learning.sort(byDue);
  difficult.sort(byDue);
  reviews.sort(byDue);
  ahead.sort(byDue);

  const remainingNew = Math.max(0, newLimit - newSeenToday);
  const newPool = orderNew
    ? orderNew(pool.filter((e) => !progress.get(e.id) || progress.get(e.id).phase === 'new'))
    : orderNewWords(pool, progress, graph, preferredFields, introducedToday);
  const newCards = newPool.slice(0, remainingNew);

  const queue = [
    ...learning.map((x) => ({ entry: x.e, kind: 'learning' })),
    ...difficult.map((x) => ({ entry: x.e, kind: 'difficult' })),
    ...reviews.map((x) => ({ entry: x.e, kind: 'review' })),
    ...newCards.map((e) => ({ entry: e, kind: 'new' })),
  ];
  if (queue.length === 0) {
    return ahead.map((x) => ({ entry: x.e, kind: 'learning' }));
  }
  return queue;
}

/**
 * Orders new sentences so that sentences built from words the user already
 * knows come first (fewest unknown words, then easier level, then curated
 * order). This reuses learned vocabulary in new contexts.
 */
export function orderNewSentences(sentences, progress) {
  const index = new Map(sentences.map((s, i) => [s.id, i]));
  const unknown = (s) => (s.wordIds || []).filter((w) => !isLearned(progress.get(w))).length;
  const known = (s) => (s.wordIds || []).filter((w) => isLearned(progress.get(w))).length;
  return sentences
    .map((s) => ({ s, u: unknown(s), k: known(s), l: LEVEL_ORDER[s.level] ?? 9 }))
    .sort((a, b) => a.u - b.u || b.k - a.k || a.l - b.l || index.get(a.s.id) - index.get(b.s.id))
    .map((x) => x.s);
}
