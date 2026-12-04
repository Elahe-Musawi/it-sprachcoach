// Spaced repetition engine based on SM-2 (SuperMemo 2), with Anki-style
// learning steps. Pure functions only: no storage, no DOM, easy to test.

export const MINUTE = 60 * 1000;
export const DAY = 24 * 60 * MINUTE;

export const Rating = Object.freeze({ AGAIN: 0, HARD: 1, GOOD: 2, EASY: 3 });

export const CONFIG = Object.freeze({
  learningSteps: [1 * MINUTE, 10 * MINUTE], // new cards
  relearningSteps: [10 * MINUTE],          // cards forgotten during review
  graduatingInterval: 1,                     // days
  easyInterval: 4,                           // days
  startingEase: 2.5,
  minEase: 1.3,
  knownInterval: 21,                         // days: from here a card counts as "known"
  difficultLapses: 2,                        // lapses from which a card is "difficult"
  difficultEase: 1.8,
});

/** Start of the local day for a timestamp (so review intervals are whole days). */
export function startOfDay(ts) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function dayKey(ts) {
  const d = new Date(ts);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function newCardState(id) {
  return {
    id,
    phase: 'new',          // new | learning | review
    step: 0,
    relearning: false,
    ease: CONFIG.startingEase,
    interval: 0,           // days
    repetitions: 0,        // successful reviews in a row (SM-2 "n")
    reviews: 0,            // total number of ratings
    lapses: 0,             // times forgotten after having been learned
    correct: 0,
    incorrect: 0,
    due: 0,
    firstSeen: null,
    lastReviewed: null,
  };
}

/**
 * The status shown to the user. "difficult" wins over learning/review so that
 * problem words are visible and prioritised.
 */
export function statusOf(state) {
  if (!state || state.phase === 'new') return 'new';
  const isDifficult =
    state.lapses >= CONFIG.difficultLapses || state.ease <= CONFIG.difficultEase;
  if (isDifficult && !(state.phase === 'review' && state.interval >= CONFIG.knownInterval)) {
    return 'difficult';
  }
  if (state.phase === 'learning') return 'learning';
  if (state.interval >= CONFIG.knownInterval) return 'known';
  return 'review';
}

export function isDue(state, now) {
  return state.phase !== 'new' && state.due <= now;
}

const clampEase = (e) => Math.max(CONFIG.minEase, Math.round(e * 100) / 100);

function graduate(s, now, easy) {
  s.phase = 'review';
  s.step = 0;
  if (s.relearning) {
    s.interval = Math.max(1, s.interval);
  } else {
    s.interval = easy ? CONFIG.easyInterval : CONFIG.graduatingInterval;
  }
  s.relearning = false;
  s.repetitions = Math.max(1, s.repetitions);
  s.due = startOfDay(now) + s.interval * DAY;
}

/**
 * Returns the new state of a card after the user rated it.
 * Never mutates the input.
 */
export function schedule(prev, rating, now = Date.now()) {
  if (![0, 1, 2, 3].includes(rating)) throw new Error(`Invalid rating: ${rating}`);
  const s = { ...prev };
  s.reviews += 1;
  s.lastReviewed = now;
  if (s.firstSeen == null) s.firstSeen = now;
  if (rating === Rating.AGAIN) s.incorrect += 1;
  else s.correct += 1;

  if (s.phase === 'new') {
    s.phase = 'learning';
    s.step = 0;
  }

  if (s.phase === 'learning') {
    const steps = s.relearning ? CONFIG.relearningSteps : CONFIG.learningSteps;
    switch (rating) {
      case Rating.AGAIN:
        s.step = 0;
        s.due = now + steps[0];
        break;
      case Rating.HARD: {
        // repeat the current step, slightly longer
        const cur = steps[Math.min(s.step, steps.length - 1)];
        const next = steps[Math.min(s.step + 1, steps.length - 1)];
        s.due = now + Math.round((cur + next) / 2);
        break;
      }
      case Rating.GOOD:
        s.step += 1;
        if (s.step >= steps.length) graduate(s, now, false);
        else s.due = now + steps[s.step];
        break;
      case Rating.EASY:
        s.ease = clampEase(s.ease + 0.15);
        graduate(s, now, !s.relearning);
        break;
    }
    return s;
  }

  // phase === 'review' (SM-2)
  const today = startOfDay(now);
  switch (rating) {
    case Rating.AGAIN:
      s.lapses += 1;
      s.repetitions = 0;
      s.ease = clampEase(s.ease - 0.2);
      s.interval = Math.max(1, Math.round(s.interval * 0.5));
      s.phase = 'learning';
      s.relearning = true;
      s.step = 0;
      s.due = now + CONFIG.relearningSteps[0];
      break;
    case Rating.HARD:
      s.repetitions += 1;
      s.ease = clampEase(s.ease - 0.15);
      s.interval = Math.max(s.interval + 1, Math.round(s.interval * 1.2));
      s.due = today + s.interval * DAY;
      break;
    case Rating.GOOD:
      s.repetitions += 1;
      s.interval = Math.max(s.interval + 1, Math.round(s.interval * s.ease));
      s.due = today + s.interval * DAY;
      break;
    case Rating.EASY: {
      s.repetitions += 1;
      const goodInterval = Math.max(s.interval + 1, Math.round(s.interval * s.ease));
      s.ease = clampEase(s.ease + 0.15);
      s.interval = Math.max(goodInterval + 1, Math.round(s.interval * s.ease * 1.3));
      s.due = today + s.interval * DAY;
      break;
    }
  }
  return s;
}

/** Human-readable preview of the next interval for a rating (shown on buttons). */
export function previewInterval(state, rating, now = Date.now()) {
  const next = schedule(state, rating, now);
  const ms = next.due - now;
  if (ms < 60 * MINUTE) return `${Math.max(1, Math.round(ms / MINUTE))} min`;
  if (ms < DAY) return `${Math.round(ms / (60 * MINUTE))} h`;
  const days = Math.round(ms / DAY);
  if (days < 31) return `${days} d`;
  return `${Math.round(days / 30)} mo`;
}
