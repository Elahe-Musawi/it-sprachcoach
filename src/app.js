import { VOCAB } from './data/vocab.js';
import { Coach } from './coach.js';
import { IndexedDBStore, MemoryStore } from './store.js';
import { speak } from './tts.js';
import { renderHome } from './views/home.js';
import { renderFlashcards } from './views/flashcards.js';
import { renderProgress } from './views/progress.js';
import { renderSettings } from './views/settings.js';

const ROUTES = {
  home: renderHome,
  flashcards: renderFlashcards,
  progress: renderProgress,
  settings: renderSettings,
};

const root = document.getElementById('view');
const toastEl = document.getElementById('toast');
let coach;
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
  cleanup = ROUTES[name](root, { coach, navigate, params, toast, rerender: render });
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
  coach = await new Coach(VOCAB, store).load();
  window.addEventListener('hashchange', render);
  render();
}

start();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('SW failed', e));
}
