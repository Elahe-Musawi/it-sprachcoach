// AI vocabulary (T-20): talks to the Cloudflare Worker (T-19), keeps new words
// in a review queue and adds them to the deck only after the user approves.
import { germanKey, validateEntry, CATEGORIES } from './data/schema.js';

export class AiError extends Error {
  constructor(code, messageFa) {
    super(code);
    this.code = code;
    this.messageFa = messageFa;
  }
}

export function isConfigured(settings) {
  return Boolean(settings?.aiUrl && settings?.aiToken);
}

export async function callWorker(settings, path, { method = 'GET', body } = {}, fetchImpl = fetch) {
  if (!isConfigured(settings)) throw new AiError('not_configured', 'اول در تنظیمات آدرس و رمز اتصال به Gemini را وارد کن.');
  if (globalThis.navigator && navigator.onLine === false) throw new AiError('offline', 'اینترنت وصل نیست. این بخش فقط آنلاین کار می‌کند.');
  let res;
  try {
    res = await fetchImpl(`${settings.aiUrl.replace(/\/+$/, '')}${path}`, {
      method,
      headers: { Authorization: `Bearer ${settings.aiToken}`, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new AiError('network', 'به سرور وصل نشد. آدرس Worker را در تنظیمات بررسی کن یا اینترنت را چک کن.');
  }
  let data = {};
  try { data = await res.json(); } catch { /* not JSON */ }
  if (res.ok) return data;
  if (res.status === 401) throw new AiError('unauthorized', 'رمز اتصال (APP_TOKEN) درست نیست.');
  if (res.status === 429) throw new AiError('quota', 'سهمیهٔ رایگان Gemini برای الان تمام شده. چند دقیقه یا فردا دوباره امتحان کن.');
  if (data.error === 'sync_not_configured') throw new AiError('sync_off', 'همگام‌سازی روی Worker فعال نیست (KV). راهنما: docs/SETUP-AI.md، بخش همگام‌سازی.');
  if (data.error === 'bad_model_output') throw new AiError('bad_output', 'جواب هوش مصنوعی قابل استفاده نبود. دوباره بفرست.');
  if (data.error === 'server_not_configured') throw new AiError('server', 'Worker هنوز کلید Gemini یا APP_TOKEN را ندارد (wrangler secret put).');
  if (data.error === 'not_found') throw new AiError('old_worker', 'Worker قدیمی است. یک بار در پوشهٔ worker دستور «npx wrangler deploy» را اجرا کن.');
  throw new AiError('server', `خطای سرور (${res.status}). اگر تکرار شد، اسم مدل Gemini را در wrangler.toml بررسی کن.`);
}

export async function testConnection(settings, fetchImpl) {
  return callWorker(settings, '/health', {}, fetchImpl);
}

/** All German words the user already has or is reviewing (for duplicate checks). */
function knownKeys(coach, customWords) {
  return new Set([...coach.entries, ...customWords].map((w) => germanKey(w.de)));
}

/**
 * Asks the worker for new words and puts the valid, new ones into the review queue.
 * @returns {{ added: object[], skipped: number }}
 */
export async function requestWords({ field, level = 'B1', count = 5 }, { coach, store, fetchImpl }) {
  if (!CATEGORIES.some((c) => c.id === field)) throw new AiError('bad_field', 'حوزهٔ نامعتبر');
  const custom = await store.getCustomWords();
  // pending and rejected words are sent too, so Gemini does not suggest them again
  const existing = [...coach.entries, ...custom.filter((w) => w.status !== 'approved')]
    .map((w) => ({ id: w.id, de: w.de }));
  const data = await callWorker(coach.settings, '/words', {
    method: 'POST',
    body: { field, level, count, existing },
  }, fetchImpl);

  const keys = knownKeys(coach, custom);
  const ids = new Set(coach.entries.map((e) => e.id));
  const added = [];
  let skipped = (data.rejected || []).length;
  for (const w of data.words || []) {
    const entry = { ...w, source: 'ai', related: (w.related || []).filter((id) => ids.has(id)) };
    // never trust the server blindly: validate again on the device
    if (keys.has(germanKey(entry.de)) || validateEntry(entry, ids).length || ids.has(entry.id)) {
      skipped++;
      continue;
    }
    keys.add(germanKey(entry.de));
    const pending = { ...entry, status: 'pending', createdAt: Date.now(), model: data.model || '' };
    await store.putCustomWord(pending);
    added.push(pending);
  }
  return { added, skipped };
}

export async function pendingWords(store) {
  return (await store.getCustomWords())
    .filter((w) => w.status === 'pending')
    .sort((a, b) => a.createdAt - b.createdAt);
}

export async function approvedWords(store) {
  return (await store.getCustomWords()).filter((w) => w.status === 'approved');
}

/** Strips storage-only fields so the word looks like a normal vocabulary entry. */
export function asEntry(w) {
  const { status, createdAt, approvedAt, model, ...entry } = w;
  return entry;
}

/** Approve: the word enters the deck (and the SM-2 queue) as a new card. */
export async function approveWord(id, { store, coach }) {
  const w = (await store.getCustomWords()).find((x) => x.id === id);
  if (!w) throw new AiError('missing', 'این لغت پیدا نشد.');
  const approved = { ...w, status: 'approved', approvedAt: Date.now() };
  await store.putCustomWord(approved);
  coach.addEntries([asEntry(approved)]);
  return approved;
}

/** Reject: hidden, but remembered so the same word is not suggested again. */
export async function rejectWord(id, { store }) {
  const w = (await store.getCustomWords()).find((x) => x.id === id);
  if (!w) return;
  await store.putCustomWord({ id: w.id, de: w.de, status: 'rejected', rejectedAt: Date.now() });
}

/** Removes an approved AI word from the deck (its progress is deleted too). */
export async function deleteApprovedWord(id, { store, coach }) {
  // tombstone instead of delete, so cloud sync does not bring it back
  const w = (await store.getCustomWords()).find((x) => x.id === id);
  await store.putCustomWord({ id, de: w?.de || '', status: 'deleted', deletedAt: Date.now() });
  await coach.resetWord(id);
  coach.removeEntry(id);
}

/** Edit a pending word; returns validation problems (empty = saved). */
export async function editWord(id, patch, { store, coach }) {
  const w = (await store.getCustomWords()).find((x) => x.id === id);
  if (!w) return ['missing'];
  const next = { ...w, ...patch, updatedAt: Date.now() };
  const problems = validateEntry(asEntry(next), new Set(coach.entries.map((e) => e.id)));
  if (problems.length) return problems;
  await store.putCustomWord(next);
  return [];
}
