import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Coach } from '../src/coach.js';
import { MemoryStore } from '../src/store.js';
import { VOCAB } from '../src/data/vocab.js';
import { Rating, MINUTE, DAY } from '../src/srs.js';

const START = new Date(2026, 0, 15, 10, 0, 0).getTime();

function clock(start = START) {
  let t = start;
  const fn = () => t;
  fn.advance = (ms) => { t += ms; };
  return fn;
}

test('progress survives a restart (new Coach, same store)', async () => {
  const store = new MemoryStore();
  const c1 = await new Coach(VOCAB, store, clock()).load();
  const first = c1.next();
  await c1.rate(first.entry.id, Rating.GOOD);

  const c2 = await new Coach(VOCAB, store, clock()).load();
  assert.equal(c2.stateOf(first.entry.id).phase, 'learning');
  assert.equal(c2.history.length, 1);
  assert.equal(c2.history[0].cardId, first.entry.id);
  assert.equal(c2.history[0].wasNew, true);
});

test('every rating is written to the review history', async () => {
  const store = new MemoryStore();
  const ck = clock();
  const c = await new Coach(VOCAB, store, ck).load();
  const id = c.next().entry.id;
  await c.rate(id, Rating.AGAIN);
  ck.advance(MINUTE);
  await c.rate(id, Rating.GOOD);
  ck.advance(10 * MINUTE);
  await c.rate(id, Rating.GOOD);
  const h = await store.getHistory();
  assert.deepEqual(h.map((x) => x.rating), [Rating.AGAIN, Rating.GOOD, Rating.GOOD]);
  const s = c.stateOf(id);
  assert.equal(s.correct, 2);
  assert.equal(s.incorrect, 1);
  assert.equal(s.reviews, 3);
});

test('if saving fails, memory state is not changed (no fake progress)', async () => {
  const store = new MemoryStore();
  store.recordReview = async () => { throw new Error('disk full'); };
  const c = await new Coach(VOCAB, store, clock()).load();
  const id = c.next().entry.id;
  await assert.rejects(c.rate(id, Rating.GOOD));
  assert.equal(c.progress.has(id), false);
  assert.equal(c.history.length, 0);
});

test('daily goal limits new words and is configurable', async () => {
  const ck = clock();
  const c = await new Coach(VOCAB, new MemoryStore(), ck).load();
  await c.updateSettings({ dailyGoal: 3 });
  for (let i = 0; i < 3; i++) {
    const n = c.queue().find((x) => x.kind === 'new');
    await c.rate(n.entry.id, Rating.EASY);
  }
  assert.equal(c.newSeenToday(), 3);
  assert.ok(!c.queue().some((x) => x.kind === 'new'));
  ck.advance(DAY);
  assert.ok(c.queue().some((x) => x.kind === 'new'), 'new words again the next day');
});

test('stats are computed from real data (all zero at start)', async () => {
  const ck = clock();
  const c = await new Coach(VOCAB, new MemoryStore(), ck).load();
  let st = c.stats();
  assert.equal(st.started, 0);
  assert.equal(st.streak, 0);
  assert.equal(st.reviewsToday, 0);
  assert.equal(st.accuracy, null);
  assert.equal(st.new, VOCAB.length);

  const id = c.next().entry.id;
  await c.rate(id, Rating.GOOD);
  st = c.stats();
  assert.equal(st.started, 1);
  assert.equal(st.learning, 1);
  assert.equal(st.newToday, 1);
  assert.equal(st.streak, 1);
  assert.equal(st.week.at(-1).count, 1);
  assert.equal(st.accuracy, 100);
});

test('streak counts consecutive days and breaks after a missed day', async () => {
  const ck = clock();
  const c = await new Coach(VOCAB, new MemoryStore(), ck).load();
  for (let d = 0; d < 3; d++) {
    await c.rate(c.next().entry.id, Rating.GOOD);
    ck.advance(DAY);
  }
  // day 4, nothing done yet today: streak from yesterday still shown
  assert.equal(c.stats().streak, 3);
  ck.advance(DAY); // missed a whole day
  assert.equal(c.stats().streak, 0);
});

test('a word can be manually reset to "new"', async () => {
  const c = await new Coach(VOCAB, new MemoryStore(), clock()).load();
  const id = c.next().entry.id;
  await c.rate(id, Rating.EASY);
  assert.notEqual(c.statusOf(id), 'new');
  await c.resetWord(id);
  assert.equal(c.statusOf(id), 'new');
  const c2 = await new Coach(VOCAB, c.store, clock()).load();
  assert.equal(c2.statusOf(id), 'new', 'reset is persisted');
});

test('backup export → import restores everything', async () => {
  const c = await new Coach(VOCAB, new MemoryStore(), clock()).load();
  await c.updateSettings({ dailyGoal: 15, speechRate: 0.7 });
  await c.rate(c.next().entry.id, Rating.GOOD);
  await c.rate(c.next().entry.id, Rating.EASY);
  const backup = JSON.parse(JSON.stringify(await c.exportBackup()));

  const other = await new Coach(VOCAB, new MemoryStore(), clock()).load();
  await other.importBackup(backup);
  assert.equal(other.settings.dailyGoal, 15);
  assert.equal(other.history.length, 2);
  assert.deepEqual([...other.progress.keys()].sort(), [...c.progress.keys()].sort());
});

test('importing an invalid file is rejected and keeps existing data', async () => {
  const c = await new Coach(VOCAB, new MemoryStore(), clock()).load();
  await c.rate(c.next().entry.id, Rating.GOOD);
  await assert.rejects(c.importBackup({ hello: 'world' }));
  assert.equal(c.history.length, 1);
});

test('chosen IT fields are saved and change which new words come first', async () => {
  const store = new MemoryStore();
  const c = await new Coach(VOCAB, store, clock()).load();
  await c.updateSettings({ fields: ['devops'] });
  assert.equal(c.next().entry.category, 'devops');
  const c2 = await new Coach(VOCAB, store, clock()).load();
  assert.deepEqual(c2.settings.fields, ['devops']);
});

test('with two chosen fields, new words rotate between them and include general words', async () => {
  const c = await new Coach(VOCAB, new MemoryStore(), clock()).load();
  await c.updateSettings({ fields: ['devops', 'cloud'], dailyGoal: 8 });
  const cats = [];
  for (let i = 0; i < 8; i++) {
    const n = c.next();
    assert.equal(n.kind, 'new');
    cats.push(n.entry.category);
    await c.rate(n.entry.id, Rating.EASY);
  }
  const count = (x) => cats.filter((c2) => c2 === x).length;
  assert.equal(count('devops'), 3, cats.join(','));
  assert.equal(count('cloud'), 3, cats.join(','));
  assert.equal(cats.length - count('devops') - count('cloud'), 2, 'two general words');
  for (let i = 1; i < 3; i++) assert.notEqual(cats[i], cats[i - 1], 'fields alternate');
});
