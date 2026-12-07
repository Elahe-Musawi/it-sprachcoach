// "New words with AI" screen (T-20): ask Gemini (through the worker) for new
// words of a field, review them, then approve / edit / reject.
import { CATEGORIES, LEVELS, POS_FA } from '../data/schema.js';
import {
  isConfigured, requestWords, pendingWords, approvedWords, approveWord, rejectWord, editWord, deleteApprovedWord,
} from '../ai.js';
import { fa, de, en, faNum, esc, speakButton, categoryOf } from './render.js';

const EDITABLE = [
  ['de', 'آلمانی', 'ltr'], ['en', 'انگلیسی', 'ltr'], ['fa', 'فارسی', 'rtl'],
  ['explanationFa', 'توضیح فارسی', 'rtl'], ['exampleDe', 'مثال آلمانی', 'ltr'],
  ['exampleFa', 'ترجمهٔ مثال', 'rtl'], ['grammar', 'گرامر', 'ltr'],
];

export function renderAi(root, ctx) {
  const { coach, toast, navigate } = ctx;
  const store = coach.store;
  const myFields = coach.settings.fields?.length ? coach.settings.fields : ['programming'];
  let field = myFields[0];
  let level = 'B1';
  let count = 5;
  let busy = false;
  let editing = null;

  async function draw() {
    const pending = await pendingWords(store);
    const approved = await approvedWords(store);
    if (!root.isConnected) return;

    if (!isConfigured(coach.settings)) {
      root.innerHTML = `
        <header class="page-head"><h1>${fa('✨ لغت تازه با هوش مصنوعی')}</h1></header>
        <section class="panel">
          <p>${fa('این بخش با Gemini لغت‌های تازهٔ هر حوزه را می‌سازد. لغت‌ها اول در صف تأیید می‌آیند و فقط بعد از تأیید تو به کارت‌ها اضافه می‌شوند.')}</p>
          <p>${fa('برای شروع، آدرس Worker و رمز اتصال را در تنظیمات وارد کن (راهنما: docs/SETUP-AI.md).')}</p>
          <button class="primary" id="toSettings">${fa('رفتن به تنظیمات')}</button>
        </section>
        ${approvedSection(approved)}`;
      root.querySelector('#toSettings').onclick = () => navigate('settings');
      bindApproved();
      return;
    }

    root.innerHTML = `
      <header class="page-head">
        <h1>${fa('✨ لغت تازه با هوش مصنوعی')}</h1>
        <p class="muted">${fa('لغت‌ها اول اینجا می‌مانند. فقط بعد از تأیید تو وارد کارت‌ها می‌شوند.')}</p>
      </header>
      <section class="panel form">
        <label>${fa('حوزه')}
          <select id="field">${CATEGORIES.map((c) => `<option value="${c.id}" ${c.id === field ? 'selected' : ''}>${c.icon} ${esc(c.fa)}</option>`).join('')}</select>
        </label>
        <div class="row-btns">
          <label class="grow">${fa('سطح')}
            <select id="level">${LEVELS.map((l) => `<option ${l === level ? 'selected' : ''}>${l}</option>`).join('')}</select>
          </label>
          <label class="grow">${fa('تعداد')}
            <select id="count">${[3, 5, 10].map((n) => `<option value="${n}" ${n === count ? 'selected' : ''}>${faNum(n)}</option>`).join('')}</select>
          </label>
        </div>
        <button class="primary big-btn" id="gen" ${busy ? 'disabled' : ''}>${fa(busy ? '⏳ در حال ساختن…' : '✨ ساختن لغت‌های تازه')}</button>
        <p class="muted small">${fa('لغت‌های تکراری خودکار حذف می‌شوند. ترجمه‌ها را قبل از تأیید با دقت بخوان؛ هوش مصنوعی هم اشتباه می‌کند.')}</p>
      </section>

      <section class="panel">
        <h3>${fa(`صف تأیید (${faNum(pending.length)})`)}</h3>
        ${pending.length ? pending.map(pendingCard).join('') : `<p class="muted">${fa('صف خالی است.')}</p>`}
      </section>
      ${approvedSection(approved)}`;

    root.querySelector('#field').onchange = (e) => { field = e.target.value; };
    root.querySelector('#level').onchange = (e) => { level = e.target.value; };
    root.querySelector('#count').onchange = (e) => { count = Number(e.target.value); };
    root.querySelector('#gen').onclick = generate;
    root.querySelectorAll('[data-approve]').forEach((b) => (b.onclick = () => act(() => approveWord(b.dataset.approve, { store, coach }), 'به کارت‌ها اضافه شد ✅')));
    root.querySelectorAll('[data-reject]').forEach((b) => (b.onclick = () => act(() => rejectWord(b.dataset.reject, { store }), 'حذف شد')));
    root.querySelectorAll('[data-edit]').forEach((b) => (b.onclick = () => { editing = b.dataset.edit; draw(); }));
    const form = root.querySelector('#editForm');
    if (form) {
      form.onsubmit = async (e) => {
        e.preventDefault();
        const patch = Object.fromEntries(EDITABLE.map(([k]) => [k, form.elements[k].value.trim()]));
        const problems = await editWord(editing, patch, { store, coach });
        if (problems.length) { toast('بعضی فیلدها خالی یا نادرست است'); return; }
        editing = null;
        toast('ذخیره شد');
        draw();
      };
      form.querySelector('#cancelEdit').onclick = () => { editing = null; draw(); };
    }
    bindApproved();
  }

  function pendingCard(w) {
    if (editing === w.id) {
      return `
        <form class="ai-card editing" id="editForm">
          ${EDITABLE.map(([k, label, dir]) => `
            <label>${fa(label)}
              <textarea name="${k}" rows="${k.startsWith('example') || k === 'explanationFa' ? 2 : 1}" dir="${dir}">${esc(w[k])}</textarea>
            </label>`).join('')}
          <div class="row-btns">
            <button class="primary" type="submit">${fa('ذخیره')}</button>
            <button class="secondary" type="button" id="cancelEdit">${fa('انصراف')}</button>
          </div>
        </form>`;
    }
    const cat = categoryOf(w.category);
    const rel = (w.related || []).map((id) => coach.byId.get(id)).filter(Boolean);
    return `
      <article class="ai-card">
        <div class="card-meta">
          <span class="chip">${cat.icon} ${fa(cat.fa)}</span>
          <span class="chip level" dir="ltr">${esc(w.level)}</span>
          <span class="chip">${fa(POS_FA[w.pos])}</span>
        </div>
        <p class="ai-de">${de(w.de)} ${speakButton(w.de, 'de-DE', 'anhören')}</p>
        <p>${fa(w.fa, 'big')} · ${en(w.en)}</p>
        <p>${fa(w.explanationFa)}</p>
        <p class="ex-de">${de(w.exampleDe)}</p>
        <p class="muted">${fa(w.exampleFa)}</p>
        <p class="grammar">${de(w.grammar)}</p>
        ${w.grammarNoteFa ? `<p class="note">${fa(w.grammarNoteFa)}</p>` : ''}
        ${rel.length ? `<div class="related">${rel.map((r) => `<span class="rel-chip">${de(r.de)}</span>`).join('')}</div>` : ''}
        <div class="row-btns">
          <button class="primary" data-approve="${esc(w.id)}">${fa('✓ تأیید')}</button>
          <button class="secondary" data-edit="${esc(w.id)}">${fa('✎ ویرایش')}</button>
          <button class="link danger" data-reject="${esc(w.id)}">${fa('✗ رد')}</button>
        </div>
      </article>`;
  }

  function approvedSection(approved) {
    if (!approved.length) return '';
    return `
      <section class="panel">
        <h3>${fa(`لغت‌های تأییدشدهٔ هوش مصنوعی (${faNum(approved.length)})`)}</h3>
        <ul class="word-list">${approved.map((w) => `
          <li>
            <div>${de(w.de)}<br>${fa(w.fa, 'muted')}</div>
            <button class="link danger" data-delete="${esc(w.id)}">${fa('حذف')}</button>
          </li>`).join('')}
        </ul>
      </section>`;
  }

  function bindApproved() {
    root.querySelectorAll('[data-delete]').forEach((b) => (b.onclick = () => {
      if (!confirm('این لغت و پیشرفتش از کارت‌ها حذف شود؟')) return;
      act(() => deleteApprovedWord(b.dataset.delete, { store, coach }), 'حذف شد');
    }));
  }

  async function act(fn, okMessage) {
    try {
      await fn();
      toast(okMessage);
    } catch (err) {
      toast(err.messageFa || 'خطا!');
      console.error(err);
    }
    draw();
  }

  async function generate() {
    if (busy) return;
    busy = true;
    draw();
    try {
      const { added, skipped } = await requestWords({ field, level, count }, { coach, store });
      toast(added.length
        ? `${faNum(added.length)} لغت تازه در صف تأیید${skipped ? ` (${faNum(skipped)} تکراری یا نامعتبر حذف شد)` : ''}`
        : 'لغت تازه‌ای پیدا نشد؛ دوباره امتحان کن');
    } catch (err) {
      toast(err.messageFa || 'خطا!');
      console.error(err);
    }
    busy = false;
    draw();
  }

  draw();
}
