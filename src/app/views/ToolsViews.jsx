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
} from 'lucide-react';
import { fetchData, equalAnswers, localizeQuestion } from '../store.js';
import { DOMAIN_NAMES_ES } from '../i18n.js';

/* 1. 10-Question Cross-Domain Diagnostic */
export function DiagnosticView({ catalog, lang, onNavigate }) {
  const isEs = lang === 'es';
  const [qs, setQs] = useState([]);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [done, setDone] = useState(false);

  useEffect(() => {
    Promise.all([
      Promise.all([1, 2, 3, 4, 5].map(d => fetchData(`questions/domain-${d}.json`))),
      isEs
        ? Promise.all([1, 2, 3, 4, 5].map(d => fetchData(`es/questions/domain-${d}.json`).catch(() => null)))
        : Promise.resolve([null, null, null, null, null]),
    ])
      .then(([groups, esGroups]) => {
        const picked = groups.flatMap((arr, i) =>
          arr.slice(0, 2).map(q => (isEs ? localizeQuestion(q, esGroups[i]) : q)),
        );
        setQs(picked);
      })
      .catch(() => {});
  }, [isEs]);

  if (!qs.length) {
    return <div className="p-8 text-center text-xs text-[var(--fg-muted)]">Loading diagnostic...</div>;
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
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm">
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
                className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 text-left hover:border-blue-500"
              >
                <div className="font-mono text-xs font-bold text-[var(--fg-muted)]">D{d.id} · {d.weight}%</div>
                <div className="mt-1 font-mono text-2xl font-extrabold text-[var(--fg)]">
                  {d.ok}/{d.total}
                </div>
                <div className="mt-1 text-[11px] text-blue-600 dark:text-blue-400">
                  {isEs ? 'Repasar →' : 'Review →'}
                </div>
              </button>
            ))}
          </div>
          {weak.length > 0 && (
            <div className="mt-5 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs">
              <strong>{isEs ? 'Prioridad recomendada:' : 'Recommended priority:'}</strong>{' '}
              {weak.map(w => `D${w.id} (${w.name})`).join(', ')}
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
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm">
        <div className="flex items-center justify-between text-xs font-bold text-[var(--fg-muted)]">
          <span>{isEs ? 'Diagnóstico de 10 preguntas' : '10-Question Diagnostic'}</span>
          <span className="font-mono">{idx + 1} / {qs.length} · D{q.domain}</span>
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
                  on ? 'border-blue-600 bg-blue-600/10' : 'border-[var(--border)] bg-[var(--bg)] hover:border-blue-500/40'
                }`}
              >
                <span className="font-mono font-bold">{c.letter}</span>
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
            className="rounded-xl border border-[var(--border)] px-3.5 py-2 text-xs font-semibold disabled:opacity-40"
          >
            ←
          </button>
          {idx + 1 < qs.length ? (
            <button
              type="button"
              disabled={!sel.length}
              onClick={() => setIdx(i => i + 1)}
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
            >
              {isEs ? 'Siguiente →' : 'Next →'}
            </button>
          ) : (
            <button
              type="button"
              disabled={!sel.length}
              onClick={() => setDone(true)}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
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
  const completedSet = new Set(progress.completed || []);
  const [esTitles, setEsTitles] = useState(null);

  useEffect(() => {
    if (isEs && !esTitles) {
      fetchData('es/titles.json').then(setEsTitles).catch(() => {});
    }
  }, [isEs, esTitles]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-16">
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-800 dark:text-amber-300">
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
          return (
            <div key={d.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-md px-2 py-0.5 font-mono text-xs font-bold text-white" style={{ backgroundColor: d.color }}>
                    D{d.id} · {d.weight}%
                  </span>
                  <h2 className="text-base font-bold text-[var(--fg)]">
                    {isEs && esMeta ? esMeta.name : d.name}
                  </h2>
                </div>
                <span className="text-xs font-semibold text-[var(--fg-muted)]">
                  ~{Math.round(d.weight * 0.9)} min
                </span>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {lessons.map(l => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => onNavigate(`#learn/${l.id}`)}
                    className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-left text-xs transition hover:border-blue-500/50"
                  >
                    <span className="truncate font-medium text-[var(--fg)]">
                      <span className="font-mono text-[var(--fg-muted)]">{l.objective}</span>{' '}
                      {(isEs && esTitles?.[l.id]?.title?.es) || l.title}
                    </span>
                    {completedSet.has(l.id) ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    ) : (
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--fg-muted)]" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* 3. Bilingual English Technical Vocabulary Flashcards (173 terms) */
export function EnglishView({ catalog, lang }) {
  const isEs = lang === 'es';
  const [query, setQuery] = useState('');
  const [flipped, setFlipped] = useState({});

  const terms = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return catalog.glossary;
    return catalog.glossary.filter(g =>
      `${g.term} ${g.es} ${g.meaning} ${g.example}`.toLowerCase().includes(q),
    );
  }, [catalog.glossary, query]);

  const speak = text => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      window.speechSynthesis.speak(u);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--fg)]">
            {isEs ? 'Estudio de inglés técnico para el examen (173 términos)' : 'Technical English Exam Studio (173 Terms)'}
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
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={isEs ? 'Buscar término...' : 'Filter terms...'}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] py-2 pr-3 pl-9 text-xs text-[var(--fg)]"
          />
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {terms.slice(0, 60).map(g => {
          const isBack = !!flipped[g.id];
          return (
            <div
              key={g.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setFlipped(f => ({ ...f, [g.id]: !f[g.id] }))}
                    className="text-left text-sm font-bold text-[var(--fg)] hover:text-blue-600 dark:hover:text-blue-400"
                  >
                    {g.term}
                  </button>
                  <button
                    type="button"
                    onClick={() => speak(g.term)}
                    aria-label={`Pronounce ${g.term}`}
                    className="rounded-lg p-1 text-[var(--fg-muted)] hover:bg-[var(--surface-2)] hover:text-blue-600"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-1 text-xs font-semibold text-blue-600 dark:text-blue-400">{g.es}</div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--fg-muted)]">
                  {isBack ? g.example : g.meaning}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFlipped(f => ({ ...f, [g.id]: !f[g.id] }))}
                className="mt-3 self-start text-[11px] font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)]"
              >
                {isBack
                  ? (isEs ? 'Ver definición' : 'Show meaning')
                  : (isEs ? 'Ver ejemplo en examen' : 'Show exam example')}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* 4. Progress & JSON Backup / Restore */
export function ProgressView({ catalog, progress, lang, onRestoreProgress }) {
  const isEs = lang === 'es';
  const attempts = progress.attempts || [];
  const correct = attempts.filter(a => a.correct).length;
  const accuracy = attempts.length ? Math.round((correct / attempts.length) * 100) : 0;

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
    if (!file) return;
    file.text().then(txt => {
      try {
        const parsed = JSON.parse(txt);
        if (parsed && typeof parsed === 'object') onRestoreProgress(parsed);
      } catch {}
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
        <div className="flex gap-2">
          <button
            type="button"
            onClick={exportJson}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--fg)]">
            <Upload className="h-3.5 w-3.5" />
            Restore
            <input type="file" accept="application/json" onChange={importJson} className="hidden" />
          </label>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-xs text-[var(--fg-muted)]">{isEs ? 'Lecciones' : 'Lessons'}</div>
          <div className="mt-1 font-mono text-2xl font-extrabold text-[var(--fg)]">
            {(progress.completed || []).length}/{catalog.lessons.length}
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-xs text-[var(--fg-muted)]">{isEs ? 'Intentos' : 'Attempts'}</div>
          <div className="mt-1 font-mono text-2xl font-extrabold text-[var(--fg)]">{attempts.length}</div>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-xs text-[var(--fg-muted)]">{isEs ? 'Precisión' : 'Accuracy'}</div>
          <div className="mt-1 font-mono text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {accuracy}%
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-xs text-[var(--fg-muted)]">{isEs ? 'Racha' : 'Streak'}</div>
          <div className="mt-1 font-mono text-2xl font-extrabold text-amber-600 dark:text-amber-400">
            {progress.streak?.current || 0} d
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

      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
        <div className="border-b border-[var(--border)] bg-[var(--surface-2)]/70 px-4 py-3 text-xs font-bold text-[var(--fg)]">
          {isEs ? 'Puente de nombres de servicios: Examen antiguo -> Examen 2026' : 'Legacy -> 2026 Exam Service Name Bridge'}
        </div>
        <div className="divide-y divide-[var(--border)]">
          {SERVICE_BRIDGE.map(([oldName, newName]) => (
            <div key={oldName} className="grid gap-1 px-4 py-3 text-xs sm:grid-cols-2">
              <span className="text-[var(--fg-muted)] line-through">{oldName}</span>
              <span className="font-bold text-emerald-700 dark:text-emerald-300">{newName}</span>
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
              className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-blue-500/50"
            >
              <div>
                <div className="text-sm font-bold text-[var(--fg)]">{item.title}</div>
                <p className="mt-1 text-xs text-[var(--fg-muted)]">{item.use}</p>
              </div>
              <ExternalLink className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
            </a>
          );
        })}
      </div>
    </div>
  );
}

export function SourcesView({ catalog, lang }) {
  const isEs = lang === 'es';
  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-16">
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <ShieldCheck className="h-4 w-4" />
          {isEs ? 'Preservación íntegra verificada' : 'Verified Data Preservation'}
        </div>
        <h1 className="mt-2 text-2xl font-extrabold text-[var(--fg)]">
          {isEs ? 'Fuentes oficiales, trazabilidad y créditos' : 'Official Sources, Provenance & Credits'}
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[var(--fg-muted)]">
          {catalog.importAudit?.scoredMockPool} All 349 owner-supplied questions and 25 original source images remain preserved byte-for-byte.
        </p>
        <div className="mt-4 flex flex-wrap gap-3 text-xs">
          <a
            href="./credits.html"
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 font-semibold text-white hover:bg-blue-700"
          >
            Open full third-party credits
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a
            href="./data/study-notes.md"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-3.5 py-2 font-semibold text-[var(--fg)]"
          >
            Download study-notes.md
          </a>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {Object.values(catalog.sources || {}).slice(0, 40).map(s => (
          <a
            key={s.url}
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-xs hover:border-blue-500/50"
          >
            <span className="truncate font-semibold text-[var(--fg)]">{s.title}</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--fg-muted)]" />
          </a>
        ))}
      </div>
    </div>
  );
}
