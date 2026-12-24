/* Finds glossary terms inside lesson text. Pure module: the build, the tests and the browser all use it.
   A glossary entry takes part when it has a "match" list. A pattern in lower case also matches with a capital first letter. */

const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function patternSource(pattern) {
  const first = pattern[0];
  if (pattern === pattern.toLowerCase() && first !== first.toUpperCase()) {
    return `[${first}${first.toUpperCase()}]${escapeRe(pattern.slice(1))}`;
  }
  return escapeRe(pattern);
}

export function compileTerms(glossary, lang = 'en') {
  const byText = new Map();
  for (const entry of glossary) {
    for (const p of entry.match?.[lang] || []) byText.set(p.toLowerCase(), entry);
  }
  const sources = glossary
    .flatMap(e => e.match?.[lang] || [])
    .sort((a, b) => b.length - a.length)
    .map(patternSource);
  if (!sources.length) return { byText, re: null };
  return { byText, re: new RegExp(`(?<![\\p{L}\\p{N}_])(?:${sources.join('|')})(?![\\p{L}\\p{N}_])`, 'gu') };
}

/* Splits text into { text, entry } parts. Only the first mention of each term in the text carries its entry. */
export function splitByTerms(text, compiled) {
  const str = String(text || '');
  if (!str) return [];
  if (!compiled?.re) return [{ text: str, entry: null }];
  const parts = [];
  const seen = new Set();
  let last = 0;
  for (const m of str.matchAll(compiled.re)) {
    const entry = compiled.byText.get(m[0].toLowerCase());
    if (!entry || seen.has(entry.id)) continue;
    seen.add(entry.id);
    if (m.index > last) parts.push({ text: str.slice(last, m.index), entry: null });
    parts.push({ text: m[0], entry });
    last = m.index + m[0].length;
  }
  if (last < str.length) parts.push({ text: str.slice(last), entry: null });
  return parts;
}

/* Every sentence a learner reads in a lesson, in reading order. */
export function lessonTexts(lesson) {
  const check = lesson.block?.check;
  return [
    lesson.title,
    lesson.lead,
    lesson.block?.keyFact,
    lesson.briefing?.context,
    lesson.briefing?.whyItMatters,
    lesson.briefing?.takeaway,
    ...lesson.sections.flatMap(s => [s.title, s.body]),
    lesson.trap,
    check?.question,
    ...(check?.choices || []).flatMap(c => [c.text, c.why]),
    lesson.exercise?.prompt,
    lesson.exercise?.answer,
    ...(lesson.exercise?.checkpoints || []),
  ].filter(Boolean);
}

/* Lessons that show SQL commands link to the page that teaches how to read them. */
export const usesSql = lesson => /\b(?:SELECT|JOIN|MERGE|GROUP BY|ROW_NUMBER|ORDER BY)\b/.test(lessonTexts(lesson).join(' '));

/* Lesson id -> ids of the terms a reader meets for the first time there. Terms of the basics page are already known. */
export function newTermsByLesson(lessons, glossary, basicsTermIds = []) {
  const compiled = compileTerms(glossary, 'en');
  const known = new Set(basicsTermIds);
  const out = {};
  for (const lesson of lessons) {
    out[lesson.id] = [];
    for (const text of lessonTexts(lesson)) {
      for (const { entry } of splitByTerms(text, compiled)) {
        if (entry && !known.has(entry.id)) {
          known.add(entry.id);
          out[lesson.id].push(entry.id);
        }
      }
    }
  }
  return out;
}

/* Lesson id -> ids of its questions that use a term taught in a later lesson. Lessons come in route order.
   A term that no lesson teaches does not count: waiting would not help, and its definition opens from the question. */
export function laterQuestionsByLesson(lessons, questions, glossary, basicsTermIds = []) {
  const compiled = compileTerms(glossary, 'en');
  const newTerms = newTermsByLesson(lessons, glossary, basicsTermIds);
  const taughtAt = new Map(lessons.flatMap((l, i) => newTerms[l.id].map(id => [id, i])));
  const position = new Map(lessons.map((l, i) => [l.id, i]));
  const out = Object.fromEntries(lessons.map(l => [l.id, []]));
  for (const q of questions) {
    const here = position.get(q.lesson);
    const terms = splitByTerms([q.text, ...q.choices.map(c => c.text)].join('\n'), compiled);
    if (terms.some(({ entry }) => entry && taughtAt.get(entry.id) > here)) out[q.lesson].push(q.id);
  }
  return out;
}
