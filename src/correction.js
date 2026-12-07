// Offline correction of a German sentence the user wrote (T-18).
// The sentence is compared word by word with known good answers. This is a
// simple, honest check (not a grammar engine): it finds typos, wrong
// capitalisation, missing and extra words. Real AI correction comes with
// Gemini (T-21).
import { levenshtein } from './quiz.js';

/** Splits a sentence into words (keeps original spelling for display). */
export function tokenize(text) {
  return String(text)
    .replace(/[–—]/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^[„“"'(]+|[.,!?;:"'“”)]+$/g, ''))
    .filter(Boolean);
}

/** Comparison key: lower case, umlauts written out. */
export function wordKey(w) {
  return w.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
}

/** How two words relate: 'same' | 'case' (only capitalisation differs) | 'typo' | 'different'. */
export function compareWords(given, expected) {
  if (given === expected) return 'same';
  const a = wordKey(given);
  const b = wordKey(expected);
  if (a === b) {
    // ae/ä written differently is fine; only report real capitalisation errors
    return given[0] !== expected[0] && given[0]?.toLowerCase() === expected[0]?.toLowerCase() ? 'case' : 'same';
  }
  const allowed = b.length <= 4 ? 0 : b.length <= 8 ? 1 : 2;
  if (allowed && levenshtein(a, b) <= allowed) return 'typo';
  return 'different';
}

/**
 * Aligns the user's words with a reference sentence (longest common
 * subsequence, with typo-tolerant matching).
 * @returns {{ similarity: number, tokens: {text, status, expected?}[], missing: string[], sequence: object[] }}
 *   status: 'ok' | 'case' | 'typo' | 'extra'  (sequence also contains 'missing')
 */
export function compareSentence(input, reference) {
  const a = tokenize(input);
  const b = tokenize(reference);
  const match = (x, y) => compareWords(x, y) !== 'different';
  // LCS table
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      dp[i][j] = match(a[i], b[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const tokens = [];
  const missing = [];
  const sequence = []; // user words + missing words in reading order (for display)
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (match(a[i], b[j]) && dp[i][j] === dp[i + 1][j + 1] + 1) {
      const rel = compareWords(a[i], b[j]);
      const t = { text: a[i], status: rel === 'same' ? 'ok' : rel, expected: b[j] };
      tokens.push(t); sequence.push(t);
      i++; j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      const t = { text: a[i], status: 'extra' };
      tokens.push(t); sequence.push(t);
      i++;
    } else {
      missing.push(b[j]);
      sequence.push({ text: b[j], status: 'missing' });
      j++;
    }
  }
  while (i < a.length) { const t = { text: a[i++], status: 'extra' }; tokens.push(t); sequence.push(t); }
  while (j < b.length) { missing.push(b[j]); sequence.push({ text: b[j++], status: 'missing' }); }

  // similarity: exact/case match = 1, typo = 0.7; normalised by the longer sentence
  const score = tokens.reduce((s, t) => s + (t.status === 'ok' || t.status === 'case' ? 1 : t.status === 'typo' ? 0.7 : 0), 0);
  const similarity = Math.max(a.length, b.length) ? score / Math.max(a.length, b.length) : 0;
  return { similarity, tokens, missing, sequence };
}

export const THRESHOLD_MATCH = 0.85;

/** Every word is there, nothing extra; only typos / capitalisation differ. */
export function isFullMatch(c) {
  return c.missing.length === 0 && c.tokens.every((t) => t.status !== 'extra');
}
export const THRESHOLD_ALMOST = 0.6;

/**
 * Evaluates a free reply in a dialogue turn.
 * @returns {{ quality: 'best'|'ok'|'almost'|'free'|'empty', against: object, comparison: object }}
 *   best/ok  – matches a known reply (typos allowed)
 *   almost   – close to the best reply, with some mistakes
 *   free     – a different sentence: cannot be checked offline
 */
export function evaluateFreeReply(input, turn) {
  if (!tokenize(input).length) return { quality: 'empty' };
  const best = turn.options.find((o) => o.quality === 'best');
  const ok = turn.options.find((o) => o.quality === 'ok');
  const wrong = turn.options.find((o) => o.quality === 'wrong');
  const vsBest = compareSentence(input, best.de);
  const vsOk = compareSentence(input, ok.de);
  const vsWrong = compareSentence(input, wrong.de);
  if (isFullMatch(vsBest)) return { quality: 'best', against: best, comparison: vsBest };
  if (vsWrong.similarity >= THRESHOLD_MATCH && vsWrong.similarity > vsBest.similarity) {
    return { quality: 'wrong', against: wrong, comparison: vsWrong };
  }
  if (isFullMatch(vsOk)) return { quality: 'ok', against: ok, comparison: vsOk };
  if (vsBest.similarity >= THRESHOLD_ALMOST) return { quality: 'almost', against: best, comparison: vsBest };
  return { quality: 'free', against: best, comparison: vsBest };
}

/** Short Persian notes about the mistakes found. */
export function correctionNotesFa(comparison) {
  const notes = [];
  const caseWords = comparison.tokens.filter((t) => t.status === 'case');
  const typos = comparison.tokens.filter((t) => t.status === 'typo');
  if (caseWords.length) {
    notes.push(`حروف بزرگ و کوچک: ${caseWords.map((t) => `«${t.expected}»`).join('، ')}. در آلمانی همهٔ اسم‌ها و اول جمله با حرف بزرگ نوشته می‌شوند.`);
  }
  if (typos.length) {
    notes.push(`غلط املایی: ${typos.map((t) => `«${t.text}» ← «${t.expected}»`).join('، ')}`);
  }
  if (comparison.missing.length) {
    notes.push(`کلمه‌های جاافتاده: ${comparison.missing.map((w) => `«${w}»`).join('، ')}`);
  }
  const extra = comparison.tokens.filter((t) => t.status === 'extra');
  if (extra.length && extra.length <= 3) {
    notes.push(`کلمه‌هایی که در جواب نمونه نیست: ${extra.map((t) => `«${t.text}»`).join('، ')}`);
  }
  return notes;
}
