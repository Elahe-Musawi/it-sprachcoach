import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHandler, parseWords, germanKey, slugId, safeEqual, buildPrompt, MAX_WORDS } from '../worker/src/index.js';
import { VOCAB } from '../src/data/vocab.js';

const ENV = {
  APP_TOKEN: 'secret-token',
  GEMINI_API_KEY: 'gemini-key',
  GEMINI_MODEL: 'gemini-test',
  ALLOWED_ORIGINS: 'https://elahe-musawi.github.io,http://localhost:8080',
};
const existing = VOCAB.map((e) => ({ id: e.id, de: e.de }));

const goodWord = {
  de: 'die Lastverteilung', en: 'load balancing', fa: 'توزیع بار',
  explanationFa: 'پخش کردن درخواست‌ها بین چند سرور.',
  exampleDe: 'Die Lastverteilung läuft über zwei Rechenzentren.',
  exampleFa: 'توزیع بار بین دو مرکز داده انجام می‌شود.',
  grammar: 'die Lastverteilung, die Lastverteilungen', grammarNoteFa: '',
  pos: 'noun', level: 'B2', related: ['lastverteiler', 'last', 'does-not-exist'],
};

function geminiReply(words) {
  return { candidates: [{ content: { parts: [{ text: JSON.stringify({ words }) }] } }] };
}

function req(path, { method = 'POST', token = 'secret-token', body, origin = 'https://elahe-musawi.github.io' } = {}) {
  const headers = { Origin: origin, 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return new Request(`https://worker.example${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
}

test('requests without the app token are refused (401)', async () => {
  let called = false;
  const handle = createHandler(async () => { called = true; });
  const res = await handle(req('/words', { token: 'wrong', body: { field: 'cloud' } }), ENV);
  assert.equal(res.status, 401);
  assert.equal(called, false, 'Gemini is never called');
  assert.equal((await handle(req('/health', { method: 'GET', token: null }), ENV)).status, 401);
});

test('CORS: only the app origins are allowed, preflight works', async () => {
  const handle = createHandler();
  const pre = await handle(req('/words', { method: 'OPTIONS', token: null }), ENV);
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get('Access-Control-Allow-Origin'), 'https://elahe-musawi.github.io');
  const other = await handle(req('/health', { method: 'GET', origin: 'https://evil.example' }), ENV);
  assert.notEqual(other.headers.get('Access-Control-Allow-Origin'), 'https://evil.example');
});

test('health check reports the model', async () => {
  const res = await createHandler()(req('/health', { method: 'GET' }), ENV);
  assert.deepEqual(await res.json(), { ok: true, model: 'gemini-test' });
});

test('the API key is sent only to Gemini, with structured output (JSON schema)', async () => {
  let sent;
  const handle = createHandler(async (url, init) => {
    sent = { url, init, body: JSON.parse(init.body) };
    return new Response(JSON.stringify(geminiReply([goodWord])), { status: 200 });
  });
  const res = await handle(req('/words', { body: { field: 'cloud', level: 'B2', count: 3, existing } }), ENV);
  assert.equal(res.status, 200);
  assert.match(sent.url, /models\/gemini-test:generateContent$/);
  assert.equal(sent.init.headers['x-goog-api-key'], 'gemini-key');
  assert.equal(sent.body.generationConfig.responseMimeType, 'application/json');
  assert.equal(sent.body.generationConfig.responseJsonSchema.properties.words.maxItems, 3);
  const data = await res.json();
  assert.ok(!JSON.stringify(data).includes('gemini-key'), 'key never returned to the app');
  assert.equal(data.words.length, 1);
});

test('generated words get id, field, source and only existing related ids', () => {
  const { words } = parseWords(geminiReply([goodWord]), { field: 'cloud', existing, count: 5 });
  const w = words[0];
  assert.equal(w.id, 'ai-lastverteilung');
  assert.equal(w.category, 'cloud');
  assert.equal(w.source, 'ai');
  assert.deepEqual(w.related, ['lastverteiler', 'last']);
  assert.equal('grammarNoteFa' in w, false, 'empty note dropped');
});

test('duplicates of existing words are rejected (article / umlaut variants too)', () => {
  const dup = { ...goodWord, de: 'Rechenzentrum' }; // exists as "das Rechenzentrum"
  const dup2 = { ...goodWord, de: 'die Lastverteilung' };
  const { words, rejected } = parseWords(geminiReply([goodWord, dup, dup2]), { field: 'cloud', existing, count: 5 });
  assert.deepEqual(words.map((w) => w.de), ['die Lastverteilung']);
  assert.equal(rejected.length, 2);
  assert.ok(rejected.every((r) => r.reason === 'duplicate'));
});

test('invalid entries are rejected (missing Persian, Persian in German fields)', () => {
  const noFa = { ...goodWord, de: 'die Ausfallsicherheit', fa: 'fail-safety' };
  const faInDe = { ...goodWord, de: 'der Knoten', grammar: 'der Knoten، جمع' };
  const { words, rejected } = parseWords(geminiReply([noFa, faInDe]), { field: 'cloud', existing, count: 5 });
  assert.equal(words.length, 0);
  assert.equal(rejected.length, 2);
});

test('broken model output does not crash', () => {
  const bad = { candidates: [{ content: { parts: [{ text: '{not json' }] } }] };
  assert.deepEqual(parseWords(bad, { field: 'cloud', existing, count: 5 }).words, []);
});

test('free quota used up → 429 quota_exceeded', async () => {
  const handle = createHandler(async () => new Response('{}', { status: 429 }));
  const res = await handle(req('/words', { body: { field: 'cloud', existing } }), ENV);
  assert.equal(res.status, 429);
  assert.equal((await res.json()).error, 'quota_exceeded');
});

test('count is limited and unknown fields are refused', async () => {
  let schemaMax;
  const handle = createHandler(async (url, init) => {
    schemaMax = JSON.parse(init.body).generationConfig.responseJsonSchema.properties.words.maxItems;
    return new Response(JSON.stringify(geminiReply([])), { status: 200 });
  });
  await handle(req('/words', { body: { field: 'cloud', count: 500, existing } }), ENV);
  assert.equal(schemaMax, MAX_WORDS);
  assert.equal((await handle(req('/words', { body: { field: 'kitchen' } }), ENV)).status, 400);
});

test('helpers', () => {
  assert.equal(germanKey('der Entwickler / die Entwicklerin'), 'entwickler');
  assert.equal(germanKey('die Störung'), 'stoerung');
  assert.equal(slugId('das Docker-Image'), 'ai-docker-image');
  assert.ok(safeEqual('abc', 'abc'));
  assert.ok(!safeEqual('abc', 'abd'));
  assert.ok(!safeEqual('abc', 'abcd'));
  const p = buildPrompt({ field: 'security', level: 'B1', count: 5, existing: existing.slice(0, 2) });
  assert.match(p, /IT Security/);
  assert.match(p, /rechner: der Rechner/);
});
