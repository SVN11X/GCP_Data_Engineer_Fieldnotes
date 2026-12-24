import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { fetchData } from '../store.js';

const COPY = {
  en: {
    title: 'Start here: the basics',
    lead: 'These 12 ideas are all you need before the first lesson. No experience required.',
    time: 'About 5 minutes',
    first: 'I can read SQL, go to the first lesson',
    sql: 'Next: learn to read SQL',
    loading: 'Loading the basics...',
    error: 'The basics could not be loaded. Check your connection and try again.',
    retry: 'Try again',
  },
  es: {
    title: 'Empieza aquí: las bases',
    lead: 'Estas 12 ideas son todo lo que necesitas antes de la primera lección. No hace falta experiencia.',
    time: 'Unos 5 minutos',
    first: 'Ya sé leer SQL, ir a la primera lección',
    sql: 'Siguiente: aprende a leer SQL',
    loading: 'Cargando las bases...',
    error: 'No se pudieron cargar las bases. Revisa tu conexión e inténtalo de nuevo.',
    retry: 'Reintentar',
  },
};

export default function BasicsView({ catalog, lang, onNavigate }) {
  const l = lang === 'es' ? 'es' : 'en';
  const copy = COPY[l];
  const [basics, setBasics] = useState(null);
  const [failed, setFailed] = useState(false);

  const load = () => {
    setFailed(false);
    fetchData('basics.json').then(setBasics).catch(() => setFailed(true));
  };
  useEffect(load, []);

  if (failed) {
    return (
      <div role="alert" className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
        <p className="text-sm text-[var(--fg)]">{copy.error}</p>
        <button
          type="button"
          onClick={load}
          className="mt-3 min-h-[38px] rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
        >
          {copy.retry}
        </button>
      </div>
    );
  }
  if (!basics) {
    return <p role="status" className="p-8 text-center text-sm text-[var(--fg-muted)]">{copy.loading}</p>;
  }

  return (
    <article className="space-y-8 pb-16">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--fg)] sm:text-3xl">{copy.title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--fg-muted)] sm:text-base">{copy.lead}</p>
        <p className="mt-1 text-xs font-semibold text-[var(--fg-muted)]">{copy.time}</p>
      </header>

      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {basics.cards.map((card, i) => (
          <li key={card.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <div className="flex items-center gap-3">
              <img src={`./assets/icons/gcp/${card.icon}.svg`} alt="" width="28" height="28" className="h-7 w-7 shrink-0" />
              <h2 className="text-sm font-bold text-[var(--fg)]">{i + 1}. {card.title[l]}</h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[var(--fg)]">{card.body[l]}</p>
          </li>
        ))}
      </ol>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
        <h2 className="text-lg font-bold text-[var(--fg)]">{basics.story.title[l]}</h2>
        <ol className="mt-3 max-w-[65ch] list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[var(--fg)]">
          {basics.story.steps[l].map((s, i) => <li key={i}>{s}</li>)}
        </ol>
      </section>

      <div className="flex flex-wrap gap-3">
      <button
        type="button"
        onClick={() => onNavigate('#sql')}
        className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
      >
        {copy.sql}
        <ArrowRight className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => onNavigate(`#learn/${catalog.lessons[0].id}`)}
        className="min-h-[42px] rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--fg)] hover:border-blue-600"
      >
        {copy.first}
      </button>
      </div>
    </article>
  );
}
