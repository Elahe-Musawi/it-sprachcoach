// Quiz engine (pure functions). Questions are built only from cards the user
// has already started, and difficult cards are picked more often.
import { statusOf } from './srs.js';

/** Small seeded random generator, so tests are reproducible. */
export function seededRandom(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export function shuffle(list, rng = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Higher = shown more often: forgotten, hard and still-learning cards. */
export function difficultyWeight(state) {
  if (!state) return 1;
  let w = 1;
  w += state.lapses * 2;
  w += state.incorrect;
  if (state.ease < 2.3) w += 1;
  const st = statusOf(state);
  if (st === 'learning') w += 1;
  if (st === 'difficult') w += 3;
  if (st === 'known') w = Math.max(1, w - 1);
  return w;
}

/** Weighted sampling without replacement. */
export function weightedPick(items, weightOf, n, rng = Math.random) {
  const pool = items.map((it) => ({ it, w: Math.max(0.0001, weightOf(it)) }));
  const out = [];
  while (out.length < n && pool.length) {
    const total = pool.reduce((sum, x) => sum + x.w, 0);
    let r = rng() * total;
    let idx = 0;
    while (idx < pool.length - 1 && r >= pool[idx].w) { r -= pool[idx].w; idx++; }
    out.push(pool[idx].it);
    pool.splice(idx, 1);
  }
  return out;
}

// ───────────── Typed answers ─────────────

const ARTICLE = /^(der|die|das|den|dem|des|ein|eine|einen)\s+/;

/** Lower-case, ä→ae …, no punctuation, no leading article. */
export function normalizeGerman(text) {
  return String(text)
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[.,!?;:"'„“()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(ARTICLE, '');
}

/** All accepted spellings of a vocabulary entry ("der A / die B (C)" → A, B, C). */
export function acceptedAnswers(de) {
  const parts = [];
  const inParens = [...de.matchAll(/\(([^)]+)\)/g)].map((m) => m[1]);
  const withoutParens = de.replace(/\([^)]*\)/g, ' ');
  for (const p of [...withoutParens.split('/'), ...inParens]) {
    const n = normalizeGerman(p);
    if (n) parts.push(n);
  }
  return [...new Set(parts)];
}

export function levenshtein(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return dp[a.length][b.length];
}

/**
 * Checks a typed German answer.
 * @returns {'correct'|'almost'|'wrong'} "almost" = one typo (counted as correct)
 */
export function checkTyped(input, de) {
  const given = normalizeGerman(input);
  if (!given) return 'wrong';
  const answers = acceptedAnswers(de);
  if (answers.includes(given)) return 'correct';
  if (answers.some((a) => a.length > 4 && levenshtein(a, given) <= 1)) return 'almost';
  return 'wrong';
}

// ───────────── Building a quiz ─────────────

const TYPEABLE_POS = new Set(['noun', 'verb', 'adj', 'adv']);

/**
 * A word is asked as "type the German word" only if the English hint does not
 * give the answer away (e.g. "die Software" / "software" is not typeable).
 */
export function isTypeable(w) {
  if (!TYPEABLE_POS.has(w.pos)) return false;
  const answers = acceptedAnswers(w.de);
  const hints = w.en.split(/[,;/()]/).map((h) => normalizeGerman(h.replace(/^to\s+/i, ''))).filter(Boolean);
  return !answers.some((a) => hints.some((h) => h === a || levenshtein(h, a) <= 2 || a.includes(h) || h.includes(a)));
}

function distractors(target, candidates, field, n, rng) {
  const seen = new Set([target[field]]);
  const sameGroup = shuffle(candidates.filter((c) => c.category === target.category), rng);
  const others = shuffle(candidates.filter((c) => c.category !== target.category), rng);
  const out = [];
  for (const c of [...sameGroup, ...others]) {
    if (out.length >= n) break;
    if (c.id === target.id || seen.has(c[field])) continue;
    seen.add(c[field]);
    out.push(c);
  }
  return out;
}

function choiceQuestion(type, card, deck, prompt, promptLang, answerField, answerLang, pool, rng) {
  const wrong = distractors(card, pool, answerField, 3, rng);
  const options = shuffle([card, ...wrong], rng).map((c) => ({ id: c.id, text: c[answerField] }));
  return { type, deck, cardId: card.id, prompt, promptLang, answerLang, options, answerId: card.id };
}

/**
 * Builds a quiz from started cards.
 * @returns {object[]} questions; empty if fewer than `minStarted` cards were started
 */
export function buildQuiz(words, sentences, progress, { count = 8, rng = Math.random, minStarted = 3 } = {}) {
  const started = (list) => list.filter((e) => progress.get(e.id) && progress.get(e.id).phase !== 'new');
  const sWords = started(words);
  const sSentences = started(sentences);
  if (sWords.length + sSentences.length < minStarted) return [];

  const nSentences = Math.min(sSentences.length, Math.max(1, Math.round(count / 4)));
  const nWords = Math.min(sWords.length, count - nSentences);
  const weight = (e) => difficultyWeight(progress.get(e.id));
  const pickedWords = weightedPick(sWords, weight, nWords, rng);
  const pickedSentences = weightedPick(sSentences, weight, Math.min(sSentences.length, count - nWords), rng);

  const questions = pickedWords.map((w, i) => {
    const kind = i % 3;
    if (kind === 2 && isTypeable(w)) {
      return {
        type: 'type-de', deck: 'words', cardId: w.id,
        prompt: w.fa, hint: w.en, promptLang: 'fa', answer: w.de,
      };
    }
    if (kind === 1) {
      return choiceQuestion('fa-de', w, 'words', w.fa, 'fa', 'de', 'de', words, rng);
    }
    return choiceQuestion('de-fa', w, 'words', w.de, 'de', 'fa', 'fa', words, rng);
  });
  for (const s of pickedSentences) {
    questions.push(choiceQuestion('sentence-fa-de', s, 'sentences', s.fa, 'fa', 'de', 'de', sentences, rng));
  }
  return shuffle(questions, rng);
}

/** Score of a finished quiz: answers = [{ correct: boolean }]. */
export function quizScore(answers) {
  const correct = answers.filter((a) => a.correct).length;
  return { correct, total: answers.length, percent: answers.length ? Math.round((correct / answers.length) * 100) : 0 };
}

// ───────────── Recording results ─────────────

/**
 * Called after each answer. A wrong answer means the card was forgotten:
 * it gets an "Again" rating, so SM-2 brings it back soon (and it moves
 * towards "difficult"). A correct answer does not change the schedule.
 * @param {object} decks  { words: Coach, sentences: Coach }
 */
export async function recordAnswer(question, correct, decks) {
  if (correct) return null;
  const coach = decks[question.deck];
  return coach.rate(question.cardId, 0);
}

/** Saves the finished quiz as one history event (used for streak + daily session). */
export async function recordQuizFinished(coach, answers) {
  const { correct, total } = quizScore(answers);
  return coach.addEvent({
    deck: 'quiz',
    correct,
    total,
    wrongIds: answers.filter((a) => !a.correct).map((a) => a.cardId),
  });
}
