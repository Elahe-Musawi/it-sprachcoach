// Pure HTML helpers (no DOM access) – easy to test, including RTL/LTR rules:
// Persian text is always rendered with dir="rtl" lang="fa",
// German/English text always with dir="ltr" and its own lang.
import { CATEGORIES, POS_FA } from '../data/schema.js';

export function esc(s) {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Persian digits for numbers shown in the Persian UI. */
export function faNum(n) {
  return Number(n).toLocaleString('fa-IR');
}

// Latin words inside Persian text (e.g. «Rechner», API) are isolated with
// <bdi dir="ltr"> so quotes and punctuation around them stay in the right place.
const LATIN_RUN = /([A-Za-zÄÖÜäöüß0-9](?:[A-Za-zÄÖÜäöüß0-9 .\/+\-_]*[A-Za-zÄÖÜäöüß0-9])?)/;
export function faText(text) {
  return String(text ?? '')
    .split(LATIN_RUN)
    .map((part, i) => (i % 2 ? `<bdi dir="ltr">${esc(part)}</bdi>` : esc(part)))
    .join('');
}

export const fa = (text, cls = '') => `<span class="fa ${cls}" dir="rtl" lang="fa">${faText(text)}</span>`;
export const de = (text, cls = '') => `<span class="de ${cls}" dir="ltr" lang="de">${esc(text)}</span>`;
export const en = (text, cls = '') => `<span class="en ${cls}" dir="ltr" lang="en">${esc(text)}</span>`;

export const STATUS_FA = {
  new: 'جدید',
  learning: 'در حال یادگیری',
  review: 'مرور',
  known: 'بلدم',
  difficult: 'سخت',
};

export function categoryOf(id) {
  return CATEGORIES.find((c) => c.id === id);
}

export function speakButton(text, lang, label) {
  return `<button class="speak" type="button" data-speak="${esc(text)}" data-lang="${lang}" aria-label="${esc(label)}">🔊</button>`;
}

export function cardFrontHtml(entry, { showEnglish = true, status = 'new' } = {}) {
  const cat = categoryOf(entry.category);
  return `
    <div class="card-meta">
      <span class="chip">${cat.icon} ${fa(cat.fa)}</span>
      <span class="chip level" dir="ltr">${esc(entry.level)}</span>
      <span class="chip status-${status}">${fa(STATUS_FA[status])}</span>
    </div>
    <div class="card-word">${de(entry.de, 'big')}</div>
    ${showEnglish ? `<div class="card-en">${en(entry.en)}</div>` : ''}
    <div class="card-actions">${speakButton(entry.de, 'de-DE', 'Aussprache Deutsch')}</div>
    <p class="hint">${fa('برای دیدن پاسخ روی کارت بزنید')}</p>`;
}

export function cardBackHtml(entry, related = []) {
  const grammarNote = entry.grammarNoteFa ? `<p class="note">${fa(entry.grammarNoteFa)}</p>` : '';
  const rel = related.length
    ? `<section class="block">
         <h4>${fa('واژه‌های مرتبط')}</h4>
         <div class="related">${related
           .map((r) => `<span class="rel-chip">${de(r.de)} <small>${fa(r.fa)}</small></span>`)
           .join('')}</div>
       </section>`
    : '';
  return `
    <div class="back-head">
      <div class="back-de">${de(entry.de)} ${speakButton(entry.de, 'de-DE', 'Aussprache Deutsch')}</div>
      <div class="back-fa">${fa(entry.fa, 'big')}</div>
      <div class="back-en">${en(entry.en)} ${speakButton(entry.en, 'en-US', 'English pronunciation')}</div>
    </div>
    <section class="block">
      <h4>${fa('توضیح')}</h4>
      <p>${fa(entry.explanationFa)}</p>
    </section>
    <section class="block example">
      <h4>${fa('مثال')}</h4>
      <p class="ex-de">${de(entry.exampleDe)} ${speakButton(entry.exampleDe, 'de-DE', 'Beispiel anhören')}</p>
      <p class="ex-fa">${fa(entry.exampleFa)}</p>
    </section>
    <section class="block">
      <h4>${fa('گرامر')} — ${fa(POS_FA[entry.pos])}</h4>
      <p class="grammar">${de(entry.grammar)}</p>
      ${grammarNote}
    </section>
    ${rel}`;
}
