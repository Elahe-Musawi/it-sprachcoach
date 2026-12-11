// AI conversation partner (T-21): free conversation with Gemini (through the
// worker) in a workplace role, with a Persian correction of every message.
import { AI_SCENARIOS, AI_MAX_TURNS } from './data/ai-scenarios.js';
import { callWorker, isConfigured, AiError } from './ai.js';

export { AI_SCENARIOS, AI_MAX_TURNS, isConfigured };

/**
 * Why the AI partner cannot be used right now (Persian), or null if it can.
 * Shown next to the disabled button (acceptance criterion of T-21).
 */
export function unavailableReasonFa(settings, online = globalThis.navigator?.onLine !== false) {
  if (!isConfigured(settings)) return 'برای گفتگو با هوش مصنوعی، اول در «تنظیمات» آدرس Worker و رمز اتصال را وارد کن.';
  if (!online) return 'اینترنت وصل نیست. گفتگو با هوش مصنوعی فقط آنلاین کار می‌کند؛ مکالمه‌های آماده پایین صفحه آفلاین هم کار می‌کنند.';
  return null;
}

export class AiChat {
  /** @param {object} scenario one of AI_SCENARIOS */
  constructor(scenario, { settings, fetchImpl, level } = {}) {
    this.scenario = scenario;
    this.settings = settings;
    this.fetchImpl = fetchImpl;
    this.level = level || scenario.level;
    /** [{ role: 'partner', de, fa } | { role: 'me', de, correction }] */
    this.messages = [];
    this.ended = false;
    this.busy = false;
  }

  get userTurns() {
    return this.messages.filter((m) => m.role === 'me').length;
  }

  get turnsLeft() {
    return Math.max(0, AI_MAX_TURNS - this.userTurns);
  }

  async request() {
    const body = {
      scenario: this.scenario.id,
      level: this.level,
      messages: this.messages.map(({ role, de }) => ({ role, de })),
    };
    this.busy = true;
    try {
      const data = await callWorker(this.settings, '/chat', { method: 'POST', body }, this.fetchImpl);
      if (!data || typeof data.reply !== 'string' || !data.reply.trim()) {
        throw new AiError('bad_output', 'جواب هوش مصنوعی ناقص بود. دوباره بفرست.');
      }
      return data;
    } finally {
      this.busy = false;
    }
  }

  /** The partner opens the conversation. */
  async start() {
    if (this.messages.length) return this.messages[0];
    const data = await this.request();
    const msg = { role: 'partner', de: data.reply.trim(), fa: data.replyFa || '' };
    this.messages.push(msg);
    return msg;
  }

  /**
   * Sends the user's message. On success the message (with its correction) and
   * the partner's answer are added; on error nothing changes, so it can be resent.
   */
  async send(text) {
    const de = String(text || '').trim();
    if (!de) throw new AiError('empty', 'اول یک جمله بنویس.');
    if (this.ended || this.turnsLeft === 0) throw new AiError('ended', 'این گفتگو تمام شده است.');
    if (this.busy) throw new AiError('busy', 'صبر کن، هنوز جواب قبلی نیامده.');
    const mine = { role: 'me', de, correction: null };
    this.messages.push(mine);
    let data;
    try {
      data = await this.request();
    } catch (err) {
      this.messages.pop();
      throw err;
    }
    mine.correction = data.correction || null;
    const reply = { role: 'partner', de: data.reply.trim(), fa: data.replyFa || '' };
    this.messages.push(reply);
    if (data.ended || this.turnsLeft === 0) this.ended = true;
    return { mine, reply };
  }

  /** Summary for the result screen and the history event. */
  summary() {
    const mine = this.messages.filter((m) => m.role === 'me');
    const correct = mine.filter((m) => m.correction?.isCorrect).length;
    return {
      turns: mine.length,
      correct,
      corrections: mine.filter((m) => m.correction && !m.correction.isCorrect),
    };
  }
}

/** Saves a finished AI conversation (counts for streak and weekly activity). */
export async function recordAiChat(coach, chat) {
  const { turns, correct } = chat.summary();
  if (!turns) return null;
  return coach.addEvent({
    deck: 'aichat',
    dialogueId: chat.scenario.id,
    score: correct,
    max: turns,
  });
}

/** Number of AI conversations per scenario so far: Map id → count */
export function aiChatCounts(history) {
  const counts = new Map();
  for (const h of history) {
    if (h.deck === 'aichat') counts.set(h.dialogueId, (counts.get(h.dialogueId) || 0) + 1);
  }
  return counts;
}
