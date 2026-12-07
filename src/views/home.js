import { CATEGORIES } from '../data/schema.js';
import { fa, faNum, esc } from './render.js';
import { sessionPlan } from '../session.js';
import { buildQuiz } from '../quiz.js';

export function renderHome(root, { coach, sentenceCoach, navigate }) {
  const s = coach.stats();
  const ss = sentenceCoach.stats();
  const sentenceQueue = sentenceCoach.queue().length;
  const plan = sessionPlan(coach, sentenceCoach, {
    quizPossible: buildQuiz(coach.entries, sentenceCoach.entries, coach.progress).length > 0,
  });
  const goalPct = Math.min(100, Math.round((s.newToday / s.dailyGoal) * 100));
  const queueSize = coach.queue().length;
  const hour = new Date(coach.clock()).getHours();
  const greet = hour < 11 ? 'صبح بخیر' : hour < 17 ? 'روز بخیر' : 'عصر بخیر';
  const mine = new Set(coach.settings.fields || []);
  const sorted = [...CATEGORIES].sort((a, b) => mine.has(b.id) - mine.has(a.id));

  root.innerHTML = `
    <header class="page-head">
      <p class="greet">${fa(greet)} — <span dir="ltr" lang="de">Guten ${hour < 11 ? 'Morgen' : hour < 17 ? 'Tag' : 'Abend'}!</span></p>
      <h1>${fa('آلمانی برای کار در IT')}</h1>
    </header>

    <section class="panel goal">
      <div class="ring" style="--p:${goalPct}">
        <span>${faNum(s.newToday)}<small>${fa(`از ${faNum(s.dailyGoal)}`)}</small></span>
      </div>
      <div class="goal-text">
        <h3>${fa('هدف امروز')}</h3>
        <p>${fa(s.goalReached ? 'هدف لغت‌های جدید امروز انجام شد! 🎉' : `${faNum(s.dailyGoal - s.newToday)} لغت جدید تا هدف امروز`)}</p>
        <p>${fa(ss.goalReached ? 'جمله‌های امروز هم انجام شد ✅' : `${faNum(ss.dailyGoal - ss.newToday)} جملهٔ جدید تا هدف امروز`)}</p>
        <p class="muted">${fa(`🔥 ${faNum(s.streak)} روز پشت‌سرهم`)}</p>
      </div>
    </section>

    <button class="primary big-btn session-btn" data-go="session">
      ${plan.finished
        ? fa('✅ جلسهٔ امروز انجام شد — مرور دوباره')
        : fa(`▶️ ${plan.started ? 'ادامهٔ' : 'شروع'} جلسهٔ امروز (${faNum(plan.realTotal - plan.realDone)} مرحله مانده)`)}
    </button>

    <div class="home-actions">
      <button class="primary big-btn" data-go="flashcards" ${queueSize ? '' : 'disabled'}>
        ${queueSize ? fa(`🗂️ لغت‌ها: ${faNum(s.due)} مرور، ${faNum(Math.max(0, queueSize - s.due))} دیگر`) : fa('🗂️ لغت‌ها انجام شد ✅')}
      </button>
      <button class="primary big-btn" data-go="sentences" ${sentenceQueue ? '' : 'disabled'}>
        ${sentenceQueue ? fa(`💬 جمله‌ها: ${faNum(ss.due)} مرور، ${faNum(Math.max(0, sentenceQueue - ss.due))} دیگر`) : fa('💬 جمله‌ها انجام شد ✅')}
      </button>
    </div>

    <div class="home-actions">
      <button class="secondary" data-go="quiz">${fa('🎯 آزمون سریع')}</button>
      <button class="secondary" data-go="ai">${fa('✨ لغت تازه با AI')}</button>
    </div>

    <section class="tiles">
      ${tile('سررسید مرور', s.due, 'due')}
      ${tile('در حال یادگیری', s.learning, 'learning')}
      ${tile('بلدم', s.known, 'known')}
      ${tile('سخت', s.difficult, 'difficult')}
    </section>

    ${mine.size ? '' : `<a class="secondary pick-fields" href="#/settings">${fa('🎯 حوزهٔ کاری‌ات را انتخاب کن (برنامه‌نویسی، دواپس، کلاد، …)')}</a>`}

    <section class="panel">
      <h3>${fa('حوزه‌های IT')}</h3>
      <ul class="cat-list">
        ${sorted.map((c) => {
          const cs = s.categories[c.id] || { total: 0, started: 0, known: 0 };
          const pct = cs.total ? Math.round((cs.started / cs.total) * 100) : 0;
          return `<li>
            <button class="cat-row" data-go="flashcards" data-cat="${esc(c.id)}">
              <span class="cat-icon">${c.icon}</span>
              <span class="cat-names">${fa(c.fa)}${mine.has(c.id) ? `<span class="mine-badge">${fa('★ حوزهٔ من')}</span>` : ''}<small dir="ltr" lang="de">${esc(c.de)}</small></span>
              <span class="cat-count">${fa(`${faNum(cs.started)} از ${faNum(cs.total)}`)}</span>
              <span class="bar"><i style="width:${pct}%"></i></span>
            </button>
          </li>`;
        }).join('')}
      </ul>
    </section>`;

  root.querySelectorAll('[data-go]').forEach((b) =>
    b.addEventListener('click', () => navigate(b.dataset.go, { cat: b.dataset.cat || null })));
}

function tile(label, value, cls) {
  return `<div class="tile ${cls}"><b>${faNum(value)}</b>${fa(label)}</div>`;
}
