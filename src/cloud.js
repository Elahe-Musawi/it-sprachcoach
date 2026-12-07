// Cloud sync client (T-22). Uses the same worker as the AI features.
import { callWorker, isConfigured } from './ai.js';
import { mergeBackups, LOCAL_ONLY_SETTINGS } from './sync.js';

export { isConfigured as syncConfigured };

/**
 * Sends this device's data, receives the merged data and stores it locally.
 * After this, the app must reload its in-memory state (coaches).
 * @returns {{ at: number, cards: number, reviews: number }}
 */
export async function syncNow({ store, settings, fetchImpl, now = Date.now() }) {
  const local = await store.exportAll();
  const res = await callWorker(settings, '/sync', { method: 'PUT', body: { data: local } }, fetchImpl);
  // merge once more with what is on the device now (changes made during the request)
  const current = await store.exportAll();
  const merged = mergeBackups(current, res.data);
  // device-only settings (worker address, token, auto-sync) stay as they are
  const localOnly = Object.fromEntries(LOCAL_ONLY_SETTINGS.map((k) => [k, current.settings[k]]));
  await store.importAll({ ...merged, settings: { ...merged.settings, ...localOnly, lastSyncAt: now } });
  return { at: now, cards: merged.progress.length, reviews: merged.history.length };
}
