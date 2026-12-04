// Vocabulary data model. AI-generated words (Phase 4) must use the same shape,
// with source: 'ai' so they can be reviewed before they enter the study queue.

export const CATEGORIES = [
  { id: 'fundamentals', de: 'IT-Grundlagen', en: 'IT Fundamentals', fa: 'مفاهیم پایهٔ IT', icon: '💻' },
  { id: 'development', de: 'Softwareentwicklung', en: 'Software Development', fa: 'توسعهٔ نرم‌افزار', icon: '🧩' },
  { id: 'git', de: 'Git & GitHub', en: 'Git & GitHub', fa: 'گیت و گیت‌هاب', icon: '🌿' },
  { id: 'testing', de: 'Softwaretests', en: 'Software Testing', fa: 'تست نرم‌افزار', icon: '🧪' },
  { id: 'devops', de: 'DevOps & Deployment', en: 'DevOps & Deployment', fa: 'دواپس و استقرار', icon: '🚀' },
  { id: 'workplace', de: 'Kommunikation im Team', en: 'Workplace Communication', fa: 'ارتباط در محیط کار', icon: '💬' },
  { id: 'general', de: 'Allgemeiner Wortschatz', en: 'General Vocabulary', fa: 'واژه‌های عمومی کار', icon: '📚' },
];

export const LEVELS = ['A2', 'B1', 'B2', 'C1'];

export const POS_FA = {
  noun: 'اسم',
  verb: 'فعل',
  adj: 'صفت',
  adv: 'قید',
  phrase: 'عبارت',
};

export const REQUIRED_FIELDS = [
  'id', 'category', 'level', 'pos', 'de', 'en', 'fa',
  'explanationFa', 'exampleDe', 'exampleFa', 'grammar',
];

/** Returns a list of problems (empty list = valid). */
export function validateEntry(e, knownIds = null) {
  const problems = [];
  for (const f of REQUIRED_FIELDS) {
    if (typeof e[f] !== 'string' || e[f].trim() === '') problems.push(`${e.id || '?'}: missing ${f}`);
  }
  if (e.category && !CATEGORIES.some((c) => c.id === e.category)) problems.push(`${e.id}: bad category ${e.category}`);
  if (e.level && !LEVELS.includes(e.level)) problems.push(`${e.id}: bad level ${e.level}`);
  if (e.pos && !POS_FA[e.pos]) problems.push(`${e.id}: bad pos ${e.pos}`);
  if (e.fa && !/[؀-ۿ]/.test(e.fa)) problems.push(`${e.id}: fa is not Persian`);
  if (e.explanationFa && !/[؀-ۿ]/.test(e.explanationFa)) problems.push(`${e.id}: explanationFa is not Persian`);
  if (e.exampleFa && !/[؀-ۿ]/.test(e.exampleFa)) problems.push(`${e.id}: exampleFa is not Persian`);
  if (!Array.isArray(e.related)) problems.push(`${e.id}: related must be an array`);
  else if (knownIds) {
    for (const r of e.related) if (!knownIds.has(r)) problems.push(`${e.id}: related id not found: ${r}`);
  }
  return problems;
}
