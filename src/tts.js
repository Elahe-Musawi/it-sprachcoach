// Text-to-speech with the device's own voices (Web Speech API).
// On iPhone this uses the same German/English voices as iOS itself.

let voices = [];
function loadVoices() {
  if (!('speechSynthesis' in globalThis)) return;
  voices = speechSynthesis.getVoices();
}
if ('speechSynthesis' in globalThis) {
  loadVoices();
  speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
}

export function ttsAvailable() {
  return 'speechSynthesis' in globalThis;
}

export function findVoice(lang) {
  if (!voices.length) loadVoices();
  const exact = voices.filter((v) => v.lang.replace('_', '-').toLowerCase() === lang.toLowerCase());
  const prefix = voices.filter((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()));
  const pool = exact.length ? exact : prefix;
  // Prefer higher quality voices when the system offers them
  return pool.find((v) => /enhanced|premium|natural/i.test(v.name)) || pool.find((v) => v.localService) || pool[0] || null;
}

export function speak(text, lang = 'de-DE', rate = 0.9) {
  if (!ttsAvailable()) return false;
  speechSynthesis.cancel();
  // Speak "der Rechner / die Rechner" as two separate words, not "slash"
  const clean = String(text).replace(/\s*\/\s*/g, ', ').replace(/[…]/g, '');
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = lang;
  u.rate = rate;
  const v = findVoice(lang);
  if (v) u.voice = v;
  speechSynthesis.speak(u);
  return true;
}
