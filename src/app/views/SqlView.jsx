import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Lightbulb, TriangleAlert, X } from 'lucide-react';
import { fetchData } from '../store.js';
import { RichText } from '../components/Terms.jsx';

const COPY = {
  en: {
    title: 'Read SQL from zero',
    lead: 'SQL is the language used to ask questions of tables. Learn to read it in 8 short steps with one small shop. No experience required.',
    names: 'SQL words and column names stay in English, as you will see them in BigQuery and in the exam.',
    steps: 'SQL steps',
    review: 'Review',
    practice: 'Practice in BigQuery',
    answered: 'answered',
    tables: 'The tables',
    question: 'The question',
    query: 'The query, line by line',
    predict: 'Predict the result',
    pickFirst: 'Choose an answer to see the result and the common mistake.',
    right: 'Correct.',
    wrong: 'Not yet.',
    again: 'Try again',
    result: 'Result',
    after: 'The table after one run',
    noRows: 'No rows',
    mistake: 'Common mistake',
    also: 'Also useful',
    sources: 'Official sources',
    prev: 'Back',
    next: 'Next',
    toLesson: 'Go to the lesson about joins and totals',
    reviewLead: '8 questions, one for each step. The queries are new.',
    seeStep: 'Read the step again',
    score: (n, total) => `${n} of ${total} correct`,
    loading: 'Loading the SQL steps...',
    error: 'The SQL steps could not be loaded. Check your connection and try again.',
    retry: 'Try again',
  },
  es: {
    title: 'Aprende a leer SQL desde cero',
    lead: 'SQL es el lenguaje para hacer preguntas a las tablas. Aprende a leerlo en 8 pasos cortos con una tienda pequeña. No hace falta experiencia.',
    names: 'Las palabras de SQL y los nombres de columnas quedan en inglés, como los verás en BigQuery y en el examen.',
    steps: 'Pasos de SQL',
    review: 'Repaso',
    practice: 'Practica en BigQuery',
    answered: 'respondido',
    tables: 'Las tablas',
    question: 'La pregunta',
    query: 'La consulta, línea por línea',
    predict: 'Predice el resultado',
    pickFirst: 'Elige una respuesta para ver el resultado y el error común.',
    right: 'Correcto.',
    wrong: 'Todavía no.',
    again: 'Intentar otra vez',
    result: 'Resultado',
    after: 'La tabla después de una ejecución',
    noRows: 'Ninguna fila',
    mistake: 'Error común',
    also: 'También te sirve',
    sources: 'Fuentes oficiales',
    prev: 'Atrás',
    next: 'Siguiente',
    toLesson: 'Ir a la lección sobre uniones y totales',
    reviewLead: '8 preguntas, una por cada paso. Las consultas son nuevas.',
    seeStep: 'Volver a leer el paso',
    score: (n, total) => `${n} de ${total} correctas`,
    loading: 'Cargando los pasos de SQL...',
    error: 'No se pudieron cargar los pasos de SQL. Revisa tu conexión e inténtalo de nuevo.',
    retry: 'Reintentar',
  },
};

const PANEL = 'rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5';
const PRIMARY = 'inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800';
const SECONDARY = 'inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--fg)] hover:border-blue-600';

function DataTable({ name, about, columns, rows, copy }) {
  return (
    <div role="region" aria-label={name} tabIndex={0} className="max-w-full overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--bg)]">
      <table className="w-full text-left text-xs text-[var(--fg)]">
        <caption className="px-3 py-2 text-left">
          <span className="font-mono font-bold">{name}</span>
          {about && <span className="block text-[var(--fg-muted)]">{about}</span>}
        </caption>
        <thead>
          <tr className="border-y border-[var(--border)]">
            {columns.map(c => <th key={c} scope="col" className="px-3 py-2 font-mono font-semibold">{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr><td colSpan={columns.length} className="px-3 py-2 text-[var(--fg-muted)]">{copy.noRows}</td></tr>
          )}
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-[var(--border)] last:border-0">
              {row.map((cell, j) => (
                <td key={j} className="whitespace-nowrap px-3 py-1.5 font-mono tabular-nums">
                  {cell === null ? <em className="text-[var(--fg-muted)]">NULL</em> : cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Code({ sql }) {
  return (
    <pre tabIndex={0} className="max-w-full overflow-x-auto rounded-xl bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-slate-100">
      <code>{sql}</code>
    </pre>
  );
}

function Tables({ names, tables, l, copy }) {
  if (!names.length) return null;
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {names.map(n => (
        <DataTable key={n} name={`shop.${n}`} about={tables[n].about[l]} columns={tables[n].columns} rows={tables[n].rows} copy={copy} />
      ))}
    </div>
  );
}

function Choices({ item, picked, onPick, l, copy, labelId, children }) {
  const done = picked !== undefined;
  const right = picked === item.answer;
  return (
    <div className="space-y-3">
      <div role="group" aria-labelledby={labelId} className="grid gap-2">
        {item.options.map((o, i) => {
          const state = !done ? '' : i === item.answer ? 'right' : i === picked ? 'wrong' : '';
          return (
            <button
              key={i}
              type="button"
              disabled={done}
              aria-pressed={picked === i}
              onClick={() => onPick(i)}
              className={`flex min-h-[42px] items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm text-[var(--fg)] ${
                state === 'right'
                  ? 'border-emerald-700 bg-emerald-700/10'
                  : state === 'wrong'
                    ? 'border-red-700 bg-red-700/10'
                    : 'border-[var(--border-strong)] bg-[var(--bg)] enabled:hover:border-blue-600'
              }`}
            >
              <span>{o[l]}</span>
              {state === 'right' && <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />}
              {state === 'wrong' && <X aria-hidden="true" className="h-4 w-4 shrink-0 text-red-700 dark:text-red-400" />}
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        {done && (
          <p className="text-sm leading-relaxed text-[var(--fg)]">
            <strong>{right ? copy.right : copy.wrong}</strong> <RichText text={item.why[l]} />
          </p>
        )}
      </div>
      {done && children}
      {done && !right && (
        <button type="button" onClick={() => onPick(undefined)} className={SECONDARY}>{copy.again}</button>
      )}
    </div>
  );
}

function Sources({ ids, sources, copy }) {
  return (
    <p className="text-xs text-[var(--fg-muted)]">
      {copy.sources}:{' '}
      {ids.map((id, i) => (
        <React.Fragment key={id}>
          {i > 0 && ', '}
          <a href={sources[id].url} target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-700 underline dark:text-blue-400">
            {sources[id].title}
          </a>
        </React.Fragment>
      ))}
    </p>
  );
}

function Step({ step, tables, sources, picked, onPick, l, copy }) {
  return (
    <div className="space-y-6">
      <p className="max-w-[65ch] text-sm leading-relaxed text-[var(--fg)] sm:text-base"><RichText text={step.intro[l]} /></p>

      <section className="space-y-3">
        <h3 className="text-base font-bold text-[var(--fg)]">{copy.tables}</h3>
        <Tables names={step.tables} tables={tables} l={l} copy={copy} />
      </section>

      <section className={PANEL}>
        <h3 className="text-base font-bold text-[var(--fg)]">{copy.question}</h3>
        <p className="mt-1 text-sm text-[var(--fg)]">{step.question[l]}</p>
        <h3 className="mt-5 text-base font-bold text-[var(--fg)]">{copy.query}</h3>
        <div className="mt-2"><Code sql={step.lines.map(x => x.code).join('\n')} /></div>
        <ol className="mt-3 space-y-2">
          {step.lines.map((line, i) => (
            <li key={i} className="grid gap-x-4 gap-y-0.5 text-sm md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <code className="break-words font-mono text-xs font-semibold leading-6 text-[var(--fg)]">{line.code.trim()}</code>
              <span className="leading-6 text-[var(--fg-muted)]">{line[l]}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className={PANEL}>
        <h3 className="text-base font-bold text-[var(--fg)]">{copy.predict}</h3>
        <p id="sql-predict" className="mb-3 mt-1 text-sm text-[var(--fg)]">{step.predict.question[l]}</p>
        <Choices item={step.predict} picked={picked} onPick={onPick} l={l} copy={copy} labelId="sql-predict">
          <DataTable name={step.then ? copy.after : copy.result} columns={step.result.columns} rows={step.result.rows} copy={copy} />
        </Choices>
        {picked === undefined && <p className="mt-3 text-xs text-[var(--fg-muted)]">{copy.pickFirst}</p>}
      </section>

      {picked !== undefined && step.variants.map((v, i) => (
        <section key={i} className={`${PANEL} space-y-3`}>
          <h3 className="flex items-start gap-2 text-base font-bold text-[var(--fg)]">
            {v.kind === 'mistake'
              ? <TriangleAlert aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-red-700 dark:text-red-400" />
              : <Lightbulb aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />}
            <span>{copy[v.kind]}: {v.title[l]}</span>
          </h3>
          {v.sql && <Code sql={v.sql} />}
          {v.result && !v.then && <DataTable name={copy.result} columns={v.result.columns} rows={v.result.rows} copy={copy} />}
          {v.then && (
            <>
              <Code sql={v.then} />
              <DataTable name={copy.result} columns={v.result.columns} rows={v.result.rows} copy={copy} />
            </>
          )}
          <p className="max-w-[65ch] text-sm leading-relaxed text-[var(--fg)]"><RichText text={v.body[l]} /></p>
        </section>
      ))}

      <Sources ids={step.references} sources={sources} copy={copy} />
    </div>
  );
}

function Review({ data, answers, onPick, l, copy, onNavigate }) {
  const correct = data.review.filter(q => answers[q.id] === q.answer).length;
  return (
    <div className="space-y-5">
      <p className="text-sm text-[var(--fg)]">
        {copy.reviewLead} <strong role="status">{copy.score(correct, data.review.length)}</strong>
      </p>
      <ol className="space-y-5">
        {data.review.map((q, i) => (
          <li key={q.id} className={`${PANEL} space-y-3`}>
            <h3 id={`sql-${q.id}`} className="text-sm font-bold text-[var(--fg)]">{i + 1}. {q.question[l]}</h3>
            <Tables names={q.tables} tables={data.tables} l={l} copy={copy} />
            {q.sql && <Code sql={q.sql} />}
            <Choices item={q} picked={answers[q.id]} onPick={v => onPick(q.id, v)} l={l} copy={copy} labelId={`sql-${q.id}`}>
              {q.result && <DataTable name={copy.result} columns={q.result.columns} rows={q.result.rows} copy={copy} />}
              <button
                type="button"
                onClick={() => onNavigate(`#sql/${q.step}`)}
                className="min-h-[32px] text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
              >
                {copy.seeStep}: {data.steps.find(s => s.id === q.step).title[l]}
              </button>
            </Choices>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Practice({ practice, sources, l, copy }) {
  return (
    <div className="space-y-5">
      <p className="max-w-[65ch] text-sm leading-relaxed text-[var(--fg)] sm:text-base">{practice.intro[l]}</p>
      <ol className="space-y-4">
        {practice.tasks.map((t, i) => (
          <li key={i} className={`${PANEL} space-y-3`}>
            <h3 className="text-base font-bold text-[var(--fg)]">{i + 1}. {t.title[l]}</h3>
            {t.sql && <Code sql={t.sql} />}
            <p className="max-w-[65ch] text-sm leading-relaxed text-[var(--fg)]">{t.body[l]}</p>
          </li>
        ))}
      </ol>
      <p className="max-w-[65ch] text-sm leading-relaxed text-[var(--fg-muted)]">{practice.limit[l]}</p>
      <Sources ids={practice.references} sources={sources} copy={copy} />
    </div>
  );
}

export default function SqlView({ catalog, lang, param, onNavigate }) {
  const l = lang === 'es' ? 'es' : 'en';
  const copy = COPY[l];
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [answers, setAnswers] = useState({});
  const heading = useRef(null);
  const shown = useRef(param);

  const load = () => {
    setFailed(false);
    fetchData('sql.json').then(setData).catch(() => setFailed(true));
  };
  useEffect(load, []);

  // A new step replaces the content, so keyboard and screen reader users start at its title.
  useEffect(() => {
    if (shown.current === param) return;
    shown.current = param;
    heading.current?.focus({ preventScroll: true });
  }, [param]);

  if (failed) {
    return (
      <div role="alert" className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
        <p className="mb-3 text-sm text-[var(--fg)]">{copy.error}</p>
        <button type="button" onClick={load} className={PRIMARY}>{copy.retry}</button>
      </div>
    );
  }
  if (!data) {
    return <p role="status" className="p-8 text-center text-sm text-[var(--fg-muted)]">{copy.loading}</p>;
  }

  const pages = [
    ...data.steps.map((s, i) => ({ id: s.id, label: `${i + 1}. ${s.title[l]}`, step: s })),
    { id: 'review', label: copy.review },
    { id: 'practice', label: copy.practice },
  ];
  const at = Math.max(0, pages.findIndex(p => p.id === param));
  const page = pages[at];
  const pick = (id, value) => setAnswers(prev => ({ ...prev, [id]: value }));

  return (
    <article className="space-y-6 pb-16">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--fg)] sm:text-3xl">{copy.title}</h1>
        {at === 0 && (
          <>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--fg-muted)] sm:text-base">{copy.lead}</p>
            <p className="mt-1 max-w-2xl text-xs text-[var(--fg-muted)]">{copy.names}</p>
          </>
        )}
      </header>

      <nav aria-label={copy.steps}>
        <ol className="flex flex-wrap gap-2">
          {pages.map((p, i) => (
            <li key={p.id}>
              <button
                type="button"
                aria-current={i === at ? 'step' : undefined}
                aria-label={p.step && answers[p.id] !== undefined ? `${p.label}, ${copy.answered}` : p.label}
                title={p.label}
                onClick={() => onNavigate(`#sql/${p.id}`)}
                className={`inline-flex min-h-[36px] min-w-[36px] items-center justify-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                  i === at
                    ? 'border-blue-700 bg-blue-700 text-white'
                    : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)] hover:border-blue-600'
                }`}
              >
                {p.step ? i + 1 : p.label}
                {p.step && answers[p.id] !== undefined && <Check aria-hidden="true" className="h-3 w-3" />}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <h2 ref={heading} tabIndex={-1} className="text-xl font-bold text-[var(--fg)]">{page.label}</h2>

      {page.step && (
        <Step key={page.id} step={page.step} tables={data.tables} sources={catalog.sources} picked={answers[page.id]} onPick={v => pick(page.id, v)} l={l} copy={copy} />
      )}
      {page.id === 'review' && <Review data={data} answers={answers} onPick={pick} l={l} copy={copy} onNavigate={onNavigate} />}
      {page.id === 'practice' && <Practice practice={data.practice} sources={catalog.sources} l={l} copy={copy} />}

      <div className="flex flex-wrap justify-between gap-3">
        {at > 0 ? (
          <button type="button" onClick={() => onNavigate(`#sql/${pages[at - 1].id}`)} className={SECONDARY}>
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            {copy.prev}
          </button>
        ) : <span />}
        {at < pages.length - 1 ? (
          <button type="button" onClick={() => onNavigate(`#sql/${pages[at + 1].id}`)} className={PRIMARY}>
            {copy.next}
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </button>
        ) : (
          <button type="button" onClick={() => onNavigate('#learn/sql-grain')} className={PRIMARY}>
            {copy.toLesson}
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </button>
        )}
      </div>
    </article>
  );
}
