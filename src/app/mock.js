/* Reserved questions stay out of practice, lessons and search until a finished mock exam has shown them, even if left blank. */
export const isReserved = (q, seen) => Boolean(q.mockOnly) && !seen.has(q.id);

export const seenIds = progress => new Set([...(progress?.attempts || []).map(a => a.id), ...(progress?.mockSeen || [])]);

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* Largest-remainder weighted quota allocation so domain counts sum exactly to total */
export function domainQuotas(domains, total) {
  const sumW = domains.reduce((n, d) => n + d.weight, 0) || 100;
  const raw = domains.map(d => {
    const exact = (d.weight / sumW) * total;
    return { id: d.id, floor: Math.floor(exact), rem: exact - Math.floor(exact) };
  });
  const left = total - raw.reduce((n, r) => n + r.floor, 0);
  const byRem = [...raw].sort((a, b) => b.rem - a.rem || a.id - b.id);
  for (let i = 0; i < left; i++) byRem[i % byRem.length].floor += 1;
  return Object.fromEntries(raw.map(r => [r.id, r.floor]));
}

/* A full exam takes new reserved cases first, then other new questions, then seen ones.
   A short exam never uses up a reserved case that the learner has not met. */
export function pickExam(pool, domains, count, seen, full) {
  const quotas = domainQuotas(domains, count);
  const rank = q => (seen.has(q.id) ? 2 : q.mockOnly ? 0 : 1);
  const usable = full ? pool : pool.filter(q => !isReserved(q, seen));
  return shuffle(
    domains.flatMap(d =>
      shuffle(usable.filter(q => q.domain === d.id)).sort((a, b) => rank(a) - rank(b)).slice(0, quotas[d.id]),
    ),
  );
}
