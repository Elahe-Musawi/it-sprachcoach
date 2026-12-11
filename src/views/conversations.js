// Conversation simulator screens (T-17): scenario list + dialogue player.
import { DIALOGUES, maxScore } from '../data/dialogues.js';
import { bestResults, pointsFor, recordDialogue } from '../conversation.js';
import { shuffle } from '../quiz.js';
import { evaluateFreeReply, correctionNotesFa } from '../correction.js';
import { fa, de, faNum, esc, speakButton, STATUS_FA } from './render.js';
import { AI_SCENARIOS } from '../data/ai-scenarios.js';
import { aiSectionHtml, renderAiChat } from './aichat.js';

const QUALITY_UI = {
  best: { cls: 'q-best', label: 'عالی! ✅' },
  ok: { cls: 'q-ok', label: 'قابل قبول 🟡' },
  wrong: { cls: 'q-wrong', label: 'نادرست ❌' },
  almost: { cls: 'q-ok', label: 'تقریباً! 🟠' },
  free: { cls: 'q-ok', label: 'جملهٔ تو با جواب‌های نمونه فرق دارد 🤔' },
};

const FREE_FEEDBACK = {
  best: 'جملهٔ تو درست است و با جواب عالی یکی است.',
  almost: 'جملهٔ تو به جواب عالی نزدیک است. اشتباه‌ها را ببین:',
  free: 'بررسی آفلاین فقط جملهٔ تو را با جواب‌های نمونه مقایسه می‌کند و نمی‌تواند هر جملهٔ دیگری را تصحیح کند. جملهٔ خودت را با جواب پیشنهادی مقایسه کن. برای تصحیح هر جملهٔ دلخواه، «گفتگوی آزاد با هوش مصنوعی» را بالای فهرست مکالمه‌ها امتحان کن.',
};

/** User's words coloured by the comparison result. */
function diffHtml(comparison) {
  const words = comparison.sequence.map((t) => {
    const title = t.expected && t.expected !== t.text ? ` title="${esc(t.expected)}"` : '';
    return `<span class="w w-${t.status}"${title}>${esc(t.text)}</span>`;
  }).join(' ');
  return `<p class="diff" dir="ltr" lang="de">${words}</p>
    <p class="legend">${fa('🟩 درست · 🟧 املا یا حرف بزرگ · 🟥 اضافه · 🟦 جاافتاده')}</p>`;
}

let cleanupNet = null;

/** Route #/conversations (list) and #/conversations?d=<id> (play). */
export function renderConversations(root, ctx) {
  const id = ctx.params?.d;
  const dialogue = id && DIALOGUES.find((d) => d.id === id);
  if (dialogue) return renderDialogue(root, ctx, { dialogue });
  const scenario = ctx.params?.ai && AI_SCENARIOS.find((x) => x.id === ctx.params.ai);
  if (scenario) return renderAiChat(root, ctx, scenario);
  return renderList(root, ctx);
}

function renderList(root, { coach, navigate }) {
  cleanupNet?.();
  const best = bestResults(coach.history);
  const done = DIALOGUES.filter((d) => best.has(d.id)).length;
  root.innerHTML = `
    <header class="page-head">
      <h1>${fa('شبیه‌ساز مکالمه')}</h1>
      <p class="muted">${fa(`موقعیت‌های واقعی محیط کار را تمرین کن. ${faNum(done)} از ${faNum(DIALOGUES.length)} مکالمه انجام شده.`)}</p>
    </header>
    ${aiSectionHtml(coach)}
    <ul class="dialogue-list">
      ${DIALOGUES.map((d) => {
        const r = best.get(d.id);
        const badge = r
          ? `<span class="chip ${r.score === r.max ? 'status-known' : 'status-learning'}">${fa(`بهترین: ${faNum(r.score)} از ${faNum(r.max)}`)}</span>`
          : `<span class="chip status-new">${fa(STATUS_FA.new)}</span>`;
        return `<li>
          <button class="dialogue-row" data-id="${esc(d.id)}">
            <span class="cat-icon">${d.icon}</span>
            <span class="cat-names">${fa(d.titleFa)}<small dir="ltr" lang="de">${esc(d.titleDe)}</small></span>
            <span class="dialogue-meta"><span class="chip level" dir="ltr">${esc(d.level)}</span>${badge}</span>
          </button>
        </li>`;
      }).join('')}
    </ul>`;
  root.querySelectorAll('.dialogue-row:not(.ai-row)').forEach((b) => (b.onclick = () => navigate('conversations', { d: b.dataset.id })));
  root.querySelectorAll('.ai-row').forEach((b) => (b.onclick = () => navigate('conversations', { ai: b.dataset.ai })));
  root.querySelector('#aiSettings')?.addEventListener('click', () => navigate('settings'));
  // going online/offline enables or disables the AI partner immediately
  const onNet = () => { if (root.isConnected) renderList(root, { coach, navigate }); };
  window.addEventListener('online', onNet);
  window.addEventListener('offline', onNet);
  cleanupNet = () => {
    window.removeEventListener('online', onNet);
    window.removeEventListener('offline', onNet);
    cleanupNet = null;
  };
  return () => cleanupNet?.(); // always removes the newest listeners
}

/**
 * Plays one dialogue. Used on its own and inside the daily session.
 * @param {object} opts { dialogue, embedded?, onFinish? }
 */
export function renderDialogue(root, ctx, { dialogue, embedded = false, onFinish = null }) {
  const { coach, navigate, toast } = ctx;
  const turns = dialogue.turns.map((turn) => ({ ...turn, shuffled: shuffle(turn.options) }));
  const choices = [];
  let i = 0;
  const log = []; // rendered chat history (HTML)

  function partnerBubble(turn) {
    return `
      <div class="bubble them">
        <span class="speaker">${esc(turn.speaker)}</span>
        <p>${de(turn.de)} ${speakButton(turn.de, 'de-DE', 'anhören')}</p>
        <details class="translation"><summary>${fa('ترجمه')}</summary>${fa(turn.fa)}</details>
      </div>`;
  }

  function draw() {
    const turn = turns[i];
    const header = embedded ? '' : `
      <header class="page-head">
        <button class="link back-link" id="back">${fa('→ همهٔ مکالمه‌ها')}</button>
        <h1>${dialogue.icon} ${fa(dialogue.titleFa)}</h1>
        <p class="muted" dir="ltr" lang="de">${esc(dialogue.titleDe)}</p>
      </header>`;
    root.innerHTML = `
      ${header}
      ${embedded ? `<h3>${dialogue.icon} ${fa(dialogue.titleFa)}</h3>` : ''}
      <p class="context">${fa(`🎬 ${dialogue.contextFa}`)}</p>
      <div class="chat">
        ${log.join('')}
        ${partnerBubble(turn)}
      </div>
      <p class="muted">${fa('جواب تو کدام است؟')}</p>
      <div class="options reply-options">
        ${turn.shuffled.map((o, k) => `
          <button class="option" data-k="${k}"><span class="opt-key" dir="ltr">${k + 1}</span>${de(o.de)}</button>`).join('')}
      </div>
      <details class="write-own" id="writeOwn">
        <summary>${fa('✍️ یا خودت جواب را بنویس')}</summary>
        <form id="ownForm" autocomplete="off">
          <textarea id="ownText" rows="2" dir="ltr" lang="de" autocapitalize="sentences" spellcheck="false"
                    placeholder="Schreib deine Antwort auf Deutsch …"></textarea>
          <button class="primary" type="submit">${fa('بررسی جملهٔ من')}</button>
        </form>
      </details>
      <div id="feedback"></div>`;
    root.querySelector('#back')?.addEventListener('click', () => navigate('conversations'));
    root.querySelector('#ownForm').onsubmit = (e) => { e.preventDefault(); writeOwn(); };
    root.querySelectorAll('.option').forEach((b) => (b.onclick = () => choose(Number(b.dataset.k))));
    root.querySelector('.chat').lastElementChild?.scrollIntoView?.({ block: 'nearest' });
  }

  function choose(k) {
    const turn = turns[i];
    if (choices.length > i) return;
    const chosen = turn.shuffled[k];
    root.querySelectorAll('.option').forEach((b, idx) => {
      const o = turn.shuffled[idx];
      if (o.quality === 'best') b.classList.add('right');
      else if (idx === k) b.classList.add('wrong');
    });
    applyChoice(chosen, `
      <p>${de(chosen.de)}</p>
      <p class="muted">${fa(chosen.fa)}</p>
      <p>${fa(chosen.feedbackFa)}</p>`);
  }

  function writeOwn() {
    const turn = turns[i];
    if (choices.length > i) return;
    const input = root.querySelector('#ownText').value.trim();
    const result = evaluateFreeReply(input, turn);
    if (result.quality === 'empty') { toast('اول یک جمله بنویس'); return; }
    const chosen = { quality: result.quality, de: input, own: true };
    const notes = correctionNotesFa(result.comparison);
    // a different sentence: no word-by-word comparison (it would only list the sample's words as "missing")
    const yours = result.quality === 'free'
      ? `<p class="diff" dir="ltr" lang="de">${esc(input)}</p>`
      : diffHtml(result.comparison);
    let body = `<p class="muted small">${fa('جملهٔ تو:')}</p>${yours}`;
    if (result.quality === 'ok' || result.quality === 'wrong') {
      // matches one of the known replies: use its explanation
      body += `<p>${fa(result.against.feedbackFa)}</p>`;
    } else {
      body += `<p>${fa(FREE_FEEDBACK[result.quality])}</p>`;
    }
    if (notes.length && result.quality !== 'free') {
      body += `<ul class="notes">${notes.map((n) => `<li>${fa(n)}</li>`).join('')}</ul>`;
    }
    root.querySelector('#ownText').disabled = true;
    root.querySelector('#ownForm button').disabled = true;
    applyChoice(chosen, body);
  }

  function applyChoice(chosen, bodyHtml) {
    const turn = turns[i];
    choices.push(chosen);
    const best = turn.options.find((o) => o.quality === 'best');
    const ui = QUALITY_UI[chosen.quality];
    root.querySelectorAll('.option').forEach((b) => { b.disabled = true; });
    root.querySelector('#writeOwn')?.removeAttribute('open');

    root.querySelector('#feedback').innerHTML = `
      <section class="panel feedback-card ${ui.cls}">
        <p class="verdict">${fa(ui.label)}</p>
        ${bodyHtml}
        ${chosen.quality !== 'best' ? `
          <div class="better">
            <p class="muted small">${fa(chosen.own ? 'جواب پیشنهادی:' : 'بهتر است بگویی:')}</p>
            <p>${de(best.de)} ${speakButton(best.de, 'de-DE', 'anhören')}</p>
            <p class="muted">${fa(best.fa)}</p>
          </div>` : ''}
      </section>
      <button class="primary show-btn" id="next">${fa(i + 1 < turns.length ? 'ادامهٔ مکالمه' : 'دیدن نتیجه')}</button>`;
    root.querySelector('#next').onclick = next;
    root.querySelector('#next').scrollIntoView?.({ block: 'nearest' });

    // keep the exchange in the chat history
    log.push(partnerBubble(turn));
    log.push(`<div class="bubble me ${ui.cls}"><p>${de(chosen.de)}</p>${chosen.own ? `<small>${fa('✍️ نوشتهٔ خودم')}</small>` : ''}</div>`);
  }

  async function next() {
    if (choices.length <= i) return;
    i += 1;
    if (i < turns.length) { draw(); return; }
    try {
      await recordDialogue(coach, dialogue, choices);
    } catch (err) {
      console.error(err);
      toast('ذخیره نشد!');
    }
    drawResult();
  }

  function drawResult() {
    const score = choices.reduce((s, o) => s + pointsFor(o), 0);
    const max = maxScore(dialogue);
    const pct = Math.round((score / max) * 100);
    const words = dialogue.wordIds.map((id) => coach.byId.get(id)).filter(Boolean);
    root.innerHTML = `
      ${embedded ? '' : `<header class="page-head"><h1>${dialogue.icon} ${fa(dialogue.titleFa)}</h1></header>`}
      <section class="panel empty">
        <div class="ring big-ring" style="--p:${pct}"><span>${faNum(score)}<small>${fa(`از ${faNum(max)}`)}</small></span></div>
        <h2>${fa(pct === 100 ? 'کاملاً حرفه‌ای! 🎉' : pct >= 50 ? 'خوب بود! 👍' : 'دوباره امتحان کن، با تمرین بهتر می‌شود 💪')}</h2>
        <div class="chat result-chat">${log.join('')}</div>
        ${words.length ? `
          <div class="block" style="text-align:start">
            <h4>${fa('لغت‌های این مکالمه')}</h4>
            <div class="related">${words.map((w) => `<span class="rel-chip status-${coach.statusOf(w.id)}">${de(w.de)} <small>${fa(w.fa)}</small></span>`).join('')}</div>
          </div>` : ''}
        <button class="primary" id="done">${fa(embedded ? 'ادامه' : 'همهٔ مکالمه‌ها')}</button>
        ${embedded ? '' : `<button class="secondary" id="again">${fa('دوباره همین مکالمه')}</button>`}
      </section>`;
    root.querySelector('#done').onclick = () => (embedded && onFinish ? onFinish() : navigate('conversations'));
    const again = root.querySelector('#again');
    if (again) again.onclick = () => ctx.rerender();
  }

  const onKey = (e) => {
    if (!root.isConnected || e.target.matches('input, textarea, select')) return;
    if (e.key === 'Enter' && choices.length > i) { e.preventDefault(); next(); return; }
    const n = Number(e.key);
    if (choices.length === i && n >= 1 && n <= 3) choose(n - 1);
  };
  document.addEventListener('keydown', onKey);
  draw();
  return () => document.removeEventListener('keydown', onKey);
}
