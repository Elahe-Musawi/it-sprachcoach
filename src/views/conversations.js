// Conversation simulator screens (T-17): scenario list + dialogue player.
import { DIALOGUES, maxScore } from '../data/dialogues.js';
import { bestResults, pointsFor, recordDialogue } from '../conversation.js';
import { shuffle } from '../quiz.js';
import { fa, de, faNum, esc, speakButton, STATUS_FA } from './render.js';

const QUALITY_UI = {
  best: { cls: 'q-best', label: 'عالی! ✅' },
  ok: { cls: 'q-ok', label: 'قابل قبول 🟡' },
  wrong: { cls: 'q-wrong', label: 'نادرست ❌' },
};

/** Route #/conversations (list) and #/conversations?d=<id> (play). */
export function renderConversations(root, ctx) {
  const id = ctx.params?.d;
  const dialogue = id && DIALOGUES.find((d) => d.id === id);
  if (dialogue) return renderDialogue(root, ctx, { dialogue });
  renderList(root, ctx);
  return undefined;
}

function renderList(root, { coach, navigate }) {
  const best = bestResults(coach.history);
  const done = DIALOGUES.filter((d) => best.has(d.id)).length;
  root.innerHTML = `
    <header class="page-head">
      <h1>${fa('شبیه‌ساز مکالمه')}</h1>
      <p class="muted">${fa(`موقعیت‌های واقعی محیط کار را تمرین کن. ${faNum(done)} از ${faNum(DIALOGUES.length)} مکالمه انجام شده.`)}</p>
    </header>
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
  root.querySelectorAll('.dialogue-row').forEach((b) => (b.onclick = () => navigate('conversations', { d: b.dataset.id })));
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
      <div id="feedback"></div>`;
    root.querySelector('#back')?.addEventListener('click', () => navigate('conversations'));
    root.querySelectorAll('.option').forEach((b) => (b.onclick = () => choose(Number(b.dataset.k))));
    root.querySelector('.chat').lastElementChild?.scrollIntoView?.({ block: 'nearest' });
  }

  function choose(k) {
    const turn = turns[i];
    if (choices.length > i) return;
    const chosen = turn.shuffled[k];
    choices.push(chosen);
    const best = turn.options.find((o) => o.quality === 'best');
    const ui = QUALITY_UI[chosen.quality];

    root.querySelectorAll('.option').forEach((b, idx) => {
      b.disabled = true;
      const o = turn.shuffled[idx];
      if (o.quality === 'best') b.classList.add('right');
      else if (idx === k) b.classList.add('wrong');
    });

    root.querySelector('#feedback').innerHTML = `
      <section class="panel feedback-card ${ui.cls}">
        <p class="verdict">${fa(ui.label)}</p>
        <p>${de(chosen.de)}</p>
        <p class="muted">${fa(chosen.fa)}</p>
        <p>${fa(chosen.feedbackFa)}</p>
        ${chosen.quality !== 'best' ? `
          <div class="better">
            <p class="muted small">${fa('بهتر است بگویی:')}</p>
            <p>${de(best.de)} ${speakButton(best.de, 'de-DE', 'anhören')}</p>
            <p class="muted">${fa(best.fa)}</p>
          </div>` : ''}
      </section>
      <button class="primary show-btn" id="next">${fa(i + 1 < turns.length ? 'ادامهٔ مکالمه' : 'دیدن نتیجه')}</button>`;
    root.querySelector('#next').onclick = next;
    root.querySelector('#next').scrollIntoView?.({ block: 'nearest' });

    // keep the exchange in the chat history
    log.push(partnerBubble(turn));
    log.push(`<div class="bubble me ${ui.cls}"><p>${de(chosen.de)}</p></div>`);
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
