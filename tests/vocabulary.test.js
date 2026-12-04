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
