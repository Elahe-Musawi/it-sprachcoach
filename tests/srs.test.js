import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  schedule, newCardState, statusOf, isDue, Rating, CONFIG, MINUTE, DAY, startOfDay, previewInterval,
} from '../src/srs.js';

const NOW = new Date(2026, 0, 15, 10, 0, 0).getTime(); // 15 Jan 2026, 10:00 local

function graduated(now = NOW) {
  let s = newCardState('x');
  s = schedule(s, Rating.GOOD, now);
  s = schedule(s, Rating.GOOD, now + 10 * MINUTE);
  return s;
}

test('new card starts as "new" with default ease', () => {
  const s = newCardState('a');
  assert.equal(statusOf(s), 'new');
  assert.equal(s.ease, CONFIG.startingEase);
  assert.equal(isDue(s, NOW), false);
});

test('schedule never mutates the previous state', () => {
  const s = newCardState('a');
  const copy = JSON.stringify(s);
  schedule(s, Rating.GOOD, NOW);
  assert.equal(JSON.stringify(s), copy);
});

test('Again on a new card: back in 1 minute, counted as incorrect', () => {
  const s = schedule(newCardState('a'), Rating.AGAIN, NOW);
  assert.equal(s.phase, 'learning');
  assert.equal(s.due, NOW + MINUTE);
  assert.equal(s.incorrect, 1);
  assert.equal(s.correct, 0);
  assert.equal(statusOf(s), 'learning');
});

test('Good walks through learning steps and graduates to 1 day', () => {
  let s = schedule(newCardState('a'), Rating.GOOD, NOW);
  assert.equal(s.phase, 'learning');
  assert.equal(s.due, NOW + 10 * MINUTE);
  s = schedule(s, Rating.GOOD, NOW + 10 * MINUTE);
  assert.equal(s.phase, 'review');
  assert.equal(s.interval, 1);
  assert.equal(s.due, startOfDay(NOW) + DAY);
  assert.equal(s.correct, 2);
  assert.equal(s.reviews, 2);
});

test('Easy on a new card graduates immediately with 4 days and higher ease', () => {
  const s = schedule(newCardState('a'), Rating.EASY, NOW);
  assert.equal(s.phase, 'review');
  assert.equal(s.interval, CONFIG.easyInterval);
  assert.ok(s.ease > CONFIG.startingEase);
});

test('Hard in learning repeats the step (between current and next step)', () => {
  const s = schedule(newCardState('a'), Rating.HARD, NOW);
  assert.equal(s.phase, 'learning');
  assert.ok(s.due > NOW + MINUTE && s.due < NOW + 10 * MINUTE);
});

test('review intervals grow: Easy > Good > Hard', () => {
  const g = graduated();
  const later = g.due + 1000;
  const hard = schedule(g, Rating.HARD, later);
  const good = schedule(g, Rating.GOOD, later);
  const easy = schedule(g, Rating.EASY, later);
  assert.ok(hard.interval < good.interval || hard.interval === good.interval);
  assert.ok(easy.interval > good.interval);
  assert.ok(good.interval >= 2);
});

test('Good repeatedly multiplies interval by ease (SM-2)', () => {
  let s = graduated();
  const intervals = [];
  for (let i = 0; i < 5; i++) {
    s = schedule(s, Rating.GOOD, s.due + 1000);
    intervals.push(s.interval);
  }
  for (let i = 1; i < intervals.length; i++) assert.ok(intervals[i] > intervals[i - 1]);
  assert.ok(intervals.at(-1) >= CONFIG.knownInterval);
  assert.equal(statusOf(s), 'known');
});

test('Again on a review card = lapse: relearning, lower ease, halved interval', () => {
  let s = graduated();
  for (let i = 0; i < 3; i++) s = schedule(s, Rating.GOOD, s.due + 1000);
  const before = s;
  const t = s.due + 1000;
  s = schedule(s, Rating.AGAIN, t);
  assert.equal(s.lapses, 1);
  assert.equal(s.phase, 'learning');
  assert.equal(s.relearning, true);
  assert.equal(s.due, t + CONFIG.relearningSteps[0]);
  assert.ok(s.ease < before.ease);
  assert.equal(s.interval, Math.max(1, Math.round(before.interval * 0.5)));
  // Relearning Good brings it back to review with the reduced interval
  const r = schedule(s, Rating.GOOD, t + 10 * MINUTE);
  assert.equal(r.phase, 'review');
  assert.equal(r.interval, s.interval);
});

test('ease never drops below the minimum', () => {
  let s = graduated();
  for (let i = 0; i < 20; i++) {
    s = schedule(s, Rating.AGAIN, s.due + 1000);
    s = schedule(s, Rating.GOOD, s.due + 1000);
  }
  assert.ok(s.ease >= CONFIG.minEase);
});

test('repeatedly forgotten words become "difficult"', () => {
  let s = graduated();
  s = schedule(s, Rating.AGAIN, s.due + 1000);
  s = schedule(s, Rating.GOOD, s.due + 1000);
  s = schedule(s, Rating.AGAIN, s.due + 1000);
  s = schedule(s, Rating.GOOD, s.due + 1000);
  assert.equal(s.lapses, 2);
  assert.equal(statusOf(s), 'difficult');
});

test('invalid rating throws', () => {
  assert.throws(() => schedule(newCardState('a'), 7, NOW));
});

test('previewInterval gives readable labels', () => {
  const s = newCardState('a');
  assert.equal(previewInterval(s, Rating.AGAIN, NOW), '1 min');
  assert.match(previewInterval(s, Rating.EASY, NOW), /d$/);
});
