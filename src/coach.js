// Application service: connects vocabulary, SRS engine and storage.
// UI code talks only to this class.
import { schedule, newCardState, statusOf } from './srs.js';
import { buildQueue, buildRelationGraph, relatedIds } from './queue.js';
import { computeStats } from './stats.js';
import { dayKey } from './srs.js';

export class Coach {
  constructor(entries, store, clock = () => Date.now()) {
    this.entries = entries;
    this.byId = new Map(entries.map((e) => [e.id, e]));
    this.graph = buildRelationGraph(entries);
    this.store = store;
    this.clock = clock;
    this.progress = new Map();
    this.history = [];
    this.settings = null;
    this.bonusNew = 0; // extra new words requested in this session ("learn 5 more")
  }

  /** Allow a few more new words today, beyond the daily goal. */
  learnMore(n = 5) {
    this.bonusNew += n;
  }

  /** Earliest upcoming due time (for "come back at …" messages). */
  nextDueAt() {
    let min = Infinity;
    for (const p of this.progress.values()) if (p.phase !== 'new' && p.due < min) min = p.due;
    return Number.isFinite(min) ? min : null;
  }

  async load() {
    this.progress = await this.store.getAllProgress();
    this.history = await this.store.getHistory();
    this.settings = await this.store.getSettings();
    return this;
  }

  stateOf(id) {
    return this.progress.get(id) || newCardState(id);
  }

  statusOf(id) {
    return statusOf(this.progress.get(id));
  }

  newSeenToday() {
    const today = dayKey(this.clock());
    return this.history.filter((h) => h.wasNew && dayKey(h.at) === today).length;
  }

  /** Categories of the new words started today (for field rotation). */
  introducedToday() {
    const today = dayKey(this.clock());
    return this.history
      .filter((h) => h.wasNew && dayKey(h.at) === today)
      .map((h) => this.byId.get(h.cardId)?.category)
      .filter(Boolean);
  }

  queue(category = null) {
    return buildQueue(this.entries, this.progress, {
      now: this.clock(),
      newLimit: this.settings.dailyGoal + this.bonusNew,
      newSeenToday: this.newSeenToday(),
      category,
      graph: this.graph,
      preferredFields: this.settings.fields || [],
      introducedToday: this.introducedToday(),
    });
  }

  next(category = null) {
    return this.queue(category)[0] || null;
  }

  /** Rates a card, persists the result and returns the new state. */
  async rate(id, rating) {
    if (!this.byId.has(id)) throw new Error(`Unknown word: ${id}`);
    const now = this.clock();
    const prev = this.stateOf(id);
    const next = schedule(prev, rating, now);
    const entry = {
      cardId: id,
      rating,
      at: now,
      wasNew: prev.phase === 'new',
      prevStatus: statusOf(prev.phase === 'new' ? null : prev),
      interval: next.interval,
      ease: next.ease,
    };
    await this.store.recordReview(next, entry); // save first, then update memory
    this.progress.set(id, next);
    this.history.push(entry);
    return next;
  }

  /** Manually reset one word to "new". The review history is kept. */
  async resetWord(id) {
    await this.store.deleteProgress(id);
    this.progress.delete(id);
  }

  related(id) {
    return relatedIds(this.graph, id).map((r) => this.byId.get(r));
  }

  stats() {
    return computeStats(this.entries, this.progress, this.history, {
      now: this.clock(),
      dailyGoal: this.settings.dailyGoal,
    });
  }

  difficultWords() {
    return this.entries.filter((e) => this.statusOf(e.id) === 'difficult');
  }

  async updateSettings(patch) {
    this.settings = { ...this.settings, ...patch };
    await this.store.saveSettings(this.settings);
  }

  async exportBackup() {
    return this.store.exportAll();
  }

  async importBackup(data) {
    await this.store.importAll(data);
    await this.load();
  }

  async resetAll() {
    await this.store.clearAll();
    await this.load();
  }
}
