// Conversation simulator logic (T-17).
import { QUALITY_POINTS, maxScore } from './data/dialogues.js';

/** Best result per dialogue so far: Map id → { score, max, at } */
export function bestResults(history) {
  const best = new Map();
  for (const h of history) {
    if (h.deck !== 'dialogue') continue;
    const prev = best.get(h.dialogueId);
    if (!prev || h.score > prev.score || (h.score === prev.score && h.at > prev.at)) {
      best.set(h.dialogueId, { score: h.score, max: h.max, at: h.at });
    }
  }
  return best;
}

/**
 * Dialogue for today's session: the first one never played (curated order,
 * easy → harder); when all were played, the one with the weakest result
 * (and, among equals, the one played longest ago).
 */
export function pickDialogue(dialogues, history) {
  const best = bestResults(history);
  const fresh = dialogues.find((d) => !best.has(d.id));
  if (fresh) return fresh;
  return [...dialogues].sort((a, b) => {
    const ra = best.get(a.id);
    const rb = best.get(b.id);
    return ra.score / ra.max - rb.score / rb.max || ra.at - rb.at;
  })[0];
}

/** Points for one chosen option. */
export function pointsFor(option) {
  return QUALITY_POINTS[option.quality] ?? 0;
}

/** Saves a finished dialogue as a history event. choices = chosen options in order. */
export async function recordDialogue(coach, dialogue, choices) {
  const score = choices.reduce((sum, o) => sum + pointsFor(o), 0);
  return coach.addEvent({
    deck: 'dialogue',
    dialogueId: dialogue.id,
    score,
    max: maxScore(dialogue),
    qualities: choices.map((o) => o.quality),
  });
}
