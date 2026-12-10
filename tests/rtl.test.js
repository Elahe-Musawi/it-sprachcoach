import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VOCAB } from '../src/data/vocab.js';
import { cardFrontHtml, cardBackHtml, esc, fa, de, faText } from '../src/views/render.js';

const PERSIAN = /[؀-ۿ]/;
const LATIN_WORD = /[A-Za-zÄÖÜäöüß]{3,}/;

/** Extracts every <span class="fa|de|en ..."> element with its attributes and text. */
function spans(html) {
  return [...html.matchAll(/<span class="(fa|de|en)[^"]*" dir="(rtl|ltr)" lang="(fa|de|en)">((?:[^<]|<\/?bdi[^>]*>)*)<\/span>/g)]
    .map(([, cls, dir, lang, text]) => ({ cls, dir, lang, text: text.replace(/<\/?bdi[^>]*>/g, '') }));
}

test('Persian text is always rtl/fa, German and English always ltr', () => {
  for (const entry of VOCAB) {
    const html = cardFrontHtml(entry) + cardBackHtml(entry, []);
    for (const s of spans(html)) {
      if (s.cls === 'fa') assert.deepEqual([s.dir, s.lang], ['rtl', 'fa'], s.text);
      else assert.equal(s.dir, 'ltr', `${entry.id}: ${s.text}`);
    }
  }
});

test('Persian translation and explanation appear inside rtl elements', () => {
  const entry = VOCAB.find((e) => e.id === 'bereitstellung');
  const items = spans(cardBackHtml(entry, []));
  const rtlTexts = items.filter((s) => s.dir === 'rtl').map((s) => s.text);
  assert.ok(rtlTexts.includes(esc(entry.fa)));
  assert.ok(rtlTexts.includes(esc(entry.explanationFa)));
  assert.ok(rtlTexts.includes(esc(entry.exampleFa)));
  const ltrTexts = items.filter((s) => s.dir === 'ltr').map((s) => s.text);
  assert.ok(ltrTexts.includes(esc(entry.exampleDe)));
});

test('German fields contain no Persian script and Persian fields are Persian', () => {
  for (const e of VOCAB) {
    assert.ok(!PERSIAN.test(e.de + e.en + e.exampleDe + e.grammar), `${e.id}: Persian in a German/English field`);
    assert.ok(!LATIN_WORD.test(e.fa.replace(/\(.*?\)/g, '')) || /API|IT/.test(e.fa), `${e.id}: Latin text in fa: ${e.fa}`);
  }
});

test('the page itself is RTL Persian', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /<html lang="fa" dir="rtl">/);
});

test('helpers escape HTML', () => {
  assert.equal(fa('<>'), '<span class="fa " dir="rtl" lang="fa">&lt;&gt;</span>');
  assert.equal(de('a"b'), '<span class="de " dir="ltr" lang="de">a&quot;b</span>');
  assert.ok(!fa('<script>').includes('<script>'));
});

test('Latin words inside Persian text are isolated as LTR', () => {
  assert.equal(
    faText('در آلمانی «Rechner» می‌گویند'),
    'در آلمانی «<bdi dir="ltr" class="nb">Rechner</bdi>» می‌گویند',
  );
  assert.equal(faText('فایل CI/CD'), 'فایل <bdi dir="ltr" class="nb">CI/CD</bdi>');
  assert.equal(faText('فقط فارسی'), 'فقط فارسی');
  // long Latin runs may still wrap (otherwise they would overflow on phones)
  assert.ok(!faText('یعنی «dass unser Tool wirklich richtig funktioniert» است').includes('class="nb"'));
});
