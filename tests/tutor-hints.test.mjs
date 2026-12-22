import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildSocraticHints, localizeComparison } from '../src/app/tutorHints.js';

const readJson = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'));

test('buildSocraticHints produces 2 progressive hints without revealing correct answer letters (EN and ES)', () => {
  const qAuthored = {
    id: 'lab-demo',
    objective: '1.1',
    answer: ['B'],
    choices: [
      { letter: 'A', text: 'Grant Owner', why: 'Project Owner violates least privilege across the project.' },
      { letter: 'B', text: 'Use dedicated SA', why: 'A dedicated service account scopes access cleanly.' },
      { letter: 'C', text: 'Use CSV key', why: 'Static keys increase exposure risk.' },
    ],
  };
  const lesson = {
    objective: '1.1',
    title: 'Least privilege',
    lead: 'Grant the smallest useful role.',
    trap: 'Editor opens every table.',
  };

  for (const lang of ['en', 'es']) {
    const hints = buildSocraticHints(qAuthored, lesson, lang);
    assert.equal(hints.length, 2);
    assert.equal(hints[0].kind, 'concept');
    assert.ok(!/\boption\s+B\b|\bopci[oó]n\s+B\b/i.test(hints[0].text));
    assert.equal(hints[1].kind, 'eliminate');
    assert.equal(hints[1].eliminatedLetter, 'A');
    assert.ok(!qAuthored.answer.includes(hints[1].eliminatedLetter));
    assert.ok(hints[1].text.includes('Project Owner'));
  }
});

test('buildSocraticHints includes 2026 naming bridge when legacy name is in stem/distractor and hides it if only in correct choice', () => {
  const qRenamed = {
    id: 'imp-demo',
    text: 'You run Cloud Composer pipelines today. What should you do?',
    modernEquivalent: 'Managed Service for Apache Airflow (formerly Cloud Composer)',
    answer: ['C'],
    choices: [
      { letter: 'A', text: 'Cron', why: 'Option C is better than cron here.' },
      { letter: 'B', text: 'VM script', why: 'Manual VM cron lacks managed DAG retries.' },
      { letter: 'C', text: 'Airflow', why: 'Managed Airflow handles DAG retries cleanly.' },
    ],
  };
  const hints = buildSocraticHints(qRenamed, { objective: '5.2', title: 'Repeatability' }, 'en');
  assert.equal(hints.length, 2);
  assert.ok(hints[0].text.includes('Managed Service for Apache Airflow'));
  assert.equal(hints[1].eliminatedLetter, 'B', 'must skip distractor A because its why mentions Option C');

  const qLeakyRenamed = {
    id: 'imp-leak',
    text: 'Which Google Cloud service orchestrates Python DAGs cleanly?',
    modernEquivalent: 'Managed Service for Apache Airflow (formerly Cloud Composer)',
    answer: ['B'],
    choices: [
      { letter: 'A', text: 'Cloud Scheduler', why: 'Scheduler only triggers on cron schedules.' },
      { letter: 'B', text: 'Cloud Composer', why: 'Composer runs managed Airflow DAGs.' },
      { letter: 'C', text: 'Pub/Sub', why: 'Pub/Sub is a messaging bus.' },
    ],
  };
  const safeHints = buildSocraticHints(qLeakyRenamed, { objective: '5.2', title: 'Repeatability' }, 'en');
  assert.equal(safeHints.length, 2);
  assert.ok(!safeHints[0].text.includes('Cloud Composer'), 'must not leak modernEquivalent when legacy name is only in correct choice');
  assert.ok(!safeHints[0].text.includes('Airflow'));
});

test('buildSocraticHints handles multi-select questions and falls back to lesson trap when no safe choiceWhy exists', () => {
  const qMulti = {
    id: 'multi-demo',
    answer: ['A', 'D'],
    choices: [
      { letter: 'A', text: 'First' },
      { letter: 'B', text: 'Second' },
      { letter: 'C', text: 'Third' },
      { letter: 'D', text: 'Fourth' },
    ],
  };
  const hints = buildSocraticHints(qMulti, { objective: '2.2', title: 'Beam', trap: 'Watermarks are estimates.' }, 'es');
  assert.equal(hints.length, 2);
  assert.equal(hints[1].kind, 'trap');
  assert.equal(hints[1].text, 'Watermarks are estimates.');
});

test('localizeComparison translates comparison fields and falls back safely without mutating source', () => {
  const comparisons = readJson('content/comparisons.json');
  const esCmp = readJson('content/es/comparisons.json');
  const storage = comparisons.find(c => c.id === 'storage');
  const origTitle = storage.title;

  const localized = localizeComparison(storage, esCmp);
  assert.equal(storage.title, origTitle, 'source object must not mutate');
  assert.equal(localized.title, esCmp.storage.title.es);
  assert.equal(localized.quickRule, esCmp.storage.quickRule.es);
  assert.equal(localized.options[0].chooseWhen, esCmp.storage['options.0.chooseWhen'].es);
  assert.equal(localized.options[0].beCarefulWhen, esCmp.storage['options.0.beCarefulWhen'].es);

  const fallback = localizeComparison(storage, null);
  assert.equal(fallback.title, origTitle);
});
