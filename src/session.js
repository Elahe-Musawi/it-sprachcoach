// Daily learning session (T-15): reviews → new words → sentences →
// conversation (T-17) → quiz.
// The plan is computed from the real stored data every time, so a session can
// be interrupted and continued later, and it adapts to what is due today.

export const SESSION_STEPS = [
  { id: 'review', fa: 'مرور لغت‌ها', icon: '🔁' },
  { id: 'new', fa: 'لغت‌های جدید', icon: '✨' },
  { id: 'sentences', fa: 'جمله‌ها', icon: '💬' },
  { id: 'conversation', fa: 'مکالمه', icon: '🗣️' },
  { id: 'quiz', fa: 'آزمون کوتاه', icon: '🎯' },
];

/** Queue filters per step (which cards of the deck belong to the step). */
export const STEP_FILTERS = {
  review: (item) => item.kind !== 'new',
  new: (item) => item.kind === 'new' || item.kind === 'learning',
  sentences: () => true,
};

/**
 * @param {Coach} words
 * @param {Coach} sentences
 * @param {object} opts
 * @param {Set<string>} [opts.skipped]   steps the user skipped in this session
 * @param {boolean} [opts.quizPossible] false if there are not enough started cards
 * @returns {{ steps: object[], current: object|null, finished: boolean }}
 */
export function sessionPlan(words, sentences, { skipped = new Set(), quizPossible = true } = {}) {
  const reviewCount = words.dueCount();
  const newCount = words.newLeftToday();
  const sentenceCount = sentences.dueCount() + sentences.newLeftToday();
  const quizDone = words.eventsToday('quiz').length > 0;

  const steps = SESSION_STEPS.map((s) => ({ ...s }));
  const by = Object.fromEntries(steps.map((s) => [s.id, s]));

  by.review.count = reviewCount;
  by.review.done = reviewCount === 0;
  // nothing was due today at all (e.g. the very first day)
  by.review.idle = reviewCount === 0 && !words.deckHistory().some((h) => !h.wasNew && sameDay(h.at, words.clock()));

  by.new.count = newCount;
  by.new.done = newCount === 0 && words.learningSoon() === 0;

  by.sentences.count = sentenceCount;
  by.sentences.done = sentenceCount === 0 && sentences.learningSoon() === 0;

  const talked = words.eventsToday('dialogue').length > 0;
  by.conversation.count = talked ? 0 : 1;
  by.conversation.done = talked;

  by.quiz.count = quizDone ? 0 : 1;
  by.quiz.done = quizDone || !quizPossible;
  by.quiz.unavailable = !quizPossible && !quizDone;

  for (const s of steps) s.skipped = !s.done && skipped.has(s.id);
  const current = steps.find((s) => !s.done && !s.skipped) || null;
  // "real" steps = steps that have (or had) something to do today
  const real = steps.filter((s) => !s.idle && !s.unavailable);
  const started = words.history.some((h) => sameDay(h.at, words.clock()));
  return {
    steps,
    current,
    finished: current === null,
    started,
    realTotal: real.length,
    realDone: real.filter((s) => s.done).length,
  };
}

/** What was practised today (for the session summary). */
export function todaySummary(words, sentences) {
  const quiz = words.eventsToday('quiz').at(-1) || null;
  const dialogue = words.eventsToday('dialogue').at(-1) || null;
  const reviewsToday = (c) => c.deckHistory().filter((h) => !h.wasNew && sameDay(h.at, c.clock())).length;
  return {
    newWords: words.newSeenToday(),
    wordReviews: reviewsToday(words),
    newSentences: sentences.newSeenToday(),
    sentenceReviews: reviewsToday(sentences),
    quiz: quiz ? { correct: quiz.correct, total: quiz.total } : null,
    dialogue: dialogue ? { id: dialogue.dialogueId, score: dialogue.score, max: dialogue.max } : null,
  };
}

function sameDay(a, b) {
  const x = new Date(a);
  const y = new Date(b);
  return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
}
