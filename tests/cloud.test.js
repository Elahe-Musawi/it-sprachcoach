import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VOCAB } from '../src/data/vocab.js';
import { Coach } from '../src/coach.js';
import { MemoryStore } from '../src/store.js';
import { createHandler } from '../worker/src/index.js';
import { syncNow } from '../src/cloud.js';
import { Rating, DAY } from '../src/srs.js';

const ENV_BASE = { APP_TOKEN: 'tok', GEMINI_API_KEY: 'k', ALLOWED_ORIGINS: 'http://localhost:8080' };

/** Cloudflare KV stand-in */
function fakeKV() {
  const m = new Map();
  return {
    async get(k, type) { const v = m.get(k); return v == null ? null : type === 'json' ? JSON.parse(v) : v; },
    async put(k, v) { m.set(k, v); },
  };
}

function worker(env) {
  const handle = createHandler();
  return (url, init) => handle(new Request(url, init), env);
}

async function device(fetchImpl, clock) {
  const store = new MemoryStore();
  const coach = await new Coach(VOCAB, store, clock).load();
  await coach.updateSettings({ aiUrl: 'https://w.example', aiToken: 'tok' });
  const sync = async () => {
    const r = await syncNow({ store, settings: coach.settings, fetchImpl, now: clock() });
    await coach.load(); // the app reloads its state after a sync
    return r;
  };
  return { store, coach, sync };
}

function makeClock(start = new Date(2026, 11, 7, 9).getTime()) {
  let t = start;
  const c = () => t;
  c.advance = (ms) => { t += ms; };
  return c;
}

test('without KV the worker answers "sync not configured" with a Persian message in the app', async () => {
  const clock = makeClock();
  const d = await device(worker({ ...ENV_BASE }), clock);
  await assert.rejects(d.sync(), (e) => e.code === 'sync_off' && /KV/.test(e.messageFa));
});

test('phone and laptop: both end with all reviews of both devices', async () => {
  const env = { ...ENV_BASE, SYNC: fakeKV() };
  const clock = makeClock();
  const phone = await device(worker(env), clock);
  const laptop = await device(worker(env), clock);

  await phone.coach.rate('server', Rating.GOOD);
  clock.advance(60_000);
  await laptop.coach.rate('client', Rating.EASY);

  await phone.sync();
  await laptop.sync();
  await phone.sync();

  for (const d of [phone, laptop]) {
    assert.ok(d.coach.progress.has('server'));
    assert.ok(d.coach.progress.has('client'));
    assert.equal(d.coach.history.length, 2);
  }
});

test('a new phone gets everything back (lost or new device)', async () => {
  const env = { ...ENV_BASE, SYNC: fakeKV() };
  const clock = makeClock();
  const old = await device(worker(env), clock);
  await old.coach.updateSettings({ dailyGoal: 7, fields: ['cloud'] });
  for (const id of ['server', 'client', 'netzwerk']) await old.coach.rate(id, Rating.GOOD);
  await old.sync();

  const fresh = await device(worker(env), clock);
  await fresh.sync();
  assert.equal(fresh.coach.progress.size, 3);
  assert.equal(fresh.coach.settings.dailyGoal, 7);
  assert.deepEqual(fresh.coach.settings.fields, ['cloud']);
  assert.equal(fresh.coach.settings.aiToken, 'tok', 'own token kept');
});

test('studying on both devices on the same day: newest state per card wins', async () => {
  const env = { ...ENV_BASE, SYNC: fakeKV() };
  const clock = makeClock();
  const phone = await device(worker(env), clock);
  const laptop = await device(worker(env), clock);
  await phone.coach.rate('server', Rating.EASY);
  await phone.sync();
  await laptop.sync();
  clock.advance(5 * DAY);
  await laptop.coach.rate('server', Rating.GOOD); // later review on the laptop
  await laptop.sync();
  await phone.sync();
  assert.equal(phone.coach.stateOf('server').reviews, 2);
  assert.deepEqual(phone.coach.stateOf('server'), laptop.coach.stateOf('server'));
});

test('a reset word stays reset after syncing', async () => {
  const env = { ...ENV_BASE, SYNC: fakeKV() };
  const clock = makeClock();
  const phone = await device(worker(env), clock);
  const laptop = await device(worker(env), clock);
  await phone.coach.rate('server', Rating.GOOD);
  await phone.sync();
  await laptop.sync();
  clock.advance(1000);
  await laptop.coach.resetWord('server');
  await laptop.sync();
  await phone.sync();
  assert.equal(phone.coach.statusOf('server'), 'new');
});

test('wrong token: sync refused, local data untouched', async () => {
  const env = { ...ENV_BASE, SYNC: fakeKV() };
  const clock = makeClock();
  const d = await device(worker(env), clock);
  await d.coach.rate('server', Rating.GOOD);
  await d.coach.updateSettings({ aiToken: 'wrong' });
  await assert.rejects(d.sync(), (e) => e.code === 'unauthorized');
  assert.ok(d.coach.progress.has('server'));
});
