// All statistics are computed from real stored progress + review history.
import { statusOf, isDue, dayKey, startOfDay, DAY } from './srs.js';

export function computeStats(entries, progress, history, { now, dailyGoal = 10, activityHistory = history } = {}) {
  const counts = { new: 0, learning: 0, review: 0, known: 0, difficult: 0 };
  let due = 0;
  for (const e of entries) {
    const p = progress.get(e.id);
    counts[statusOf(p)] += 1;
    if (p && isDue(p, now)) due += 1;
  }
  const started = entries.length - counts.new;

  const today = dayKey(now);
  const reviewsToday = history.filter((h) => dayKey(h.at) === today);
  const newToday = reviewsToday.filter((h) => h.wasNew).length;

  // activity per day (all practice, also other decks)
  const perDay = new Map();
  for (const h of activityHistory) {
    const k = dayKey(h.at);
    perDay.set(k, (perDay.get(k) || 0) + 1);
  }

  // streak: consecutive days with at least one review, ending today
  // (or yesterday, so the streak is not shown as broken before today's session)
  let streak = 0;
  let cursor = startOfDay(now);
  if (!perDay.has(dayKey(cursor))) cursor -= DAY;
  while (perDay.has(dayKey(cursor))) {
    streak += 1;
    cursor = startOfDay(cursor - DAY / 2); // DST-safe step back one day
  }

  const week = [];
  for (let i = 6; i >= 0; i--) {
    const ts = startOfDay(startOfDay(now) - i * DAY + DAY / 2);
    week.push({ day: dayKey(ts), ts, count: perDay.get(dayKey(ts)) || 0 });
  }

  const categories = {};
  for (const e of entries) {
    const c = (categories[e.category] ||= { total: 0, started: 0, known: 0 });
    c.total += 1;
    const st = statusOf(progress.get(e.id));
    if (st !== 'new') c.started += 1;
    if (st === 'known') c.known += 1;
  }

  const totalReviews = history.length;
  const correctReviews = history.filter((h) => h.rating > 0).length;

  return {
    total: entries.length,
    started,
    ...counts,
    due,
    newToday,
    reviewsToday: reviewsToday.length,
    dailyGoal,
    goalReached: newToday >= dailyGoal,
    streak,
    week,
    categories,
    totalReviews,
    accuracy: totalReviews ? Math.round((correctReviews / totalReviews) * 100) : null,
  };
}
