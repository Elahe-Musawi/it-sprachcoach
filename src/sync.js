// Cloud sync (T-22): merging two backups (e.g. phone + laptop).
// Pure functions, used by the app AND the Cloudflare Worker.
//
// Rules
//   history      union of both devices (no review is ever lost)
//   progress     per card the newest state (latest lastReviewed) wins
//   reset        a "reset" event removes older progress of that card
//   reset-all    a "reset-all" event removes all older history and progress
//   customWords  per word the newest version wins (deleted = tombstone)
//   settings     the newest settings win; device-only keys stay local
import { BACKUP_FORMAT, BACKUP_VERSION } from './store.js';

/** Settings that belong to one device and are never synced. */
export const LOCAL_ONLY_SETTINGS = ['aiUrl', 'aiToken', 'lastSyncAt', 'autoSync'];

/** Stable identity of a history entry across devices. */
export function historyKey(h) {
  return [h.deck || 'words', h.cardId ?? h.dialogueId ?? '', h.at, h.rating ?? '', h.score ?? ''].join('|');
}

function wordTime(w) {
  return Math.max(w.createdAt || 0, w.approvedAt || 0, w.rejectedAt || 0, w.deletedAt || 0, w.updatedAt || 0);
}

function withoutLocal(settings = {}) {
  const out = { ...settings };
  for (const k of LOCAL_ONLY_SETTINGS) delete out[k];
  return out;
}

/** An empty backup (e.g. nothing stored in the cloud yet). */
export function emptyBackup() {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, settings: {}, progress: [], history: [], customWords: [] };
}

/**
 * Merges two backups. Order does not matter: merge(a, b) equals merge(b, a).
 */
export function mergeBackups(a = emptyBackup(), b = emptyBackup()) {
  // history: union, sorted by time
  const hist = new Map();
  for (const h of [...(a.history || []), ...(b.history || [])]) {
    const { hid, ...rest } = h;
    hist.set(historyKey(rest), rest);
  }
  let history = [...hist.values()].sort((x, y) => x.at - y.at || historyKey(x).localeCompare(historyKey(y)));

  // reset-all: forget everything before the latest one
  const resetAll = history.filter((h) => h.deck === 'reset-all').reduce((m, h) => Math.max(m, h.at), 0);
  if (resetAll) history = history.filter((h) => h.at >= resetAll);

  // per-card resets
  const resetAt = new Map();
  for (const h of history) {
    if (h.deck === 'reset') resetAt.set(h.cardId, Math.max(resetAt.get(h.cardId) || 0, h.at));
  }

  // progress: newest state per card
  const prog = new Map();
  for (const p of [...(a.progress || []), ...(b.progress || [])]) {
    const cur = prog.get(p.id);
    const t = p.lastReviewed ?? -1;
    if (!cur || t > (cur.lastReviewed ?? -1) || (t === (cur.lastReviewed ?? -1) && p.reviews > cur.reviews)) {
      prog.set(p.id, p);
    }
  }
  const progress = [...prog.values()].filter((p) => {
    const t = p.lastReviewed ?? 0;
    if (resetAll && t < resetAll) return false;
    const r = resetAt.get(p.id);
    return !(r && t <= r);
  }).sort((x, y) => (x.id < y.id ? -1 : 1));

  // custom (AI) words: newest version per id
  const words = new Map();
  for (const w of [...(a.customWords || []), ...(b.customWords || [])]) {
    const cur = words.get(w.id);
    if (!cur || wordTime(w) > wordTime(cur)) words.set(w.id, w);
  }
  const customWords = [...words.values()].sort((x, y) => (x.id < y.id ? -1 : 1));

  // settings: newest wins, without device-only keys
  const sa = a.settings || {};
  const sb = b.settings || {};
  const settings = withoutLocal((sb.updatedAt || 0) > (sa.updatedAt || 0) ? sb : sa);

  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, settings, progress, history, customWords };
}

/** Rough check that something looks like a backup (used by the worker). */
export function isBackup(x) {
  return !!x && x.format === BACKUP_FORMAT && Array.isArray(x.progress) && Array.isArray(x.history);
}
