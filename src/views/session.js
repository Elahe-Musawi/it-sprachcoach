// Daily learning session (T-15): one guided flow through
// reviews → new words → sentences → quiz → summary.
import { sessionPlan, todaySummary, STEP_FILTERS } from '../session.js';
import { buildQuiz } from '../quiz.js';
import { dayKey } from '../srs.js';
import { renderFlashcards } from './flashcards.js';
import { renderSentences } from './sentences.js';
import { renderQuiz } from './quiz.js';
import { renderDialogue } from './conversations.js';
import { DIALOGUES } from '../data/dialogues.js';
import { pickDialogue } from '../conversation.js';
import { fa, faNum } from './render.js';

// Steps skipped today (kept while the app is open; resets the next day)
const skippedByDay = new Map();
function skippedToday(clock) {
  const k = dayKey(clock());
  if (!skippedByDay.has(k)) skippedByDay.set(k, new Set());
  return skippedByDay.get(k);
}

export function renderSession(root, ctx) {
  const { coach, sentenceCoach, navigate } = ctx;
  let childCleanup = null;

  function cleanupChild() {
    if (typeof childCleanup === 'function') childCleanup();
    childCleanup = null;
  }

  function draw({ emptiedStep = null } = {}) {
    cleanupChild();
    const skipped = skippedToday(coach.clock);
    const quizPossible = buildQuiz(coach.entries, sentenceCoach.entries, coach.progress).length > 0;
    const plan = sessionPlan(coach, sentenceCoach, { skipped, quizPossible });

    root.innerHTML = `
      <header class="page-head">
        <h1>${fa('جلسهٔ امروز')}</h1>
        <p class="muted">${fa(`${faNum(plan.realDone)} از ${faNum(plan.realTotal)} مرحله انجام شده`)}</p>
      </header>
      <ol class="stepper">
        ${plan.steps.map((s) => `
          <li class="step ${s.done ? 'done' : ''} ${s.idle || s.unavailable ? 'idle' : ''} ${s.skipped ? 'skipped' : ''} ${plan.current?.id === s.id ? 'current' : ''}">
            <span class="step-icon">${s.done && !s.idle && !s.unavailable ? '✓' : s.icon}</span>
            ${fa(s.fa)}
            <small>${fa(stepNote(s))}</small>
          </li>`).join('')}
      </ol>
      <div id="step"></div>
      ${plan.current ? `<button class="link" id="skip">${fa('رد شدن از این مرحله ←')}</button>` : ''}`;

    const container = root.querySelector('#step');
    const redraw = () => draw();

    if (plan.finished) {
      drawSummary(container, plan);
      return;
    }

    root.querySelector('#skip').onclick = () => { skipped.add(plan.current.id); draw(); };

    // The step still has cards, but none can be shown right now (learning
    // cards come back in a few minutes): don't loop, offer to move on.
    if (emptiedStep === plan.current.id) {
      container.innerHTML = `
        <section class="panel empty">
          <div class="big-emoji">⏳</div>
          <p>${fa('کارت‌هایی که الان یاد گرفتی چند دقیقهٔ دیگر برای تکرار برمی‌گردند. تا آن موقع برو مرحلهٔ بعد.')}</p>
          <button class="primary" id="later">${fa('مرحلهٔ بعد')}</button>
        </section>`;
      container.querySelector('#later').onclick = () => { skipped.add(plan.current.id); draw(); };
      return;
    }

    const stepCtx = { ...ctx, params: {} };
    // setTimeout: let the step screen finish rendering (and register its cleanup) first
    const stepId = plan.current.id;
    const common = { hideFilter: true, onEmpty: () => setTimeout(() => root.isConnected && draw({ emptiedStep: stepId }), 0) };
    switch (plan.current.id) {
      case 'review':
        childCleanup = renderFlashcards(container, stepCtx, { ...common, queueFilter: STEP_FILTERS.review });
        break;
      case 'new':
        childCleanup = renderFlashcards(container, stepCtx, { ...common, queueFilter: STEP_FILTERS.new });
        break;
      case 'sentences':
        childCleanup = renderSentences(container, stepCtx, { ...common, queueFilter: STEP_FILTERS.sentences });
        break;
      case 'conversation':
        childCleanup = renderDialogue(container, stepCtx, {
          dialogue: pickDialogue(DIALOGUES, coach.history),
          embedded: true,
          onFinish: redraw,
        });
        break;
      case 'quiz':
        childCleanup = renderQuiz(container, stepCtx, { embedded: true, onFinish: redraw, count: 6 });
        break;
      default:
        break;
    }
  }

  function stepNote(s) {
    if (s.unavailable) return 'بعداً';
    if (s.idle) return 'مروری نیست';
    if (s.done) return 'انجام شد';
    if (s.skipped) return 'رد شد';
    if (s.id === 'quiz') return '۶ سؤال';
    if (s.id === 'conversation') return '۱ گفت‌وگو';
    return s.count ? `${faNum(s.count)} کارت` : 'در حال تکرار';
  }

  function drawSummary(container) {
    const sum = todaySummary(coach, sentenceCoach);
    const st = coach.stats();
    const skipped = skippedToday(coach.clock);
    container.innerHTML = `
      <section class="panel empty">
        <div class="big-emoji">🎉</div>
        <h2>${fa(skipped.size ? 'جلسهٔ امروز تمام شد' : 'آفرین! جلسهٔ امروز کامل شد')}</h2>
        <div class="tiles summary-tiles">
          <div class="tile"><b>${faNum(sum.newWords)}</b>${fa('لغت جدید')}</div>
          <div class="tile"><b>${faNum(sum.wordReviews)}</b>${fa('مرور لغت')}</div>
          <div class="tile"><b>${faNum(sum.newSentences)}</b>${fa('جملهٔ جدید')}</div>
          <div class="tile"><b>${sum.dialogue ? `${faNum(sum.dialogue.score)} <small>${fa(`از ${faNum(sum.dialogue.max)}`)}</small>` : '–'}</b>${fa('مکالمه')}</div>
          <div class="tile"><b>${sum.quiz ? `${faNum(sum.quiz.correct)} <small>${fa(`از ${faNum(sum.quiz.total)}`)}</small>` : '–'}</b>${fa('آزمون')}</div>
        </div>
        <p>${fa(`🔥 ${faNum(st.streak)} روز پشت‌سرهم`)}</p>
        <p class="muted small">${fa('فردا دوباره بیا: لغت‌هایی که امروز سخت بودند زودتر تکرار می‌شوند.')}</p>
        <button class="primary" id="home">${fa('بازگشت به خانه')}</button>
        <button class="secondary" id="more">${fa('بیشتر تمرین کنم (لغت‌ها)')}</button>
      </section>`;
    container.querySelector('#home').onclick = () => navigate('home');
    container.querySelector('#more').onclick = () => navigate('flashcards');
  }

  draw();
  return cleanupChild;
}
