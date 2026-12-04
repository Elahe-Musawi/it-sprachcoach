import { CATEGORIES } from '../data/schema.js';
import { SITUATIONS } from '../data/sentences.js';
import { fa, de, faNum, esc, STATUS_FA } from './render.js';

export function renderProgress(root, { coach, sentenceCoach, toast }) {
  let query = '';
  let statusFilter = '';

  function draw() {
    const s = coach.stats();
    const ss = sentenceCoach.stats();
    const max = Math.max(1, ...s.week.map((d) => d.count));
    const dayName = (ts) => new Date(ts).toLocaleDateString('fa-IR', { weekday: 'short' });

    const words = coach.entries.filter((e) => {
      const st = coach.statusOf(e.id);
      if (statusFilter && st !== statusFilter) return false;
      if (!query) return true;
      const q = query.toLowerCase();
      return e.de.toLowerCase().includes(q) || e.en.toLowerCase().includes(q) || e.fa.includes(query);
    });

    root.innerHTML = `
      <header class="page-head"><h1>${fa('پیشرفت من')}</h1></header>

      <section class="tiles">
        <div class="tile"><b>${faNum(s.started)}</b>${fa('لغت شروع‌شده')}</div>
        <div class="tile known"><b>${faNum(s.known)}</b>${fa('بلدم (تسلط)')}</div>
        <div class="tile"><b>${faNum(s.totalReviews)}</b>${fa('کل مرورها')}</div>
        <div class="tile"><b>${s.accuracy == null ? '–' : faNum(s.accuracy) + '٪'}</b>${fa('پاسخ درست')}</div>
      </section>

      <section class="panel">
        <h3>${fa('فعالیت هفت روز اخیر')}</h3>
        <div class="week">
          ${s.week.map((d) => `
            <div class="day">
              <span class="num">${d.count ? faNum(d.count) : ''}</span>
              <span class="col"><i style="height:${Math.round((d.count / max) * 100)}%"></i></span>
              <span class="lbl">${esc(dayName(d.ts))}</span>
            </div>`).join('')}
        </div>
        <p class="muted">${fa(`🔥 ${faNum(s.streak)} روز پشت‌سرهم | امروز ${faNum(s.reviewsToday)} مرور`)}</p>
      </section>

      <section class="panel">
        <h3>${fa('پیشرفت لغت‌ها در هر حوزه')}</h3>
        ${CATEGORIES.map((c) => {
          const cs = s.categories[c.id];
          const started = Math.round((cs.started / cs.total) * 100);
          const known = Math.round((cs.known / cs.total) * 100);
          return `<div class="cat-progress">
            <div class="row">${c.icon} ${fa(c.fa)} <span class="muted">${fa(`${faNum(cs.known)} بلدم، ${faNum(cs.started)} شروع‌شده (از ${faNum(cs.total)})`)}</span></div>
            <div class="bar two"><i class="started" style="width:${started}%"></i><i class="known" style="width:${known}%"></i></div>
          </div>`;
        }).join('')}
      </section>

      <section class="panel">
        <h3>${fa('جمله‌ها')}</h3>
        <p class="muted">${fa(`${faNum(ss.started)} از ${faNum(ss.total)} جمله شروع شده، ${faNum(ss.known)} جمله را بلدی، ${faNum(ss.due)} جمله برای مرور`)}</p>
        ${SITUATIONS.map((c) => {
          const cs = ss.categories[c.id];
          const started = Math.round((cs.started / cs.total) * 100);
          const known = Math.round((cs.known / cs.total) * 100);
          return `<div class="cat-progress">
            <div class="row">${c.icon} ${fa(c.fa)} <span class="muted">${fa(`${faNum(cs.known)} بلدم، ${faNum(cs.started)} شروع‌شده (از ${faNum(cs.total)})`)}</span></div>
            <div class="bar two"><i class="started" style="width:${started}%"></i><i class="known" style="width:${known}%"></i></div>
          </div>`;
        }).join('')}
      </section>

      <section class="panel">
        <h3>${fa('همهٔ لغت‌ها')}</h3>
        <div class="toolbar">
          <input id="q" type="search" placeholder="جست‌وجو (آلمانی، انگلیسی یا فارسی)" value="${esc(query)}">
          <select id="st">
            <option value="">همه</option>
            ${Object.entries(STATUS_FA).map(([k, v]) => `<option value="${k}" ${k === statusFilter ? 'selected' : ''}>${v}</option>`).join('')}
          </select>
        </div>
        <ul class="word-list">
          ${words.map((e) => {
            const st = coach.statusOf(e.id);
            const p = coach.progress.get(e.id);
            return `<li>
              <div>${de(e.de)}<br>${fa(e.fa, 'muted')}</div>
              <div class="word-side">
                <span class="chip status-${st}">${fa(STATUS_FA[st])}</span>
                ${p ? `<small class="muted">${fa(`✔ ${faNum(p.correct)}   ✘ ${faNum(p.incorrect)}`)}</small>
                       <button class="link danger" data-reset="${esc(e.id)}">${fa('ریست')}</button>` : ''}
              </div>
            </li>`;
          }).join('') || `<li>${fa('چیزی پیدا نشد.')}</li>`}
        </ul>
      </section>`;

    const q = root.querySelector('#q');
    q.oninput = () => {
      query = q.value.trim();
      const pos = q.selectionStart;
      draw();
      const nq = root.querySelector('#q');
      nq.focus();
      nq.setSelectionRange(pos, pos);
    };
    root.querySelector('#st').onchange = (e) => { statusFilter = e.target.value; draw(); };
    root.querySelectorAll('[data-reset]').forEach((b) => (b.onclick = async () => {
      if (!confirm('پیشرفت این لغت پاک شود؟')) return;
      await coach.resetWord(b.dataset.reset);
      toast('لغت ریست شد');
      draw();
    }));
  }
  draw();
}
