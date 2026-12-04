import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VOCAB } from '../src/data/vocab.js';
import { SENTENCES } from '../src/data/sentences.js';
import { Coach } from '../src/coach.js';
import { MemoryStore } from '../src/store.js';
import { orderNewSentences } from '../src/queue.js';
import { Rating, MINUTE, DAY } from '../src/srs.js';
import { sessionPlan, todaySummary, STEP_FILTERS } from '../src/session.js';
import { recordQuizFinished } from '../src/quiz.js';
import { recordDialogue } from '../src/conversation.js';
import { DIALOGUES } from '../src/data/dialogues.js';

const stepOf = (plan, id) => plan.steps.find((s) => s.id === id);

const START = new Date(2026, 0, 15, 9, 0, 0).getTime();

async function decks(store = new MemoryStore()) {
  let t = START;
  const clock = () => t;
  clock.advance = (ms) => { t += ms; };
  const shared = { progress: new Map(), history: [], settings: null };
  const words = await new Coach(VOCAB, store, clock, { deck: 'words', shared }).load();
  const sentences = new Coach(SENTENCES, store, clock, {
    deck: 'sentences', goalKey: 'sentenceGoal', shared,
    orderNew: (pool, c) => orderNewSentences(pool, c.progress),
  });
  await words.updateSettings({ dailyGoal: 3, sentenceGoal: 2 });
  return { words, sentences, clock, store };
}

/** Studies one step the way the session screen does, until its queue is empty. */
async function study(coach, filter, clock) {
  for (let guard = 0; guard < 200; guard++) {
    const item = coach.queue().find(filter);
    if (!item) return;
    if (item.kind === 'learning' && coach.stateOf(item.entry.id).due > clock()) clock.advance(10 * MINUTE);
    await coach.rate(item.entry.id, Rating.GOOD);
  }
  throw new Error('step never finished');
}

test('first day: no reviews yet, so the session starts with new words', async () => {
  const { words, sentences } = await decks();
  const plan = sessionPlan(words, sentences, { quizPossible: false });
  assert.equal(plan.steps[0].done, true, 'nothing to review');
  assert.equal(plan.current.id, 'new');
  assert.equal(plan.steps[1].count, 3);
});

test('a full day: new words → sentences → conversation → quiz → finished', async () => {
  const { words, sentences, clock } = await decks();
  await study(words, STEP_FILTERS.new, clock);
  let plan = sessionPlan(words, sentences);
  assert.equal(plan.current.id, 'sentences');

  await study(sentences, STEP_FILTERS.sentences, clock);
  plan = sessionPlan(words, sentences);
  assert.equal(plan.current.id, 'conversation');

  const d = DIALOGUES[0];
  await recordDialogue(words, d, d.turns.map((turn) => turn.options.find((o) => o.quality === 'best')));
  plan = sessionPlan(words, sentences);
  assert.equal(plan.current.id, 'quiz');

  await recordQuizFinished(words, [{ cardId: 'x', correct: true }]);
  plan = sessionPlan(words, sentences);
  assert.equal(plan.finished, true);

  const sum = todaySummary(words, sentences);
  assert.equal(sum.newWords, 3);
  assert.equal(sum.newSentences, 2);
  assert.deepEqual(sum.quiz, { correct: 1, total: 1 });
  assert.deepEqual(sum.dialogue, { id: d.id, score: 6, max: 6 });
});

test('next day: due reviews come first, and the session adapts to yesterday', async () => {
  const { words, sentences, clock } = await decks();
  await study(words, STEP_FILTERS.new, clock);
  clock.advance(DAY);
  const plan = sessionPlan(words, sentences);
  assert.equal(plan.current.id, 'review');
  assert.equal(plan.current.count, 3, "yesterday's 3 words are due");
  assert.equal(plan.steps[1].count, 3, 'and 3 new words are waiting');
});

test('a step can be skipped; the session is resumable from stored data', async () => {
  const store = new MemoryStore();
  const a = await decks(store);
  const skipped = new Set(['new']);
  assert.equal(sessionPlan(a.words, a.sentences, { skipped }).current.id, 'sentences');
  await a.words.rate(a.words.next().entry.id, Rating.EASY);

  const b = await decks(store); // app closed and opened again
  const plan = sessionPlan(b.words, b.sentences);
  assert.equal(plan.current.id, 'new');
  assert.equal(plan.current.count, 2, 'one of three new words already done');
});

test('quiz step is skipped automatically when there is nothing to quiz yet', async () => {
  const { words, sentences } = await decks();
  const plan = sessionPlan(words, sentences, { skipped: new Set(['new', 'sentences', 'conversation']), quizPossible: false });
  assert.equal(stepOf(plan, 'quiz').unavailable, true);
  assert.equal(plan.finished, true);
});

test('on the first day the empty review step is marked idle, not done', async () => {
  const { words, sentences } = await decks();
  const plan = sessionPlan(words, sentences, { quizPossible: false });
  assert.equal(plan.steps[0].idle, true);
  assert.equal(plan.started, false);
  assert.equal(plan.realTotal, 3, 'only new words, sentences and conversation count');
  assert.equal(plan.realDone, 0);
});
