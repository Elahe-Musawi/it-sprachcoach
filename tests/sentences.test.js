import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VOCAB } from '../src/data/vocab.js';
import { SENTENCES, SITUATIONS, validateSentence } from '../src/data/sentences.js';
import { Coach } from '../src/coach.js';
import { MemoryStore } from '../src/store.js';
import { orderNewSentences } from '../src/queue.js';
import { schedule, newCardState, Rating, MINUTE, DAY } from '../src/srs.js';
import { sentenceBackHtml, sentenceFrontHtml } from '../src/views/render.js';

const START = new Date(2026, 0, 15, 10, 0, 0).getTime();
function clock(start = START) {
  let t = start;
  const fn = () => t;
  fn.advance = (ms) => { t += ms; };
  return fn;
}

/** Word coach + sentence coach sharing one store and one in-memory state. */
async function decks(store = new MemoryStore(), ck = clock()) {
  const shared = { progress: new Map(), history: [], settings: null };
  const words = await new Coach(VOCAB, store, ck, { deck: 'words', shared }).load();
  const sentences = new Coach(SENTENCES, store, ck, {
    deck: 'sentences',
    goalKey: 'sentenceGoal',
    shared,
    orderNew: (pool, c) => orderNewSentences(pool, c.progress),
  });
  return { words, sentences, store, ck };
}

function learn(progress, id) {
  let s = schedule(newCardState(id), Rating.GOOD, START);
  s = schedule(s, Rating.GOOD, START + 10 * MINUTE);
  progress.set(id, s);
}

test('at least 40 curated sentences, at least 5 per situation', () => {
  assert.ok(SENTENCES.length >= 40, `only ${SENTENCES.length}`);
  for (const c of SITUATIONS) {
    const n = SENTENCES.filter((s) => s.category === c.id).length;
    assert.ok(n >= 5, `${c.id}: only ${n}`);
  }
});

test('sentence ids are unique and never collide with word ids', () => {
  const ids = SENTENCES.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  const wordIds = new Set(VOCAB.map((e) => e.id));
  assert.deepEqual(ids.filter((id) => wordIds.has(id)), []);
});

test('every sentence is complete: 3 languages, context, grammar, key words, valid word links', () => {
  const vocabIds = new Set(VOCAB.map((e) => e.id));
  assert.deepEqual(SENTENCES.flatMap((s) => validateSentence(s, vocabIds)), []);
});

test('sentence cards: Persian is rtl, German is ltr', () => {
  for (const s of SENTENCES) {
    const html = sentenceFrontHtml(s) + sentenceBackHtml(s);
    for (const m of html.matchAll(/<span class="(fa|de|en)[^"]*" dir="(rtl|ltr)"/g)) {
      assert.equal(m[2], m[1] === 'fa' ? 'rtl' : 'ltr', s.id);
    }
    assert.ok(html.includes('dir="rtl" lang="fa"'));
  }
});

test('sentences built from already learned words come first', () => {
  const progress = new Map();
  const before = orderNewSentences(SENTENCES, progress)[0];
  // learn all words of a sentence that is NOT first yet
  const target = SENTENCES.find((s) => s.id !== before.id && s.wordIds.length >= 3);
  for (const w of target.wordIds) learn(progress, w);
  assert.equal(orderNewSentences(SENTENCES, progress)[0].id, target.id);
});

test('words and sentences have separate daily goals', async () => {
  const { words, sentences } = await decks();
  await words.updateSettings({ dailyGoal: 2, sentenceGoal: 2 });
  for (let i = 0; i < 2; i++) await words.rate(words.next().entry.id, Rating.EASY);
  assert.ok(!words.queue().some((x) => x.kind === 'new'), 'word goal reached');
  assert.equal(sentences.newSeenToday(), 0, 'sentence goal is not used up by words');
  assert.equal(sentences.queue().filter((x) => x.kind === 'new').length, 2);
});

test('sentence progress is saved and survives a restart', async () => {
  const store = new MemoryStore();
  const a = await decks(store);
  const first = a.sentences.next().entry.id;
  await a.sentences.rate(first, Rating.GOOD);
  const b = await decks(store);
  assert.equal(b.sentences.stateOf(first).phase, 'learning');
  assert.equal(b.sentences.deckHistory().length, 1);
  assert.equal(b.words.deckHistory().length, 0, 'not counted as a word review');
});

test('streak and weekly activity include sentence practice', async () => {
  const { words, sentences } = await decks();
  await sentences.rate(sentences.next().entry.id, Rating.GOOD);
  const ws = words.stats();
  assert.equal(ws.streak, 1);
  assert.equal(ws.week.at(-1).count, 1);
  assert.equal(ws.newToday, 0, 'but word goal counts words only');
});

test('learning a word in one deck is visible to the other deck immediately', async () => {
  const { words, sentences } = await decks();
  const target = SENTENCES.find((s) => s.wordIds.length === 1);
  const w = target.wordIds[0];
  await words.rate(w, Rating.GOOD);
  assert.equal(sentences.progress.get(w).phase, 'learning');
});

test('reviews saved before this version (no deck field) still count as words', async () => {
  const store = new MemoryStore();
  await store.recordReview({ ...newCardState('server'), phase: 'learning', due: START }, {
    cardId: 'server', rating: 2, at: START, wasNew: true,
  });
  const { words, sentences } = await decks(store);
  assert.equal(words.newSeenToday(), 1);
  assert.equal(sentences.newSeenToday(), 0);
});

test('sentence reviews follow SM-2: due again later, not shown before', async () => {
  const { sentences, ck } = await decks();
  const id = sentences.next().entry.id;
  await sentences.rate(id, Rating.EASY);
  assert.ok(!sentences.queue().some((x) => x.entry.id === id));
  ck.advance(5 * DAY);
  assert.equal(sentences.queue()[0].entry.id, id, 'due review comes before new sentences');
});
