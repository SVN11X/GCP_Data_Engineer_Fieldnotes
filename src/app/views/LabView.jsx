import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { m } from 'motion/react';
import { CheckCircle2, AlertTriangle, Check, Terminal } from 'lucide-react';
import {
  fetchData,
  localizeArchitecture,
  localizeWorkshop,
  localizeComparison,
  localizeService,
} from '../store.js';
import {
  BigQueryBlockPlayground,
  StreamingWatermarkPlayground,
  ServiceComparator,
} from '../components/Playgrounds.jsx';

const FlowCanvas = lazy(() => import('../components/FlowCanvas.jsx'));

export default function LabView({ catalog, lang, copy, initialTab = 'architectures', onNavigate }) {
  const isEs = lang === 'es';
  const [tab, setTab] = useState(initialTab);
  const [architectures, setArchitectures] = useState([]);
  const [workshops, setWorkshops] = useState([]);
  const [comparisons, setComparisons] = useState([]);
  const [localizedServices, setLocalizedServices] = useState(catalog.services);
  const [selectedArchId, setSelectedArchId] = useState('streaming');
  const [archMode, setArchMode] = useState('success'); // success | failure
  const [archAdapter, setArchAdapter] = useState(null);
  const [selectedWorkshopId, setSelectedWorkshopId] = useState('');
  const [predictionInput, setPredictionInput] = useState('');
  const [predictionChecked, setPredictionChecked] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    let alive = true;
    Promise.all([
      fetchData('architectures.json').catch(() => []),
      fetchData('workshops.json').catch(() => []),
      fetchData('comparisons.json').catch(() => []),
      isEs ? fetchData('es/architectures.json').catch(() => null) : Promise.resolve(null),
      isEs ? fetchData('es/workshops.json').catch(() => null) : Promise.resolve(null),
      isEs ? fetchData('es/comparisons.json').catch(() => null) : Promise.resolve(null),
      isEs ? fetchData('es/services.json').catch(() => null) : Promise.resolve(null),
      import('../components/FlowCanvas.jsx'),
    ]).then(([archs, ws, cmps, esArchs, esWs, esCmps, esSvcs, flowMod]) => {
      if (!alive) return;
      const locArchs = (archs || []).map(a => (isEs ? localizeArchitecture(a, esArchs) : a));
      const locWs = (ws || []).map(w => (isEs ? localizeWorkshop(w, esWs) : w));
      const locCmps = (cmps || []).map(c => (isEs ? localizeComparison(c, esCmps) : c));
      setArchitectures(locArchs);
      setWorkshops(locWs);
      setComparisons(locCmps);
      setLocalizedServices(catalog.services.map(s => (isEs ? localizeService(s, esSvcs) : s)));
      setArchAdapter(() => flowMod.architectureToFlow);
      if (locArchs.length && !selectedArchId) setSelectedArchId(locArchs[0].id);
      if (locWs.length && !selectedWorkshopId) setSelectedWorkshopId(locWs[0].id);
    });
    return () => { alive = false; };
  }, [isEs, catalog.services]);

  const currentArch = architectures.find(a => a.id === selectedArchId) || architectures[0];
  const archFlow = useMemo(() => {
    if (!currentArch || !archAdapter) return null;
    return archAdapter(currentArch, archMode);
  }, [currentArch, archMode, archAdapter]);

  const currentWorkshop = workshops.find(w => w.id === selectedWorkshopId) || workshops[0];

  const tabs = [
    { id: 'architectures', label: copy.lab.tabs.architectures },
    { id: 'bigquery', label: copy.lab.tabs.bigquery },
    { id: 'streaming', label: copy.lab.tabs.streaming },
    { id: 'compare', label: copy.lab.tabs.compare },
    { id: 'workshops', label: copy.lab.tabs.workshops },
  ];

  return (
    <div className="space-y-6 pb-16">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--fg)] sm:text-3xl">
          {copy.lab.title}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[var(--fg-muted)]">{copy.lab.subtitle}</p>
      </div>

      {/* Motion Tab Bar */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5">
        {tabs.map(t => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                active ? 'text-white' : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
              }`}
            >
              {active && (
                <m.span
                  layoutId="lab-tab-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-blue-600"
                />
              )}
              <span className="relative z-10">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Interactive React Flow Architectures with Live Failure Injection */}
      {tab === 'architectures' && currentArch && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {architectures.map(a => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => { setSelectedArchId(a.id); setArchMode('success'); }}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    a.id === currentArch.id
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:border-blue-500/50'
                  }`}
                >
                  {a.title}
                </button>
              ))}
            </div>

            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setArchMode('success')}
                aria-pressed={archMode === 'success'}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  archMode === 'success'
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg)]'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {copy.lab.acceptedPath}
              </button>
              <button
                type="button"
                onClick={() => setArchMode('failure')}
                aria-pressed={archMode === 'failure'}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  archMode === 'failure'
                    ? 'border-rose-600 bg-rose-600 text-white'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg)]'
                }`}
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                {copy.lab.rejectedPath}
              </button>
            </div>
          </div>

          {archFlow && (
            <Suspense fallback={<div className="h-[390px] rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />}>
              <FlowCanvas
                nodes={archFlow.nodes}
                edges={archFlow.edges}
                height={390}
                copy={copy}
                footerText={archMode === 'failure' ? currentArch.failure : currentArch.success}
              />
            </Suspense>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs leading-relaxed">
              <div className="font-bold text-[var(--fg)]">{currentArch.title}</div>
              <p className="mt-1 text-[var(--fg-muted)]">{currentArch.goal}</p>
              <p className="mt-2 text-[var(--fg-muted)]">{currentArch.scope}</p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs">
              <div className="font-bold text-[var(--fg)]">
                {isEs ? 'Lecciones conectadas a esta arquitectura' : 'Lessons linked to this blueprint'}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {(currentArch.lessons || []).map(lid => {
                  const l = catalog.lessons.find(x => x.id === lid);
                  if (!l) return null;
                  return (
                    <button
                      key={lid}
                      type="button"
                      onClick={() => onNavigate(`#learn/${lid}`)}
                      className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 font-semibold text-blue-600 hover:border-blue-500 dark:text-blue-400"
                    >
                      {l.objective} · {l.title}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BigQuery 300-block Storage Grid */}
      {tab === 'bigquery' && <BigQueryBlockPlayground lang={lang} />}

      {/* TAB 3: Live Streaming Event-Time & Watermarks */}
      {tab === 'streaming' && <StreamingWatermarkPlayground lang={lang} />}

      {/* TAB 4: Interactive Service Comparator */}
      {tab === 'compare' && (
        <ServiceComparator services={localizedServices} comparisons={comparisons} lang={lang} />
      )}

      {/* TAB 5: Synthetic Guided Workshops */}
      {tab === 'workshops' && currentWorkshop && (
        <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
          <div className="space-y-1.5">
            {workshops.map(w => (
              <button
                key={w.id}
                type="button"
                onClick={() => {
                  setSelectedWorkshopId(w.id);
                  setPredictionInput('');
                  setPredictionChecked(false);
                }}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                  w.id === currentWorkshop.id
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:border-blue-500/50'
                }`}
              >
                <div>{w.title}</div>
                <div className={`mt-0.5 text-[11px] font-normal ${w.id === currentWorkshop.id ? 'text-blue-100' : 'text-[var(--fg-muted)]'}`}>
                  D{w.domain} · {w.minutes} min
                </div>
              </button>
            ))}
          </div>

          <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
            <div>
              <span className="rounded-md bg-blue-500/12 px-2 py-0.5 font-mono text-[11px] font-bold text-blue-700 dark:text-blue-300">
                Domain {currentWorkshop.domain} · {currentWorkshop.minutes} min
              </span>
              <h2 className="mt-2 text-lg font-bold text-[var(--fg)]">{currentWorkshop.title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">{currentWorkshop.goal}</p>
            </div>

            <ol className="space-y-2 text-xs leading-relaxed text-[var(--fg)]">
              {(currentWorkshop.steps || []).map((st, idx) => (
                <li key={idx} className="flex gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-blue-600 font-mono text-[10px] font-bold text-white">
                    {idx + 1}
                  </span>
                  <span>{st.text}</span>
                </li>
              ))}
            </ol>

            {currentWorkshop.fixture && (
              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-muted)]">
                  <Terminal className="h-3.5 w-3.5" />
                  Synthetic local fixture
                </div>
                <pre className="max-h-56 overflow-auto rounded-xl bg-slate-950 p-3.5 font-mono text-[11px] text-slate-100">
                  <code>{JSON.stringify(currentWorkshop.fixture, null, 2)}</code>
                </pre>
              </div>
            )}

            {currentWorkshop.prediction && (
              <div className="rounded-xl border border-blue-500/30 bg-blue-500/[0.06] p-4">
                <div className="text-xs font-bold text-[var(--fg)]">{currentWorkshop.prediction.prompt}</div>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={predictionInput}
                    onChange={e => setPredictionInput(e.target.value)}
                    placeholder={isEs ? 'Tu predicción...' : 'Your prediction...'}
                    className="w-40 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--fg)]"
                  />
                  <span className="text-xs text-[var(--fg-muted)]">{currentWorkshop.prediction.unit}</span>
                  <button
                    type="button"
                    onClick={() => setPredictionChecked(true)}
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {isEs ? 'Verificar' : 'Verify'}
                  </button>
                </div>
                {predictionChecked && (
                  <div className="mt-3 rounded-lg bg-[var(--surface)] p-3 text-xs leading-relaxed text-[var(--fg)]">
                    <strong>
                      {isEs ? 'Respuesta esperada:' : 'Expected answer:'} {currentWorkshop.prediction.answer}{' '}
                      {currentWorkshop.prediction.unit}
                    </strong>
                    <p className="mt-1 text-[var(--fg-muted)]">{currentWorkshop.explanation}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
