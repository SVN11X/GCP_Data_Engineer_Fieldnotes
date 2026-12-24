import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Copy, TriangleAlert } from 'lucide-react';
import { fetchData } from '../store.js';
import { RichText } from '../components/Terms.jsx';

const COPY = {
  en: {
    title: 'Labs in Google Cloud',
    lead: 'Seven short labs to do in your own Google Cloud account. Each one says what to run, what you should see and how to delete it.',
    origin: 'The commands were checked against the official documentation. The site does not run them, and the results were not recorded from a real project.',
    minutes: n => `About ${n} minutes`,
    free: { sql: 'Free sandbox, no card needed', shell: 'Free in Cloud Shell' },
    billing: 'Needs a project with billing',
    open: 'Open lab',
    back: 'All labs',
    before: 'Before you start',
    sandbox: {
      sql: ['Open BigQuery in the Google Cloud console and create a project.', 'Paste each query in the editor and press Run.'],
      shell: ['Open the Google Cloud console and press Activate Cloud Shell. It is a terminal inside the browser.', 'Keep the same session open until the end. It closes after 40 minutes without use.'],
    },
    paid: ['Create a new project only for this lab and link a billing account.', 'It can cost money. The data is tiny, but check the current prices and the free limits first.'],
    sql: 'Open BigQuery in that project. Paste each query in the editor and press Run.',
    shell: 'Open Cloud Shell in that project. It is a terminal inside the browser. Keep the same session open, because the commands reuse PROJECT_ID.',
    pricing: 'Google Cloud prices',
    step: n => `Step ${n}`,
    expect: 'You should see',
    copyCode: 'Copy',
    copied: 'Copied',
    copyFailed: 'Select and copy it by hand',
    think: 'Think before you look',
    answer: 'See the answer',
    cleanup: 'Delete what you created',
    cleanupFree: 'Run this when you finish.',
    cleanupPaid: 'Run this when you finish. Then shut down the project you created for the lab. Never shut down a project that holds other work.',
    shutdown: 'How to shut down a project',
    lesson: 'Read the lesson',
    sources: 'Official sources',
    loading: 'Loading the labs...',
    error: 'The labs could not be loaded. Check your connection and try again.',
    retry: 'Try again',
  },
  es: {
    title: 'Laboratorios en Google Cloud',
    lead: 'Siete laboratorios cortos para hacer en tu propia cuenta de Google Cloud. Cada uno dice qué ejecutar, qué deberías ver y cómo borrarlo.',
    origin: 'Los comandos se revisaron con la documentación oficial. El sitio no los ejecuta y los resultados no se grabaron en un proyecto real.',
    minutes: n => `Unos ${n} minutos`,
    free: { sql: 'Sandbox gratis, sin tarjeta', shell: 'Gratis en Cloud Shell' },
    billing: 'Necesita un proyecto con facturación',
    open: 'Abrir laboratorio',
    back: 'Todos los laboratorios',
    before: 'Antes de empezar',
    sandbox: {
      sql: ['Abre BigQuery en la consola de Google Cloud y crea un proyecto.', 'Pega cada consulta en el editor y pulsa Run.'],
      shell: ['Abre la consola de Google Cloud y pulsa Activate Cloud Shell. Es una terminal dentro del navegador.', 'Mantén abierta la misma sesión hasta el final. Se cierra después de 40 minutos sin uso.'],
    },
    paid: ['Crea un proyecto nuevo solo para este laboratorio y vincula una cuenta de facturación.', 'Puede costar dinero. Los datos son mínimos, pero revisa antes los precios actuales y los límites gratuitos.'],
    sql: 'Abre BigQuery en ese proyecto. Pega cada consulta en el editor y pulsa Run.',
    shell: 'Abre Cloud Shell en ese proyecto. Es una terminal dentro del navegador. Mantén abierta la misma sesión, porque los comandos reutilizan PROJECT_ID.',
    pricing: 'Precios de Google Cloud',
    step: n => `Paso ${n}`,
    expect: 'Deberías ver',
    copyCode: 'Copiar',
    copied: 'Copiado',
    copyFailed: 'Selecciónalo y cópialo a mano',
    think: 'Piensa antes de mirar',
    answer: 'Ver la respuesta',
    cleanup: 'Borra lo que creaste',
    cleanupFree: 'Ejecuta esto al terminar.',
    cleanupPaid: 'Ejecuta esto al terminar. Después cierra el proyecto que creaste para el laboratorio. Nunca cierres un proyecto que tenga otro trabajo.',
    shutdown: 'Cómo cerrar un proyecto',
    lesson: 'Leer la lección',
    sources: 'Fuentes oficiales',
    loading: 'Cargando los laboratorios...',
    error: 'No se pudieron cargar los laboratorios. Revisa tu conexión e inténtalo de nuevo.',
    retry: 'Intentar otra vez',
  },
};

const PANEL = 'rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6';
const BUTTON = 'inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--fg)] hover:border-blue-600';
const LINK = 'font-semibold text-blue-800 underline dark:text-blue-300';

function External({ href, children }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>{children}</a>;
}

function Code({ run, code, about, copy }) {
  const [state, setState] = useState('copyCode');
  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setState('copied');
    } catch {
      setState('copyFailed');
    }
  };
  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)]">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-3 py-1.5">
        <span className="text-xs font-semibold text-[var(--fg-muted)]">{run === 'sql' ? 'BigQuery' : 'Cloud Shell'}</span>
        <button type="button" onClick={copyText} className={BUTTON}>
          {state === 'copied' ? <Check aria-hidden="true" className="h-3.5 w-3.5" /> : <Copy aria-hidden="true" className="h-3.5 w-3.5" />}
          <span aria-live="polite">{copy[state]}</span>
          <span className="sr-only">{about}</span>
        </button>
      </div>
      <pre tabIndex={0} aria-label={about} className="overflow-x-auto p-3 text-xs leading-relaxed text-[var(--fg)]"><code>{code}</code></pre>
    </div>
  );
}

function Tags({ lab, copy }) {
  return <p className="mt-1 text-xs font-semibold text-[var(--fg-muted)]">{copy.minutes(lab.minutes)}. {lab.billing ? copy.billing : copy.free[lab.steps[0].run]}.</p>;
}

function Lab({ lab, sources, l, copy, onNavigate }) {
  const before = lab.billing ? [...copy.paid, copy[lab.steps[0].run]] : copy.sandbox[lab.steps[0].run];
  return (
    <>
      <p className="max-w-[65ch] text-sm leading-relaxed text-[var(--fg)] sm:text-base"><RichText text={lab.goal[l]} /></p>
      <section aria-labelledby="lab-before" className={PANEL}>
        <h3 id="lab-before" className="flex items-center gap-2 text-base font-bold text-[var(--fg)]">
          {lab.billing && <TriangleAlert aria-hidden="true" className="h-4 w-4 text-amber-700 dark:text-amber-400" />}
          {copy.before}
        </h3>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-[var(--fg)]">
          {before.map(x => <li key={x}>{x}</li>)}
        </ol>
        {lab.billing && <p className="mt-3 text-sm"><External href="https://cloud.google.com/pricing">{copy.pricing}</External></p>}
      </section>
      <ol className="space-y-4">
        {lab.steps.map((s, i) => (
          <li key={s.code} className={PANEL}>
            <h3 className="text-base font-bold text-[var(--fg)]">{copy.step(i + 1)}</h3>
            <p className="mt-1 max-w-[65ch] text-sm leading-relaxed text-[var(--fg)]"><RichText text={s.body[l]} /></p>
            <Code run={s.run} code={s.code} about={copy.step(i + 1)} copy={copy} />
            <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-[var(--fg)]"><strong>{copy.expect}:</strong> {s.expect[l]}</p>
          </li>
        ))}
      </ol>
      <section aria-labelledby="lab-think" className={PANEL}>
        <h3 id="lab-think" className="text-base font-bold text-[var(--fg)]">{copy.think}</h3>
        <p className="mt-1 text-sm text-[var(--fg)]">{lab.think[l]}</p>
        <details className="mt-3 text-sm text-[var(--fg)]">
          <summary className="min-h-[24px] cursor-pointer font-semibold">{copy.answer}</summary>
          <p className="mt-2 max-w-[65ch] leading-relaxed">{lab.answer[l]}</p>
        </details>
      </section>
      <section aria-labelledby="lab-cleanup" className={PANEL}>
        <h3 id="lab-cleanup" className="text-base font-bold text-[var(--fg)]">{copy.cleanup}</h3>
        <p className="mt-1 max-w-[65ch] text-sm text-[var(--fg)]">{lab.billing ? copy.cleanupPaid : copy.cleanupFree}</p>
        <Code run={lab.cleanup.run} code={lab.cleanup.code} about={copy.cleanup} copy={copy} />
        {lab.billing && <p className="mt-3 text-sm"><External href={sources.projectdelete.url}>{copy.shutdown}</External></p>}
      </section>
      <div className="text-sm text-[var(--fg)]">
        <p className="font-semibold">{copy.sources}</p>
        <ul className="mt-1 space-y-1">
          {lab.references.map(id => <li key={id}><External href={sources[id].url}>{sources[id].title}</External></li>)}
        </ul>
      </div>
      <button type="button" onClick={() => onNavigate(`#learn/${lab.lesson}`)} className={BUTTON}>
        {copy.lesson}
        <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
      </button>
    </>
  );
}

export default function CloudLabsView({ catalog, lang, param, onNavigate }) {
  const l = lang === 'es' ? 'es' : 'en';
  const copy = COPY[l];
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const heading = useRef(null);
  const shown = useRef(param);

  const load = () => {
    setFailed(false);
    fetchData('cloud-labs.json').then(setData).catch(() => setFailed(true));
  };
  useEffect(load, []);
  useEffect(() => {
    if (shown.current === param) return;
    shown.current = param;
    heading.current?.focus({ preventScroll: true });
  }, [param]);

  if (failed) {
    return (
      <div role="alert" className={`${PANEL} text-center`}>
        <p className="mb-3 text-sm text-[var(--fg)]">{copy.error}</p>
        <button type="button" onClick={load} className={BUTTON}>{copy.retry}</button>
      </div>
    );
  }
  if (!data) return <p role="status" className="p-8 text-center text-sm text-[var(--fg-muted)]">{copy.loading}</p>;

  const lab = data.labs.find(x => x.id === param);
  return (
    <article className="mx-auto max-w-4xl space-y-6 pb-16">
      {lab && (
        <button type="button" onClick={() => onNavigate('#cloud-labs')} className={BUTTON}>
          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
          {copy.back}
        </button>
      )}
      <header>
        <h1 ref={heading} tabIndex={-1} className="text-2xl font-extrabold tracking-tight text-[var(--fg)] sm:text-3xl">{lab ? lab.title[l] : copy.title}</h1>
        {lab ? <Tags lab={lab} copy={copy} /> : <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--fg)] sm:text-base">{copy.lead}</p>}
        <p className="mt-2 max-w-2xl text-sm text-[var(--fg-muted)]">{copy.origin}</p>
      </header>
      {lab ? <Lab key={lab.id} lab={lab} sources={catalog.sources} l={l} copy={copy} onNavigate={onNavigate} /> : (
        <ol className="space-y-3">
          {data.labs.map(x => (
            <li key={x.id} className={`${PANEL} flex flex-wrap items-center justify-between gap-3`}>
              <div className="min-w-0 flex-1 basis-60">
                <h2 className="text-base font-bold text-[var(--fg)]">{x.title[l]}</h2>
                <p className="mt-1 text-sm text-[var(--fg)]">{x.goal[l]}</p>
                <Tags lab={x} copy={copy} />
              </div>
              <button type="button" aria-label={`${copy.open}: ${x.title[l]}`} onClick={() => onNavigate(`#cloud-labs/${x.id}`)} className={BUTTON}>
                {copy.open}
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ol>
      )}
    </article>
  );
}
