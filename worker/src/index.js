// Cloudflare Worker: a small, private proxy between the app and Gemini (T-19).
//
// Why a proxy? The app is public (GitHub Pages). A Gemini API key inside the
// app could be copied by anyone. Here the key stays a Cloudflare *secret*.
// The app must send a second secret (APP_TOKEN) so strangers cannot use
// your free Gemini quota.
//
// Secrets (set with `npx wrangler secret put …`):  GEMINI_API_KEY, APP_TOKEN
// Variables (wrangler.toml):                      GEMINI_MODEL, ALLOWED_ORIGINS
// KV namespace binding (optional, T-22):           SYNC  → cloud backup & sync
import { CATEGORIES, LEVELS, POS_FA, validateEntry, germanKey, slugId } from '../../src/data/schema.js';
import { mergeBackups, emptyBackup, isBackup } from '../../src/sync.js';
import { AI_SCENARIOS, AI_MAX_TURNS } from '../../src/data/ai-scenarios.js';

export { germanKey, slugId };

export const MAX_WORDS = 10;
export const MAX_SYNC_BYTES = 20 * 1024 * 1024; // KV values may be up to 25 MiB
export const MAX_MESSAGE_CHARS = 600;
const SYNC_KEY = 'backup';
const PERSIAN = /[؀-ۿ]/;
const GEMINI_URL = (model) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

// ───────────── helpers ─────────────

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  return {
    'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : allowed[0] || '',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function json(data, status, request, env) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders(request, env) },
  });
}

/** Compares two strings without leaking the position of the first difference. */
export function safeEqual(a, b) {
  const x = String(a);
  const y = String(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    diff |= (x.charCodeAt(i) || 0) ^ (y.charCodeAt(i) || 0);
  }
  return diff === 0;
}

// ───────────── Gemini request ─────────────

/** JSON Schema for the model's answer (Gemini structured output). */
export function wordsSchema(count) {
  return {
    type: 'object',
    properties: {
      words: {
        type: 'array',
        maxItems: count,
        items: {
          type: 'object',
          properties: {
            de: { type: 'string', description: 'German: noun with article, verb in infinitive, or a natural phrase' },
            en: { type: 'string' },
            fa: { type: 'string', description: 'Short Persian translation' },
            explanationFa: { type: 'string', description: '1-2 simple Persian sentences: meaning and usage at work' },
            exampleDe: { type: 'string', description: 'Realistic sentence from everyday software work' },
            exampleFa: { type: 'string' },
            grammar: { type: 'string', description: 'German grammar: plural / verb forms / case' },
            grammarNoteFa: { type: 'string', description: 'Optional short Persian grammar note, or empty' },
            pos: { type: 'string', enum: Object.keys(POS_FA) },
            level: { type: 'string', enum: LEVELS },
            related: { type: 'array', items: { type: 'string' }, description: 'ids from the existing list' },
          },
          required: ['de', 'en', 'fa', 'explanationFa', 'exampleDe', 'exampleFa', 'grammar', 'pos', 'level', 'related'],
        },
      },
    },
    required: ['words'],
  };
}

export function buildPrompt({ field, level, count, existing }) {
  const cat = CATEGORIES.find((c) => c.id === field);
  const list = existing.map((w) => `${w.id}: ${w.de}`).join('\n');
  return `You write vocabulary flashcards for a Persian-speaking IT intern (Praktikantin) at a German software company.
She understands general German but needs the words that German IT teams really use at work.

Field: ${cat.en} (${cat.de})
Target CEFR level: ${level} (one level easier or harder is fine)
Create exactly ${count} NEW entries for this field.

Rules:
- Never repeat a word from the list of existing words below (also not with another article or spelling).
- Prefer words that are frequent in German IT workplaces and connect to existing words.
- de: nouns with article (der/die/das), verbs in the infinitive, phrases as natural German. Use English loanwords only if German IT teams really say them.
- en: accurate English.
- fa: short, natural Persian (Persian script). An English technical term may follow in parentheses.
- explanationFa: 1–2 simple Persian sentences about meaning and when it is used at work.
- exampleDe: one realistic sentence from everyday software work (stand-up, ticket, code review, deployment, support …). Natural, not a literal translation.
- exampleFa: natural Persian translation of exampleDe.
- grammar: for nouns "der X, die Xe" (with plural), for verbs "infinitive – Präteritum – Perfekt", for phrases the case they need. German and Latin script only.
- grammarNoteFa: short Persian note if useful (separable verb, reflexive, plural only …), otherwise "".
- related: 1–4 ids copied exactly from the existing list that are closely related.

Existing words (id: German):
${list}`;
}

/** Turns Gemini's answer into validated vocabulary entries. */
export function parseWords(geminiJson, { field, existing, count }) {
  const text = geminiJson?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  let raw;
  try {
    raw = JSON.parse(text).words || [];
  } catch {
    return { words: [], rejected: [{ reason: 'invalid JSON from model' }] };
  }
  const existingIds = new Set(existing.map((w) => w.id));
  const seenKeys = new Set(existing.map((w) => germanKey(w.de)));
  const words = [];
  const rejected = [];
  for (const r of raw) {
    if (words.length >= count) break;
    const entry = {
      id: slugId(r.de || ''),
      category: field,
      level: r.level,
      pos: r.pos,
      de: String(r.de || '').trim(),
      en: String(r.en || '').trim(),
      fa: String(r.fa || '').trim(),
      explanationFa: String(r.explanationFa || '').trim(),
      exampleDe: String(r.exampleDe || '').trim(),
      exampleFa: String(r.exampleFa || '').trim(),
      grammar: String(r.grammar || '').trim(),
      ...(r.grammarNoteFa && String(r.grammarNoteFa).trim() ? { grammarNoteFa: String(r.grammarNoteFa).trim() } : {}),
      related: [...new Set((r.related || []).filter((id) => existingIds.has(id)))].slice(0, 4),
      source: 'ai',
    };
    const key = germanKey(entry.de);
    if (!key || seenKeys.has(key)) {
      rejected.push({ de: entry.de, reason: 'duplicate' });
      continue;
    }
    const problems = validateEntry(entry, existingIds);
    if (/[؀-ۿ]/.test(entry.de + entry.en + entry.exampleDe + entry.grammar)) problems.push('Persian in German field');
    if (problems.length) {
      rejected.push({ de: entry.de, reason: problems.join('; ') });
      continue;
    }
    seenKeys.add(key);
    words.push(entry);
  }
  return { words, rejected };
}

// ───────────── AI conversation partner (T-21) ─────────────

/** JSON Schema for one conversation turn. */
export function chatSchema() {
  return {
    type: 'object',
    properties: {
      correction: {
        type: 'object',
        description: 'Feedback on the intern’s LAST message. Use isCorrect=true and empty strings when there is no last message.',
        properties: {
          isCorrect: { type: 'boolean', description: 'true if grammar, spelling and word choice are correct and natural enough' },
          corrected: { type: 'string', description: 'Her message with only the necessary corrections (German). Same as her message if correct.' },
          betterAlternative: { type: 'string', description: 'A more natural way a German IT colleague would say it (German), or "" if hers is already natural' },
          explanationFa: { type: 'string', description: 'Short, friendly explanation of the mistakes in simple Persian (Persian script); German words in «»' },
          mistakes: {
            type: 'array',
            maxItems: 5,
            items: {
              type: 'object',
              properties: {
                wrong: { type: 'string', description: 'the wrong German words' },
                right: { type: 'string', description: 'the correct German words' },
                noteFa: { type: 'string', description: 'very short Persian reason (e.g. Akkusativ, Verb am Ende)' },
              },
              required: ['wrong', 'right', 'noteFa'],
            },
          },
        },
        required: ['isCorrect', 'corrected', 'betterAlternative', 'explanationFa', 'mistakes'],
      },
      reply: { type: 'string', description: 'Your next message in the conversation, in German only (1-3 short sentences)' },
      replyFa: { type: 'string', description: 'Persian translation of reply' },
      ended: { type: 'boolean', description: 'true only if the conversation has reached a natural end' },
    },
    required: ['correction', 'reply', 'replyFa', 'ended'],
  };
}

export function buildChatPrompt(scenario, messages, level) {
  const transcript = messages.length
    ? messages.map((m) => `${m.role === 'me' ? 'Intern' : scenario.partner}: ${m.de}`).join('\n')
    : '(no messages yet: you start the conversation)';
  const last = messages.at(-1);
  return `You are ${scenario.partner}, ${scenario.partnerRole}, at a German software company.
You talk to a Persian-speaking IT intern (Praktikantin) who is practising German for work. Her level is about ${level}.

Situation: ${scenario.situation}

Rules for your reply:
- Stay in your role. Speak natural, everyday German as used in German IT teams${scenario.formal ? ' and use "Sie"' : ' and use "du"'}.
- 1–3 short sentences, at about ${level} level. Ask one question at a time to keep the conversation going.
- If she writes something unclear, ask back as a real colleague would.
- Never switch to English or Persian in "reply".
- Set ended=true only when the conversation has reached a natural end (and then say goodbye in "reply").

Rules for "correction" (about HER last message only):
- ${last?.role === 'me' ? 'Check her last message for grammar, spelling, word order, articles, cases and word choice.' : 'There is no new message from her: isCorrect=true, all strings empty, no mistakes.'}
- Ignore missing final punctuation and tiny typos that do not change meaning.
- "corrected": minimal corrections only. "betterAlternative": how a German colleague would naturally say it, or "" if hers is already natural.
- "explanationFa": 1–3 short, kind sentences in simple Persian. Explain WHY (e.g. «weil» schickt das Verb ans Ende). Put German words inside «».

Conversation so far:
${transcript}`;
}

function geminiText(geminiJson) {
  return geminiJson?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
}

const str = (v, max = MAX_MESSAGE_CHARS) => String(v ?? '').trim().slice(0, max);

/** Validates Gemini's answer for one turn. Returns null if it cannot be used. */
export function parseChat(geminiJson, { hasUserMessage }) {
  let raw;
  try { raw = JSON.parse(geminiText(geminiJson)); } catch { return null; }
  const reply = str(raw?.reply);
  if (!reply || PERSIAN.test(reply)) return null;
  const c = raw.correction || {};
  let correction = null;
  if (hasUserMessage) {
    const mistakes = (Array.isArray(c.mistakes) ? c.mistakes : [])
      .map((m) => ({ wrong: str(m?.wrong, 120), right: str(m?.right, 120), noteFa: str(m?.noteFa, 200) }))
      .filter((m) => m.wrong && m.right && m.wrong !== m.right && !PERSIAN.test(m.wrong + m.right))
      .slice(0, 5);
    const corrected = PERSIAN.test(str(c.corrected)) ? '' : str(c.corrected);
    const better = PERSIAN.test(str(c.betterAlternative)) ? '' : str(c.betterAlternative);
    correction = {
      isCorrect: c.isCorrect === true && mistakes.length === 0,
      corrected,
      betterAlternative: better && better !== corrected ? better : '',
      explanationFa: str(c.explanationFa, 800),
      mistakes,
    };
  }
  return { reply, replyFa: str(raw.replyFa), ended: raw.ended === true, correction };
}

/** Checks the request body; returns { scenario, messages, level } or an error code. */
export function readChatRequest(body) {
  const scenario = AI_SCENARIOS.find((x) => x.id === body?.scenario);
  if (!scenario) return { error: 'bad_scenario' };
  const list = Array.isArray(body.messages) ? body.messages : [];
  if (list.length > AI_MAX_TURNS * 2 + 2) return { error: 'too_long' };
  const messages = [];
  for (const m of list) {
    if (!m || (m.role !== 'me' && m.role !== 'partner') || typeof m.de !== 'string') return { error: 'bad_messages' };
    const de = m.de.trim();
    if (!de || de.length > MAX_MESSAGE_CHARS) return { error: 'bad_messages' };
    messages.push({ role: m.role, de });
  }
  const level = LEVELS.includes(body.level) ? body.level : scenario.level;
  return { scenario, messages, level };
}

// ───────────── request handling ─────────────

export function createHandler(fetchImpl = (...a) => fetch(...a)) {
  return async function handle(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(request, env) });

    if (!env.APP_TOKEN || !env.GEMINI_API_KEY) {
      return json({ error: 'server_not_configured' }, 500, request, env);
    }
    const auth = request.headers.get('Authorization') || '';
    if (!safeEqual(auth, `Bearer ${env.APP_TOKEN}`)) {
      return json({ error: 'unauthorized' }, 401, request, env);
    }

    const model = env.GEMINI_MODEL || 'gemini-3.8-flash';
    if (request.method === 'GET' && url.pathname === '/health') {
      return json({ ok: true, model }, 200, request, env);
    }

    if (url.pathname === '/sync') {
      if (!env.SYNC) return json({ error: 'sync_not_configured' }, 501, request, env);
      const stored = (await env.SYNC.get(SYNC_KEY, 'json')) || emptyBackup();
      if (request.method === 'GET') return json({ data: stored }, 200, request, env);
      if (request.method === 'PUT') {
        const text = await request.text();
        if (text.length > MAX_SYNC_BYTES) return json({ error: 'too_large' }, 413, request, env);
        let body;
        try { body = JSON.parse(text); } catch { return json({ error: 'bad_json' }, 400, request, env); }
        if (!isBackup(body.data)) return json({ error: 'bad_backup' }, 400, request, env);
        // merge on the server too, so two devices syncing at once never lose data
        const merged = mergeBackups(stored, body.data);
        await env.SYNC.put(SYNC_KEY, JSON.stringify(merged));
        return json({ data: merged, syncedAt: Date.now() }, 200, request, env);
      }
    }

    if (request.method === 'POST' && url.pathname === '/words') {
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: 'bad_json' }, 400, request, env);
      }
      const field = body.field;
      if (!CATEGORIES.some((c) => c.id === field)) return json({ error: 'bad_field' }, 400, request, env);
      const level = LEVELS.includes(body.level) ? body.level : 'B1';
      const count = Math.min(MAX_WORDS, Math.max(1, Math.round(Number(body.count) || 5)));
      const existing = (Array.isArray(body.existing) ? body.existing : [])
        .filter((w) => w && typeof w.id === 'string' && typeof w.de === 'string')
        .slice(0, 600);

      const geminiRes = await fetchImpl(GEMINI_URL(model), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: buildPrompt({ field, level, count, existing }) }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            responseJsonSchema: wordsSchema(count),
            temperature: 0.7,
          },
        }),
      });
      if (!geminiRes.ok) {
        const status = geminiRes.status;
        // 429 = free quota used up; tell the app clearly
        return json({ error: status === 429 ? 'quota_exceeded' : 'gemini_error', status }, status === 429 ? 429 : 502, request, env);
      }
      const result = parseWords(await geminiRes.json(), { field, existing, count });
      return json({ ...result, model }, 200, request, env);
    }

    if (request.method === 'POST' && url.pathname === '/chat') {
      let body;
      try { body = await request.json(); } catch { return json({ error: 'bad_json' }, 400, request, env); }
      const req = readChatRequest(body);
      if (req.error) return json({ error: req.error }, 400, request, env);
      const hasUserMessage = req.messages.at(-1)?.role === 'me';
      const geminiRes = await fetchImpl(GEMINI_URL(model), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: buildChatPrompt(req.scenario, req.messages, req.level) }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            responseJsonSchema: chatSchema(),
            temperature: 0.8,
          },
        }),
      });
      if (!geminiRes.ok) {
        const status = geminiRes.status;
        return json({ error: status === 429 ? 'quota_exceeded' : 'gemini_error', status }, status === 429 ? 429 : 502, request, env);
      }
      const turn = parseChat(await geminiRes.json(), { hasUserMessage });
      if (!turn) return json({ error: 'bad_model_output' }, 502, request, env);
      return json({ ...turn, model }, 200, request, env);
    }

    return json({ error: 'not_found' }, 404, request, env);
  };
}

export default { fetch: createHandler() };
