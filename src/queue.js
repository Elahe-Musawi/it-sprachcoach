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

/**
 * Orders new (never seen) words so that words connected to already
 * learned/seen words come first, then easier levels, then curated order.
 */
export function orderNewWords(entries, progress, graph) {
  const index = new Map(entries.map((e, i) => [e.id, i]));
  const score = (id) => {
    let s = 0;
    for (const r of graph.get(id) || []) {
      const p = progress.get(r);
      if (isLearned(p)) s += 2;
      else if (p && p.phase !== 'new') s += 1;
    }
    return s;
  };
  return entries
    .filter((e) => !progress.get(e.id) || progress.get(e.id).phase === 'new')
    .map((e) => ({ e, s: score(e.id), l: LEVEL_ORDER[e.level] ?? 9 }))
    .sort((a, b) => b.s - a.s || a.l - b.l || index.get(a.e.id) - index.get(b.e.id))
    .map((x) => x.e);
}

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
  const newCards = orderNewWords(pool, progress, graph).slice(0, remainingNew);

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
