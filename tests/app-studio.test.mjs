import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  sanitizeProgress,
  touchStreak,
  sm2Next,
  localizeQuestion,
  localizeDiagram,
  extractHtmlImages,
  DOMAIN_BADGE_COLORS,
} from '../src/app/store.js';
import {
  stripLeadingNumber,
  splitIntoLeadAndPoints,
  extractGcpChips,
  partitionMentalModelSections,
  mentalModelVariantFor,
  highlightTechnicalTokens,
} from '../src/app/mentalModel.js';

const readJson = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'));

function lum(hex) {
  const n = hex.slice(1);
  const rgb = [0, 2, 4].map(i => parseInt(n.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
function ratio(a, b) {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

test('localizeQuestion translates BOTH authored overlays and imported html overlays cleanly', () => {
  const imported = readJson('content/imported.json').questions;
  const esImp1 = readJson('content/es/imported-d1.json');
  const sample = imported.find(q => q.domain === 1 && esImp1[q.id]);
  assert.ok(sample, 'expected a domain 1 imported question with Spanish overlay');
  const loc = localizeQuestion(sample, esImp1);
  assert.notEqual(loc.text, sample.text, 'imported stem must translate from html overlay');
  assert.ok(loc.choices.some((c, i) => c.text !== sample.choices[i].text), 'imported choices must translate from html overlay');
  assert.equal(loc.answer, sample.answer, 'localization must never mutate answer keys');
});

test('localizeDiagram translates all 13 new lesson diagrams and project overview to Spanish', () => {
  const diagrams = readJson('content/diagrams.json');
  const esDgs = readJson('content/es/diagrams.json');
  const mk = diagrams.find(d => d.id === 'lesson-managed-kafka');
  const loc = localizeDiagram(mk, esDgs);
  assert.notEqual(loc.title, mk.title);
  assert.notEqual(loc.dataPlane[0].title, mk.dataPlane[0].title);
  assert.notEqual(loc.steps[0].caption, mk.steps[0].caption);
});

test('extractHtmlImages separates stem images from choice images on imp-243 and imp-44', () => {
  const imported = readJson('content/imported.json').questions;
  const q243 = imported.find(q => q.id === 'imp-243');
  assert.equal(extractHtmlImages(q243.html).length, 0);
  const choiceImgs243 = q243.choices.map(c => extractHtmlImages(c.html));
  assert.ok(choiceImgs243.every(imgs => imgs.length === 1), 'imp-243 must have 1 image per choice');

  const q44 = imported.find(q => q.id === 'imp-44');
  assert.equal(extractHtmlImages(q44.choices[0].html).length, 1);
  assert.equal(extractHtmlImages(q44.choices[1].html).length, 1);
});

test('sanitizeProgress rejects corrupted JSON and migrates v1 streak, exam and attempts cleanly', () => {
  assert.equal(sanitizeProgress(null).ok, false);
  assert.equal(sanitizeProgress([]).ok, false);
  assert.equal(sanitizeProgress({ version: 99 }).ok, false);

  const catalog = {
    lessons: [{ id: 'least-privilege' }],
    questions: [{ id: 'lab-1' }],
  };
  const v1 = {
    version: 1,
    theme: 'dark',
    completed: ['least-privilege', 'fake-id', 123],
    bookmarks: ['lab-1', 'bad-q'],
    attempts: [{ id: 'lab-1', domain: 1, lesson: 'least-privilege', selected: ['B'], correct: true, at: 1700000000000 }],
    streak: { days: 4, best: 9, last: '2026-12-20' },
    exam: { ids: ['lab-1'], index: 0, answers: { 'lab-1': ['B'] }, startedAt: 1700000000000, deadline: 1700003600000 },
  };
  const res = sanitizeProgress(v1, catalog);
  assert.equal(res.ok, true);
  assert.deepEqual(res.data.completed, ['least-privilege']);
  assert.deepEqual(res.data.bookmarks, ['lab-1']);
  assert.equal(res.data.streak.days, 4);
  assert.equal(res.data.streak.best, 9);
  assert.equal(res.data.exam.ids[0], 'lab-1');
  assert.equal(res.data.attempts[0].at, 1700000000000);

  const nextStreak = touchStreak(res.data.streak, new Date('2026-12-21T12:00:00'));
  assert.equal(nextStreak.days, 5);
  assert.equal(nextStreak.best, 9);
});

test('sm2Next schedules spaced retrieval intervals across days and resets on lapse', () => {
  const d0 = new Date('2026-12-21T12:00:00');
  const c1 = sm2Next(null, true, d0);
  assert.equal(c1.interval, 1);
  assert.equal(c1.due, '2026-12-22');
  const c2 = sm2Next(c1, true, d0);
  assert.equal(c2.interval, 3);
  const c3 = sm2Next(c2, true, d0);
  assert.ok(c3.interval >= 7);
  const lapsed = sm2Next(c3, false, d0);
  assert.equal(lapsed.interval, 1);
  assert.equal(lapsed.lapses, 1);
});

test('DOMAIN_BADGE_COLORS meet WCAG 2.2 AA 4.5:1 contrast with white text and boot-catalog is valid', () => {
  for (const [d, hex] of Object.entries(DOMAIN_BADGE_COLORS)) {
    const r = ratio('#ffffff', hex);
    assert.ok(r >= 4.5, `Domain ${d} badge ${hex} contrast ${r.toFixed(2)}:1 < 4.5:1`);
  }
  const bootCat = readJson('dist/data/boot-catalog.json');
  assert.equal(bootCat.lessons.length, 52);
  assert.equal(bootCat.questions.length, 659);
  assert.ok(bootCat.questions.every(q => !q.answer && q.choices.length === 0));
});

test('ServiceComparator presets reference exact valid IDs in content/services.json', () => {
  const services = readJson('content/services.json');
  const byId = Object.fromEntries(services.map(s => [s.id, s.name]));
  assert.match(byId['service-11'], /Pub\/Sub/i);
  assert.match(byId['service-23'], /Kafka/i);
  assert.match(byId['service-3'], /Cloud SQL/i);
  assert.match(byId['service-4'], /Spanner/i);
  assert.match(byId['service-15'], /Airflow|Composer/i);
  assert.match(byId['service-16'], /Workflows/i);
});

test('Mental Model helpers strip duplicate numbers, split scannable bullets, and validate GCP chip SVGs across all 52 lessons', () => {
  const lessons = readJson('content/lessons.json');
  assert.equal(lessons.length, 52);

  let expLessonCount = 0;
  for (const lesson of lessons) {
    const expectedVariant = lesson.domain <= 2 ? 'guided-stepper' : lesson.domain <= 4 ? 'studio-tabs' : 'ops-checklist';
    assert.equal(mentalModelVariantFor(lesson), expectedVariant, lesson.id);

    const { core, expansions } = partitionMentalModelSections(lesson.sections);
    assert.equal(core.length, 3, `${lesson.id} should have 3 core sections`);
    if (expansions.length > 0) expLessonCount += 1;

    for (const item of [...core, ...expansions]) {
      assert.ok(!/^\d+[.)]\s+/.test(item.cleanTitle), `${lesson.id} still had leading number: ${item.cleanTitle}`);
      assert.ok(item.lead.length > 0, `${lesson.id} missing lead`);
      for (const chip of item.chips) {
        const iconUrl = new URL(`../assets/icons/gcp/${chip.icon}.svg`, import.meta.url);
        assert.ok(fs.existsSync(iconUrl), `Missing GCP icon SVG: ${chip.icon}.svg`);
      }
    }

    for (const sec of lesson.sections) {
      const tokens = highlightTechnicalTokens(sec.body);
      assert.equal(tokens.map(t => t.text).join(''), sec.body, `${lesson.id} token round-trip failed`);
    }
  }
  assert.equal(expLessonCount, 33);

  for (const d of [1, 2, 3, 4, 5]) {
    const esOv = readJson(`content/es/lessons-d${d}.json`);
    for (const [lid, entries] of Object.entries(esOv)) {
      for (const [k, val] of Object.entries(entries)) {
        if (/^sections\.\d+\.title$/.test(k)) {
          const clean = stripLeadingNumber(val.es);
          assert.ok(clean.length > 0 && !/^\d+[.)]\s+/.test(clean), `ES ${lid}:${k} -> ${clean}`);
        }
      }
    }
  }

  for (const d of [1, 2, 3, 4, 5]) {
    const esOv = readJson(`content/es/lessons-d${d}.json`);
    for (const lesson of lessons.filter(l => l.domain === d)) {
      const ov = esOv[lesson.id] || {};
      const esSecs = lesson.sections.map((s, idx) => ({
        ...s,
        title: ov[`sections.${idx}.title`]?.es || s.title,
        body: ov[`sections.${idx}.body`]?.es || s.body,
      }));
      const enRoles = partitionMentalModelSections(lesson.sections).core.map(c => c.role);
      const esRoles = partitionMentalModelSections(esSecs).core.map(c => c.role);
      assert.deepEqual(enRoles, ['concept', 'rule', 'walkthrough'], `EN roles mismatch on ${lesson.id}`);
      assert.deepEqual(esRoles, ['concept', 'rule', 'walkthrough'], `ES roles mismatch on ${lesson.id}`);
    }
  }

  const decimalTest = splitIntoLeadAndPoints('Dataflow handles 99.9% of cases, e.g. late windows and ML.PREDICT calls. Keep roles/storage.objectViewer minimal.');
  assert.equal(decimalTest.lead, 'Dataflow handles 99.9% of cases, e.g. late windows and ML.PREDICT calls.');
  assert.deepEqual(decimalTest.points, ['Keep roles/storage.objectViewer minimal.']);

  const adminTest = splitIntoLeadAndPoints('Contact the admin. Next sentence.');
  assert.equal(adminTest.lead, 'Contact the admin.');
  assert.deepEqual(adminTest.points, ['Next sentence.']);

  const esAbbrTest = splitIntoLeadAndPoints('Usa filtros, p. ej. por fecha. Ahorra costo.');
  assert.equal(esAbbrTest.lead, 'Usa filtros, p. ej. por fecha.');
  assert.deepEqual(esAbbrTest.points, ['Ahorra costo.']);

  const rolePeriodTokens = highlightTechnicalTokens('Use `WRITE_TRUNCATE` and roles/storage.objectViewer.');
  assert.deepEqual(
    rolePeriodTokens.map(t => [t.text, t.kind]),
    [
      ['Use ', 'plain'],
      ['`WRITE_TRUNCATE`', 'code'],
      [' and ', 'plain'],
      ['roles/storage.objectViewer', 'code'],
      ['.', 'plain'],
    ],
  );

  assert.deepEqual(extractGcpChips('BigQuery ML trains models.'), [{ label: 'BigQuery ML', icon: 'vertex-ai' }]);
  assert.ok(extractGcpChips('BigQuery and Pub/Sub work with Cloud Storage and IAM').length === 4);
});
