import React, { Suspense, lazy, useState } from 'react';
import { m } from 'motion/react';
import {
  ArrowRight,
  Compass,
  FlaskConical,
  HelpCircle,
  Timer,
  Languages,
  Zap,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { DOMAIN_ICONS, DOMAIN_BADGE_COLORS, loadPath, savePath } from '../store.js';
import { DOMAIN_NAMES_ES } from '../i18n.js';

const HomeHeroFlow = lazy(() => import('../components/HomeHeroFlow.jsx'));

function ProgressRing({ pct, color }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" className="shrink-0" aria-hidden="true">
      <circle cx="22" cy="22" r={r} fill="none" stroke="var(--border)" strokeWidth="4" />
      <circle
        cx="22"
        cy="22"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        transform="rotate(-90 22 22)"
      />
      <text x="22" y="25" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--fg)">
        {pct}%
      </text>
    </svg>
  );
}

export default function HomeView({ catalog, progress, lang, copy, onNavigate }) {
  const isEs = lang === 'es';
  const [savedEntry, setSavedEntry] = useState(() => loadPath());
  const completedSet = new Set(progress.completed || []);
  const activeQuestions = catalog.questions.filter(q => q.examRelevance !== 'retired' && !q.mockOnly);
  const nextLesson = catalog.lessons.find(l => !completedSet.has(l.id)) || catalog.lessons[0];

  const domainCards = catalog.domains.map(d => {
    const lessons = catalog.lessons.filter(l => l.domain === d.id);
    const done = lessons.filter(l => completedSet.has(l.id)).length;
    const pct = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
    const activeQs = activeQuestions.filter(q => q.domain === d.id).length;
    const esMeta = DOMAIN_NAMES_ES[d.id];
    return {
      ...d,
      badgeColor: DOMAIN_BADGE_COLORS[d.id] || '#1d4ed8',
      title: isEs && esMeta ? esMeta.name : d.name,
      sub: isEs && esMeta ? esMeta.subtitle : d.subtitle,
      lessonsCount: lessons.length,
      done,
      pct,
      activeQs,
      icon: DOMAIN_ICONS[d.id] || 'data-analytics',
    };
  });

  const tools = [
    {
      href: '#lab',
      Icon: FlaskConical,
      tone: 'text-violet-700 dark:text-violet-400 bg-violet-500/12',
      title: isEs ? 'Laboratorio' : 'Lab',
      desc: isEs
        ? 'Mueve y rompe sistemas pequeños para ver cómo funcionan.'
        : 'Move and break small systems to see how they work.',
    },
    {
      href: '#practice',
      Icon: HelpCircle,
      tone: 'text-blue-700 dark:text-blue-400 bg-blue-500/12',
      title: isEs ? `Preguntas de práctica (${activeQuestions.length})` : `Practice questions (${activeQuestions.length})`,
      desc: isEs
        ? '170 escritas para este sitio y 252 importadas, con la razón de cada opción. Hay 109 archivadas más.'
        : '170 written for this site and 252 imported, with the reason for each option. Plus 109 archived ones.',
    },
    {
      href: '#exam',
      Icon: Timer,
      tone: 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/12',
      title: isEs ? 'Examen de práctica' : 'Practice exam',
      desc: isEs
        ? 'Con tiempo: 50 preguntas en 120 minutos, o 15 preguntas en 30.'
        : 'With a timer: 50 questions in 120 minutes, or 15 questions in 30.',
    },
    {
      href: '#english',
      Icon: Languages,
      tone: 'text-amber-800 dark:text-amber-400 bg-amber-500/12',
      title: isEs ? 'Palabras técnicas (466)' : 'Technical words (466)',
      desc: isEs
        ? 'Tarjetas con el significado, un ejemplo y la pronunciación en inglés.'
        : 'Cards with the meaning, an example and the pronunciation.',
    },
  ];

  return (
    <div className="space-y-12 pb-16">
      {/* App-First Hero with Live Interactive React Flow Pipeline */}
      <section className="studio-surface relative overflow-hidden rounded-3xl border border-[var(--border)] px-5 py-7 shadow-xs sm:px-8 sm:py-9">
        <div className="grid items-center gap-8 lg:grid-cols-[0.95fr_1.25fr]">
          <m.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-5"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-600/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-800 dark:text-blue-300">
              <Sparkles className="h-3.5 w-3.5" />
              {copy.home.badge}
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)] sm:text-4xl lg:text-[2.6rem] lg:leading-[1.08]">
              {copy.home.title}
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-[var(--fg-muted)] sm:text-base">
              {copy.home.subtitle}
            </p>

            {/* Primary Entry Paths with saved state indicator */}
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  savePath('new');
                  setSavedEntry('new');
                  onNavigate(completedSet.size === 0 ? '#basics' : `#learn/${nextLesson.id}`);
                }}
                aria-pressed={savedEntry === 'new'}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-800"
              >
                <Compass className="h-4 w-4" />
                {copy.home.ctaNew}
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  savePath('know');
                  setSavedEntry('know');
                  onNavigate('#review');
                }}
                aria-pressed={savedEntry === 'know'}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                  savedEntry === 'know'
                    ? 'border-blue-700 bg-blue-700/10 text-blue-800 dark:text-blue-300'
                    : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)] hover:border-blue-600'
                }`}
              >
                <Zap className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                {copy.home.ctaFast}
              </button>

              <button
                type="button"
                onClick={() => onNavigate('#diagnostic')}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-xs font-semibold text-[var(--fg)] hover:border-blue-600/50"
              >
                {copy.home.ctaDiagnostic}
              </button>

              <button
                type="button"
                onClick={() => onNavigate('#sql')}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-xs font-semibold text-[var(--fg)] hover:border-blue-600/50"
              >
                {copy.learn.sql}
              </button>
            </div>

            <p className="flex items-start gap-2 text-xs leading-relaxed text-[var(--fg-muted)]">
              <Languages className="mt-0.5 h-4 w-4 shrink-0 text-amber-800 dark:text-amber-400" aria-hidden="true" />
              {copy.home.examLanguage}
            </p>

            {/* Compact live status strip */}
            <div className="flex flex-wrap items-center gap-4 border-t border-[var(--border)] pt-4 text-xs text-[var(--fg-muted)]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--fg)]">
                <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                {completedSet.size}/{catalog.lessons.length} {copy.learn.completed}
              </span>
              <span>·</span>
              <span>{activeQuestions.length} {copy.home.activeQs}</span>
              <span>·</span>
              <span>{catalog.services.length} {isEs ? 'servicios GCP' : 'GCP services'}</span>
            </div>
          </m.div>

          {/* Right column: Living React Flow Canvas */}
          <m.div
            initial={{ opacity: 0, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            <Suspense
              fallback={
                <div className="flex h-[375px] items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--fg-muted)]">
                  {copy.loading}
                </div>
              }
            >
              <HomeHeroFlow lang={lang} copy={copy} />
            </Suspense>
          </m.div>
        </div>
      </section>

      {/* 5-Domain Exam Blueprint Constellation */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[var(--fg)]">{copy.home.domainsTitle}</h2>
            <p className="mt-1 text-sm text-[var(--fg-muted)]">{copy.home.domainsSub}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('#learn')}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
          >
            {isEs ? 'Ver las 52 lecciones' : 'View all 52 lessons'}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {domainCards.map((d, idx) => (
            <m.button
              key={d.id}
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.04 }}
              onClick={() => onNavigate(`#learn?domain=${d.id}`)}
              className="group flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-blue-600/50 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface-2)]">
                    <img
                      src={`./assets/icons/gcp/${d.icon}.svg`}
                      alt=""
                      width="24"
                      height="24"
                      className="h-6 w-6 object-contain"
                    />
                  </div>
                  <ProgressRing pct={d.pct} color={d.badgeColor} />
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <span className="font-mono text-[11px] font-medium text-[var(--fg-muted)]">D{d.id}</span>
                  <span
                    className="rounded-full px-2 py-0.5 font-mono text-[10px] font-medium text-white"
                    style={{ backgroundColor: d.badgeColor }}
                  >
                    {d.weight}%
                  </span>
                </div>

                <h3 className="mt-1.5 text-sm font-bold leading-snug text-[var(--fg)] group-hover:text-blue-700 dark:group-hover:text-blue-400">
                  {d.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">{d.sub}</p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3 text-[11px] font-medium text-[var(--fg-muted)]">
                <span>
                  {d.done}/{d.lessonsCount} {copy.home.lessonsCount}
                </span>
                <span>
                  {d.activeQs} {copy.home.activeQs}
                </span>
              </div>
            </m.button>
          ))}
        </div>
      </section>

      {/* Studio Tools Grid */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight text-[var(--fg)]">{copy.home.studioTools}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tools.map(({ href, Icon, tone, title, desc }) => (
            <button
              key={href}
              type="button"
              onClick={() => onNavigate(href)}
              className="group flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-blue-600/50 hover:shadow-md"
            >
              <div>
                <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-3.5 text-sm font-bold text-[var(--fg)] group-hover:text-blue-700 dark:group-hover:text-blue-400">
                  {title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--fg-muted)]">{desc}</p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400">
                {isEs ? 'Abrir' : 'Open'} <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
