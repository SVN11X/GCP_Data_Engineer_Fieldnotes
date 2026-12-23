import React, { useEffect, useMemo, useState } from 'react';
import {
  Volume2,
  Download,
  Upload,
  CheckCircle2,
  ExternalLink,
  ArrowRight,
  Zap,
  ShieldCheck,
  Search,
  AlertCircle,
} from 'lucide-react';
import {
  fetchData,
  equalAnswers,
  localizeLesson,
  localizeQuestion,
  sanitizeProgress,
  DOMAIN_BADGE_COLORS,
} from '../store.js';
import { DOMAIN_NAMES_ES, useCopy } from '../i18n.js';

/* 1. 10-Question Cross-Domain Diagnostic */
export function DiagnosticView({ catalog, lang, onNavigate }) {
  const isEs = lang === 'es';
  const [qs, setQs] = useState([]);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [done, setDone] = useState(false);
  const [loadError, setLoadError] = useState('');

  const loadDiagnostic = () => {
    let alive = true;
    setLoadError('');
    Promise.all([
      Promise.all([1, 2, 3, 4, 5].map(d => fetchData(`questions/domain-${d}.json`))),
      isEs
        ? Promise.all([1, 2, 3, 4, 5].map(d => fetchData(`es/questions/domain-${d}.json`).catch(() => null)))
        : Promise.resolve([null, null, null, null, null]),
    ])
      .then(([groups, esGroups]) => {
        if (!alive) return;
        const picked = groups.flatMap((arr, i) =>
          arr.filter(q => q.examRelevance !== 'retired').slice(0, 2).map(q => (isEs ? localizeQuestion(q, esGroups[i]) : q)),
        );
        setQs(picked);
      })
      .catch(err => {
        if (alive) setLoadError(err.message || 'Load error');
      });
    return () => { alive = false; };
  };

  useEffect(() => loadDiagnostic(), [isEs]);

  if (loadError) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-rose-600/40 bg-rose-500/10 p-6 text-center text-xs">
        <p className="font-semibold text-rose-800 dark:text-rose-200">{loadError}</p>
        <button type="button" onClick={loadDiagnostic} className="mt-3 rounded-xl bg-blue-700 px-4 py-2 font-semibold text-white">
          {isEs ? 'Reintentar' : 'Retry'}
        </button>
      </div>
    );
  }

  if (!qs.length) {
    return (
      <div className="p-8 text-center text-xs text-[var(--fg-muted)]">
        {isEs ? 'Cargando diagnóstico...' : 'Loading diagnostic...'}
      </div>
    );
  }

  if (done) {
    const scoreByDomain = catalog.domains.map(d => {
      const dQs = qs.filter(q => q.domain === d.id);
      const ok = dQs.filter(q => equalAnswers(answers[q.id] || [], q.answer)).length;
      return { ...d, ok, total: dQs.length };
    });
    const weak = scoreByDomain.filter(d => d.ok < d.total);
    return (
      <div className="mx-auto max-w-4xl space-y-6 pb-16">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xs">
          <h1 className="text-2xl font-extrabold text-[var(--fg)]">
            {isEs ? 'Resultado del diagnóstico rápido' : 'Diagnostic Blueprint Result'}
          </h1>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            {isEs
              ? 'Empieza por los dominios marcados abajo para maximizar tu puntaje.'
              : 'Focus first on the weak domains below for the fastest exam score gain.'}
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-5">
            {scoreByDomain.map(d => (
              <button
                key={d.id}
                type="button"
                onClick={() => onNavigate(`#learn?domain=${d.id}`)}
                className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 text-left hover:border-blue-600"
              >
                <div className="font-mono text-xs font-medium text-[var(--fg-muted)]">D{d.id} · {d.weight}%</div>
                <div className="mt-1 font-mono text-2xl font-medium text-[var(--fg)]">
                  {d.ok}/{d.total}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                  {isEs ? 'Repasar →' : 'Review →'}
                </div>
              </button>
            ))}
          </div>
          {weak.length > 0 && (
            <div className="mt-5 rounded-2xl border border-amber-700/35 bg-amber-500/10 p-4 text-xs">
              <strong>{isEs ? 'Prioridad recomendada:' : 'Recommended priority:'}</strong>{' '}
              {weak.map(w => `D${w.id} (${(isEs && DOMAIN_NAMES_ES[w.id]?.name) || w.name})`).join(', ')}
            </div>
          )}
        </div>
      </div>
    );
  }

  const q = qs[idx];
  const sel = answers[q.id] || [];
  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-16">
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xs">
        <div className="flex items-center justify-between text-xs font-bold text-[var(--fg-muted)]">
          <span>{isEs ? 'Diagnóstico de 10 preguntas' : '10-Question Diagnostic'}</span>
          <span className="font-mono font-medium">{idx + 1} / {qs.length} · D{q.domain}</span>
        </div>
        <h1 className="mt-3 text-base font-bold leading-relaxed text-[var(--fg)]">{q.text}</h1>
        <div className="mt-4 space-y-2">
          {q.choices.map(c => {
            const on = sel.includes(c.letter);
            return (
              <button
                key={c.letter}
                type="button"
                onClick={() => setAnswers(a => ({ ...a, [q.id]: [c.letter] }))}
                className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-xs transition ${
                  on ? 'border-blue-700 bg-blue-700/10' : 'border-[var(--border)] bg-[var(--bg)] hover:border-blue-600/40'
                }`}
              >
                <span className="font-mono font-medium">{c.letter}</span>
                <span>{c.text}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-5 flex justify-between">
          <button
            type="button"
            disabled={idx === 0}
            onClick={() => setIdx(i => i - 1)}
            className="min-h-[36px] rounded-xl border border-[var(--border)] px-3.5 py-2 text-xs font-semibold disabled:opacity-40"
          >
            ←
          </button>
          {idx + 1 < qs.length ? (
            <button
              type="button"
              disabled={!sel.length}
              onClick={() => setIdx(i => i + 1)}
              className="min-h-[36px] rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
            >
              {isEs ? 'Siguiente →' : 'Next →'}
            </button>
          ) : (
            <button
              type="button"
              disabled={!sel.length}
              onClick={() => setDone(true)}
              className="min-h-[36px] rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
            >
              {isEs ? 'Ver resultado' : 'See diagnostic result'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* 2. 1–2 Hour Fast Review Plan */
export function FastReviewView({ catalog, progress, lang, onNavigate }) {
  const isEs = lang === 'es';
  const copy = useCopy(lang);
  const completedSet = new Set(progress.completed || []);
  const [esTitles, setEsTitles] = useState(null);
  const [cramDomains, setCramDomains] = useState({});

  useEffect(() => {
    setCramDomains({});
  }, [isEs]);

  useEffect(() => {
    if (isEs && !esTitles) {
      fetchData('es/titles.json').then(setEsTitles).catch(() => {});
    }
  }, [isEs, esTitles]);

  const toggleDomainCram = domainId => {
    const existing = cramDomains[domainId];
    if (existing?.items?.length) {
      setCramDomains(prev => ({ ...prev, [domainId]: { ...existing, open: !existing.open } }));
      return;
    }
    setCramDomains(prev => ({ ...prev, [domainId]: { open: true, loading: true, error: '', items: [] } }));
    Promise.all([
      fetchData(`lessons/domain-${domainId}.json`),
      isEs ? fetchData(`es/lessons/domain-${domainId}.json`).catch(() => null) : Promise.resolve(null),
    ])
      .then(([rawLessons, esOv]) => {
        const items = (rawLessons || []).map(l => (isEs ? localizeLesson(l, esOv) : l));
        setCramDomains(prev => ({ ...prev, [domainId]: { open: true, loading: false, error: '', items } }));
      })
      .catch(err => {
        setCramDomains(prev => ({
          ...prev,
          [domainId]: { open: true, loading: false, error: err.message || copy.errorLoad, items: [] },
        }));
      });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-16">
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xs">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-900 dark:text-amber-300">
          <Zap className="h-3.5 w-3.5" />
          {isEs ? 'Modo repaso intensivo · 1 a 2 horas' : 'Fast Review Mode · 1 to 2 Hours'}
        </div>
        <h1 className="mt-3 text-2xl font-extrabold text-[var(--fg)]">
          {isEs ? 'Repaso completo de los 5 dominios antes del examen' : 'Complete 5-Domain Exam Cram Checklist'}
        </h1>
        <p className="mt-1.5 text-sm text-[var(--fg-muted)]">
          {isEs
            ? 'Pensado para quien ya conoce el temario y necesita refrescar reglas de decisión, nombres 2026 y trampas en 90 minutos.'
            : 'Built for engineers who already know the syllabus and want to refresh decision rules, 2026 service names, and exam traps in 90 minutes.'}
        </p>
      </div>

      <div className="space-y-4">
        {catalog.domains.map(d => {
          const lessons = catalog.lessons.filter(l => l.domain === d.id);
          const esMeta = DOMAIN_NAMES_ES[d.id];
          const badgeColor = DOMAIN_BADGE_COLORS[d.id] || '#1d4ed8';
          return (
            <div key={d.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-md px-2 py-0.5 font-mono text-xs font-medium text-white" style={{ backgroundColor: badgeColor }}>
                    D{d.id} · {d.weight}%
                  </span>
                  <h2 className="text-base font-bold text-[var(--fg)]">
                    {isEs && esMeta ? esMeta.name : d.name}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[var(--fg-muted)]">
                    {Math.round(d.weight * 0.9)} min
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleDomainCram(d.id)}
                    aria-expanded={Boolean(cramDomains[d.id]?.open)}
                    className="inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-xs font-semibold text-blue-700 hover:border-blue-600/50 dark:text-blue-400"
                  >
                    <Zap className="h-3.5 w-3.5" />
                    {cramDomains[d.id]?.open ? copy.learn.closeCramSheet : copy.learn.openCramSheet}
                  </button>
                </div>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {lessons.map(l => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => onNavigate(`#learn/${l.id}`)}
                    className="flex min-h-[38px] min-w-0 w-full items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-left text-xs transition hover:border-blue-600/50"
                  >
                    <span className="min-w-0 flex-1 truncate font-medium text-[var(--fg)]">
                      <span className="font-mono text-[var(--fg-muted)]">{l.objective}</span>{' '}
                      {(isEs && esTitles?.[l.id]?.title?.es) || l.title}
                    </span>
                    {completedSet.has(l.id) ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                    ) : (
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--fg-muted)]" />
                    )}
                  </button>
                ))}
              </div>
              {cramDomains[d.id]?.open && (
                <div className="mt-4 space-y-2.5 border-t border-[var(--border)] pt-4">
                  {cramDomains[d.id].loading && (
                    <div className="text-xs text-[var(--fg-muted)]">{copy.loading}</div>
                  )}
                  {cramDomains[d.id].error && (
                    <div className="text-xs text-rose-700 dark:text-rose-300">{cramDomains[d.id].error}</div>
                  )}
                  {!cramDomains[d.id].loading && !cramDomains[d.id].error && (
                    <div className="grid gap-2.5 md:grid-cols-2">
                      {cramDomains[d.id].items.map(item => (
                        <div key={item.id} className="space-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[var(--fg)]">
                              <span className="font-mono text-[var(--fg-muted)]">{item.objective}</span> · {item.title}
                            </span>
                            <button
                              type="button"
                              onClick={() => onNavigate(`#learn/${item.id}`)}
                              className="shrink-0 font-semibold text-blue-700 hover:underline dark:text-blue-400"
                            >
                              {isEs ? 'Abrir' : 'Open'} →
                            </button>
                          </div>
                          <p className="text-[var(--fg)]">
                            <strong className="text-blue-800 dark:text-blue-300">{copy.learn.keyFact}:</strong>{' '}
                            {item.block?.keyFact || item.briefing?.takeaway}
                          </p>
                          <p className="text-[var(--fg-muted)]">
                            <strong className="text-amber-900 dark:text-amber-300">{copy.learn.examTrap}:</strong>{' '}
                            {item.trap}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* 3. Bilingual English Technical Vocabulary Flashcards */
export function EnglishView({ lang, initialTermId = '' }) {
  const isEs = lang === 'es';
  const [glossary, setGlossary] = useState(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [flipped, setFlipped] = useState({});
  const [limit, setLimit] = useState(60);

  const load = () => {
    setFailed(false);
    fetchData('glossary.json').then(setGlossary).catch(() => setFailed(true));
  };
  useEffect(load, []);

  useEffect(() => {
    if (initialTermId && glossary) {
      const hit = glossary.find(g => g.id === initialTermId);
      if (hit) {
        setQuery(hit.term);
        setFlipped(f => ({ ...f, [hit.id]: true }));
      }
    }
  }, [initialTermId, glossary]);

  const terms = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!glossary) return [];
    if (!q) return glossary;
    return glossary.filter(g =>
      `${g.term} ${g.es} ${g.meaning} ${g.meaningEs} ${g.example}`.toLowerCase().includes(q),
    );
  }, [glossary, query]);

  const visibleTerms = terms.slice(0, limit);

  const speak = text => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      window.speechSynthesis.speak(u);
    }
  };

  if (failed) {
    return (
      <div role="alert" className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
        <p className="text-sm text-[var(--fg)]">
          {isEs ? 'No se pudo cargar el glosario. Revisa tu conexión e inténtalo de nuevo.' : 'The glossary could not be loaded. Check your connection and try again.'}
        </p>
        <button type="button" onClick={load} className="mt-3 min-h-[38px] rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800">
          {isEs ? 'Reintentar' : 'Try again'}
        </button>
      </div>
    );
  }
  if (!glossary) {
    return (
      <p role="status" className="p-8 text-center text-sm text-[var(--fg-muted)]">
        {isEs ? 'Cargando el glosario...' : 'Loading the glossary...'}
      </p>
    );
  }

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--fg)]">
            {isEs
              ? `Estudio de inglés técnico para el examen (${glossary.length} términos)`
              : `Technical English Exam Studio (${glossary.length} Terms)`}
          </h1>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            {isEs
              ? 'Haz clic en cualquier tarjeta para voltearla y escuchar su pronunciación en inglés.'
              : 'Click any card to flip between exam meaning, Spanish equivalent, and real question phrasing.'}
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
          <input
            type="text"
            aria-label={isEs ? 'Filtrar términos de vocabulario' : 'Filter vocabulary terms'}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={isEs ? 'Buscar término...' : 'Filter terms...'}
            className="min-h-[38px] w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] py-2 pr-3 pl-9 text-xs text-[var(--fg)]"
          />
        </div>
      </div>

      <div className="text-xs font-medium text-[var(--fg-muted)]">
        {isEs
          ? `Mostrando ${visibleTerms.length} de ${terms.length} términos`
          : `Showing ${visibleTerms.length} of ${terms.length} terms`}
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {visibleTerms.map(g => {
          const isBack = !!flipped[g.id];
          return (
            <div
              key={g.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setFlipped(f => ({ ...f, [g.id]: !f[g.id] }))}
                    className="min-h-[32px] text-left text-sm font-bold text-[var(--fg)] hover:text-blue-700 dark:hover:text-blue-400"
                  >
                    {g.term}
                  </button>
                  <button
                    type="button"
                    onClick={() => speak(g.term)}
                    aria-label={isEs ? `Pronunciar ${g.term}` : `Pronounce ${g.term}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-[var(--surface-2)] hover:text-blue-700"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-1 text-xs font-semibold text-blue-700 dark:text-blue-400">{g.es}</div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--fg-muted)]">
                  {isBack ? <span lang="en">{g.example}</span> : isEs ? g.meaningEs : g.meaning}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFlipped(f => ({ ...f, [g.id]: !f[g.id] }))}
                className="mt-3 min-h-[32px] self-start rounded-lg px-2 py-1 text-xs font-semibold text-[var(--fg-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]"
              >
                {isBack
                  ? (isEs ? 'Ver definición' : 'Show meaning')
                  : (isEs ? 'Ver ejemplo en examen' : 'Show exam example')}
              </button>
            </div>
          );
        })}
      </div>

      {visibleTerms.length < terms.length && (
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => setLimit(l => l + 60)}
            className="min-h-[38px] rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--fg)] hover:border-blue-600"
          >
            {isEs ? 'Mostrar 60 más' : 'Show 60 more'}
          </button>
          <button
            type="button"
            onClick={() => setLimit(terms.length)}
            className="min-h-[38px] rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          >
            {isEs ? `Mostrar los ${terms.length} términos` : `Show all ${terms.length} terms`}
          </button>
        </div>
      )}
    </div>
  );
}

/* 4. Progress & Validated JSON Backup / Restore */
export function ProgressView({ catalog, progress, lang, onRestoreProgress }) {
  const isEs = lang === 'es';
  const [restoreMsg, setRestoreMsg] = useState(null); // { ok, text }
  const attempts = progress.attempts || [];
  const correct = attempts.filter(a => a.correct).length;
  const accuracy = attempts.length ? Math.round((correct / attempts.length) * 100) : 0;
  const streakDays = progress.streak?.days ?? progress.streak?.current ?? 0;

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fieldnotes-progress.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJson = e => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    file.text().then(txt => {
      try {
        const parsed = JSON.parse(txt);
        const res = sanitizeProgress(parsed, catalog);
        if (!res.ok) {
          setRestoreMsg({
            ok: false,
            text: isEs ? `Archivo inválido: ${res.error}` : `Invalid backup file: ${res.error}`,
          });
          return;
        }
        onRestoreProgress(res.data);
        setRestoreMsg({
          ok: true,
          text: isEs
            ? `Respaldo restaurado (${res.data.completed.length} lecciones, ${res.data.attempts.length} intentos).`
            : `Backup restored (${res.data.completed.length} lessons, ${res.data.attempts.length} attempts).`,
        });
      } catch {
        setRestoreMsg({
          ok: false,
          text: isEs ? 'No se pudo leer el archivo JSON. Verifica que no esté dañado.' : 'Could not parse JSON file. Check that it is valid JSON.',
        });
      }
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--fg)]">
            {isEs ? 'Tu progreso y respaldo local' : 'Readiness & Local Progress Backup'}
          </h1>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            {isEs
              ? 'Todo se guarda en tu navegador (localStorage). Exporta un respaldo JSON cuando quieras.'
              : 'All progress stays private in your browser localStorage. Export or restore a JSON backup anytime.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportJson}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          >
            <Download className="h-3.5 w-3.5" />
            {isEs ? 'Exportar JSON' : 'Export JSON'}
          </button>
          <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--fg)]">
            <Upload className="h-3.5 w-3.5" />
            {isEs ? 'Restaurar' : 'Restore'}
            <input type="file" accept="application/json" onChange={importJson} className="sr-only" />
          </label>
        </div>
      </div>

      {restoreMsg && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-xl border p-3.5 text-xs font-semibold ${
            restoreMsg.ok
              ? 'border-emerald-700/40 bg-emerald-500/10 text-emerald-950 dark:text-emerald-100'
              : 'border-rose-700/40 bg-rose-500/10 text-rose-950 dark:text-rose-100'
          }`}
        >
          {restoreMsg.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          <span>{restoreMsg.text}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-xs text-[var(--fg-muted)]">{isEs ? 'Lecciones' : 'Lessons'}</div>
          <div className="mt-1 font-mono text-2xl font-medium text-[var(--fg)]">
            {(progress.completed || []).length}/{catalog.lessons.length}
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-xs text-[var(--fg-muted)]">{isEs ? 'Intentos' : 'Attempts'}</div>
          <div className="mt-1 font-mono text-2xl font-medium text-[var(--fg)]">{attempts.length}</div>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-xs text-[var(--fg-muted)]">{isEs ? 'Precisión' : 'Accuracy'}</div>
          <div className="mt-1 font-mono text-2xl font-medium text-emerald-700 dark:text-emerald-400">
            {accuracy}%
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-xs text-[var(--fg-muted)]">{isEs ? 'Racha' : 'Streak'}</div>
          <div className="mt-1 font-mono text-2xl font-medium text-amber-800 dark:text-amber-400">
            {streakDays} d
          </div>
        </div>
      </div>
    </div>
  );
}

/* 5. Resources & Legacy-to-2026 Service Name Bridge + Sources & Provenance */
const SERVICE_BRIDGE = [
  ['Stackdriver Monitoring / Logging', 'Cloud Monitoring & Cloud Logging'],
  ['Cloud DLP', 'Sensitive Data Protection (DLP API)'],
  ['Cloud Data Catalog / Dataplex Universal Catalog', 'Knowledge Catalog (API: dataplex)'],
  ['Analytics Hub', 'BigQuery sharing (formerly Analytics Hub)'],
  ['Cloud Functions (2nd gen)', 'Cloud Run functions'],
  ['Cloud Composer', 'Managed Service for Apache Airflow (Cloud Composer)'],
  ['Dataproc Serverless', 'Managed Service for Apache Spark (Dataproc Serverless)'],
  ['Cloud Pub/Sub Lite (turndown Jan 2027)', 'Managed Service for Apache Kafka / Cloud Pub/Sub'],
  ['Cloud ML Engine / AI Platform', 'Vertex AI'],
  ['Cloud Datalab / Dataprep', 'Colab Enterprise / BigQuery Data Preparation'],
  ['BigQuery Flat-Rate Slots', 'BigQuery Editions (Standard, Enterprise, Enterprise Plus)'],
];

export function ResourcesView({ catalog, lang }) {
  const isEs = lang === 'es';
  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-16">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--fg)]">
          {isEs ? 'Recursos oficiales y puente de nombres 2026' : 'Official Resources & 2026 Service Name Bridge'}
        </h1>
        <p className="mt-1 text-sm text-[var(--fg-muted)]">
          {isEs
            ? 'Referencias oficiales de Google Cloud y equivalencias entre nombres antiguos y los nombres del examen 2026.'
            : 'Official Google Cloud links plus a quick bridge from legacy names to current 2026 PDE exam names.'}
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs">
        <div className="border-b border-[var(--border)] bg-[var(--surface-2)]/70 px-4 py-3 text-xs font-bold text-[var(--fg)]">
          {isEs ? 'Puente de nombres de servicios: Examen antiguo -> Examen 2026' : 'Legacy -> 2026 Exam Service Name Bridge'}
        </div>
        <div className="divide-y divide-[var(--border)]">
          {SERVICE_BRIDGE.map(([oldName, newName]) => (
            <div key={oldName} className="grid gap-1 px-4 py-3 text-xs sm:grid-cols-2">
              <span className="text-[var(--fg-muted)] line-through">{oldName}</span>
              <span className="font-bold text-emerald-800 dark:text-emerald-300">{newName}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {(catalog.resources?.items || []).map(item => {
          const src = catalog.sources[item.source];
          if (!src) return null;
          return (
            <a
              key={item.id}
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-blue-600/50"
            >
              <div>
                <div className="text-sm font-bold text-[var(--fg)]">{item.title}</div>
                <p className="mt-1 text-xs text-[var(--fg-muted)]">{item.use}</p>
              </div>
              <ExternalLink className="h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
            </a>
          );
        })}
      </div>
    </div>
  );
}

export function SourcesView({ catalog, lang }) {
  const isEs = lang === 'es';
  const [showAll, setShowAll] = useState(false);
  const allSources = useMemo(() => Object.values(catalog.sources || {}), [catalog.sources]);
  const visibleSources = showAll ? allSources : allSources.slice(0, 40);

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-16">
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xs">
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
          <ShieldCheck className="h-4 w-4" />
          {isEs ? 'Preservación íntegra verificada' : 'Verified Data Preservation'}
        </div>
        <h1 className="mt-2 text-2xl font-extrabold text-[var(--fg)]">
          {isEs ? 'Fuentes oficiales, trazabilidad y créditos' : 'Official Sources, Provenance & Credits'}
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[var(--fg-muted)]">
          {isEs
            ? 'Los simulacros cronometrados usan el grupo de 113 preguntas originales. Las 349 preguntas aportadas por el propietario y sus 25 imágenes originales permanecen preservadas byte a byte en el banco de práctica.'
            : `Timed mocks use the pool of 113 original questions. All 349 owner-supplied questions and 25 original source images remain preserved byte-for-byte.`}
        </p>
        <div className="mt-4 flex flex-wrap gap-3 text-xs">
          <a
            href="./credits.html"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 font-semibold text-white hover:bg-blue-800"
          >
            {isEs ? 'Abrir créditos y licencias completas' : 'Open full third-party credits'}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a
            href="./data/study-notes.md"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--border)] px-3.5 py-2 font-semibold text-[var(--fg)]"
          >
            {isEs ? 'Descargar study-notes.md' : 'Download study-notes.md'}
          </a>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs font-medium text-[var(--fg-muted)]">
        <span>
          {isEs
            ? `Mostrando ${visibleSources.length} de ${allSources.length} referencias oficiales`
            : `Showing ${visibleSources.length} of ${allSources.length} official references`}
        </span>
        {!showAll && allSources.length > 40 && (
          <button
            type="button"
            onClick={() => setShowAll(true)}
            className="font-semibold text-blue-700 hover:underline dark:text-blue-400"
          >
            {isEs ? `Ver las ${allSources.length}` : `Show all ${allSources.length}`}
          </button>
        )}
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {visibleSources.map(s => (
          <a
            key={s.url}
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[40px] items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-xs hover:border-blue-600/50"
          >
            <span className="truncate font-semibold text-[var(--fg)]">{s.title}</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--fg-muted)]" />
          </a>
        ))}
      </div>
    </div>
  );
}
