// Vocabulary data model. AI-generated words (Phase 4) must use the same shape,
// with source: 'ai' so they can be reviewed before they enter the study queue.

// Categories = IT work fields. `field: true` marks a specialisation the user
// can choose in Settings ("my fields"); the others are useful for everyone.
export const CATEGORIES = [
  { id: 'fundamentals', field: false, de: 'IT-Grundlagen', en: 'IT Fundamentals', fa: 'مفاهیم پایهٔ IT', icon: '💻' },
  { id: 'programming', field: true, de: 'Programmierung', en: 'Programming', fa: 'برنامه‌نویسی', icon: '🧩' },
  { id: 'web', field: true, de: 'Web & Frontend', en: 'Web & Frontend', fa: 'وب و فرانت‌اند', icon: '🌐' },
  { id: 'databases', field: true, de: 'Datenbanken & Daten', en: 'Databases & Data', fa: 'پایگاه داده و داده', icon: '🗄️' },
  { id: 'git', field: true, de: 'Git & Versionskontrolle', en: 'Git & Version Control', fa: 'گیت و کنترل نسخه', icon: '🌿' },
  { id: 'testing', field: true, de: 'Testing & QA', en: 'Testing & QA', fa: 'تست و تضمین کیفیت', icon: '🧪' },
  { id: 'devops', field: true, de: 'DevOps & CI/CD', en: 'DevOps & CI/CD', fa: 'دواپس و CI/CD', icon: '🚀' },
  { id: 'cloud', field: true, de: 'Cloud & Infrastruktur', en: 'Cloud & Infrastructure', fa: 'کلاد و زیرساخت', icon: '☁️' },
  { id: 'networking', field: true, de: 'Netzwerke', en: 'Networking', fa: 'شبکه', icon: '📡' },
  { id: 'security', field: true, de: 'IT-Sicherheit', en: 'IT Security', fa: 'امنیت IT', icon: '🔒' },
  { id: 'activedirectory', field: true, de: 'Active Directory & Audit', en: 'Active Directory & Audit', fa: 'اکتیو دایرکتوری و ممیزی امنیتی', icon: '🏛️' },
  { id: 'agile', field: true, de: 'Agile & Projektmanagement', en: 'Agile & Project Management', fa: 'اجایل و مدیریت پروژه', icon: '📋' },
  { id: 'support', field: true, de: 'IT-Support', en: 'IT Support', fa: 'پشتیبانی IT', icon: '🛠️' },
  { id: 'adrules', field: false, de: 'Regelcodes im Bericht', en: 'Audit rule codes', fa: 'کدهای قوانین در گزارش', icon: '🔖' },
  { id: 'presentation', field: false, de: 'Präsentation & Projekt', en: 'Presentation & Project', fa: 'ارائه و پروژه', icon: '🎤' },
  { id: 'workplace', field: false, de: 'Kommunikation im Team', en: 'Workplace Communication', fa: 'ارتباط در محیط کار', icon: '💬' },
  { id: 'general', field: false, de: 'Allgemeiner Wortschatz', en: 'General Vocabulary', fa: 'واژه‌های عمومی کار', icon: '📚' },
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

/** Comparison key for German words: no article, no umlauts, lower case. */
export function germanKey(de) {
  return String(de)
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/^(der|die|das)\s+/, '')
    .replace(/\s*\/.*$/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Id for an AI-generated word. */
export function slugId(de) {
  return `ai-${germanKey(de).replace(/\s+/g, '-').slice(0, 40)}`;
}
