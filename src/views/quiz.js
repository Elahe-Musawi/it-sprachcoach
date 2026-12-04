// Quiz screen (T-16): multiple choice DE↔FA, typing the German word, and
// choosing the right German sentence. Used alone (#/quiz) and inside the
// daily session (embedded, with onFinish).
import { buildQuiz, checkTyped, recordAnswer, recordQuizFinished, quizScore } from '../quiz.js';
import { fa, de, en, faNum, esc, speakButton } from './render.js';

const INSTRUCTION = {
  'de-fa': 'معنی فارسی این کلمه کدام است؟',
  'fa-de': 'معادل آلمانی کدام است؟',
  'type-de': 'آلمانی‌اش را بنویس:',
  'sentence-fa-de': 'جملهٔ آلمانی درست کدام است؟',
};

export function renderQuiz(root, ctx, { embedded = false, onFinish = null, count = 8 } = {}) {
  const { coach, sentenceCoach, navigate, toast } = ctx;
  const decks = { words: coach, sentences: sentenceCoach };
  const questions = buildQuiz(coach.entries, sentenceCoach.entries, coach.progress, { count });
  const answers = [];
  let i = 0;
  let answered = false;

  if (!questions.length) {
    root.innerHTML = `
      <section class="panel empty">
        <div class="big-emoji">🎯</div>
        <h2>${fa('هنوز برای آزمون زود است')}</h2>
        <p>${fa('اول حداقل ۳ لغت یا جمله یاد بگیر؛ آزمون فقط از چیزهایی است که شروع کرده‌ای.')}</p>
        <button class="primary" id="go">${fa('رفتن به لغت‌ها')}</button>
      </section>`;
    root.querySelector('#go').onclick = () => navigate('flashcards');
    return undefined;
  }

  const cardOf = (q) => decks[q.deck].byId.get(q.cardId);

  function promptHtml(q) {
    if (q.promptLang === 'de') {
      return `<div class="quiz-prompt">${de(q.prompt, 'big')} ${speakButton(q.prompt, 'de-DE', 'anhören')}</div>`;
    }
    const cls = q.type === 'sentence-fa-de' ? 'quiz-prompt sentence' : 'quiz-prompt';
    return `<div class="${cls}">${fa(q.prompt, 'big')}</div>
      ${q.hint ? `<p class="muted center">${en(q.hint)}</p>` : ''}`;
  }

  function optionsHtml(q) {
    if (q.type === 'type-de') {
      return `
        <form class="type-answer" id="typeForm" autocomplete="off">
          <input id="typed" dir="ltr" lang="de" autocapitalize="off" autocorrect="off" spellcheck="false"
                 placeholder="z. B. die Bereitstellung" aria-label="Antwort">
          <button class="primary" type="submit">${fa('بررسی')}</button>
        </form>`;
    }
    const textOf = (o) => (q.answerLang === 'fa' ? fa(o.text) : de(o.text));
    return `<div class="options ${q.type === 'sentence-fa-de' ? 'sentence-options' : ''}">
      ${q.options.map((o, k) => `
        <button class="option" data-id="${esc(o.id)}">
          <span class="opt-key" dir="ltr">${k + 1}</span>${textOf(o)}
        </button>`).join('')}
    </div>`;
  }

  function draw() {
    const q = questions[i];
    answered = false;
    root.innerHTML = `
      ${embedded ? '' : `<header class="page-head"><h1>${fa('آزمون کوتاه')}</h1></header>`}
      <div class="quiz-progress">
        <span>${fa(`سؤال ${faNum(i + 1)} از ${faNum(questions.length)}`)}</span>
        <span class="bar"><i style="width:${Math.round((i / questions.length) * 100)}%"></i></span>
      </div>
      <section class="panel quiz-card">
        <p class="muted">${fa(INSTRUCTION[q.type])}</p>
        ${promptHtml(q)}
        ${optionsHtml(q)}
        <div id="feedback" class="feedback" hidden></div>
      </section>
      <button class="primary show-btn" id="next" hidden>${fa(i + 1 < questions.length ? 'سؤال بعد' : 'دیدن نتیجه')}</button>`;

    root.querySelectorAll('.option').forEach((b) => (b.onclick = () => choose(b.dataset.id)));
    const form = root.querySelector('#typeForm');
    if (form) {
      form.onsubmit = (e) => { e.preventDefault(); submitTyped(); };
      setTimeout(() => root.querySelector('#typed')?.focus(), 50);
    }
    root.querySelector('#next').onclick = next;
  }

  async function finishAnswer(q, correct, note) {
    answered = true;
    answers.push({ cardId: q.cardId, deck: q.deck, correct });
    const card = cardOf(q);
    const fb = root.querySelector('#feedback');
    fb.hidden = false;
    fb.className = `feedback ${correct ? 'ok' : 'bad'}`;
    fb.innerHTML = `
      <p class="verdict">${fa(correct ? (note || 'درست است! ✅') : 'نادرست ❌ — جواب درست:')}</p>
      <p>${de(card.de)} ${speakButton(card.de, 'de-DE', 'anhören')}</p>
      <p>${fa(card.fa)}</p>
      ${!correct ? `<p class="muted small">${fa('این کارت زودتر دوباره برای مرور نمایش داده می‌شود.')}</p>` : ''}`;
    root.querySelector('#next').hidden = false;
    try {
      await recordAnswer(q, correct, decks);
    } catch (err) {
      console.error(err);
      toast('ذخیره نشد!');
    }
  }

  function choose(id) {
    if (answered) return;
    const q = questions[i];
    const correct = id === q.answerId;
    root.querySelectorAll('.option').forEach((b) => {
      b.disabled = true;
      if (b.dataset.id === q.answerId) b.classList.add('right');
      else if (b.dataset.id === id) b.classList.add('wrong');
    });
    finishAnswer(q, correct);
  }

  function submitTyped() {
    if (answered) return;
    const q = questions[i];
    const input = root.querySelector('#typed');
    const result = checkTyped(input.value, q.answer);
    input.disabled = true;
    root.querySelector('#typeForm button').disabled = true;
    input.classList.add(result === 'wrong' ? 'wrong' : 'right');
    finishAnswer(q, result !== 'wrong', result === 'almost' ? 'تقریباً درست! به املای دقیق دقت کن:' : null);
  }

  async function next() {
    if (!answered) return;
    i += 1;
    if (i < questions.length) { draw(); return; }
    try {
      await recordQuizFinished(coach, answers);
    } catch (err) {
      console.error(err);
      toast('ذخیره نشد!');
    }
    drawResult();
  }

  function drawResult() {
    const score = quizScore(answers);
    const wrong = answers.filter((a) => !a.correct).map((a) => decks[a.deck].byId.get(a.cardId));
    root.innerHTML = `
      ${embedded ? '' : `<header class="page-head"><h1>${fa('نتیجهٔ آزمون')}</h1></header>`}
      <section class="panel empty">
        <div class="ring big-ring" style="--p:${score.percent}"><span>${faNum(score.correct)}<small>${fa(`از ${faNum(score.total)}`)}</small></span></div>
        <h2>${fa(score.percent >= 80 ? 'عالی بود! 🎉' : score.percent >= 50 ? 'خوب بود! 👍' : 'ادامه بده، تمرین جواب می‌دهد 💪')}</h2>
        ${wrong.length ? `
          <div class="block" style="text-align:start">
            <h4>${fa('این‌ها را دوباره مرور می‌کنی:')}</h4>
            <ul class="key-words">${wrong.map((c) => `<li>${de(c.de)} <span class="kw-sep">←</span> ${fa(c.fa)}</li>`).join('')}</ul>
          </div>` : ''}
        <button class="primary" id="done">${fa(embedded ? 'ادامه' : 'بازگشت به خانه')}</button>
        ${embedded ? '' : `<button class="secondary" id="again">${fa('یک آزمون دیگر')}</button>`}
      </section>`;
    root.querySelector('#done').onclick = () => (embedded && onFinish ? onFinish() : navigate('home'));
    const again = root.querySelector('#again');
    if (again) again.onclick = () => ctx.rerender(); // fresh quiz, old listeners cleaned up by the router
  }

  const onKey = (e) => {
    if (!root.isConnected) return;
    if (e.key === 'Enter' && answered) { e.preventDefault(); next(); return; }
    if (e.target.matches('input')) return;
    const n = Number(e.key);
    const q = questions[i];
    if (!answered && q?.options && n >= 1 && n <= q.options.length) choose(q.options[n - 1].id);
  };
  document.addEventListener('keydown', onKey);
  draw();
  return () => document.removeEventListener('keydown', onKey);
}
