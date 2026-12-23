import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, X } from 'lucide-react';
import { highlightTechnicalTokens } from '../mentalModel.js';
import { fetchData } from '../store.js';
import { compileTerms, splitByTerms } from '../terms.js';

const TermContext = createContext({ compiled: null, byId: null, newTerms: null, openTerm: () => {} });

const COPY = {
  en: {
    newWords: 'New words in this lesson',
    hint: 'Tap a word to read what it means.',
    basics: 'New to Google Cloud? Read the basics first',
    sql: 'New to SQL? Learn to read it first',
    close: 'Close definition',
    example: 'Example',
    glossary: 'Open in the glossary',
  },
  es: {
    newWords: 'Palabras nuevas de esta lección',
    hint: 'Toca una palabra para leer qué significa.',
    basics: '¿Primera vez con Google Cloud? Lee antes las bases',
    sql: '¿Primera vez con SQL? Aprende antes a leerlo',
    close: 'Cerrar definición',
    example: 'Ejemplo en inglés',
    glossary: 'Abrir en el glosario',
  },
};

/* Loads the glossary once and owns the single definition card shared by every term below it.
   Without the glossary the lesson text still renders, only without definitions. */
export function TermProvider({ lang, onNavigate, children }) {
  const isEs = lang === 'es';
  const copy = COPY[isEs ? 'es' : 'en'];
  const [glossary, setGlossary] = useState(null);
  const [newTerms, setNewTerms] = useState(null);
  const [active, setActive] = useState(null);
  const cardRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    let alive = true;
    Promise.all([fetchData('glossary.json'), fetchData('lesson-terms.json')])
      .then(([g, t]) => {
        if (!alive) return;
        setGlossary(g);
        setNewTerms(t);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const openTerm = useCallback(entry => setActive(entry), []);

  useEffect(() => {
    if (!active || !cardRef.current) return;
    if (!cardRef.current.matches(':popover-open')) cardRef.current.showPopover();
    closeRef.current?.focus();
  }, [active]);

  const value = useMemo(
    () => ({
      compiled: glossary ? compileTerms(glossary, isEs ? 'es' : 'en') : null,
      byId: glossary ? new Map(glossary.map(g => [g.id, g])) : null,
      newTerms,
      openTerm,
    }),
    [glossary, newTerms, isEs, openTerm],
  );

  return (
    <TermContext.Provider value={value}>
      {children}
      <div
        ref={cardRef}
        popover="auto"
        role="dialog"
        aria-labelledby="term-card-title"
        onToggle={e => { if (e.newState === 'closed') setActive(null); }}
        className="fixed inset-x-4 top-auto bottom-4 m-0 mx-auto w-auto max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 text-[var(--fg)] shadow-lg"
      >
        {active && (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="term-card-title" className="text-base font-bold">{active.term}</h2>
                {isEs && <p className="mt-0.5 text-xs font-semibold text-blue-700 dark:text-blue-400">{active.es}</p>}
              </div>
              <button
                type="button"
                ref={closeRef}
                onClick={() => cardRef.current?.hidePopover()}
                aria-label={copy.close}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-sm leading-relaxed">{isEs ? active.meaningEs : active.meaning}</p>
            <p className="mt-2 text-xs leading-relaxed text-[var(--fg-muted)]">
              <span className="font-semibold">{copy.example}:</span>{' '}
              <span lang="en">{active.example}</span>
            </p>
            <button
              type="button"
              onClick={() => { cardRef.current?.hidePopover(); onNavigate(`#english/${active.id}`); }}
              className="mt-3 inline-flex min-h-[32px] items-center gap-1 text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
            >
              {copy.glossary}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>
    </TermContext.Provider>
  );
}

function TermButton({ entry, children }) {
  const { openTerm } = useContext(TermContext);
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() => openTerm(entry)}
      className="inline cursor-help text-left font-[inherit] text-[var(--fg)] underline decoration-[var(--accent)] decoration-dotted decoration-2 underline-offset-4 hover:decoration-solid"
    >
      {children}
    </button>
  );
}

/* Lesson text with tappable glossary terms, bold product names and code style for SQL. */
export function RichText({ text }) {
  const { compiled } = useContext(TermContext);
  const parts = useMemo(() => splitByTerms(text, compiled), [text, compiled]);
  return parts.map((part, i) =>
    part.entry ? (
      <TermButton key={i} entry={part.entry}>{part.text}</TermButton>
    ) : (
      highlightTechnicalTokens(part.text).map((tok, j) => {
        if (tok.kind === 'code') {
          return (
            <code
              key={`${i}-${j}`}
              className="mx-0.5 break-words rounded border border-[var(--border)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[0.85em] font-medium text-[var(--fg)]"
            >
              {tok.text.replace(/^`|`$/g, '')}
            </code>
          );
        }
        if (tok.kind === 'term') {
          return <strong key={`${i}-${j}`} className="font-semibold text-[var(--fg)]">{tok.text}</strong>;
        }
        return <React.Fragment key={`${i}-${j}`}>{tok.text}</React.Fragment>;
      })
    ),
  );
}

/* The words a reader meets for the first time in this lesson, before the lesson uses them. */
export function NewWords({ lessonId, sql, lang, onNavigate }) {
  const { byId, newTerms, openTerm } = useContext(TermContext);
  const copy = COPY[lang === 'es' ? 'es' : 'en'];
  const ids = (byId && newTerms?.[lessonId]) || [];
  return (
    <div className="mt-4 space-y-3">
      <button
        type="button"
        onClick={() => onNavigate('#basics')}
        className="inline-flex min-h-[32px] items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
      >
        <BookOpen className="h-3.5 w-3.5" />
        {copy.basics}
      </button>
      {sql && (
        <button
          type="button"
          onClick={() => onNavigate('#sql')}
          className="ml-4 inline-flex min-h-[32px] items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
        >
          <BookOpen className="h-3.5 w-3.5" />
          {copy.sql}
        </button>
      )}
      {ids.length > 0 && (
        <section aria-labelledby="new-words-title" className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
          <h2 id="new-words-title" className="text-sm font-bold text-[var(--fg)]">
            {copy.newWords} ({ids.length})
          </h2>
          <p className="mt-0.5 text-xs text-[var(--fg-muted)]">{copy.hint}</p>
          <ul className="mt-2.5 flex flex-wrap gap-1.5">
            {ids.map(id => (
              <li key={id}>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => openTerm(byId.get(id))}
                  className="min-h-[32px] rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold text-[var(--fg)] hover:border-blue-600 active:scale-[0.98]"
                >
                  {byId.get(id).term}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
