import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tokenize, compareWords, compareSentence, evaluateFreeReply, correctionNotesFa } from '../src/correction.js';
import { DIALOGUES } from '../src/data/dialogues.js';

const daily = DIALOGUES.find((d) => d.id === 'd-daily');
const turn0 = daily.turns[0]; // best: "Gestern habe ich am Login-Formular gearbeitet und die Validierung eingebaut."

test('tokenize drops punctuation but keeps words', () => {
  assert.deepEqual(tokenize('Ja, gern! „Danke“ – bis morgen.'), ['Ja', 'gern', 'Danke', 'bis', 'morgen']);
});

test('word comparison: same, umlaut spelling, capitalisation, typo, different', () => {
  assert.equal(compareWords('Rechner', 'Rechner'), 'same');
  assert.equal(compareWords('pruefen', 'prüfen'), 'same', 'ae/oe/ue is accepted');
  assert.equal(compareWords('rechner', 'Rechner'), 'case');
  assert.equal(compareWords('Validirung', 'Validierung'), 'typo');
  assert.equal(compareWords('ich', 'ihr'), 'different', 'short words need to be exact');
  assert.equal(compareWords('Server', 'Datenbank'), 'different');
});

test('the exact best reply is recognised (also with small typos)', () => {
  const best = turn0.options.find((o) => o.quality === 'best').de;
  assert.equal(evaluateFreeReply(best, turn0).quality, 'best');
  const typo = 'Gestern habe ich am Login-Formular gearbeitet und die Validirung eingebaut';
  const r = evaluateFreeReply(typo, turn0);
  assert.equal(r.quality, 'best');
  assert.ok(r.comparison.tokens.some((t) => t.status === 'typo' && t.expected === 'Validierung'));
});

test('a reply close to the best one, with missing words, is "almost"', () => {
  const r = evaluateFreeReply('Gestern habe ich am Login-Formular gearbeitet und die Validierung gemacht', turn0);
  assert.equal(r.quality, 'almost');
  assert.ok(r.comparison.missing.includes('eingebaut'));
  assert.ok(r.comparison.tokens.some((t) => t.text === 'gemacht' && t.status === 'extra'));
});

test('writing the known wrong reply is recognised as wrong', () => {
  const r = evaluateFreeReply('Gestern ich arbeite an dem Formular.', turn0);
  assert.equal(r.quality, 'wrong');
});

test('a completely different sentence is "free" (cannot be checked offline)', () => {
  assert.equal(evaluateFreeReply('Ich war im Urlaub und habe nichts gemacht.', turn0).quality, 'free');
  assert.equal(evaluateFreeReply('   ', turn0).quality, 'empty');
});

test('capitalisation mistakes are reported in Persian', () => {
  const c = compareSentence('gestern habe ich am login-formular gearbeitet', 'Gestern habe ich am Login-Formular gearbeitet.');
  const notes = correctionNotesFa(c);
  assert.ok(notes.some((n) => n.includes('حروف بزرگ') && n.includes('Gestern')));
  assert.ok(c.similarity > 0.99);
});

test('every best reply in all dialogues is recognised as best', () => {
  for (const d of DIALOGUES) {
    for (const t of d.turns) {
      for (const o of t.options) {
        const r = evaluateFreeReply(o.de, t);
        if (o.quality === 'best') assert.equal(r.quality, 'best', `${d.id}: ${o.de}`);
        if (o.quality === 'wrong') assert.notEqual(r.quality, 'best', `${d.id}: wrong reply judged best: ${o.de}`);
      }
    }
  }
});

test('missing words are shown at their place in the sentence', () => {
  const c = compareSentence('Ich habe Pull Request erstellt', 'Ich habe einen Pull Request erstellt.');
  assert.deepEqual(c.sequence.map((t) => `${t.text}:${t.status}`),
    ['Ich:ok', 'habe:ok', 'einen:missing', 'Pull:ok', 'Request:ok', 'erstellt:ok']);
});
