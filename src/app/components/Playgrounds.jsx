import React, { useEffect, useMemo, useState } from 'react';
import {
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Clock,
  ArrowLeftRight,
  Zap,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { gcpIconFor } from '../store.js';
import { RichText } from './Terms.jsx';

/* 1. Visual 300-block BigQuery Partition & Cluster Storage Matrix (360px safe) */
export function BigQueryBlockPlayground({ lang }) {
  const [days, setDays] = useState(3);
  const [clusterMode, setClusterMode] = useState('one');
  const isEs = lang === 'es';

  const totalBlocks = 300;
  const activeClusters = clusterMode === 'all' ? 10 : clusterMode === 'three' ? 3 : 1;
  const scannedBlocks = days * activeClusters;
  const fullGb = 1200;
  const scannedGb = Math.round((scannedBlocks / totalBlocks) * fullGb);
  const savedPct = Math.round(((totalBlocks - scannedBlocks) / totalBlocks) * 100);
  const costFull = (fullGb / 1024) * 6.25;
  const costPruned = (scannedGb / 1024) * 6.25;

  const sql = `SELECT country, COUNT(*) AS orders, SUM(amount_usd) AS revenue
FROM \`analytics.orders_partitioned\`
WHERE order_date >= DATE_SUB(CURRENT_DATE(), INTERVAL ${days} DAY)${
    clusterMode === 'one'
      ? "\n  AND country = 'CL'"
      : clusterMode === 'three'
        ? "\n  AND country IN ('CL', 'US', 'MX')"
        : ''
  }
GROUP BY country;`;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Interactive 30x10 Storage Block Matrix */}
        <div className="min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs sm:p-5">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[var(--fg)]">
                {isEs ? 'Cuántos datos lee una consulta (30 días × 10 países)' : 'How much data a query reads (30 days × 10 countries)'}
              </h2>
              <p className="text-xs text-[var(--fg-muted)]">
                {isEs
                  ? 'Cada cuadro son 4 GB de datos. BigQuery solo lee y cobra los cuadros iluminados. Elige menos días o países y mira cómo baja el costo.'
                  : 'Each square is 4 GB of data. BigQuery reads and charges only the lit ones. Choose fewer days or countries and watch the cost go down.'}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="rounded-full bg-emerald-700/12 px-2.5 py-1 font-mono text-xs font-medium text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300">
                {savedPct}% {isEs ? 'menos' : 'less'}
              </span>
              <button
                type="button"
                onClick={() => { setDays(3); setClusterMode('one'); }}
                aria-label={isEs ? 'Reiniciar matriz BigQuery' : 'Reset BigQuery matrix'}
                className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {isEs ? 'Reiniciar' : 'Reset'}
              </button>
            </div>
          </div>

          <div className="w-full overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2 sm:p-3">
            <div
              className="grid min-w-[260px] gap-[2px] sm:gap-1"
              style={{ gridTemplateColumns: 'repeat(30, minmax(0, 1fr))' }}
              role="img"
              aria-label={`Storage matrix scanning ${scannedBlocks} of ${totalBlocks} blocks`}
            >
              {Array.from({ length: 10 }).map((_, row) =>
                Array.from({ length: 30 }).map((__, col) => {
                  const inDay = col >= 30 - days;
                  const inCluster = row < activeClusters;
                  const scanned = inDay && inCluster;
                  return (
                    <div
                      key={`${row}-${col}`}
                      className={`aspect-square rounded-[2px] sm:rounded-[3px] ${
                        scanned
                          ? 'bg-blue-700 dark:bg-blue-400'
                          : inDay
                            ? 'bg-violet-500/25 dark:bg-violet-400/25'
                            : 'bg-slate-300/60 dark:bg-slate-700/50'
                      }`}
                    />
                  );
                }),
              )}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-[var(--fg-muted)] sm:gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-blue-700 dark:bg-blue-400" />
              {isEs ? 'Leído (se paga)' : 'Read (you pay)'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-violet-500/35" />
              {isEs ? 'Omitido por país (clustering)' : 'Skipped by country (clustering)'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-slate-300 dark:bg-slate-700" />
              {isEs ? 'Omitido por fecha (partición)' : 'Skipped by date (partition)'}
            </span>
          </div>
        </div>

        {/* Live controls + cost readout */}
        <div className="min-w-0 flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs sm:p-5">
          <div className="space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                <label htmlFor="bq-days-range" className="text-[var(--fg)]">
                  {isEs ? '¿Cuántos días necesitas? (partición)' : 'How many days do you need? (partition)'}
                </label>
                <span className="font-mono font-medium text-blue-700 dark:text-blue-400">{days} / 30</span>
              </div>
              <input
                id="bq-days-range"
                type="range"
                min="1"
                max="30"
                value={days}
                onChange={e => setDays(Number(e.target.value))}
                className="h-7 w-full accent-blue-700"
              />
            </div>

            <div>
              <div className="mb-1.5 text-xs font-semibold text-[var(--fg)]">
                {isEs ? '¿Cuántos países necesitas? (clustering)' : 'How many countries do you need? (clustering)'}
              </div>
              <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={isEs ? 'Filtro de clustering' : 'Clustering filter'}>
                {[
                  { id: 'all', label: isEs ? 'Todos (10)' : 'All (10)' },
                  { id: 'three', label: isEs ? '3 países' : '3 countries' },
                  { id: 'one', label: isEs ? '1 país' : '1 country' },
                ].map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setClusterMode(opt.id)}
                    aria-pressed={clusterMode === opt.id}
                    className={`min-h-[36px] rounded-lg border px-2 py-2 text-xs font-semibold transition ${
                      clusterMode === opt.id
                        ? 'border-blue-700 bg-blue-700 text-white'
                        : 'border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:border-blue-600/50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
                <div className="text-[11px] font-medium text-[var(--fg-muted)]">
                  {isEs ? 'Datos leídos' : 'Data read'}
                </div>
                <div className="mt-1 font-mono text-xl font-medium text-[var(--fg)]">{scannedGb} GB</div>
                <div className="text-[11px] text-[var(--fg-muted)]">
                  {isEs ? `de ${fullGb} GB totales` : `of ${fullGb} GB full table`}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
                <div className="text-[11px] font-medium text-[var(--fg-muted)]">
                  {isEs ? 'Costo por datos leídos ($6.25/TiB)' : 'Cost of the data read ($6.25/TiB)'}
                </div>
                <div className="mt-1 font-mono text-xl font-medium text-emerald-700 dark:text-emerald-400">
                  ${costPruned.toFixed(2)}
                </div>
                <div className="text-[11px] text-[var(--fg-muted)] line-through">
                  ${costFull.toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          <pre className="overflow-x-auto rounded-xl border border-[var(--border)] bg-slate-950 p-3.5 font-mono text-[11px] leading-relaxed text-slate-100">
            <code>{sql}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}

/* 2. Live Streaming Event-Time, Watermark & Allowed Lateness Simulator */
const STREAM_BATCHES = [
  { id: 'ev-1', eventMin: 2, arriveMin: 3, label: 'Order #101 (t=02m)' },
  { id: 'ev-2', eventMin: 4, arriveMin: 5, label: 'Order #102 (t=04m)' },
  { id: 'ev-3', eventMin: 7, arriveMin: 8, label: 'Order #103 (t=07m)' },
  { id: 'ev-4', eventMin: 3, arriveMin: 9, label: 'Mobile retry #104 (t=03m, late 4m)', late: true },
  { id: 'ev-5', eventMin: 11, arriveMin: 12, label: 'Order #105 (t=11m)' },
  { id: 'ev-6', eventMin: 1, arriveMin: 16, label: 'Offline IoT #106 (t=01m, late 11m)', late: true },
];

export function StreamingWatermarkPlayground({ lang }) {
  const isEs = lang === 'es';
  const [allowedLateness, setAllowedLateness] = useState(5);
  const [step, setStep] = useState(4);

  const visibleEvents = STREAM_BATCHES.slice(0, step);
  const watermark = visibleEvents.length ? Math.max(...visibleEvents.map(e => e.arriveMin)) - 1 : 0;

  const classified = useMemo(() => {
    const windows = [
      { id: 'w0', label: '[00m, 05m)', start: 0, end: 5, items: [] },
      { id: 'w1', label: '[05m, 10m)', start: 5, end: 10, items: [] },
      { id: 'w2', label: '[10m, 15m)', start: 10, end: 15, items: [] },
    ];
    const dropped = [];

    for (const ev of visibleEvents) {
      const win = windows.find(w => ev.eventMin >= w.start && ev.eventMin < w.end);
      if (!win) continue;
      const lateness = Math.max(0, ev.arriveMin - win.end);
      if (lateness === 0) {
        win.items.push({ ...ev, status: 'on-time' });
      } else if (lateness <= allowedLateness) {
        win.items.push({ ...ev, status: 'late-updated', lateness });
      } else {
        dropped.push({ ...ev, status: 'side-output', lateness, windowLabel: win.label });
      }
    }
    return { windows, dropped };
  }, [visibleEvents, allowedLateness]);

  return (
    <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-[var(--fg)]">
            {isEs ? '¿Qué pasa con un evento que llega tarde? (Dataflow)' : 'What happens to an event that arrives late? (Dataflow)'}
          </h2>
          <p className="text-xs text-[var(--fg-muted)]">
            {isEs
              ? 'Una ventana es un tramo de tiempo, por ejemplo 5 minutos. Elige cuánto esperar a los eventos tardíos (allowed lateness). Mira si entran en su ventana o quedan aparte.'
              : 'A window is a stretch of time, for example 5 minutes. Choose how long to wait for late events (allowed lateness). See if they enter their window or are put apart.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1"
            role="group"
            aria-label={isEs ? 'Tiempo de espera a eventos tardíos (allowed lateness)' : 'Waiting time (allowed lateness)'}
          >
            {[0, 5, 12].map(mins => (
              <button
                key={mins}
                type="button"
                onClick={() => setAllowedLateness(mins)}
                aria-pressed={allowedLateness === mins}
                className={`min-h-[30px] rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  allowedLateness === mins
                    ? 'bg-violet-700 text-white'
                    : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                }`}
              >
                {mins === 0 ? '0 min' : `${mins} min`}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setStep(s => (s >= STREAM_BATCHES.length ? 1 : s + 1))}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
          >
            <Play className="h-3.5 w-3.5" />
            {step >= STREAM_BATCHES.length
              ? (isEs ? 'Reiniciar flujo' : 'Restart stream')
              : (isEs ? `Enviar evento (${step}/${STREAM_BATCHES.length})` : `Send event (${step}/${STREAM_BATCHES.length})`)}
          </button>
          <button
            type="button"
            onClick={() => setStep(STREAM_BATCHES.length)}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--fg)] hover:border-blue-600/50"
          >
            <Zap className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            {isEs ? 'Todos' : 'Send all'}
          </button>
          <button
            type="button"
            onClick={() => { setAllowedLateness(5); setStep(4); }}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {isEs ? 'Reiniciar' : 'Reset'}
          </button>
        </div>
      </div>

      {/* Watermark bar (flat solid bar, no unapproved gradient) */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--fg)]">
            <Clock className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
            {isEs ? 'El sistema va por el minuto (watermark)' : 'The system has reached minute (watermark)'}: <strong className="font-mono font-medium">t = {watermark}m</strong>
          </span>
          <span className="font-mono text-[11px] text-[var(--fg-muted)]">
            {isEs ? 'Espera (allowed lateness)' : 'Waiting time (allowed lateness)'} = {allowedLateness}m
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-blue-700 transition-all duration-300 dark:bg-blue-400"
            style={{ width: `${Math.min(100, (watermark / 16) * 100)}%` }}
          />
        </div>
      </div>

      {/* Fixed 5-min windows + Side Output */}
      <div className="grid gap-3 md:grid-cols-4">
        {classified.windows.map(win => {
          const closed = watermark >= win.end + allowedLateness;
          return (
            <div
              key={win.id}
              className={`rounded-xl border p-3.5 ${
                closed
                  ? 'border-[var(--border)] bg-[var(--bg)]/60'
                  : 'border-blue-600/35 bg-blue-500/[0.03]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-medium text-[var(--fg)]">{win.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    closed
                      ? 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
                      : 'bg-emerald-700/15 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300'
                  }`}
                >
                  {closed ? (isEs ? 'Cerrada' : 'Closed') : (isEs ? 'Abierta' : 'Open')}
                </span>
              </div>
              <div className="mt-2.5 space-y-1.5">
                {win.items.length === 0 ? (
                  <div className="text-[11px] text-[var(--fg-muted)]">{isEs ? 'Sin eventos aún' : 'No events yet'}</div>
                ) : (
                  win.items.map(ev => (
                    <div
                      key={ev.id}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium ${
                        ev.status === 'late-updated'
                          ? 'bg-amber-500/15 text-amber-900 dark:text-amber-200'
                          : 'bg-emerald-500/12 text-emerald-900 dark:text-emerald-200'
                      }`}
                    >
                      {ev.label}
                      {ev.status === 'late-updated' ? (isEs ? ' · Llegó tarde' : ' · Arrived late') : ''}
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}

        <div className="rounded-xl border border-rose-600/40 bg-rose-500/[0.04] p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-800 dark:text-rose-300">
              {isEs ? 'Quedaron fuera de su ventana' : 'Left out of their window'}
            </span>
            <span className="font-mono text-xs font-medium text-rose-700 dark:text-rose-300">
              {classified.dropped.length}
            </span>
          </div>
          <div className="mt-2.5 space-y-1.5">
            {classified.dropped.length === 0 ? (
              <div className="text-[11px] text-[var(--fg-muted)]">
                {isEs ? 'Todos los eventos tardíos llegaron dentro del tiempo de espera.' : 'All the late events arrived within the waiting time.'}
              </div>
            ) : (
              classified.dropped.map(ev => (
                <div key={ev.id} className="rounded-lg bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-medium text-rose-900 dark:text-rose-200">
                  {ev.label}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* 3. Interactive Least-Privilege & Pipeline Contract Mini-Simulators */
export function LessonMiniSimulator({ lessonId, lang }) {
  const isEs = lang === 'es';
  const [mode, setMode] = useState(lessonId === 'least-privilege' ? 'broad' : 'full');
  const [ran, setRan] = useState(false);

  useEffect(() => {
    setMode(lessonId === 'least-privilege' ? 'broad' : 'full');
    setRan(false);
  }, [lessonId]);

  if (lessonId === 'least-privilege') {
    const safe = mode === 'narrow';
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold tracking-wide text-blue-700 uppercase dark:text-blue-400">
              {isEs ? 'Prueba los permisos (IAM)' : 'Try the permissions (IAM)'}
            </div>
            <h3 className="mt-0.5 text-sm font-bold text-[var(--fg)]">
              {isEs ? '¿Qué pasa si roban la clave del programa que carga datos cada noche?' : 'What happens if someone steals the key of the program that loads data every night?'}
            </h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => { setMode('broad'); setRan(false); }}
              aria-pressed={mode === 'broad'}
              className={`min-h-[34px] rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                mode === 'broad'
                  ? 'border-rose-700 bg-rose-700 text-white'
                  : 'border-[var(--border)] bg-[var(--bg)] text-[var(--fg)]'
              }`}
            >
              {isEs ? 'Permiso para casi todo (roles/editor)' : 'Permission for almost everything (roles/editor)'}
            </button>
            <button
              type="button"
              onClick={() => { setMode('narrow'); setRan(false); }}
              aria-pressed={mode === 'narrow'}
              className={`min-h-[34px] rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                mode === 'narrow'
                  ? 'border-emerald-700 bg-emerald-700 text-white'
                  : 'border-[var(--border)] bg-[var(--bg)] text-[var(--fg)]'
              }`}
            >
              {isEs ? 'Solo lo necesario (Viewer + DataEditor)' : 'Only what it needs (Viewer + DataEditor)'}
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setRan(true)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          >
            <ShieldAlert className="h-4 w-4" />
            {isEs ? 'Intentar borrar la tabla de sueldos' : 'Try to delete the salary table'}
          </button>
          {ran && (
            <button
              type="button"
              onClick={() => setRan(false)}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-semibold text-[var(--fg-muted)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {isEs ? 'Reiniciar' : 'Reset'}
            </button>
          )}
        </div>

        {ran && (
          <div
            className={`mt-4 flex items-start gap-3 rounded-xl border p-4 text-xs leading-relaxed ${
              safe
                ? 'border-emerald-700/40 bg-emerald-500/10 text-emerald-950 dark:text-emerald-200'
                : 'border-rose-700/40 bg-rose-500/10 text-rose-950 dark:text-rose-200'
            }`}
          >
            {safe ? <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" /> : <XCircle className="mt-0.5 h-5 w-5 shrink-0" />}
            <div>
              <div className="font-bold">
                {safe
                  ? (isEs ? 'Error 403, permiso denegado · La tabla está a salvo' : 'Error 403, permission denied · The table is safe')
                  : (isEs ? '200 OK · La tabla de sueldos se borró, porque el permiso era demasiado amplio' : '200 OK · The salary table was deleted, because the permission was too broad')}
              </div>
              <p className="mt-1">
                {safe
                  ? (isEs
                      ? 'La cuenta del programa solo puede leer los archivos de ventas y escribir en su propio dataset. No puede tocar los sueldos.'
                      : 'The account of the program can only read the sales files and write in its own dataset. It cannot touch the salaries.')
                  : (isEs
                      ? 'El rol Editor vale para todo el proyecto, así que también permitió borrar datos ajenos. En el examen, prefiere un rol pequeño dado solo sobre el recurso que se usa.'
                      : 'The Editor role works on the whole project, so it also allowed deleting other data. In the exam, prefer a small role given only on the resource in use.')}
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (lessonId === 'pipeline-contract') {
    const ok = mode === 'full';
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold tracking-wide text-blue-700 uppercase dark:text-blue-400">
              {isEs ? 'Prueba un pipeline' : 'Try a pipeline'}
            </div>
            <h3 className="mt-0.5 text-sm font-bold text-[var(--fg)]">
              {isEs ? 'Quita una protección y mira qué se rompe' : 'Remove one protection and see what breaks'}
            </h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'full', label: isEs ? 'Con todas las protecciones' : 'With every protection' },
              { id: 'no-iam', label: isEs ? 'Sin permiso para escribir' : 'Without permission to write' },
              { id: 'no-quarantine', label: isEs ? 'Sin cuarentena' : 'Without quarantine' },
            ].map(o => (
              <button
                key={o.id}
                type="button"
                onClick={() => { setMode(o.id); setRan(true); }}
                aria-pressed={mode === o.id}
                className={`min-h-[34px] rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                  mode === o.id
                    ? 'border-blue-700 bg-blue-700 text-white'
                    : 'border-[var(--border)] bg-[var(--bg)] text-[var(--fg)]'
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
        {ran && (
          <div className={`mt-4 flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
            ok ? 'border-emerald-700/40 bg-emerald-500/10 text-emerald-950 dark:text-emerald-200' : 'border-rose-700/40 bg-rose-500/10 text-rose-950 dark:text-rose-200'
          }`}>
            {ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0" />}
            <span>
              {mode === 'full'
                ? (isEs ? 'Los registros buenos llegan a BigQuery. Los malos quedan aparte, en cuarentena, con su ID y el motivo.' : 'The good records reach BigQuery. The bad ones stay apart, in quarantine, with their ID and the reason.')
                : mode === 'no-iam'
                  ? (isEs ? 'Error 403 al final. El programa procesa los datos, pero no tiene permiso para escribir en la tabla.' : 'Error 403 at the end. The program processes the data but has no permission to write in the table.')
                  : (isEs ? 'Un solo registro malo puede repetirse sin fin y frenar todo, o perderse sin que nadie lo note.' : 'One bad record can repeat forever and stop everything, or get lost without anyone noticing.')}
            </span>
          </div>
        )}
      </div>
    );
  }

  return null;
}

/* 4. Interactive GCP Service Comparator with explicit content/services.json IDs */
export const SERVICE_COMPARATOR_PRESETS = [
  { label: 'Pub/Sub vs Kafka', a: 'service-11', b: 'service-23' },
  { label: 'Dataflow vs Spark', a: 'service-10', b: 'service-12' },
  { label: 'BigQuery vs Bigtable', a: 'service-1', b: 'service-2' },
  { label: 'Cloud SQL vs Spanner', a: 'service-3', b: 'service-4' },
  { label: 'Airflow vs Workflows', a: 'service-15', b: 'service-16' },
  { label: 'Datastream vs Transfer', a: 'service-17', b: 'service-18' },
];

export function ServiceComparator({ services, comparisons, lang, initialServiceId }) {
  const isEs = lang === 'es';
  const [leftId, setLeftId] = useState(initialServiceId && services.some(s => s.id === initialServiceId) ? initialServiceId : (services[0]?.id || ''));
  const [rightId, setRightId] = useState(services[1]?.id || '');

  useEffect(() => {
    if (initialServiceId && services.some(s => s.id === initialServiceId)) {
      setLeftId(initialServiceId);
    }
  }, [initialServiceId, services]);

  const left = services.find(s => s.id === leftId) || services[0];
  const right = services.find(s => s.id === rightId) || services[1];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-[var(--fg-muted)]">
          {isEs ? 'Comparaciones frecuentes:' : 'Common comparisons:'}
        </span>
        {SERVICE_COMPARATOR_PRESETS.map(p => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              if (services.some(s => s.id === p.a)) setLeftId(p.a);
              if (services.some(s => s.id === p.b)) setRightId(p.b);
            }}
            className="min-h-[32px] rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--fg)] hover:border-blue-600/50 hover:text-blue-700 dark:hover:text-blue-400"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {[
          { svc: left, val: leftId, set: setLeftId, side: 'A' },
          { svc: right, val: rightId, set: setRightId, side: 'B' },
        ].map(({ svc, val, set, side }) => (
          <div key={side} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10">
                <img
                  src={`./assets/icons/gcp/${gcpIconFor(svc?.name || '')}.svg`}
                  alt=""
                  width="28"
                  height="28"
                  className="h-7 w-7 object-contain"
                />
              </div>
              <select
                aria-label={isEs ? `Seleccionar servicio ${side}` : `Select service ${side}`}
                value={val}
                onChange={e => set(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-bold text-[var(--fg)]"
              >
                {services.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} · {s.category}
                  </option>
                ))}
              </select>
            </div>
            {svc && (
              <div className="space-y-3 text-sm">
                <div className="rounded-xl bg-emerald-500/10 p-3">
                  <div className="text-[11px] font-bold tracking-wide text-emerald-800 uppercase dark:text-emerald-300">
                    {isEs ? 'Cuándo elegirlo' : 'When to choose it'}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--fg)]"><RichText text={svc.fit} /></p>
                </div>
                <div className="rounded-xl bg-blue-500/10 p-3">
                  <div className="text-[11px] font-bold tracking-wide text-blue-800 uppercase dark:text-blue-300">
                    {isEs ? 'Pista en la pregunta' : 'Clue in the question'}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--fg)]"><RichText text={svc.signal} /></p>
                </div>
                <div className="rounded-xl bg-amber-500/10 p-3">
                  <div className="text-[11px] font-bold tracking-wide text-amber-900 uppercase dark:text-amber-300">
                    {isEs ? 'Ten cuidado' : 'Watch out'}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--fg)]"><RichText text={svc.caution} /></p>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {Array.isArray(comparisons) && comparisons.length > 0 && (
        <div className="space-y-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-[var(--fg)]">
            <ArrowLeftRight className="h-4 w-4 text-blue-700 dark:text-blue-400" />
            {isEs ? 'Cómo decidir entre servicios' : 'How to decide between services'}
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {comparisons.map(c => (
              <div key={c.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
                <h3 className="text-sm font-bold text-[var(--fg)]">{c.title}</h3>
                <p className="mt-1 text-xs text-[var(--fg-muted)]">{c.question || c.summary}</p>
                {c.quickRule && (
                  <p className="mt-2 rounded-lg bg-blue-500/10 px-2.5 py-1.5 text-[11px] font-medium text-blue-900 dark:text-blue-200">
                    <RichText text={c.quickRule} />
                  </p>
                )}
                {Array.isArray(c.options) && (
                  <div className="mt-3 space-y-2">
                    {c.options.map((opt, idx) => (
                      <div key={idx} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5 text-xs">
                        <div className="font-bold text-[var(--fg)]">{opt.name}</div>
                        {(opt.chooseWhen || opt.when || opt.choose) && (
                          <div className="mt-0.5 text-[var(--fg-muted)]"><RichText text={opt.chooseWhen || opt.when || opt.choose} /></div>
                        )}
                        {opt.beCarefulWhen && (
                          <div className="mt-1 text-[11px] text-amber-900 dark:text-amber-300">
                            {isEs ? 'Cuidado:' : 'Watch out:'} <RichText text={opt.beCarefulWhen} />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
