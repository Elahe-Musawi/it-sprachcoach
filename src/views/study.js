// Generic study screen (flip card + Again/Hard/Good/Easy), used for both
// words and sentences. The deck-specific parts come in via `cfg`.
import { previewInterval, Rating } from '../srs.js';
import { fa, faNum, esc } from './render.js';

const RATINGS = [
  { r: Rating.AGAIN, en: 'Again', fa: 'دوباره یاد بگیرم', cls: 'again', key: '1' },
  { r: Rating.HARD, en: 'Hard', fa: 'سخت بود', cls: 'hard', key: '2' },
  { r: Rating.GOOD, en: 'Good', fa: 'یاد گرفتم', cls: 'good', key: '3' },
  { r: Rating.EASY, en: 'Easy', fa: 'کاملاً بلدم', cls: 'easy', key: '4' },
];

const kindLabel = (kind, noun) => ({
  new: `${noun} جدید`,
  learning: 'در حال یادگیری',
  review: 'مرور',
  difficult: `${noun} سخت – تمرین بیشتر`,
})[kind];

/**
 * @param {HTMLElement} root
 * @param {object} ctx   app context (navigate, toast, params)
 * @param {object} cfg
 * @param {Coach}  cfg.coach
 * @param {{id,fa,icon}[]} cfg.groups   filter options (categories / situations)
 * @param {(entry) => string} cfg.front  HTML of the card front
 * @param {(entry) => string} cfg.back   HTML of the card back
 * @param {string} cfg.allLabel          label of the "all" filter option
 * @param {string} cfg.moreLabel         label of the "learn more" button
 * @param {string} cfg.noun              Persian noun for the cards (e.g. «لغت»)
 * @param {Function} [cfg.queueFilter]   only cards matching this (daily session steps)
 * @param {Function} [cfg.onEmpty]       called instead of the "all done" panel
 * @param {boolean} [cfg.hideFilter]     hide the category drop-down
 */
export function renderStudy(root, { navigate, params = {}, toast }, cfg) {
  const { coach } = cfg;
  let group = params.cat || null;
  let current = null;
  let flipped = false;
  let busy = false;

  function draw() {
    const queue = cfg.queueFilter ? coach.queue(group).filter(cfg.queueFilter) : coach.queue(group);
    current = queue[0] || null;
    flipped = false;

    const filter = cfg.hideFilter ? `<p class="muted small">${fa(`در صف: ${faNum(queue.length)}`)}</p>` : `
      <div class="toolbar">
        <select id="cat" aria-label="Filter">
          <option value="">${esc(cfg.allLabel)}</option>
          ${cfg.groups.map((c) => `<option value="${c.id}" ${c.id === group ? 'selected' : ''}>${c.icon} ${esc(c.fa)}</option>`).join('')}
        </select>
        <span class="muted">${fa(`در صف: ${faNum(queue.length)}`)}</span>
      </div>`;

    if (!current && cfg.onEmpty) {
      cfg.onEmpty();
      return;
    }
    if (!current) {
      const next = coach.nextDueAt();
      const nextText = next
        ? `مرور بعدی: ${new Date(next).toLocaleString('fa-IR', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}`
        : '';
      root.innerHTML = `${filter}
        <section class="panel empty">
          <div class="big-emoji">🎉</div>
          <h2>${fa('برای الان همه‌چیز تمام شد!')}</h2>
          <p>${fa(nextText)}</p>
          <button class="primary" id="more">${fa(cfg.moreLabel)}</button>
          <button class="secondary" id="home">${fa('بازگشت به خانه')}</button>
        </section>`;
      root.querySelector('#more').onclick = () => { coach.learnMore(cfg.moreCount || 5); draw(); };
      root.querySelector('#home').onclick = () => navigate('home');
      bindFilter();
      return;
    }

    const { entry, kind } = current;
    const state = coach.stateOf(entry.id);
    const now = coach.clock();

    root.innerHTML = `${filter}
      <p class="kind kind-${kind}">${fa(kindLabel(kind, cfg.noun))}</p>
      <div class="card-wrap">
        <article class="card ${cfg.cardClass || ''}" id="card" tabindex="0" aria-live="polite">
          <div class="face front">${cfg.front(entry)}</div>
          <div class="face back">${cfg.back(entry)}</div>
        </article>
      </div>
      <div class="rate" id="rate" hidden>
        ${RATINGS.map((x) => `
          <button class="rate-btn ${x.cls}" data-r="${x.r}">
            <b dir="ltr" lang="en">${x.en}</b>
            <span dir="rtl" lang="fa">${x.fa}</span>
            <small dir="ltr">${previewInterval(state, x.r, now)}</small>
          </button>`).join('')}
      </div>
      <button class="primary show-btn" id="show">${fa('نمایش پاسخ')}</button>
      ${state.phase !== 'new' ? `<button class="link danger" id="reset">${fa(`شروع دوبارهٔ این ${cfg.noun} (ریست)`)}</button>` : ''}`;

    const card = root.querySelector('#card');
    card.addEventListener('click', (e) => {
      if (e.target.closest('[data-speak]')) return; // speaker buttons don't flip
      flip();
    });
    root.querySelector('#show').onclick = flip;
    root.querySelectorAll('.rate-btn').forEach((b) => (b.onclick = () => rate(Number(b.dataset.r))));
    const reset = root.querySelector('#reset');
    if (reset) reset.onclick = async () => {
      if (!confirm(`پیشرفت این ${cfg.noun} پاک شود و دوباره «جدید» شود؟`)) return;
      await coach.resetWord(entry.id);
      toast('ریست شد');
      draw();
    };
    bindFilter();
  }

  function flip() {
    if (!current) return;
    flipped = !flipped;
    root.querySelector('#card')?.classList.toggle('flipped', flipped);
    if (flipped) {
      root.querySelector('#rate').hidden = false;
      root.querySelector('#show').hidden = true;
    }
  }

  async function rate(r) {
    if (!current || busy || !flipped) return;
    busy = true;
    try {
      await coach.rate(current.entry.id, r);
    } catch (err) {
      toast('ذخیره نشد! دوباره امتحان کنید.');
      console.error(err);
      busy = false;
      return;
    }
    busy = false;
    draw();
  }

  function bindFilter() {
    const sel = root.querySelector('#cat');
    if (!sel) return;
    sel.onchange = () => { group = sel.value || null; draw(); };
  }

  // Keyboard: space = flip, 1–4 = rating (handy on a laptop)
  const onKey = (e) => {
    if (!root.isConnected || e.target.matches('input, select, textarea')) return;
    if (e.key === ' ') { e.preventDefault(); flip(); }
    const x = RATINGS.find((y) => y.key === e.key);
    if (x) rate(x.r);
  };
  document.addEventListener('keydown', onKey);
  draw();
  return () => document.removeEventListener('keydown', onKey);
}
