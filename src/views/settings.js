import { fa, faNum, esc } from './render.js';
import { testConnection } from '../ai.js';
import { CATEGORIES } from '../data/schema.js';
import { speak, ttsAvailable, findVoice } from '../tts.js';

export function renderSettings(root, { coach, sentenceCoach, toast, rerender, runSync }) {
  const sentenceCount = sentenceCoach.entries.length;
  const s = coach.settings;
  const deVoice = findVoice('de-DE');
  const enVoice = findVoice('en-US');

  const fields = new Set(s.fields || []);
  root.innerHTML = `
    <header class="page-head"><h1>${fa('تنظیمات')}</h1></header>

    <section class="panel form" id="fields-panel">
      <h3>${fa('حوزهٔ کاری من در IT')}</h3>
      <p class="muted small">${fa('لغت‌های جدیدِ حوزه‌هایی که انتخاب می‌کنید زودتر نمایش داده می‌شوند. لغت‌های پایه و ارتباط در محیط کار برای همه نمایش داده می‌شوند.')}</p>
      <div class="field-grid">
        ${CATEGORIES.filter((c) => c.field).map((c) => `
          <label class="field-chip ${fields.has(c.id) ? 'on' : ''}">
            <input type="checkbox" value="${c.id}" ${fields.has(c.id) ? 'checked' : ''}>
            <span class="field-icon">${c.icon}</span>
            ${fa(c.fa)}
            <small dir="ltr" lang="de">${esc(c.de)}</small>
          </label>`).join('')}
      </div>
    </section>

    <section class="panel form">
      <label>${fa('هدف روزانه (تعداد لغت جدید)')}
        <input id="goal" type="number" min="1" max="50" value="${s.dailyGoal}" inputmode="numeric">
      </label>
      <label>${fa('هدف روزانه (تعداد جملهٔ جدید)')}
        <input id="sgoal" type="number" min="1" max="20" value="${s.sentenceGoal}" inputmode="numeric">
      </label>
      <label class="switch">
        <input id="showEn" type="checkbox" ${s.showEnglishOnFront ? 'checked' : ''}>
        ${fa('نمایش معادل انگلیسی روی جلوی کارت')}
      </label>
    </section>

    <section class="panel form">
      <h3>${fa('تلفظ')}</h3>
      ${ttsAvailable() ? '' : `<p class="warn">${fa('این مرورگر از تلفظ پشتیبانی نمی‌کند.')}</p>`}
      <label>${fa('سرعت خواندن')} <output id="rateOut">${faNum(s.speechRate)}</output>
        <input id="rate" type="range" min="0.5" max="1.2" step="0.1" value="${s.speechRate}">
      </label>
      <div class="row-btns">
        <button class="secondary" id="testDe">🔊 <span dir="ltr" lang="de">Deutsch</span></button>
        <button class="secondary" id="testEn">🔊 <span dir="ltr" lang="en">English</span></button>
      </div>
      <p class="muted small">${fa(`صدای آلمانی: ${deVoice ? deVoice.name : 'پیدا نشد'} | صدای انگلیسی: ${enVoice ? enVoice.name : 'پیدا نشد'}`)}</p>
      <p class="muted small">${fa('نکته برای آیفون: در Settings › Accessibility › Spoken Content › Voices می‌توانید صدای آلمانی باکیفیت‌تر (Enhanced) را دانلود کنید.')}</p>
    </section>

    <section class="panel form">
      <h3>${fa('✨ اتصال به Gemini (اختیاری)')}</h3>
      <p class="muted small">${fa('برای ساختن لغت تازه با هوش مصنوعی. آدرس Worker و رمز APP_TOKEN را از راهنمای docs/SETUP-AI.md بردار. رمز فقط روی همین دستگاه ذخیره می‌شود.')}</p>
      <label>${fa('آدرس Worker')}
        <input id="aiUrl" type="url" dir="ltr" placeholder="https://it-sprachcoach-ai.….workers.dev" value="${esc(s.aiUrl)}">
      </label>
      <label>${fa('رمز اتصال (APP_TOKEN)')}
        <input id="aiToken" type="password" dir="ltr" autocomplete="off" value="${esc(s.aiToken)}">
      </label>
      <div class="row-btns">
        <button class="secondary" id="aiSave">${fa('ذخیره')}</button>
        <button class="secondary" id="aiTest">${fa('آزمایش اتصال')}</button>
      </div>
      <p class="muted small" id="aiStatus"></p>
    </section>

    <section class="panel form">
      <h3>${fa('☁️ همگام‌سازی ابری')}</h3>
      <p class="muted small">${fa('پیشرفت، تنظیمات و لغت‌های AI روی همان Worker ذخیره می‌شود؛ آیفون و لپ‌تاپ با هم یکی می‌شوند و با گم شدن گوشی چیزی از دست نمی‌رود. (لازم: اتصال بالا + KV، راهنما در docs/SETUP-AI.md)')}</p>
      <label class="switch">
        <input id="autoSync" type="checkbox" ${s.autoSync ? 'checked' : ''}>
        ${fa('همگام‌سازی خودکار (هنگام باز و بسته کردن اپ)')}
      </label>
      <button class="secondary" id="syncNow">${fa('همگام‌سازی الان')}</button>
      <p class="muted small" id="syncStatus">${fa(s.lastSyncAt
        ? `آخرین همگام‌سازی: ${new Date(s.lastSyncAt).toLocaleString('fa-IR', { dateStyle: 'medium', timeStyle: 'short' })}`
        : 'هنوز همگام‌سازی نشده')}</p>
    </section>

    <section class="panel form">
      <h3>${fa('پشتیبان‌گیری')}</h3>
      <p class="muted small">${fa('پیشرفت شما فقط روی همین دستگاه ذخیره می‌شود. هر چند وقت یک بار یک فایل پشتیبان بگیرید.')}</p>
      <div class="row-btns">
        <button class="secondary" id="export">${fa('دانلود فایل پشتیبان')}</button>
        <label class="secondary file-btn">${fa('بازیابی از فایل')}
          <input id="import" type="file" accept="application/json,.json" hidden>
        </label>
      </div>
      <p class="muted small" id="persist"></p>
    </section>

    <section class="panel form">
      <h3>${fa('ریست کامل')}</h3>
      <button class="danger-btn" id="resetAll">${fa('پاک کردن همهٔ پیشرفت‌ها')}</button>
    </section>

    <p class="muted small center" dir="ltr">IT SprachCoach · v0.7.0 · ${coach.entries.length} Wörter · ${sentenceCount} Sätze</p>`;

  const $ = (id) => root.querySelector(id);

  root.querySelectorAll('.field-chip input').forEach((cb) => {
    cb.onchange = async () => {
      cb.closest('.field-chip').classList.toggle('on', cb.checked);
      const chosen = [...root.querySelectorAll('.field-chip input:checked')].map((x) => x.value);
      await coach.updateSettings({ fields: chosen });
      toast('ذخیره شد');
    };
  });

  $('#goal').onchange = async (e) => {
    const v = Math.min(50, Math.max(1, Math.round(Number(e.target.value) || 10)));
    e.target.value = v;
    await coach.updateSettings({ dailyGoal: v });
    toast('ذخیره شد');
  };
  $('#sgoal').onchange = async (e) => {
    const v = Math.min(20, Math.max(1, Math.round(Number(e.target.value) || 3)));
    e.target.value = v;
    await coach.updateSettings({ sentenceGoal: v });
    toast('ذخیره شد');
  };
  $('#showEn').onchange = async (e) => {
    await coach.updateSettings({ showEnglishOnFront: e.target.checked });
    toast('ذخیره شد');
  };
  $('#rate').oninput = (e) => { $('#rateOut').textContent = faNum(Number(e.target.value)); };
  $('#rate').onchange = async (e) => {
    await coach.updateSettings({ speechRate: Number(e.target.value) });
    toast('ذخیره شد');
  };
  $('#testDe').onclick = () => speak('Ich kümmere mich darum.', 'de-DE', coach.settings.speechRate);
  $('#testEn').onclick = () => speak('I will take care of it.', 'en-US', coach.settings.speechRate);

  const saveAi = async () => {
    await coach.updateSettings({ aiUrl: $('#aiUrl').value.trim(), aiToken: $('#aiToken').value.trim() });
  };
  $('#aiSave').onclick = async () => { await saveAi(); toast('ذخیره شد'); };
  $('#aiTest').onclick = async () => {
    await saveAi();
    $('#aiStatus').innerHTML = fa('⏳ در حال آزمایش…');
    try {
      const r = await testConnection(coach.settings);
      $('#aiStatus').innerHTML = fa(`✅ اتصال برقرار است (مدل: ${r.model})`);
    } catch (err) {
      $('#aiStatus').innerHTML = fa(`❌ ${err.messageFa || 'خطا'}`);
    }
  };
  $('#autoSync').onchange = async (e) => {
    await coach.updateSettings({ autoSync: e.target.checked });
    toast('ذخیره شد');
  };
  $('#syncNow').onclick = async () => {
    await saveAi();
    $('#syncStatus').innerHTML = fa('⏳ در حال همگام‌سازی…');
    try {
      const r = await runSync({ silent: true, rerender: false });
      toast('همگام‌سازی انجام شد ☁️');
      $('#syncStatus').innerHTML = fa(`✅ انجام شد: ${faNum(r.cards)} کارت، ${faNum(r.reviews)} مرور`);
    } catch (err) {
      $('#syncStatus').innerHTML = fa(`❌ ${err.messageFa || 'خطا'}`);
    }
  };
  $('#export').onclick = async () => {
    const data = await coach.exportBackup();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `it-sprachcoach-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  $('#import').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!confirm('پیشرفت فعلی با محتوای این فایل جایگزین شود؟')) return;
      await coach.importBackup(data);
      toast('بازیابی شد ✅');
      rerender();
    } catch (err) {
      toast('فایل معتبر نیست');
      console.error(err);
    }
  };
  $('#resetAll').onclick = async () => {
    if (!confirm('همهٔ پیشرفت‌ها و تاریخچه پاک شود؟ این کار برگشت‌پذیر نیست.')) return;
    await coach.resetAll();
    toast('همه‌چیز پاک شد');
    rerender();
  };

  navigator.storage?.persisted?.().then((ok) => {
    $('#persist').innerHTML = fa(ok
      ? '✅ مرورگر اجازهٔ ذخیرهٔ دائمی داده است.'
      : 'ℹ️ برای ذخیرهٔ مطمئن‌تر روی آیفون، اپ را به صفحهٔ اصلی (Home Screen) اضافه کنید.');
  });
}
