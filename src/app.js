import { VOCAB } from './data/vocab.js';
import { SENTENCES } from './data/sentences.js';
import { Coach } from './coach.js';
import { orderNewSentences } from './queue.js';
import { IndexedDBStore, MemoryStore } from './store.js';
import { speak } from './tts.js';
import { renderHome } from './views/home.js';
import { renderFlashcards } from './views/flashcards.js';
import { renderSentences } from './views/sentences.js';
import { renderSession } from './views/session.js';
import { renderQuiz } from './views/quiz.js';
import { renderConversations } from './views/conversations.js';
import { renderAi } from './views/ai.js';
import { approvedWords, asEntry } from './ai.js';
import { syncNow, syncConfigured } from './cloud.js';
import { renderProgress } from './views/progress.js';
import { renderSettings } from './views/settings.js';

const ROUTES = {
  home: renderHome,
  flashcards: renderFlashcards,
  sentences: renderSentences,
  session: renderSession,
  quiz: renderQuiz,
  conversations: renderConversations,
  ai: renderAi,
  progress: renderProgress,
  settings: renderSettings,
};

const root = document.getElementById('view');
const toastEl = document.getElementById('toast');
let coach;
let sentenceCoach;
let cleanup = null;

function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

function parseHash() {
  const [name, qs] = location.hash.replace(/^#\/?/, '').split('?');
  const params = Object.fromEntries(new URLSearchParams(qs || ''));
  return { name: ROUTES[name] ? name : 'home', params };
}

function navigate(name, params = {}) {
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v != null)).toString();
  location.hash = `#/${name}${qs ? `?${qs}` : ''}`;
}

function render() {
  const { name, params } = parseHash();
  if (typeof cleanup === 'function') cleanup();
  document.querySelectorAll('.tabbar a').forEach((a) =>
    a.classList.toggle('active', a.dataset.route === name));
  root.scrollTo?.(0, 0);
  window.scrollTo(0, 0);
  cleanup = ROUTES[name](root, { coach, sentenceCoach, navigate, params, toast, rerender: render, runSync });
}

// One listener for every 🔊 button in the app
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-speak]');
  if (!b) return;
  e.stopPropagation();
  speak(b.dataset.speak, b.dataset.lang, coach?.settings.speechRate ?? 0.9);
});

async function start() {
  let store;
  try {
    store = await IndexedDBStore.open();
  } catch (err) {
    console.error(err);
    store = new MemoryStore();
    toast('ذخیره‌سازی در دسترس نیست؛ پیشرفت بعد از بستن ذخیره نمی‌شود.');
  }
  // Two decks that share progress, history and settings in memory
  const shared = { progress: new Map(), history: [], settings: null };
  coach = await new Coach(VOCAB, store, undefined, { deck: 'words', shared }).load();
  await loadAiWords();
  sentenceCoach = new Coach(SENTENCES, store, undefined, {
    deck: 'sentences',
    goalKey: 'sentenceGoal',
    shared,
    orderNew: (pool, c) => orderNewSentences(pool, c.progress),
  });
  window.addEventListener('hashchange', render);
  render();

  // cloud sync (T-22): when the app opens, when it goes to the background,
  // and when the internet comes back
  autoSync();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') autoSync();
  });
  window.addEventListener('online', () => autoSync());
}

/** Approved AI words (T-20) are part of the word deck. */
async function loadAiWords() {
  coach.entries = [...VOCAB];
  try {
    coach.addEntries((await approvedWords(coach.store)).map(asEntry));
  } catch (err) {
    console.error(err);
    coach.addEntries([]);
  }
}

let syncing = null;
let lastAutoSync = 0;

/** Syncs with the cloud and reloads the in-memory state. */
async function runSync({ silent = false, rerender = true } = {}) {
  if (syncing) return syncing;
  syncing = (async () => {
    try {
      const result = await syncNow({ store: coach.store, settings: coach.settings });
      await coach.load();
      await loadAiWords();
      if (rerender && document.visibilityState === 'visible') render();
      if (!silent) toast('همگام‌سازی انجام شد ☁️');
      return result;
    } finally {
      syncing = null;
    }
  })();
  return syncing;
}

function autoSync() {
  const s = coach?.settings;
  if (!s || !s.autoSync || !syncConfigured(s) || navigator.onLine === false) return;
  if (Date.now() - lastAutoSync < 2 * 60 * 1000) return; // at most every 2 minutes
  lastAutoSync = Date.now();
  // on app start: don't interrupt a card the user is already looking at
  const onStudyScreen = /^#\/(flashcards|sentences|session|quiz|conversations)/.test(location.hash);
  runSync({ silent: true, rerender: !onStudyScreen }).catch((err) => console.warn('sync failed', err.code || err));
}

start();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('SW failed', e));
}
