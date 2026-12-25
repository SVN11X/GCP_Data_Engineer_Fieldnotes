import React from 'react';
import { ArrowRight, CheckCircle2, Circle } from 'lucide-react';
import { GOAL, readiness } from '../readiness.js';
import { DOMAIN_NAMES_ES } from '../i18n.js';
import { localDateStr } from '../store.js';

const COPY = {
  en: {
    title: 'Am I ready for the exam?',
    lead: 'Two lists. The site fills in the first one from your progress. You fill in the second one, because only you know the answer.',
    note: 'These are study goals set by this site. They are not official marks and they do not predict your result.',
    origin: 'AI wrote the lessons and the questions made for this site, and AI checked them against the official documentation. No certified engineer has reviewed them. Before you pay for the exam, test yourself with another source too.',
    met: (n, t) => `${n} of ${t} goals met`,
    auto: 'What your progress says',
    manual: 'What only you can confirm',
    done: 'Done',
    pending: 'Pending',
    lessons: 'Complete the 52 lessons',
    lessonsState: (n, t) => `${n} of ${t} completed.`,
    lessonsGo: 'Next lesson',
    domain: id => `Domain ${id}`,
    domainState: d => d.answered < GOAL.answered
      ? `${d.answered} of ${GOAL.answered} questions answered.${d.answered ? ` ${d.percent}% correct.` : ''}`
      : `${d.answered} questions answered. ${d.percent}% correct. The goal is ${GOAL.percent}%.`,
    domainGo: 'Practice',
    last: 'The last answer to each question is the one that counts. Archived questions do not count.',
    review: 'Have no reviews waiting',
    reviewState: r => !r.started ? 'Answer some questions first.' : r.due ? `Questions to review: ${r.due}. In Practice, choose "Due today".` : 'Nothing to review today.',
    reviewGo: 'Review',
    items: {
      explain: ['I can explain why the other options are wrong', 'Take 5 questions you got right. Say aloud why each other option does not fit.', '#practice', 'Practice'],
      mock: ['I finished a mock exam of 50 questions on time', 'Do it in one sitting of 120 minutes, without notes.', '#exam', 'Mock exam'],
      external: ['I passed a test that this site did not write', 'Answer the free sample questions from Google. Then do a mock exam by another author and aim for 80%.', 'samples', 'Google questions'],
      sql: ['I can predict the result of a SQL query', 'Finish the 8 steps and the review.', '#sql', 'SQL steps'],
      hands: ['I ran queries in BigQuery', 'The practice in the sandbox is free and does not ask for a card. The first lab is free too.', '#cloud-labs', 'Labs'],
      guide: ['I read the official exam guide', 'Go through every point. If you cannot explain one, find its lesson.', 'guide', 'Open the guide'],
      booking: ['I checked the rules of my exam', 'Look at the official page for the date, the language, the price and the identity document.', 'exam', 'Open the official page'],
    },
  },
  es: {
    title: '¿Estoy listo para el examen?',
    lead: 'Son dos listas. El sitio completa la primera con tu progreso. Tú completas la segunda, porque solo tú sabes la respuesta.',
    note: 'Son metas de estudio de este sitio. No son notas oficiales ni predicen tu resultado.',
    origin: 'Una IA escribió las lecciones y las preguntas propias de este sitio, y una IA las revisó con la documentación oficial. Ningún ingeniero certificado las ha revisado. Antes de pagar el examen, ponte a prueba también con otra fuente.',
    met: (n, t) => `${n} de ${t} metas cumplidas`,
    auto: 'Lo que dice tu progreso',
    manual: 'Lo que solo tú puedes confirmar',
    done: 'Cumplida',
    pending: 'Pendiente',
    lessons: 'Completa las 52 lecciones',
    lessonsState: (n, t) => `${n} de ${t} completadas.`,
    lessonsGo: 'Siguiente lección',
    domain: id => `Dominio ${id}`,
    domainState: d => d.answered < GOAL.answered
      ? `${d.answered} de ${GOAL.answered} preguntas respondidas.${d.answered ? ` ${d.percent}% correctas.` : ''}`
      : `${d.answered} preguntas respondidas. ${d.percent}% correctas. La meta es ${GOAL.percent}%.`,
    domainGo: 'Practicar',
    last: 'Cuenta la última respuesta a cada pregunta. Las preguntas archivadas no cuentan.',
    review: 'No tengas repasos pendientes',
    reviewState: r => !r.started ? 'Responde primero algunas preguntas.' : r.due ? `Preguntas para repasar: ${r.due}. En Práctica, elige "Repasar hoy".` : 'Nada que repasar hoy.',
    reviewGo: 'Repasar',
    items: {
      explain: ['Puedo explicar por qué las otras opciones no sirven', 'Toma 5 preguntas que acertaste. Di en voz alta por qué no encaja cada una de las otras opciones.', '#practice', 'Practicar'],
      mock: ['Terminé a tiempo un simulacro de 50 preguntas', 'Hazlo de una sola vez, en 120 minutos y sin apuntes.', '#exam', 'Simulacro'],
      external: ['Aprobé una prueba que no escribió este sitio', 'Responde las preguntas de ejemplo gratuitas de Google. Después haz un simulacro de otro autor y apunta a 80%.', 'samples', 'Preguntas de Google'],
      sql: ['Puedo predecir el resultado de una consulta SQL', 'Termina los 8 pasos y el repaso.', '#sql', 'Pasos de SQL'],
      hands: ['Ejecuté consultas en BigQuery', 'La práctica en el sandbox es gratis y no pide tarjeta. El primer laboratorio también es gratis.', '#cloud-labs', 'Laboratorios'],
      guide: ['Leí la guía oficial del examen', 'Recorre cada punto. Si no puedes explicar uno, busca su lección.', 'guide', 'Abrir la guía'],
      booking: ['Revisé las reglas de mi examen', 'Mira en la página oficial la fecha, el idioma, el precio y el documento de identidad.', 'exam-es', 'Abrir la página oficial'],
    },
  },
};

const LINK = 'inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--fg)] hover:border-blue-600';

function Go({ href, label, about, sources, onNavigate }) {
  const name = `${label}: ${about}`;
  if (href.startsWith('#')) {
    return (
      <button type="button" aria-label={name} onClick={() => onNavigate(href)} className={LINK}>
        {label}
        <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
      </button>
    );
  }
  return (
    <a href={sources[href].url} aria-label={name} target="_blank" rel="noopener noreferrer" className={LINK}>
      {label}
      <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
    </a>
  );
}

function Goal({ done, title, detail, copy, children }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] py-3.5 first:border-0">
      <div className="flex min-w-0 flex-1 basis-60 items-start gap-3">
        {done
          ? <CheckCircle2 aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
          : <Circle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[var(--fg-muted)]" />}
        <div>
          <p className="text-sm font-semibold text-[var(--fg)]">
            {title} <span className="sr-only">({done ? copy.done : copy.pending})</span>
          </p>
          <p className="mt-0.5 text-sm text-[var(--fg-muted)]">{detail}</p>
        </div>
      </div>
      {children}
    </li>
  );
}

export default function ReadyView({ catalog, progress, lang, onNavigate, onToggleReady }) {
  const isEs = lang === 'es';
  const copy = COPY[isEs ? 'es' : 'en'];
  const r = readiness(catalog, progress, localDateStr());
  const panel = 'rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-6';

  return (
    <article className="mx-auto max-w-4xl space-y-6 pb-16">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--fg)] sm:text-3xl">{copy.title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--fg-muted)] sm:text-base">{copy.lead}</p>
        <p className="mt-1 max-w-2xl text-sm text-[var(--fg-muted)]">{copy.note}</p>
        <p className="mt-3 max-w-2xl rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm leading-relaxed text-[var(--fg)]">{copy.origin}</p>
        <p role="status" className="mt-4 text-lg font-bold text-[var(--fg)]">{copy.met(r.met, r.total)}</p>
        <progress value={r.met} max={r.total} aria-label={copy.met(r.met, r.total)} className="mt-2 h-2 w-full accent-blue-700" />
      </header>

      <section aria-labelledby="ready-auto" className={panel}>
        <h2 id="ready-auto" className="py-2 text-lg font-bold text-[var(--fg)]">{copy.auto}</h2>
        <ul>
          <Goal done={r.lessons.done} title={copy.lessons} detail={copy.lessonsState(r.lessons.count, r.lessons.total)} copy={copy}>
            {r.lessons.next && <Go href={`#learn/${r.lessons.next}`} label={copy.lessonsGo} about={copy.lessons} onNavigate={onNavigate} />}
          </Goal>
          {r.domains.map(d => {
            const meta = catalog.domains.find(x => x.id === d.id);
            const title = `${copy.domain(d.id)}: ${isEs ? DOMAIN_NAMES_ES[d.id].name : meta.name}`;
            return (
              <Goal key={d.id} done={d.done} title={title} detail={copy.domainState(d)} copy={copy}>
                <Go href={`#practice?domain=${d.id}`} label={copy.domainGo} about={title} onNavigate={onNavigate} />
              </Goal>
            );
          })}
          <Goal done={r.review.done} title={copy.review} detail={copy.reviewState(r.review)} copy={copy}>
            <Go href="#practice" label={copy.reviewGo} about={copy.review} onNavigate={onNavigate} />
          </Goal>
        </ul>
        <p className="border-t border-[var(--border)] py-3 text-xs text-[var(--fg-muted)]">{copy.last}</p>
      </section>

      <section aria-labelledby="ready-manual" className={panel}>
        <h2 id="ready-manual" className="py-2 text-lg font-bold text-[var(--fg)]">{copy.manual}</h2>
        <ul>
          {r.manual.map(({ id, done }) => {
            const [title, detail, href, label] = copy.items[id];
            return (
              <li key={id} className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] py-3.5 first:border-0">
                <label className="flex min-w-0 flex-1 basis-60 cursor-pointer items-start gap-3">
                  <input type="checkbox" checked={done} onChange={() => onToggleReady(id)} className="mt-0.5 h-5 w-5 shrink-0 accent-blue-700" />
                  <span>
                    <span className="block text-sm font-semibold text-[var(--fg)]">{title}</span>
                    <span className="mt-0.5 block text-sm text-[var(--fg-muted)]">{detail}</span>
                  </span>
                </label>
                <Go href={href} label={label} about={title} sources={catalog.sources} onNavigate={onNavigate} />
              </li>
            );
          })}
        </ul>
      </section>
    </article>
  );
}
