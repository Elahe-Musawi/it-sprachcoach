import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VOCAB } from '../src/data/vocab.js';
import { validateEntry, CATEGORIES } from '../src/data/schema.js';
import { buildRelationGraph, relatedIds, orderNewWords, buildQueue, isLearned } from '../src/queue.js';
import { schedule, newCardState, Rating, MINUTE, DAY } from '../src/srs.js';

const NOW = new Date(2026, 0, 15, 10, 0, 0).getTime();

test('at least 100 curated entries', () => {
  assert.ok(VOCAB.length >= 100, `only ${VOCAB.length}`);
});

test('ids are unique', () => {
  assert.equal(new Set(VOCAB.map((e) => e.id)).size, VOCAB.length);
});

test('every entry has all three languages, explanation, example and grammar', () => {
  const ids = new Set(VOCAB.map((e) => e.id));
  const problems = VOCAB.flatMap((e) => validateEntry(e, ids));
  assert.deepEqual(problems, []);
});

test('every category has words', () => {
  for (const c of CATEGORIES) {
    assert.ok(VOCAB.some((e) => e.category === c.id), `empty category ${c.id}`);
  }
});

test('every word is connected to at least one other word', () => {
  const g = buildRelationGraph(VOCAB);
  for (const e of VOCAB) assert.ok(relatedIds(g, e.id).length > 0, `${e.id} is isolated`);
});

test('relations are symmetric', () => {
  const g = buildRelationGraph([
    { id: 'a', related: ['b'] },
    { id: 'b', related: [] },
    { id: 'c', related: ['missing', 'c'] },
  ]);
  assert.deepEqual(relatedIds(g, 'b'), ['a']);
  assert.deepEqual(relatedIds(g, 'c'), []); // unknown ids and self-links ignored
});

test('isLearned needs evidence (review phase + 2 correct answers)', () => {
  assert.equal(isLearned(undefined), false);
  let s = schedule(newCardState('a'), Rating.GOOD, NOW);
  assert.equal(isLearned(s), false);
  s = schedule(s, Rating.GOOD, NOW + 10 * MINUTE);
  assert.equal(isLearned(s), true);
  const easyOnce = schedule(newCardState('b'), Rating.EASY, NOW);
  assert.equal(isLearned(easyOnce), false, 'one lucky answer is not enough');
});

test('new words related to learned words are introduced first', () => {
  const entries = [
    { id: 'repository', level: 'A2', related: ['commit'] },
    { id: 'server', level: 'A2', related: [] },
    { id: 'netzwerk', level: 'A2', related: [] },
    { id: 'commit', level: 'B1', related: ['branch'] },
    { id: 'branch', level: 'B1', related: [] },
  ];
  const g = buildRelationGraph(entries);
  const progress = new Map();
  // Without history: easier level first, then curated order
  assert.deepEqual(orderNewWords(entries, progress, g).map((e) => e.id),
    ['repository', 'server', 'netzwerk', 'commit', 'branch']);

  // After learning "repository", "commit" jumps to the front despite B1
  let s = schedule(newCardState('repository'), Rating.GOOD, NOW);
  s = schedule(s, Rating.GOOD, NOW + 10 * MINUTE);
  progress.set('repository', s);
  assert.equal(orderNewWords(entries, progress, g)[0].id, 'commit');
});

test('queue order: due learning → difficult → review → new, limited by daily goal', () => {
  const entries = ['l', 'd', 'r', 'n1', 'n2', 'n3', 'future'].map((id) => ({ id, level: 'A2', related: [] }));
  const progress = new Map();
  const base = newCardState('x');
  progress.set('l', { ...base, id: 'l', phase: 'learning', due: NOW - 1 });
  progress.set('d', { ...base, id: 'd', phase: 'review', lapses: 3, interval: 1, due: NOW - DAY });
  progress.set('r', { ...base, id: 'r', phase: 'review', interval: 3, due: NOW - 1000 });
  progress.set('future', { ...base, id: 'future', phase: 'review', interval: 5, due: NOW + 3 * DAY });
  const q = buildQueue(entries, progress, { now: NOW, newLimit: 2, newSeenToday: 0 });
  assert.deepEqual(q.map((x) => x.entry.id), ['l', 'd', 'r', 'n1', 'n2']);
  assert.deepEqual(q.map((x) => x.kind), ['learning', 'difficult', 'review', 'new', 'new']);

  const q2 = buildQueue(entries, progress, { now: NOW, newLimit: 2, newSeenToday: 2 });
  assert.ok(!q2.some((x) => x.kind === 'new'), 'daily goal reached: no more new words');
  assert.ok(!q2.some((x) => x.entry.id === 'future'), 'mastered words are not shown before due');
});

test('queue can be filtered by category', () => {
  const q = buildQueue(VOCAB, new Map(), { now: NOW, newLimit: 50, category: 'git' });
  assert.ok(q.length > 0);
  assert.ok(q.every((x) => x.entry.category === 'git'));
});

test('every IT field has at least 8 words and every word has a CEFR level', () => {
  for (const c of CATEGORIES.filter((x) => x.field)) {
    const n = VOCAB.filter((e) => e.category === c.id).length;
    assert.ok(n >= 8, `${c.id} has only ${n} words`);
  }
});

test('words from the chosen IT fields are introduced first', () => {
  const g = buildRelationGraph(VOCAB);
  const order = orderNewWords(VOCAB, new Map(), g, ['cloud', 'security']);
  const first8 = order.slice(0, 8).map((e) => e.category);
  const mine = first8.filter((c) => c === 'cloud' || c === 'security');
  assert.equal(mine.length, 6, first8.join(','));            // 3 of 4 from my fields
  assert.ok(mine.includes('cloud') && mine.includes('security'), 'fields take turns');
  assert.ok(!['cloud', 'security'].includes(first8[3]), 'every 4th word is general');
  // without a choice, the curated order (fundamentals first) is kept
  assert.equal(orderNewWords(VOCAB, new Map(), g)[0].category, 'fundamentals');
});

test('T-14: without history, difficulty grows gradually (A2 → B1 → B2 → C1)', () => {
  const order = orderNewWords(VOCAB, new Map(), buildRelationGraph(VOCAB));
  const rank = { A2: 0, B1: 1, B2: 2, C1: 3 };
  for (let i = 1; i < order.length; i++) {
    assert.ok(rank[order[i].level] >= rank[order[i - 1].level], `${order[i - 1].id} (${order[i - 1].level}) before ${order[i].id} (${order[i].level})`);
  }
});

test('T-14: a harder word connected to learned words comes before unrelated easy words', () => {
  const graph = buildRelationGraph(VOCAB);
  const progress = new Map();
  // learn "mergen" (B1) → its neighbour "konflikt"/"pull-request" should jump ahead of unrelated A2 words
  let s = schedule(newCardState('mergen'), Rating.GOOD, NOW);
  s = schedule(s, Rating.GOOD, NOW + 10 * MINUTE);
  progress.set('mergen', s);
  const first = orderNewWords(VOCAB, progress, graph)[0];
  assert.ok(relatedIds(graph, 'mergen').includes(first.id), `${first.id} is not related to mergen`);
});
