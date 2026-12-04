import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VOCAB } from '../src/data/vocab.js';
import { SENTENCES } from '../src/data/sentences.js';
import { Coach } from '../src/coach.js';
import { MemoryStore } from '../src/store.js';
import { orderNewSentences } from '../src/queue.js';
import { schedule, newCardState, Rating, MINUTE } from '../src/srs.js';
import {
  buildQuiz, seededRandom, checkTyped, normalizeGerman, acceptedAnswers, difficultyWeight,
  weightedPick, recordAnswer, recordQuizFinished, quizScore,
} from '../src/quiz.js';

const START = new Date(2026, 0, 15, 10, 0, 0).getTime();

function started(ids, extra = {}) {
  const m = new Map();
  for (const id of ids) {
    let s = schedule(newCardState(id), Rating.GOOD, START);
    s = schedule(s, Rating.GOOD, START + 10 * MINUTE);
    m.set(id, { ...s, ...extra });
  }
  return m;
}

const someWords = VOCAB.slice(0, 12).map((e) => e.id);
const someSentences = SENTENCES.slice(0, 4).map((s) => s.id);

test('quiz uses only cards the user has started', () => {
  const progress = started([...someWords, ...someSentences]);
  const q = buildQuiz(VOCAB, SENTENCES, progress, { count: 8, rng: seededRandom(7) });
  assert.equal(q.length, 8);
  const allowed = new Set([...someWords, ...someSentences]);
  for (const x of q) assert.ok(allowed.has(x.cardId), x.cardId);
  assert.ok(q.some((x) => x.deck === 'sentences'), 'includes sentences');
});

test('no quiz before at least 3 cards were started', () => {
  assert.deepEqual(buildQuiz(VOCAB, SENTENCES, started(['server', 'client'])), []);
});

test('multiple-choice questions have 4 different options including the answer', () => {
  const progress = started([...someWords, ...someSentences]);
  for (let seed = 1; seed < 20; seed++) {
    for (const q of buildQuiz(VOCAB, SENTENCES, progress, { rng: seededRandom(seed) })) {
      if (!q.options) continue;
      assert.equal(q.options.length, 4);
      assert.equal(new Set(q.options.map((o) => o.text)).size, 4, 'no duplicate texts');
      assert.ok(q.options.some((o) => o.id === q.answerId));
    }
  }
});

test('the same seed gives the same quiz (reproducible)', () => {
  const progress = started(someWords);
  const a = buildQuiz(VOCAB, SENTENCES, progress, { rng: seededRandom(3) });
  const b = buildQuiz(VOCAB, SENTENCES, progress, { rng: seededRandom(3) });
  assert.deepEqual(a, b);
});

test('difficult words are asked more often', () => {
  const progress = started(someWords);
  const hard = someWords[0];
  progress.set(hard, { ...progress.get(hard), lapses: 3, incorrect: 4, ease: 1.5 });
  assert.ok(difficultyWeight(progress.get(hard)) > difficultyWeight(progress.get(someWords[1])) * 3);
  let hits = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const picked = weightedPick(someWords, (id) => difficultyWeight(progress.get(id)), 3, seededRandom(seed));
    if (picked.includes(hard)) hits++;
  }
  // 3 of 12 picked uniformly would be ~25 %; a difficult word must be far above that
  assert.ok(hits > 120, `difficult word picked only ${hits}/200 times`);
});

test('typed answers: article, case, umlauts and one typo are tolerated', () => {
  assert.equal(normalizeGerman('Die Bereitstellung'), 'bereitstellung');
  assert.equal(checkTyped('bereitstellung', 'die Bereitstellung'), 'correct');
  assert.equal(checkTyped('Die BEREITSTELLUNG', 'die Bereitstellung'), 'correct');
  assert.equal(checkTyped('Pruefen', 'prüfen'), 'correct');
  assert.equal(checkTyped('Bereitstelung', 'die Bereitstellung'), 'almost');
  assert.equal(checkTyped('Server', 'die Bereitstellung'), 'wrong');
  assert.equal(checkTyped('', 'die Bereitstellung'), 'wrong');
});

test('typed answers: every variant of "A / B (C)" entries is accepted', () => {
  assert.deepEqual(acceptedAnswers('der Entwickler / die Entwicklerin'), ['entwickler', 'entwicklerin']);
  assert.ok(acceptedAnswers('der Haltepunkt (Breakpoint)').includes('breakpoint'));
  assert.equal(checkTyped('Breakpoint', 'der Haltepunkt (Breakpoint)'), 'correct');
  assert.equal(checkTyped('Entwicklerin', 'der Entwickler / die Entwicklerin'), 'correct');
});

async function decks() {
  const store = new MemoryStore();
  const shared = { progress: new Map(), history: [], settings: null };
  const words = await new Coach(VOCAB, store, () => START + 3 * 86400000, { deck: 'words', shared }).load();
  const sentences = new Coach(SENTENCES, store, words.clock, {
    deck: 'sentences', goalKey: 'sentenceGoal', shared,
    orderNew: (pool, c) => orderNewSentences(pool, c.progress),
  });
  return { words, sentences, store };
}

test('a wrong quiz answer counts as forgetting the card; a correct one changes nothing', async () => {
  const d = await decks();
  for (const [id, s] of started(['server', 'client'])) d.words.progress.set(id, s);
  const before = d.words.stateOf('server');
  await recordAnswer({ deck: 'words', cardId: 'server' }, true, d);
  assert.deepEqual(d.words.stateOf('server'), before);
  await recordAnswer({ deck: 'words', cardId: 'client' }, false, d);
  const after = d.words.stateOf('client');
  assert.equal(after.lapses, 1);
  assert.equal(after.phase, 'learning');
  assert.equal(after.incorrect, 1);
});

test('a finished quiz is saved and counts for today', async () => {
  const d = await decks();
  const answers = [{ cardId: 'a', correct: true }, { cardId: 'b', correct: false }, { cardId: 'c', correct: true }];
  assert.deepEqual(quizScore(answers), { correct: 2, total: 3, percent: 67 });
  await recordQuizFinished(d.words, answers);
  const ev = d.words.eventsToday('quiz');
  assert.equal(ev.length, 1);
  assert.equal(ev[0].correct, 2);
  assert.deepEqual(ev[0].wrongIds, ['b']);
  assert.equal((await d.store.getHistory()).length, 1, 'persisted');
  assert.equal(d.words.stats().streak, 1, 'a quiz keeps the streak alive');
  assert.equal(d.words.newSeenToday(), 0, 'but is not a new word');
});

test('words whose English hint gives the answer away are never typing questions', async () => {
  const { isTypeable } = await import('../src/quiz.js');
  const byId = (id) => VOCAB.find((e) => e.id === id);
  assert.equal(isTypeable(byId('software')), false, 'die Software / software');
  assert.equal(isTypeable(byId('server')), false, 'der Server / server');
  assert.equal(isTypeable(byId('bereitstellung')), true, 'die Bereitstellung / deployment');
  assert.equal(isTypeable(byId('kuemmern')), false, 'phrases are not typed');
  const progress = started(VOCAB.map((e) => e.id));
  for (let seed = 1; seed < 30; seed++) {
    for (const q of buildQuiz(VOCAB, SENTENCES, progress, { rng: seededRandom(seed) })) {
      if (q.type === 'type-de') assert.ok(isTypeable(VOCAB.find((e) => e.id === q.cardId)), q.cardId);
    }
  }
});
