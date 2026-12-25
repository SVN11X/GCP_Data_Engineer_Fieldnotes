/* Study goals of the readiness page. They are targets of this site, not official passing marks. */
export const GOAL = { answered: 15, percent: 80 };

export const MANUAL = ['explain', 'mock', 'external', 'sql', 'hands', 'guide', 'booking'];

export function readiness(catalog, progress, today) {
  const active = new Map(catalog.questions.filter(q => q.examRelevance !== 'retired').map(q => [q.id, q.domain]));
  const last = new Map();
  for (const a of progress.attempts || []) if (active.has(a.id)) last.set(a.id, a.correct);
  const completed = new Set(progress.completed || []);
  const lessonsDone = catalog.lessons.filter(l => completed.has(l.id)).length;
  const nextLesson = catalog.lessons.find(l => !completed.has(l.id))?.id || null;
  const due = Object.entries(progress.srs || {}).filter(([id, c]) => active.has(id) && c?.due && c.due <= today).length;
  const domains = catalog.domains.map(d => {
    const results = [...last].filter(([id]) => active.get(id) === d.id).map(([, ok]) => ok);
    const percent = results.length ? Math.floor((results.filter(Boolean).length / results.length) * 100) : 0;
    return { id: d.id, answered: results.length, percent, done: results.length >= GOAL.answered && percent >= GOAL.percent };
  });
  const checked = new Set(progress.ready || []);
  const manual = MANUAL.map(id => ({ id, done: checked.has(id) }));
  const lessons = { done: lessonsDone === catalog.lessons.length, count: lessonsDone, total: catalog.lessons.length, next: nextLesson };
  const review = { done: last.size > 0 && due === 0, due, started: last.size > 0 };
  const all = [lessons, ...domains, review, ...manual];
  return { lessons, domains, review, manual, met: all.filter(x => x.done).length, total: all.length };
}
