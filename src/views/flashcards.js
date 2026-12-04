import { CATEGORIES } from '../data/schema.js';
import { previewInterval, Rating } from '../srs.js';
import { cardFrontHtml, cardBackHtml, fa, faNum, esc } from './render.js';

const RATINGS = [
  { r: Rating.AGAIN, en: 'Again', fa: 'دوباره یاد بگیرم', cls: 'again', key: '1' },
  { r: Rating.HARD, en: 'Hard', fa: 'سخت بود', cls: 'hard', key: '2' },
  { r: Rating.GOOD, en: 'Good', fa: 'یاد گرفتم', cls: 'good', key: '3' },
  { r: Rating.EASY, en: 'Easy', fa: 'کاملاً بلدم', cls: 'easy', key: '4' },
];

export function renderFlashcards(root, { coach, navigate, params = {}, toast }) {
  let category = params.cat || null;
  let current = null;
  let flipped = false;
  let busy = false;

  function draw() {
    const queue = coach.queue(category);
    current = queue[0] || null;
    flipped = false;

    const filter = `
      <div class="toolbar">
        <select id="cat" aria-label="Kategorie">
          <option value="">همهٔ دسته‌ها</option>
          ${CATEGORIES.map((c) => `<option value="${c.id}" ${c.id === category ? 'selected' : ''}>${c.icon} ${esc(c.fa)}</option>`).join('')}
        </select>
        <span class="muted">${fa(`در صف: ${faNum(queue.length)}`)}</span>
      </div>`;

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
          <button class="primary" id="more">${fa('۵ لغت جدید دیگر یاد بگیرم')}</button>
          <button class="secondary" id="home">${fa('بازگشت به خانه')}</button>
        </section>`;
      root.querySelector('#more').onclick = () => { coach.learnMore(5); draw(); };
      root.querySelector('#home').onclick = () => navigate('home');
      bindFilter();
      return;
    }

    const { entry, kind } = current;
    const state = coach.stateOf(entry.id);
    const now = coach.clock();
    const kindLabel = { new: 'لغت جدید', learning: 'در حال یادگیری', review: 'مرور', difficult: 'لغت سخت – تمرین بیشتر' }[kind];

    root.innerHTML = `${filter}
      <p class="kind kind-${kind}">${fa(kindLabel)}</p>
      <div class="card-wrap">
        <article class="card" id="card" tabindex="0" aria-live="polite">
          <div class="face front">${cardFrontHtml(entry, {
            showEnglish: coach.settings.showEnglishOnFront,
            status: coach.statusOf(entry.id),
          })}</div>
          <div class="face back">${cardBackHtml(entry, coach.related(entry.id))}</div>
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
      ${state.phase !== 'new' ? `<button class="link danger" id="reset">${fa('شروع دوبارهٔ این لغت (ریست)')}</button>` : ''}`;

    const card = root.querySelector('#card');
    card.addEventListener('click', (e) => {
      if (e.target.closest('[data-speak]')) return; // speaker buttons don't flip
      flip();
    });
    root.querySelector('#show').onclick = flip;
    root.querySelectorAll('.rate-btn').forEach((b) => (b.onclick = () => rate(Number(b.dataset.r))));
    const reset = root.querySelector('#reset');
    if (reset) reset.onclick = async () => {
      if (!confirm('پیشرفت این لغت پاک شود و دوباره «جدید» شود؟')) return;
      await coach.resetWord(entry.id);
      toast('لغت ریست شد');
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
    sel.onchange = () => { category = sel.value || null; draw(); };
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
