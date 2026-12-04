import { CATEGORIES } from '../data/schema.js';
import { cardFrontHtml, cardBackHtml } from './render.js';
import { renderStudy } from './study.js';

export function renderFlashcards(root, ctx, overrides = {}) {
  const { coach } = ctx;
  return renderStudy(root, ctx, {
    coach,
    groups: CATEGORIES,
    allLabel: 'همهٔ دسته‌ها',
    moreLabel: '۵ لغت جدید دیگر یاد بگیرم',
    noun: 'لغت',
    front: (entry) => cardFrontHtml(entry, {
      showEnglish: coach.settings.showEnglishOnFront,
      status: coach.statusOf(entry.id),
    }),
    back: (entry) => cardBackHtml(entry, coach.related(entry.id)),
    ...overrides,
  });
}
