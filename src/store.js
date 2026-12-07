// Persistence layer. Two implementations with the same async API:
//  - IndexedDBStore: used in the app (data stays on the device)
//  - MemoryStore:    used in tests (and as fallback if IndexedDB is blocked)

export const DEFAULT_SETTINGS = Object.freeze({
  dailyGoal: 10,
  sentenceGoal: 3, // new sentences per day
  speechRate: 0.9,
  showEnglishOnFront: true,
  fields: [], // the user's own IT fields (category ids); new words from these come first
  aiUrl: '',   // Cloudflare Worker address (Phase 4)
  aiToken: '', // APP_TOKEN of the worker (stays on this device)
  autoSync: true,  // cloud sync (T-22) when the worker is configured
  lastSyncAt: null,
});

export const BACKUP_FORMAT = 'it-sprachcoach-backup';
export const BACKUP_VERSION = 1;

function validateBackup(data) {
  if (!data || data.format !== BACKUP_FORMAT) throw new Error('Not an IT SprachCoach backup file');
  if (!Array.isArray(data.progress) || !Array.isArray(data.history)) {
    throw new Error('Backup file is incomplete');
  }
}

export class MemoryStore {
  constructor() {
    this.progress = new Map();
    this.history = [];
    this.settings = { ...DEFAULT_SETTINGS };
    this.customWords = new Map(); // AI words: { ...entry, status: 'pending' | 'approved' }
    this.nextId = 1;
  }
  async getCustomWords() {
    return [...this.customWords.values()].map((w) => ({ ...w }));
  }
  async putCustomWord(w) {
    this.customWords.set(w.id, { ...w });
  }
  async deleteCustomWord(id) {
    this.customWords.delete(id);
  }
  async getAllProgress() {
    return new Map([...this.progress].map(([k, v]) => [k, { ...v }]));
  }
  async getHistory() {
    return this.history.map((h) => ({ ...h }));
  }
  async getSettings() {
    return { ...this.settings };
  }
  async saveSettings(s) {
    this.settings = { ...DEFAULT_SETTINGS, ...s };
  }
  /** Saves the new card state and its history entry together. */
  async recordReview(state, entry) {
    this.progress.set(state.id, { ...state });
    this.history.push({ ...entry, hid: this.nextId++ });
  }
  /** History entry without a card state change (e.g. "quiz finished"). */
  async addEvent(entry) {
    this.history.push({ ...entry, hid: this.nextId++ });
  }
  async deleteProgress(id) {
    this.progress.delete(id);
  }
  async exportAll() {
    return {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      settings: await this.getSettings(),
      progress: [...(await this.getAllProgress()).values()],
      history: await this.getHistory(),
      customWords: await this.getCustomWords(),
    };
  }
  async importAll(data) {
    validateBackup(data);
    this.customWords = new Map((data.customWords || []).map((w) => [w.id, { ...w }]));
    this.progress = new Map(data.progress.map((p) => [p.id, { ...p }]));
    this.history = data.history.map((h, i) => ({ ...h, hid: i + 1 }));
    this.nextId = this.history.length + 1;
    this.settings = { ...DEFAULT_SETTINGS, ...(data.settings || {}) };
  }
  async clearAll() {
    this.progress.clear();
    this.history = [];
    this.settings = { ...DEFAULT_SETTINGS };
    // AI words are kept: they are content, not progress (delete them one by one)
  }
}

const DB_NAME = 'it-sprachcoach';
const DB_VERSION = 2; // v2: customWords (AI-generated vocabulary)

function req(r) {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
function done(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
  });
}

export class IndexedDBStore {
  static async open(idb = globalThis.indexedDB) {
    const open = idb.open(DB_NAME, DB_VERSION);
    open.onupgradeneeded = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains('progress')) db.createObjectStore('progress', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('history')) {
        db.createObjectStore('history', { keyPath: 'hid', autoIncrement: true });
      }
      if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings');
      if (!db.objectStoreNames.contains('customWords')) db.createObjectStore('customWords', { keyPath: 'id' });
    };
    const db = await req(open);
    // Ask the browser not to evict our data when storage is low.
    try { await navigator.storage?.persist?.(); } catch { /* not supported */ }
    return new IndexedDBStore(db);
  }
  constructor(db) {
    this.db = db;
  }
  async getAllProgress() {
    const tx = this.db.transaction('progress');
    const all = await req(tx.objectStore('progress').getAll());
    return new Map(all.map((p) => [p.id, p]));
  }
  async getHistory() {
    const tx = this.db.transaction('history');
    return req(tx.objectStore('history').getAll());
  }
  async getCustomWords() {
    const tx = this.db.transaction('customWords');
    return req(tx.objectStore('customWords').getAll());
  }
  async putCustomWord(w) {
    const tx = this.db.transaction('customWords', 'readwrite');
    tx.objectStore('customWords').put(w);
    await done(tx);
  }
  async deleteCustomWord(id) {
    const tx = this.db.transaction('customWords', 'readwrite');
    tx.objectStore('customWords').delete(id);
    await done(tx);
  }
  async getSettings() {
    const tx = this.db.transaction('settings');
    const s = await req(tx.objectStore('settings').get('main'));
    return { ...DEFAULT_SETTINGS, ...(s || {}) };
  }
  async saveSettings(s) {
    const tx = this.db.transaction('settings', 'readwrite');
    tx.objectStore('settings').put({ ...DEFAULT_SETTINGS, ...s }, 'main');
    await done(tx);
  }
  async recordReview(state, entry) {
    // one transaction: either both are saved or nothing is
    const tx = this.db.transaction(['progress', 'history'], 'readwrite');
    tx.objectStore('progress').put(state);
    const { hid, ...rest } = entry;
    tx.objectStore('history').add(rest);
    await done(tx);
  }
  async addEvent(entry) {
    const tx = this.db.transaction('history', 'readwrite');
    const { hid, ...rest } = entry;
    tx.objectStore('history').add(rest);
    await done(tx);
  }
  async deleteProgress(id) {
    const tx = this.db.transaction('progress', 'readwrite');
    tx.objectStore('progress').delete(id);
    await done(tx);
  }
  async exportAll() {
    return {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      settings: await this.getSettings(),
      progress: [...(await this.getAllProgress()).values()],
      history: await this.getHistory(),
      customWords: await this.getCustomWords(),
    };
  }
  async importAll(data) {
    validateBackup(data);
    const tx = this.db.transaction(['progress', 'history', 'settings', 'customWords'], 'readwrite');
    const cw = tx.objectStore('customWords');
    cw.clear();
    for (const w of data.customWords || []) cw.put(w);
    const ps = tx.objectStore('progress');
    const hs = tx.objectStore('history');
    ps.clear();
    hs.clear();
    for (const p of data.progress) ps.put(p);
    for (const h of data.history) {
      const { hid, ...rest } = h;
      hs.add(rest);
    }
    tx.objectStore('settings').put({ ...DEFAULT_SETTINGS, ...(data.settings || {}) }, 'main');
    await done(tx);
  }
  async clearAll() {
    const tx = this.db.transaction(['progress', 'history', 'settings'], 'readwrite');
    for (const n of ['progress', 'history', 'settings']) tx.objectStore(n).clear();
    await done(tx);
  }
}
