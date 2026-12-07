import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeBackups, emptyBackup, historyKey } from '../src/sync.js';
import { BACKUP_FORMAT } from '../src/store.js';

const T = 1_700_000_000_000;
const card = (id, lastReviewed, extra = {}) => ({ id, phase: 'review', lastReviewed, reviews: 1, interval: 1, ...extra });
const rev = (cardId, at, rating = 2) => ({ deck: 'words', cardId, at, rating, wasNew: false });
const backup = (parts) => ({ ...emptyBackup(), ...parts });

test('history of both devices is kept, without duplicates', () => {
  const shared = rev('server', T);
  const phone = backup({ history: [shared, rev('client', T + 10)] });
  const laptop = backup({ history: [{ ...shared, hid: 99 }, rev('netzwerk', T + 5)] });
  const m = mergeBackups(phone, laptop);
  assert.deepEqual(m.history.map((h) => h.cardId), ['server', 'netzwerk', 'client']);
  assert.ok(m.history.every((h) => !('hid' in h)), 'local ids removed');
});

test('per card, the newest state wins', () => {
  const phone = backup({ progress: [card('server', T + 100, { interval: 6 }), card('client', T)] });
  const laptop = backup({ progress: [card('server', T + 50, { interval: 3 }), card('client', T + 200, { interval: 9 })] });
  const m = mergeBackups(phone, laptop);
  assert.equal(m.progress.find((p) => p.id === 'server').interval, 6);
  assert.equal(m.progress.find((p) => p.id === 'client').interval, 9);
});

test('merge is symmetric and repeatable', () => {
  const a = backup({ progress: [card('a', T)], history: [rev('a', T)], settings: { dailyGoal: 5, updatedAt: T } });
  const b = backup({ progress: [card('b', T + 1)], history: [rev('b', T + 1)], settings: { dailyGoal: 8, updatedAt: T + 9 } });
  assert.deepEqual(mergeBackups(a, b), mergeBackups(b, a));
  const once = mergeBackups(a, b);
  assert.deepEqual(mergeBackups(once, b), once, 'merging again changes nothing');
});

test('a reset on one device is not undone by the other device', () => {
  const laptop = backup({ progress: [card('server', T)], history: [rev('server', T)] });
  const phone = backup({ history: [rev('server', T), { deck: 'reset', cardId: 'server', at: T + 10 }] });
  assert.equal(mergeBackups(laptop, phone).progress.length, 0);
  // learned again after the reset → kept
  const later = backup({ progress: [card('server', T + 20)] });
  assert.equal(mergeBackups(mergeBackups(laptop, phone), later).progress.length, 1);
});

test('"reset all" removes older history and progress from every device', () => {
  const laptop = backup({ progress: [card('a', T), card('b', T + 50)], history: [rev('a', T), rev('b', T + 50)] });
  const phone = backup({ history: [{ deck: 'reset-all', at: T + 30 }] });
  const m = mergeBackups(laptop, phone);
  assert.deepEqual(m.progress.map((p) => p.id), ['b'], 'b was learned after the reset');
  assert.deepEqual(m.history.map((h) => h.deck), ['reset-all', 'words']);
});

test('AI words: newest version wins, deleted words stay deleted', () => {
  const w = { id: 'ai-knoten', de: 'der Knoten', status: 'pending', createdAt: T };
  const approved = { ...w, status: 'approved', approvedAt: T + 10 };
  const deleted = { id: 'ai-knoten', de: 'der Knoten', status: 'deleted', deletedAt: T + 20 };
  assert.equal(mergeBackups(backup({ customWords: [w] }), backup({ customWords: [approved] })).customWords[0].status, 'approved');
  assert.equal(mergeBackups(backup({ customWords: [approved] }), backup({ customWords: [deleted] })).customWords[0].status, 'deleted');
});

test('settings: newest wins, but device-only keys (token, address) are never synced', () => {
  const phone = backup({ settings: { dailyGoal: 5, aiToken: 'secret', aiUrl: 'https://x', updatedAt: T + 100 } });
  const laptop = backup({ settings: { dailyGoal: 12, updatedAt: T } });
  const m = mergeBackups(phone, laptop);
  assert.equal(m.settings.dailyGoal, 5);
  assert.equal('aiToken' in m.settings, false);
  assert.equal('aiUrl' in m.settings, false);
  assert.equal(m.format, BACKUP_FORMAT);
});

test('history key separates decks and quiz/dialogue events', () => {
  assert.notEqual(historyKey(rev('server', T)), historyKey({ ...rev('server', T), deck: 'sentences' }));
  assert.notEqual(historyKey({ deck: 'dialogue', dialogueId: 'd-a', at: T, score: 4 }), historyKey({ deck: 'dialogue', dialogueId: 'd-b', at: T, score: 4 }));
});
