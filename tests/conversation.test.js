import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VOCAB } from '../src/data/vocab.js';
import { DIALOGUES, validateDialogue, maxScore } from '../src/data/dialogues.js';
import { bestResults, pickDialogue, recordDialogue, pointsFor } from '../src/conversation.js';
import { Coach } from '../src/coach.js';
import { MemoryStore } from '../src/store.js';

const pick = (d, quality) => d.turns.map((t) => t.options.find((o) => o.quality === quality));

test('10 workplace scenarios, all complete and valid', () => {
  assert.equal(DIALOGUES.length, 10);
  const vocabIds = new Set(VOCAB.map((e) => e.id));
  assert.deepEqual(DIALOGUES.flatMap((d) => validateDialogue(d, vocabIds)), []);
  assert.equal(new Set(DIALOGUES.map((d) => d.id)).size, 10, 'unique ids');
});

test('scoring: best = 2, ok = 1, wrong = 0 per turn', () => {
  const d = DIALOGUES[0];
  assert.equal(maxScore(d), 6);
  assert.equal(pick(d, 'best').reduce((s, o) => s + pointsFor(o), 0), 6);
  assert.equal(pick(d, 'ok').reduce((s, o) => s + pointsFor(o), 0), 3);
  assert.equal(pick(d, 'wrong').reduce((s, o) => s + pointsFor(o), 0), 0);
});

test('today\'s dialogue: new scenarios first, then the weakest one', () => {
  const at = (n) => 1000 * n;
  assert.equal(pickDialogue(DIALOGUES, []).id, DIALOGUES[0].id);
  const history = DIALOGUES.map((d, i) => ({ deck: 'dialogue', dialogueId: d.id, score: 6, max: 6, at: at(i) }));
  history.push({ deck: 'dialogue', dialogueId: DIALOGUES[4].id, score: 2, max: 6, at: at(20) });
  // DIALOGUES[4] has a perfect run too, so all are 6/6 → the one played longest ago
  assert.equal(pickDialogue(DIALOGUES, history).id, DIALOGUES[0].id);
  // only a weak run for DIALOGUES[7]
  const weak = history.filter((h) => h.dialogueId !== DIALOGUES[7].id);
  weak.push({ deck: 'dialogue', dialogueId: DIALOGUES[7].id, score: 1, max: 6, at: at(30) });
  assert.equal(pickDialogue(DIALOGUES, weak).id, DIALOGUES[7].id);
  assert.equal(pickDialogue(DIALOGUES, history.slice(0, 3)).id, DIALOGUES[3].id, 'first unplayed');
});

test('a finished dialogue is saved with score; best result is kept', async () => {
  const store = new MemoryStore();
  const coach = await new Coach(VOCAB, store).load();
  const d = DIALOGUES[1];
  await recordDialogue(coach, d, pick(d, 'ok'));
  await recordDialogue(coach, d, pick(d, 'best'));
  await recordDialogue(coach, d, pick(d, 'wrong'));
  const best = bestResults(await store.getHistory());
  assert.deepEqual({ score: best.get(d.id).score, max: best.get(d.id).max }, { score: 6, max: 6 });
  assert.equal(coach.eventsToday('dialogue').length, 3);
  assert.equal(coach.stats().streak, 1, 'conversation practice keeps the streak');
});

test('dialogue titles in Persian contain no Latin text (avoids broken RTL line wraps)', () => {
  for (const d of DIALOGUES) assert.ok(!/[A-Za-z]/.test(d.titleFa), d.id);
});

test('own written replies are scored: best 2, almost/free 1, wrong 0', async () => {
  const coach = await new Coach(VOCAB, new MemoryStore()).load();
  const d = DIALOGUES[0];
  const ev = await recordDialogue(coach, d, [
    { quality: 'best', own: true }, { quality: 'almost', own: true }, { quality: 'free', own: true },
  ]);
  assert.equal(ev.score, 4);
  assert.deepEqual(ev.qualities, ['best', 'almost', 'free']);
});
