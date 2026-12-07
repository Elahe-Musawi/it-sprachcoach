import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VOCAB } from '../src/data/vocab.js';
import { Coach } from '../src/coach.js';
import { MemoryStore } from '../src/store.js';
import { createHandler } from '../worker/src/index.js';
import {
  requestWords, pendingWords, approvedWords, approveWord, rejectWord, editWord,
  deleteApprovedWord, testConnection, isConfigured, AiError,
} from '../src/ai.js';
import { Rating } from '../src/srs.js';

const ENV = { APP_TOKEN: 'tok', GEMINI_API_KEY: 'k', GEMINI_MODEL: 'gemini-test', ALLOWED_ORIGINS: 'http://localhost:8080' };

const word = (de, extra = {}) => ({
  de, en: 'test', fa: 'آزمایش', explanationFa: 'توضیح ساده.', exampleDe: `${de} ist wichtig.`,
  exampleFa: 'مثال.', grammar: `${de}, Plural`, grammarNoteFa: '', pos: 'noun', level: 'B1',
  related: ['server'], ...extra,
});

/** The real worker code, with Gemini replaced by a fixed answer. */
function fakeWorker(words) {
  const handle = createHandler(async () => new Response(JSON.stringify({
    candidates: [{ content: { parts: [{ text: JSON.stringify({ words }) }] } }],
  }), { status: 200 }));
  return (url, init) => handle(new Request(url, init), ENV);
}

async function setup(words) {
  const store = new MemoryStore();
  const coach = await new Coach(VOCAB, store).load();
  await coach.updateSettings({ aiUrl: 'https://w.example/', aiToken: 'tok' });
  return { store, coach, fetchImpl: fakeWorker(words) };
}

test('without URL and token the AI part is not configured', async () => {
  assert.equal(isConfigured({}), false);
  const store = new MemoryStore();
  const coach = await new Coach(VOCAB, store).load();
  await assert.rejects(requestWords({ field: 'cloud' }, { coach, store }), (e) => e instanceof AiError && e.code === 'not_configured');
});

test('wrong token gives a clear Persian error', async () => {
  const { coach } = await setup([]);
  await coach.updateSettings({ aiToken: 'wrong' });
  await assert.rejects(testConnection(coach.settings, fakeWorker([])), (e) => e.code === 'unauthorized' && /رمز/.test(e.messageFa));
});

test('connection test returns the model name', async () => {
  const { coach, fetchImpl } = await setup([]);
  assert.equal((await testConnection(coach.settings, fetchImpl)).model, 'gemini-test');
});

test('new words go to the review queue, not directly into the deck', async () => {
  const ctx = await setup([word('die Hochverfügbarkeit'), word('der Knoten')]);
  const { added } = await requestWords({ field: 'cloud', count: 2 }, ctx);
  assert.equal(added.length, 2);
  assert.equal((await pendingWords(ctx.store)).length, 2);
  assert.ok(!ctx.coach.byId.has(added[0].id), 'not in the deck before approval');
});

test('asking again does not create duplicates of pending or existing words', async () => {
  const ctx = await setup([word('die Hochverfügbarkeit'), word('das Rechenzentrum')]);
  const first = await requestWords({ field: 'cloud' }, ctx);
  assert.equal(first.added.length, 1, 'Rechenzentrum already exists');
  const second = await requestWords({ field: 'cloud' }, ctx);
  assert.equal(second.added.length, 0, 'Hochverfügbarkeit is already pending');
});

test('approve: the word joins the deck and is learned with SM-2; it survives a restart', async () => {
  const ctx = await setup([word('die Hochverfügbarkeit')]);
  const { added } = await requestWords({ field: 'cloud' }, ctx);
  await approveWord(added[0].id, ctx);
  assert.ok(ctx.coach.byId.has(added[0].id));
  await ctx.coach.rate(added[0].id, Rating.GOOD);
  assert.equal(ctx.coach.statusOf(added[0].id), 'learning');
  assert.deepEqual((await approvedWords(ctx.store)).map((w) => w.id), [added[0].id]);
  assert.equal((await pendingWords(ctx.store)).length, 0);
});

test('reject removes the word; delete removes an approved word and its progress', async () => {
  const ctx = await setup([word('die Hochverfügbarkeit'), word('der Knoten')]);
  const { added } = await requestWords({ field: 'cloud' }, ctx);
  await rejectWord(added[0].id, ctx);
  assert.equal((await pendingWords(ctx.store)).length, 1);
  await approveWord(added[1].id, ctx);
  await ctx.coach.rate(added[1].id, Rating.GOOD);
  await deleteApprovedWord(added[1].id, ctx);
  assert.ok(!ctx.coach.byId.has(added[1].id));
  assert.ok(!ctx.coach.progress.has(added[1].id));
  const left = await ctx.store.getCustomWords();
  assert.deepEqual(left.map((w) => w.status).sort(), ['deleted', 'rejected'], 'only markers are kept (for sync)');
  assert.equal((await approvedWords(ctx.store)).length, 0);
});

test('a rejected word is not suggested again', async () => {
  const ctx = await setup([word('die Hochverfügbarkeit')]);
  const first = await requestWords({ field: 'cloud' }, ctx);
  await rejectWord(first.added[0].id, ctx);
  const again = await requestWords({ field: 'cloud' }, ctx);
  assert.equal(again.added.length, 0);
});

test('edit validates the word before saving', async () => {
  const ctx = await setup([word('die Hochverfügbarkeit')]);
  const { added } = await requestWords({ field: 'cloud' }, ctx);
  assert.deepEqual(await editWord(added[0].id, { fa: 'دسترس‌پذیری بالا' }, ctx), []);
  assert.equal((await pendingWords(ctx.store))[0].fa, 'دسترس‌پذیری بالا');
  assert.ok((await editWord(added[0].id, { fa: 'high availability' }, ctx)).length > 0, 'Persian required');
});

test('AI words are part of the backup', async () => {
  const ctx = await setup([word('die Hochverfügbarkeit')]);
  const { added } = await requestWords({ field: 'cloud' }, ctx);
  await approveWord(added[0].id, ctx);
  const backup = JSON.parse(JSON.stringify(await ctx.coach.exportBackup()));
  const other = new MemoryStore();
  await other.importAll(backup);
  assert.deepEqual((await other.getCustomWords()).map((w) => w.id), [added[0].id]);
});
