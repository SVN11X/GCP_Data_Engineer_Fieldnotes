import React, { useEffect, useMemo, useState } from 'react';
import { m } from 'motion/react';
import { CheckCircle2, Clock, HelpCircle, Search, ArrowRight } from 'lucide-react';
import { byObjective, fetchData, gcpIconFor, DOMAIN_BADGE_COLORS } from '../store.js';
import { DOMAIN_NAMES_ES } from '../i18n.js';

const GRID = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3';

export default function LearnView({ catalog, progress, lang, copy, initialDomain, onNavigate }) {
  const isEs = lang === 'es';
  const [domain, setDomain] = useState(initialDomain || 0);
  const [query, setQuery] = useState('');
  const [esTitles, setEsTitles] = useState(null);

  useEffect(() => {
    setDomain(initialDomain || 0);
  }, [initialDomain]);

  useEffect(() => {
    if (isEs && !esTitles) {
      fetchData('es/titles.json').then(setEsTitles).catch(() => {});
    }
  }, [isEs, esTitles]);

  const completedSet = useMemo(() => new Set(progress.completed || []), [progress.completed]);

  const activeCountByLesson = useMemo(() => {
    const map = {};
    for (const q of catalog.questions) {
      if (q.examRelevance === 'retired' || q.mockOnly) continue;
      map[q.lesson] = (map[q.lesson] || 0) + 1;
    }
    return map;
  }, [catalog.questions]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (domain ? byObjective(catalog.lessons) : catalog.lessons).filter(l => {
      if (domain && l.domain !== domain) return false;
      if (!q) return true;
      const t = (isEs && esTitles?.[l.id]?.title?.es) || l.title;
      const lead = (isEs && esTitles?.[l.id]?.lead?.es) || l.lead;
      return `${l.objective} ${t} ${lead} ${(l.keywords || []).join(' ')}`.toLowerCase().includes(q);
    });
  }, [catalog.lessons, domain, query, isEs, esTitles]);

  const showRoute = !domain && !query.trim();

  const renderCard = (lesson, Heading) => {
    const done = completedSet.has(lesson.id);
    const title = (isEs && esTitles?.[lesson.id]?.title?.es) || lesson.title;
    const lead = (isEs && esTitles?.[lesson.id]?.lead?.es) || lesson.lead;
    const badgeColor = DOMAIN_BADGE_COLORS[lesson.domain] || '#1d4ed8';
    const qCount = activeCountByLesson[lesson.id] || 0;
    return (
      <button
        key={lesson.id}
        type="button"
        onClick={() => onNavigate(`#learn/${lesson.id}`)}
        className="group flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-blue-600/50 hover:shadow-md"
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--surface-2)]">
                <img
                  src={`./assets/icons/gcp/${gcpIconFor(`${lesson.title} ${(lesson.keywords || []).join(' ')}`)}.svg`}
                  alt=""
                  width="22"
                  height="22"
                  className="h-5.5 w-5.5 object-contain"
                />
              </div>
              <span
                className="rounded-md px-2 py-0.5 font-mono text-[11px] font-medium text-white"
                style={{ backgroundColor: badgeColor }}
              >
                {lesson.objective}
              </span>
            </div>
            {done && <CheckCircle2 className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />}
          </div>

          <Heading className="mt-3 text-sm font-bold leading-snug text-[var(--fg)] group-hover:text-blue-700 dark:group-hover:text-blue-400">
            {title}
          </Heading>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--fg-muted)]">{lead}</p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3 text-[11px] font-medium text-[var(--fg-muted)]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {lesson.minutes} min
            </span>
            <span className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400">
              <HelpCircle className="h-3.5 w-3.5" />
              {qCount} Qs
            </span>
          </div>
          <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--fg)] sm:text-3xl">
            {copy.learn.title}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[var(--fg-muted)]">{copy.learn.subtitle}</p>
          <button
            type="button"
            onClick={() => onNavigate('#basics')}
            className="mt-3 min-h-[36px] rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--fg)] hover:border-blue-600"
          >
            {copy.learn.basics}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('#sql')}
            className="ml-2 mt-3 min-h-[36px] rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--fg)] hover:border-blue-600"
          >
            {copy.learn.sql}
          </button>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--fg)]">
          <span className="text-emerald-700 dark:text-emerald-400">{completedSet.size}</span> / {catalog.lessons.length}{' '}
          {copy.learn.completed}
        </div>
      </div>

      {/* Domain filter pills with Motion layoutId + accessible filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5">
          {[
            { id: 0, label: copy.learn.route },
            ...catalog.domains.map(d => ({
              id: d.id,
              label: `D${d.id} · ${d.weight}%`,
              title: isEs && DOMAIN_NAMES_ES[d.id] ? DOMAIN_NAMES_ES[d.id].name : d.name,
            })),
          ].map(tab => {
            const active = domain === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                title={tab.title || tab.label}
                onClick={() => setDomain(tab.id)}
                className={`relative min-h-[34px] rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  active ? 'text-white' : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                }`}
              >
                {active && (
                  <m.span
                    layoutId="learn-domain-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-blue-700"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
          <input
            type="text"
            aria-label={copy.learn.filterPlaceholder}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={copy.learn.filterPlaceholder}
            className="min-h-[38px] w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] py-2 pr-3 pl-9 text-xs text-[var(--fg)]"
          />
        </div>
      </div>

      {/* Lesson Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
          <p className="text-sm text-[var(--fg-muted)]">
            {isEs ? 'No se encontraron lecciones con ese filtro.' : 'No lessons match this filter.'}
          </p>
          <button
            type="button"
            onClick={() => { setDomain(0); setQuery(''); }}
            className="mt-3 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white"
          >
            {copy.practice.resetFilters}
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {showRoute && <p className="max-w-2xl text-sm text-[var(--fg)]">{copy.learn.routeSub}</p>}
          {showRoute ? (
            catalog.route.map((part, i) => (
              <section key={part.id} aria-labelledby={`part-${part.id}`}>
                <h2 id={`part-${part.id}`} className="text-lg font-bold text-[var(--fg)]">
                  {copy.learn.part} {i + 1}. {part.title[isEs ? 'es' : 'en']}
                </h2>
                <p className="mt-1 mb-4 text-sm text-[var(--fg-muted)]">{part.goal[isEs ? 'es' : 'en']}</p>
                <div className={GRID}>{filtered.filter(l => part.lessons.includes(l.id)).map(l => renderCard(l, 'h3'))}</div>
              </section>
            ))
          ) : (
            <div className={GRID}>{filtered.map(l => renderCard(l, 'h2'))}</div>
          )}
        </div>
      )}
    </div>
  );
}
