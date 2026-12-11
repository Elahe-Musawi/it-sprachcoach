// AI conversation partner screens (T-21).
import { AI_SCENARIOS, AiChat, unavailableReasonFa, recordAiChat, aiChatCounts } from '../aichat.js';
import { fa, de, faNum, esc, speakButton } from './render.js';

/** Section at the top of the conversation list. */
export function aiSectionHtml(coach) {
  const reason = unavailableReasonFa(coach.settings);
  const counts = aiChatCounts(coach.history);
  return `
    <section class="panel ai-chat-panel">
      <h2>${fa('🤖 گفتگوی آزاد با هوش مصنوعی')}</h2>
      <p class="muted">${fa('هر چه می‌خواهی به آلمانی بنویس. هم‌صحبت تو جواب می‌دهد و هر جمله‌ات را به فارسی تصحیح می‌کند.')}</p>
      ${reason ? `<p class="ai-off" role="status">${fa(`⚠️ ${reason}`)}</p>` : ''}
      <ul class="dialogue-list">
        ${AI_SCENARIOS.map((s) => {
          const n = counts.get(s.id) || 0;
          return `<li>
            <button class="dialogue-row ai-row" data-ai="${esc(s.id)}" ${reason ? 'disabled aria-disabled="true"' : ''}>
              <span class="cat-icon">${s.icon}</span>
              <span class="cat-names">${fa(s.titleFa)}<small dir="ltr" lang="de">${esc(s.titleDe)}</small></span>
              <span class="dialogue-meta"><span class="chip level" dir="ltr">${esc(s.level)}</span>${n ? `<span class="chip status-learning">${fa(`${faNum(n)} بار`)}</span>` : ''}</span>
            </button>
          </li>`;
        }).join('')}
      </ul>
      ${reason && !coach.settings.aiUrl ? `<button class="secondary" id="aiSettings">${fa('رفتن به تنظیمات')}</button>` : ''}
    </section>
    <h2 class="section-title">${fa('📚 مکالمه‌های آماده (آفلاین)')}</h2>`;
}

function correctionHtml(c) {
  if (!c) return '';
  if (c.isCorrect) {
    return `
      <section class="panel feedback-card q-best ai-correction">
        <p class="verdict">${fa('✅ درست بود!')}</p>
        ${c.explanationFa ? `<p>${fa(c.explanationFa)}</p>` : ''}
        ${c.betterAlternative ? `
          <div class="better">
            <p class="muted small">${fa('طبیعی‌تر می‌شود گفت:')}</p>
            <p>${de(c.betterAlternative)} ${speakButton(c.betterAlternative, 'de-DE', 'anhören')}</p>
          </div>` : ''}
      </section>`;
  }
  return `
    <section class="panel feedback-card q-ok ai-correction">
      <p class="verdict">${fa('✏️ تصحیح')}</p>
      ${c.corrected ? `<p>${de(c.corrected)} ${speakButton(c.corrected, 'de-DE', 'anhören')}</p>` : ''}
      ${c.mistakes.length ? `<ul class="notes mistakes">${c.mistakes.map((m) => `
        <li><span dir="ltr" lang="de"><s>${esc(m.wrong)}</s> → <b>${esc(m.right)}</b></span>${m.noteFa ? ` ${fa(`(${m.noteFa})`)}` : ''}</li>`).join('')}
      </ul>` : ''}
      ${c.explanationFa ? `<p>${fa(c.explanationFa)}</p>` : ''}
      ${c.betterAlternative ? `
        <div class="better">
          <p class="muted small">${fa('طبیعی‌تر می‌شود گفت:')}</p>
          <p>${de(c.betterAlternative)} ${speakButton(c.betterAlternative, 'de-DE', 'anhören')}</p>
        </div>` : ''}
    </section>`;
}

function bubbleHtml(m, scenario) {
  if (m.role === 'partner') {
    return `
      <div class="bubble them">
        <span class="speaker">${esc(scenario.partner)}</span>
        <p>${de(m.de)} ${speakButton(m.de, 'de-DE', 'anhören')}</p>
        ${m.fa ? `<details class="translation"><summary>${fa('ترجمه')}</summary>${fa(m.fa)}</details>` : ''}
      </div>`;
  }
  const cls = m.correction ? (m.correction.isCorrect ? '' : 'q-ok') : '';
  return `<div class="bubble me ${cls}"><p>${de(m.de)}</p></div>${correctionHtml(m.correction)}`;
}

/** Route #/conversations?ai=<scenario id> */
export function renderAiChat(root, ctx, scenario, { fetchImpl } = {}) {
  const { coach, navigate, toast } = ctx;
  const chat = new AiChat(scenario, { settings: coach.settings, fetchImpl });
  let error = '';
  let saved = false;
  let draft = '';

  function draw() {
    const reason = unavailableReasonFa(coach.settings);
    const canWrite = !chat.ended && !chat.busy && chat.messages.length > 0 && !reason;
    root.innerHTML = `
      <header class="page-head">
        <button class="link back-link" id="back">${fa('→ همهٔ مکالمه‌ها')}</button>
        <h1>${scenario.icon} ${fa(scenario.titleFa)}</h1>
        <p class="muted" dir="ltr" lang="de">${esc(scenario.titleDe)} · ${esc(scenario.partner)}</p>
      </header>
      <p class="context">${fa(`🎯 ${scenario.goalFa}`)}</p>
      <div class="chat ai-chat">
        ${chat.messages.map((m) => bubbleHtml(m, scenario)).join('')}
        ${chat.busy ? `<div class="bubble them typing"><span class="speaker">${esc(scenario.partner)}</span><p>…</p></div>` : ''}
      </div>
      ${error ? `<p class="ai-off" role="alert">${fa(`⚠️ ${error}`)}</p>
        <button class="secondary" id="retry">${fa('دوباره امتحان کن')}</button>` : ''}
      ${reason && !error ? `<p class="ai-off" role="status">${fa(`⚠️ ${reason}`)}</p>` : ''}
      ${chat.ended ? '' : `
        <form id="aiForm" class="ai-form" autocomplete="off">
          <textarea id="aiText" rows="2" dir="ltr" lang="de" autocapitalize="sentences" spellcheck="false"
                    placeholder="Schreib auf Deutsch …" ${canWrite ? '' : 'disabled'}>${esc(draft)}</textarea>
          <div class="ai-actions">
            <button class="primary" type="submit" ${canWrite ? '' : 'disabled'}>${fa('فرستادن')}</button>
            <span class="muted small">${fa(`${faNum(chat.turnsLeft)} پیام دیگر`)}</span>
          </div>
        </form>`}
      <button class="${chat.ended ? 'primary' : 'secondary'}" id="finish" ${chat.busy ? 'disabled' : ''}>${fa(chat.ended ? 'دیدن نتیجه' : 'پایان گفتگو')}</button>`;

    root.querySelector('#back').onclick = () => navigate('conversations');
    root.querySelector('#finish').onclick = finish;
    root.querySelector('#retry')?.addEventListener('click', () => (chat.messages.length ? sendDraft() : start()));
    const form = root.querySelector('#aiForm');
    if (form) {
      const ta = root.querySelector('#aiText');
      ta.oninput = () => { draft = ta.value; };
      ta.onkeydown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); }
      };
      form.onsubmit = (e) => { e.preventDefault(); sendDraft(); };
      if (canWrite) ta.focus({ preventScroll: true });
    }
    const chatEl = root.querySelector('.ai-chat');
    chatEl.lastElementChild?.scrollIntoView?.({ block: 'nearest' });
  }

  async function start() {
    error = '';
    const p = chat.start();
    draw();
    try {
      await p;
    } catch (err) {
      error = err.messageFa || 'خطا در اتصال.';
    }
    if (root.isConnected) draw();
  }

  async function sendDraft() {
    const text = draft.trim();
    if (!text) { toast('اول یک جمله بنویس'); return; }
    error = '';
    const p = chat.send(text);
    draw();
    try {
      await p;
      draft = '';
    } catch (err) {
      error = err.messageFa || 'خطا در اتصال.';
    }
    if (root.isConnected) draw();
  }

  async function finish() {
    if (!saved) {
      saved = true;
      try { await recordAiChat(coach, chat); } catch (err) { console.error(err); toast('ذخیره نشد!'); }
    }
    drawResult();
  }

  function drawResult() {
    const { turns, correct, corrections } = chat.summary();
    const pct = turns ? Math.round((correct / turns) * 100) : 0;
    root.innerHTML = `
      <header class="page-head"><h1>${scenario.icon} ${fa(scenario.titleFa)}</h1></header>
      <section class="panel empty">
        ${turns ? `
          <div class="ring big-ring" style="--p:${pct}"><span>${faNum(correct)}<small>${fa(`از ${faNum(turns)}`)}</small></span></div>
          <h2>${fa(pct === 100 ? 'همهٔ جمله‌هایت درست بود! 🎉' : pct >= 50 ? 'خوب بود! 👍' : 'هر گفتگو تمرین است، ادامه بده 💪')}</h2>
          <p class="muted">${fa(`${faNum(correct)} جملهٔ درست از ${faNum(turns)} جمله`)}</p>`
        : `<h2>${fa('هنوز جمله‌ای ننوشتی.')}</h2>`}
        ${corrections.length ? `
          <div class="block" style="text-align:start">
            <h4>${fa('جمله‌هایی که تصحیح شدند (برای مرور)')}</h4>
            <ul class="ai-review">${corrections.map((m) => `
              <li>
                <p dir="ltr" lang="de"><s>${esc(m.de)}</s></p>
                <p>${de(m.correction.corrected || m.correction.betterAlternative || '')}</p>
                ${m.correction.explanationFa ? `<p class="muted small">${fa(m.correction.explanationFa)}</p>` : ''}
              </li>`).join('')}
            </ul>
          </div>` : ''}
        <button class="primary" id="again">${fa('گفتگوی تازه با همین موقعیت')}</button>
        <button class="secondary" id="done">${fa('همهٔ مکالمه‌ها')}</button>
      </section>`;
    root.querySelector('#again').onclick = () => ctx.rerender();
    root.querySelector('#done').onclick = () => navigate('conversations');
  }

  const onNet = () => { if (root.isConnected && !saved) draw(); };
  window.addEventListener('online', onNet);
  window.addEventListener('offline', onNet);
  if (unavailableReasonFa(coach.settings)) draw();
  else start();
  return () => {
    window.removeEventListener('online', onNet);
    window.removeEventListener('offline', onNet);
  };
}
