// Application service: connects a deck of cards (words or sentences), the SRS
// engine and storage. UI code talks only to this class.
//
// Several Coach instances (one per deck) can share the same `shared` object,
// so they all see the same progress, history and settings in memory.
import { schedule, newCardState, statusOf, dayKey } from './srs.js';
import { buildQueue, buildRelationGraph, relatedIds } from './queue.js';
import { computeStats } from './stats.js';
import { LOCAL_ONLY_SETTINGS } from './sync.js';

export class Coach {
  /**
   * @param {object[]} entries  cards of this deck
   * @param {object} store      MemoryStore or IndexedDBStore
   * @param {() => number} clock
   * @param {object} [options]
   * @param {string} [options.deck='words']        stored with every review
   * @param {string} [options.goalKey='dailyGoal'] settings key with the daily new-card goal
   * @param {Function} [options.orderNew]          (pool, coach) => ordered new cards
   * @param {object} [options.shared]              shared in-memory state between decks
   */
  constructor(entries, store, clock = () => Date.now(), options = {}) {
    this.entries = entries;
    this.byId = new Map(entries.map((e) => [e.id, e]));
    this.graph = buildRelationGraph(entries);
    this.store = store;
    this.clock = clock;
    this.deck = options.deck || 'words';
    this.goalKey = options.goalKey || 'dailyGoal';
    this.orderNew = options.orderNew || null;
    this.shared = options.shared || { progress: new Map(), history: [], settings: null };
    this.bonusNew = 0; // extra new cards requested in this session ("learn 5 more")
  }

  /** Adds cards at runtime (approved AI words). Existing ids are replaced. */
  addEntries(list) {
    const ids = new Set(list.map((e) => e.id));
    this.entries = [...this.entries.filter((e) => !ids.has(e.id)), ...list];
    this.byId = new Map(this.entries.map((e) => [e.id, e]));
    this.graph = buildRelationGraph(this.entries);
  }

  removeEntry(id) {
    this.entries = this.entries.filter((e) => e.id !== id);
    this.byId.delete(id);
    this.graph = buildRelationGraph(this.entries);
  }

  get progress() { return this.shared.progress; }
  get history() { return this.shared.history; }
  get settings() { return this.shared.settings; }

  /** Reviews of this deck only. Old entries without `deck` belong to "words". */
  deckHistory() {
    return this.history.filter((h) => (h.deck || 'words') === this.deck);
  }

  get dailyGoal() {
    return this.settings[this.goalKey];
  }

  /** Allow a few more new cards today, beyond the daily goal. */
  learnMore(n = 5) {
    this.bonusNew += n;
  }

  /** Earliest upcoming due time of this deck (for "come back at …" messages). */
  nextDueAt() {
    let min = Infinity;
    for (const [id, p] of this.progress) {
      if (this.byId.has(id) && p.phase !== 'new' && p.due < min) min = p.due;
    }
    return Number.isFinite(min) ? min : null;
  }

  async load() {
    this.shared.progress = await this.store.getAllProgress();
    this.shared.history = await this.store.getHistory();
    this.shared.settings = await this.store.getSettings();
    return this;
  }

  stateOf(id) {
    return this.progress.get(id) || newCardState(id);
  }

  statusOf(id) {
    return statusOf(this.progress.get(id));
  }

  newToday() {
    const today = dayKey(this.clock());
    return this.deckHistory().filter((h) => h.wasNew && dayKey(h.at) === today);
  }

  newSeenToday() {
    return this.newToday().length;
  }

  /** Categories of the new cards started today (for field rotation). */
  introducedToday() {
    return this.newToday()
      .map((h) => this.byId.get(h.cardId)?.category)
      .filter(Boolean);
  }

  queue(category = null) {
    return buildQueue(this.entries, this.progress, {
      now: this.clock(),
      newLimit: this.dailyGoal + this.bonusNew,
      newSeenToday: this.newSeenToday(),
      category,
      graph: this.graph,
      preferredFields: this.deck === 'words' ? this.settings.fields || [] : [],
      introducedToday: this.introducedToday(),
      orderNew: this.orderNew ? (pool) => this.orderNew(pool, this) : null,
    });
  }

  next(category = null) {
    return this.queue(category)[0] || null;
  }

  /** Rates a card, persists the result and returns the new state. */
  async rate(id, rating) {
    if (!this.byId.has(id)) throw new Error(`Unknown card: ${id}`);
    const now = this.clock();
    const prev = this.stateOf(id);
    const next = schedule(prev, rating, now);
    const entry = {
      cardId: id,
      deck: this.deck,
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

  /** Number of cards of this deck that are due now (reviews + learning steps). */
  dueCount() {
    const now = this.clock();
    let n = 0;
    for (const e of this.entries) {
      const p = this.progress.get(e.id);
      if (p && p.phase !== 'new' && p.due <= now) n++;
    }
    return n;
  }

  /** Cards in a learning step that come back within `ms` (default 20 min). */
  learningSoon(ms = 20 * 60 * 1000) {
    const limit = this.clock() + ms;
    let n = 0;
    for (const e of this.entries) {
      const p = this.progress.get(e.id);
      if (p && p.phase === 'learning' && p.due <= limit) n++;
    }
    return n;
  }

  /** New cards still allowed today (daily goal minus new cards already started). */
  newLeftToday() {
    const unseen = this.entries.filter((e) => !this.progress.has(e.id) || this.progress.get(e.id).phase === 'new').length;
    return Math.min(unseen, Math.max(0, this.dailyGoal + this.bonusNew - this.newSeenToday()));
  }

  /** Saves a history event that does not change any card (e.g. a finished quiz). */
  async addEvent(event) {
    const entry = { ...event, at: event.at ?? this.clock() };
    await this.store.addEvent(entry);
    this.history.push(entry);
    return entry;
  }

  /** Events of one kind from today (e.g. 'quiz'). */
  eventsToday(deck) {
    const today = dayKey(this.clock());
    return this.history.filter((h) => h.deck === deck && dayKey(h.at) === today);
  }

  /** Manually reset one card to "new". The review history is kept. */
  async resetWord(id) {
    await this.store.deleteProgress(id);
    this.progress.delete(id);
    // remembered, so cloud sync does not bring the old progress back
    await this.addEvent({ deck: 'reset', cardId: id });
  }

  related(id) {
    return relatedIds(this.graph, id).map((r) => this.byId.get(r));
  }

  stats() {
    return computeStats(this.entries, this.progress, this.deckHistory(), {
      now: this.clock(),
      dailyGoal: this.dailyGoal,
      activityHistory: this.history, // streak + weekly activity count all practice
    });
  }

  difficultWords() {
    return this.entries.filter((e) => this.statusOf(e.id) === 'difficult');
  }

  async updateSettings(patch) {
    // only changes that are synced count as "newer settings" for cloud sync
    const synced = Object.keys(patch).some((k) => !LOCAL_ONLY_SETTINGS.includes(k));
    this.shared.settings = { ...this.settings, ...patch, ...(synced ? { updatedAt: this.clock() } : {}) };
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
    const keep = { ...this.settings }; // keep connection settings of this device
    await this.store.clearAll();
    await this.load();
    await this.updateSettings({ aiUrl: keep.aiUrl || '', aiToken: keep.aiToken || '', autoSync: keep.autoSync });
    // remembered, so cloud sync does not bring the old progress back
    await this.addEvent({ deck: 'reset-all' });
  }
}
