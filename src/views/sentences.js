import { SITUATIONS } from '../data/sentences.js';
import { sentenceFrontHtml, sentenceBackHtml } from './render.js';
import { renderStudy } from './study.js';

export function renderSentences(root, ctx, overrides = {}) {
  const { sentenceCoach: coach, coach: wordCoach } = ctx;
  return renderStudy(root, ctx, {
    coach,
    groups: SITUATIONS,
    allLabel: 'همهٔ موقعیت‌ها',
    moreLabel: '۳ جملهٔ جدید دیگر یاد بگیرم',
    moreCount: 3,
    noun: 'جمله',
    cardClass: 'sentence-card',
    front: (s) => sentenceFrontHtml(s, {
      showEnglish: coach.settings.showEnglishOnFront,
      status: coach.statusOf(s.id),
    }),
    back: (s) => sentenceBackHtml(s, {
      words: s.wordIds.map((id) => wordCoach.byId.get(id)).filter(Boolean),
      wordStatus: (id) => wordCoach.statusOf(id),
    }),
    ...overrides,
  });
}
