import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  DOMAINS,
  readExplain,
  readExplainEs,
  validateExplain,
  validateExplainEs,
} from '../scripts/imported-explain.mjs';
import { applyImportedReview, esStudyNote, localizeQuestion } from '../src/app/store.js';

const readJson = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'));

test('all 5 domains of imported study notes cover every active question with 0 errors', () => {
  const imported = readJson('content/imported.json').questions;
  const review = readJson('content/imported-review.json').items;
  let total = 0;
  for (const d of DOMAINS) {
    const en = readExplain(d);
    const es = readExplainEs(d);
    assert.deepEqual(validateExplain(d, en, imported, review), [], `EN validation domain ${d}`);
    assert.deepEqual(validateExplainEs(d, es, en), [], `ES validation domain ${d}`);
    total += Object.keys(en).length;
  }
  assert.ok(total >= 269, `Expected >= 269 study notes, got ${total}`);
});

test('validator rejects stale ES hashes and wrong choice prefixes', () => {
  const imported = readJson('content/imported.json').questions;
  const review = readJson('content/imported-review.json').items;
  const en = structuredClone(readExplain(1));
  const es = structuredClone(readExplainEs(1));

  const firstId = Object.keys(en)[0];
  const mutatedEs = structuredClone(es);
  mutatedEs[firstId].studySummary.src = '000000000000';
  assert.ok(validateExplainEs(1, mutatedEs, en).some(e => /stale/.test(e)));

  const mutatedEn = structuredClone(en);
  const firstLetter = Object.keys(mutatedEn[firstId].choiceWhy)[0];
  mutatedEn[firstId].choiceWhy[firstLetter] = 'Invalid prefix without verdict marker.';
  assert.ok(validateExplain(1, mutatedEn, imported, review).some(e => /must start with/.test(e)));
});

test('applyImportedReview + esStudyNote preserve source keys and fill per-choice feedback', () => {
  const imported = readJson('content/imported.json').questions;
  const review = readJson('content/imported-review.json').items;
  for (const id of ['imp-2', 'imp-47', 'imp-228']) {
    const orig = imported.find(q => q.id === id);
    const d = orig.domain;
    const enNote = readExplain(d)[id];
    const esNote = esStudyNote(readExplainEs(d)[id]);
    const rv = { ...review[id], ...enNote };

    const mergedEn = applyImportedReview(orig, rv, null, false);
    assert.deepEqual(mergedEn.answer, orig.answer);
    assert.deepEqual(mergedEn.sourceAnswer, orig.sourceAnswer);
    assert.equal(mergedEn.sourceExplanation, orig.sourceExplanation);
    assert.ok(mergedEn.studySummary.length >= 20);
    assert.ok(mergedEn.choices.every(c => c.why.startsWith('Correct. ') || c.why.startsWith('Incorrect. ')));

    const mergedEs = applyImportedReview(orig, rv, esNote, true);
    assert.ok(mergedEs.choices.every(c => c.why.startsWith('Correcta. ') || c.why.startsWith('Incorrecta. ')));
    assert.notEqual(mergedEs.studySummary, mergedEn.studySummary);
  }
});

test('build emits all 10 demand-loaded imported-explain JSON files into dist/data/', () => {
  for (const d of DOMAINS) {
    assert.ok(fs.existsSync(new URL(`../dist/data/imported-explain/domain-${d}.json`, import.meta.url)), `dist EN d${d}`);
    assert.ok(fs.existsSync(new URL(`../dist/data/es/imported-explain/domain-${d}.json`, import.meta.url)), `dist ES d${d}`);
  }
});

test('a reviewed answer replaces the shown answer, keeps the source key and has a matching note', () => {
  const imported = readJson('content/imported.json').questions;
  const review = readJson('content/imported-review.json').items;
  const reviewed = Object.entries(review).filter(([, rv]) => rv.reviewedAnswer);
  assert.deepEqual(Object.fromEntries(reviewed.map(([id, rv]) => [id, rv.reviewedAnswer])), { 'imp-270': ['B'], 'imp-328': ['B'], 'imp-342': ['D'] });
  for (const [id, rv] of reviewed) {
    const orig = imported.find(q => q.id === id);
    const note = readExplain(orig.domain)[id];
    const merged = applyImportedReview(orig, { ...rv, ...note }, esStudyNote(readExplainEs(orig.domain)[id]), true);
    assert.deepEqual(merged.answer, rv.reviewedAnswer);
    assert.deepEqual(merged.sourceAnswer, orig.sourceAnswer);
    assert.notDeepEqual(merged.answer, merged.sourceAnswer);
    assert.deepEqual(merged.choices.filter(c => c.why.startsWith('Correcta. ')).map(c => c.letter), rv.reviewedAnswer);
    assert.ok(rv.evidence.length && rv.evidence.every(u => /^https:\/\/(docs\.)?cloud\.google\.com\//.test(u)));
  }
});

test('archived questions say why, and a duplicate points to an active question', () => {
  const data = readJson('content/imported-review.json');
  const entries = Object.entries(data.items);
  const count = kind => entries.filter(([, rv]) => rv.examRelevance === kind).length;
  assert.deepEqual(data.summary, { retired: count('retired'), current: count('current'), renamed: count('renamed') });
  const home = fs.readFileSync(new URL('../src/app/views/HomeView.jsx', import.meta.url), 'utf8');
  const authored = readJson('content/curated.json'), archived = count('retired') + authored.filter(q => q.examRelevance === 'retired').length;
  const active = authored.filter(q => q.examRelevance !== 'retired' && !q.mockOnly).length;
  assert.ok(home.includes(`${archived} archived`) && home.includes(`${archived} archivadas`));
  assert.ok(home.includes(`${active} written for this site`) && home.includes(`${active} escritas para este sitio`));
  for (const [id, rv] of entries) {
    if (rv.examRelevance === 'retired') assert.ok(rv.retiredReason, id + ' has no reason');
    else assert.ok(!rv.duplicateOf, id + ' is active and marked as a duplicate');
  }
  for (const id of ['imp-31', 'imp-209', 'imp-211', 'imp-258', 'imp-306']) assert.notEqual(data.items[data.items[id].duplicateOf].examRelevance, 'retired');
});

test('in Spanish the reader sees the translated options, not the English display text', () => {
  const imported = readJson('content/imported.json').questions;
  const review = readJson('content/imported-review.json').items;
  for (const [id, rv] of Object.entries(review).filter(([, x]) => x.displayChoices)) {
    const orig = imported.find(q => q.id === id);
    const es = localizeQuestion(orig, readJson(`content/es/imported-d${orig.domain}.json`));
    assert.deepEqual(applyImportedReview(orig, rv, null, false).displayChoices, rv.displayChoices);
    const shown = applyImportedReview(es, rv, null, true);
    for (const c of shown.choices) assert.notEqual(shown.displayChoices?.[c.letter] || c.text, rv.displayChoices[c.letter], `${id} ${c.letter}`);
  }
});
