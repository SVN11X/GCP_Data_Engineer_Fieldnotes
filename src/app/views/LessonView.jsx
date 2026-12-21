import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { m, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  BookOpen,
  ExternalLink,
  HelpCircle,
  Sparkles,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import {
  fetchData,
  localizeLesson,
  localizeQuestion,
  localizeDiagram,
  equalAnswers,
  extractHtmlImages,
  DOMAIN_BADGE_COLORS,
} from '../store.js';
import {
  BigQueryBlockPlayground,
  StreamingWatermarkPlayground,
  LessonMiniSimulator,
} from '../components/Playgrounds.jsx';

const FlowCanvas = lazy(() => import('../components/FlowCanvas.jsx'));

/* Inline aligned exam practice widget inside Step 4 of every lesson */
function InlineLessonQuestions({ questions, assets, lang, copy, onRecordAttempt, onNavigate }) {
  const isEs = lang === 'es';
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState([]);
  const [checked, setChecked] = useState(false);

  if (!questions.length) {
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
        <p className="text-sm text-[var(--fg-muted)]">{copy.learn.noAligned}</p>
        <button
          type="button"
          onClick={() => onNavigate('#practice')}
          className="mt-3 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
        >
          {copy.learn.openInPractice}
        </button>
      </div>
    );
  }

  const q = questions[Math.min(idx, questions.length - 1)];
  const multi = (q.required || 1) > 1;
  const isGradable = q.gradable !== false;
  const stemImgs = extractHtmlImages(q.html);
  const sourceDiffers =
    q.origin === 'imported' &&
    Array.isArray(q.sourceAnswer) &&
    q.sourceAnswer.length > 0 &&
    !equalAnswers(q.sourceAnswer, q.answer);

  const toggleChoice = letter => {
    if (checked) return;
    if (multi) {
      setSelected(prev => (prev.includes(letter) ? prev.filter(x => x !== letter) : [...prev, letter]));
    } else {
      setSelected([letter]);
    }
  };
  const isRight = checked && isGradable && equalAnswers(selected, q.answer);

  const checkNow = () => {
    if (isGradable && !selected.length) return;
    setChecked(true);
    if (isGradable) onRecordAttempt(q, selected, equalAnswers(selected, q.answer));
  };

  return (
    <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-blue-700 px-2 py-0.5 font-mono text-[11px] font-medium text-white">
            {idx + 1} / {questions.length}
          </span>
          <span className="rounded-md bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-semibold text-[var(--fg-muted)]">
            {q.origin === 'authored' ? copy.practice.authoredLabel : `${copy.practice.sourceKeyLabel} #${q.number}`}
          </span>
          {q.modernEquivalent && (
            <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-900 dark:text-amber-200">
              {q.modernEquivalent}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => onNavigate(`#practice/${q.id}`)}
          className="text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
        >
          {copy.learn.openInPractice} →
        </button>
      </div>

      <p className="whitespace-pre-line text-sm font-semibold leading-relaxed text-[var(--fg)]">{q.text}</p>
      {multi && (
        <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
          {copy.practice.selectN} {q.required} {copy.practice.optionsWord}
        </p>
      )}

      {stemImgs.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {stemImgs.map((file, i) => {
            const meta = assets?.[file];
            if (meta && meta.width <= 20 && meta.height <= 20) return null;
            return (
              <img
                key={file}
                src={`./assets/images/${file}`}
                alt={isEs ? `Diagrama del enunciado ${i + 1}` : `Question diagram ${i + 1}`}
                width={meta?.width || 720}
                height={meta?.height || 400}
                className="max-h-52 w-auto rounded-lg border border-[var(--border)] object-contain"
              />
            );
          })}
        </div>
      )}

      <div className="space-y-2">
        {q.choices.map(c => {
          const picked = selected.includes(c.letter);
          const rightChoice = q.answer.includes(c.letter);
          const displayText = q.displayChoices?.[c.letter] || c.text;
          const choiceImgs = extractHtmlImages(c.html);
          let cls = 'border-[var(--border)] bg-[var(--bg)] hover:border-blue-600/50';
          if (checked) {
            if (rightChoice) cls = 'border-emerald-700 bg-emerald-500/12';
            else if (picked) cls = 'border-rose-700 bg-rose-500/12';
          } else if (picked) {
            cls = 'border-blue-700 bg-blue-700/10 ring-2 ring-blue-600/20';
          }
          return (
            <button
              key={c.letter}
              type="button"
              onClick={() => toggleChoice(c.letter)}
              className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-xs transition ${cls}`}
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] font-mono text-[11px] font-medium">
                {c.letter}
              </span>
              <div className="min-w-0 flex-1 space-y-1.5">
                {displayText && <div className="leading-relaxed text-[var(--fg)]">{displayText}</div>}
                {choiceImgs.map(file => {
                  const meta = assets?.[file];
                  return (
                    <img
                      key={file}
                      src={`./assets/images/${file}`}
                      alt={isEs ? `Opción ${c.letter}` : `Option ${c.letter}`}
                      width={meta?.width || 600}
                      height={meta?.height || 300}
                      className="max-h-40 w-auto rounded-lg border border-[var(--border)] object-contain"
                    />
                  );
                })}
                {checked && c.why && (
                  <div className="text-[11px] leading-relaxed text-[var(--fg-muted)]">{c.why}</div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {checked && (
        <div
          className={`space-y-1.5 rounded-xl border p-4 text-xs leading-relaxed ${
            !isGradable
              ? 'border-violet-600/40 bg-violet-500/10 text-violet-950 dark:text-violet-100'
              : isRight
                ? 'border-emerald-700/40 bg-emerald-500/10 text-emerald-950 dark:text-emerald-100'
                : 'border-amber-700/40 bg-amber-500/10 text-amber-950 dark:text-amber-100'
          }`}
        >
          <div className="font-bold">
            {!isGradable
              ? (isEs ? `Referencia técnica: ${q.answer.join(', ')}` : `Reviewed reference: ${q.answer.join(', ')}`)
              : isRight
                ? copy.practice.correct
                : `${copy.practice.incorrect} · ${q.answer.join(', ')}`}
          </div>
          {sourceDiffers && (
            <div className="text-[11px]">
              <strong>{isEs ? 'Clave fuente:' : 'Source key:'}</strong> {q.sourceAnswer.join(', ')} ·{' '}
              <strong>{isEs ? 'Revisada:' : 'Reviewed:'}</strong> {q.answer.join(', ')}
            </div>
          )}
          <p className="whitespace-pre-line">{q.explanation || q.sourceExplanation}</p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex gap-2">
          <button
            type="button"
            disabled={idx === 0}
            onClick={() => { setIdx(i => i - 1); setSelected([]); setChecked(false); }}
            className="min-h-[34px] rounded-xl border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--fg)] disabled:opacity-40"
          >
            ← {copy.practice.prevQ}
          </button>
          <button
            type="button"
            disabled={idx + 1 >= questions.length}
            onClick={() => { setIdx(i => i + 1); setSelected([]); setChecked(false); }}
            className="min-h-[34px] rounded-xl border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--fg)] disabled:opacity-40"
          >
            {copy.practice.nextQ} →
          </button>
        </div>
        {!checked ? (
          <button
            type="button"
            disabled={isGradable && !selected.length}
            onClick={checkNow}
            className="min-h-[36px] rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-40"
          >
            {isGradable ? copy.practice.checkAnswer : (isEs ? 'Ver revisión' : 'Show review')}
          </button>
        ) : (
          idx + 1 < questions.length && (
            <button
              type="button"
              onClick={() => { setIdx(i => i + 1); setSelected([]); setChecked(false); }}
              className="min-h-[36px] rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
            >
              {isEs ? 'Siguiente pregunta' : 'Next question'} →
            </button>
          )
        )}
      </div>
    </div>
  );
}

export default function LessonView({
  lessonId,
  catalog,
  progress,
  lang,
  copy,
  onToggleComplete,
  onRecordAttempt,
  onNavigate,
}) {
  const isEs = lang === 'es';
  const meta = catalog.lessons.find(l => l.id === lessonId) || catalog.lessons[0];
  const metaIndex = catalog.lessons.findIndex(l => l.id === meta.id);
  const prevMeta = metaIndex > 0 ? catalog.lessons[metaIndex - 1] : null;
  const nextMeta = metaIndex + 1 < catalog.lessons.length ? catalog.lessons[metaIndex + 1] : null;

  const [lesson, setLesson] = useState(null);
  const [flowAdapters, setFlowAdapters] = useState(null);
  const [diagrams, setDiagrams] = useState([]);
  const [diagramsEs, setDiagramsEs] = useState(null);
  const [verificationEntry, setVerificationEntry] = useState(null);
  const [alignedQuestions, setAlignedQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [step, setStep] = useState(0);
  const [fullView, setFullView] = useState(false);
  const [quickChoice, setQuickChoice] = useState(null);
  const [showExercise, setShowExercise] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef(null);

  useEffect(() => () => { if (copyTimer.current) clearTimeout(copyTimer.current); }, []);

  const loadLessonAll = () => {
    let alive = true;
    setLoading(true);
    setLoadError('');
    setStep(0);
    setQuickChoice(null);
    setShowExercise(false);

    Promise.all([
      fetchData(`lessons/domain-${meta.domain}.json`),
      isEs ? fetchData(`es/lessons/domain-${meta.domain}.json`).catch(() => null) : Promise.resolve(null),
      fetchData('diagrams.json').catch(() => []),
      isEs ? fetchData('es/diagrams.json').catch(() => null) : Promise.resolve(null),
      fetchData(`questions/domain-${meta.domain}.json`).catch(() => []),
      fetchData(`imported/domain-${meta.domain}.json`).catch(() => []),
      fetchData('imported-review.json').catch(() => ({ items: {} })),
      fetchData('verification-log.json').catch(() => []),
      isEs ? fetchData(`es/questions/domain-${meta.domain}.json`).catch(() => null) : Promise.resolve(null),
      isEs ? fetchData(`es/imported/domain-${meta.domain}.json`).catch(() => null) : Promise.resolve(null),
      import('../components/FlowCanvas.jsx'),
    ])
      .then(([domainLessons, esOverlay, dgs, esDgs, authoredQs, importedQs, impRev, vlog, esAuthQs, esImpQs, flowMod]) => {
        if (!alive) return;
        const found = domainLessons.find(l => l.id === meta.id) || meta;
        const localized = isEs ? localizeLesson(found, esOverlay) : found;
        setLesson(localized);
        setDiagrams(dgs || []);
        setDiagramsEs(esDgs);
        setFlowAdapters({
          diagramSpecToFlow: flowMod.diagramSpecToFlow,
          lessonDiagramToFlow: flowMod.lessonDiagramToFlow,
        });

        const matchingLogs = (vlog || []).filter(v => v.kind === 'lesson' && v.topic === meta.id);
        setVerificationEntry(matchingLogs.length ? matchingLogs[matchingLogs.length - 1] : null);

        const revMap = impRev?.items || {};
        const matchedAuthored = (authoredQs || [])
          .filter(q => q.lesson === meta.id)
          .map(q => (isEs ? localizeQuestion(q, esAuthQs) : q));

        const matchedImported = (importedQs || [])
          .map(q => {
            const rv = revMap[q.id];
            return rv ? { ...q, lesson: rv.lesson, examRelevance: rv.examRelevance, modernEquivalent: rv.modernEquivalent, retiredReason: rv.retiredReason, displayChoices: rv.displayChoices } : q;
          })
          .filter(q => q.lesson === meta.id && q.examRelevance !== 'retired')
          .map(q => (isEs ? localizeQuestion(q, esImpQs) : q));

        setAlignedQuestions([...matchedAuthored, ...matchedImported]);
      })
      .catch(err => {
        if (alive) setLoadError(err.message || 'Load error');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => { alive = false; };
  };

  useEffect(() => loadLessonAll(), [meta.id, meta.domain, isEs]);

  const flowData = useMemo(() => {
    if (!lesson || !flowAdapters) return null;
    const directSpec = diagrams.find(d => d.id === lesson.id || d.id === `lesson-${lesson.id}`);
    if (directSpec) {
      const locSpec = isEs ? localizeDiagram(directSpec, diagramsEs) : directSpec;
      return flowAdapters.diagramSpecToFlow(locSpec);
    }
    if (lesson.block?.diagram) return flowAdapters.lessonDiagramToFlow(lesson.block.diagram);
    return null;
  }, [lesson, diagrams, diagramsEs, isEs, flowAdapters]);

  const completed = (progress.completed || []).includes(meta.id);
  const badgeColor = DOMAIN_BADGE_COLORS[meta.domain] || '#1d4ed8';

  if (loadError) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-rose-600/40 bg-rose-500/10 p-8 text-center">
        <p className="text-sm font-semibold text-rose-800 dark:text-rose-200">{copy.errorLoad} ({loadError})</p>
        <button type="button" onClick={loadLessonAll} className="mt-3 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white">
          {copy.retry}
        </button>
      </div>
    );
  }

  if (loading || !lesson) {
    return (
      <div className="flex min-h-[45vh] items-center justify-center text-sm text-[var(--fg-muted)]">
        {copy.loading}
      </div>
    );
  }

  const showStep = idx => fullView || step === idx;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(lesson.code);
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-20">
      {/* Top Breadcrumb + Mode & Completion Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate(`#learn?domain=${meta.domain}`)}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)]"
        >
          <ArrowLeft className="h-4 w-4" />
          D{meta.domain} · {meta.objective}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFullView(v => !v)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--fg)] hover:border-blue-600/50"
          >
            <Layers className="h-3.5 w-3.5" />
            {fullView ? copy.learn.stepMode : copy.learn.fullMode}
          </button>
          <button
            type="button"
            onClick={() => onToggleComplete(meta.id)}
            aria-pressed={completed}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              completed
                ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                : 'border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)] hover:border-emerald-700'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {completed ? copy.learn.doneLabel : copy.learn.markDone}
          </button>
        </div>
      </div>

      {/* Lesson Hero Header */}
      <header className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded-md px-2.5 py-0.5 font-mono text-xs font-medium text-white"
            style={{ backgroundColor: badgeColor }}
          >
            {lesson.objective}
          </span>
          <span className="text-xs font-medium text-[var(--fg-muted)]">
            {lesson.minutes} min · {alignedQuestions.length} {copy.home.activeQs}
          </span>
        </div>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[var(--fg)] sm:text-3xl">
          {lesson.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)] sm:text-base">{lesson.lead}</p>

        {/* 4-Step Studio Bar */}
        {!fullView && (
          <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-1.5 sm:grid-cols-4">
            {copy.learn.steps.map((label, idx) => {
              const active = step === idx;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setStep(idx)}
                  className={`relative min-h-[36px] rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    active ? 'text-white' : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  {active && (
                    <m.span
                      layoutId="lesson-step-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-blue-700"
                    />
                  )}
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>
        )}
      </header>

      <AnimatePresence mode="wait">
        <m.div
          key={fullView ? 'full' : `step-${step}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
          className="space-y-6"
        >
          {/* STEP 1: Live Interactive Architecture Canvas + Manim Video */}
          {showStep(0) && (
            <section className="space-y-4">
              {flowData && flowData.nodes.length > 0 && (
                <Suspense
                  fallback={
                    <div className="flex h-[340px] items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--fg-muted)]">
                      {copy.loading}
                    </div>
                  }
                >
                  <FlowCanvas
                    nodes={flowData.nodes}
                    edges={flowData.edges}
                    steps={flowData.steps}
                    height={340}
                    copy={copy}
                    resetKey={`${meta.id}-${lang}`}
                    footerText={flowData.description}
                  />
                </Suspense>
              )}

              {lesson.block?.video && (
                <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[var(--fg)]">{lesson.block.video.title}</span>
                    <span className="font-mono text-[11px] text-[var(--fg-muted)]">
                      {isEs ? 'Clip visual · subtítulos EN/ES' : 'Visual clip · EN/ES captions'}
                    </span>
                  </div>
                  <video
                    controls
                    playsInline
                    preload="metadata"
                    poster={`./${lesson.block.video.poster}`}
                    width={lesson.block.video.width}
                    height={lesson.block.video.height}
                    className="w-full max-w-2xl rounded-xl border border-[var(--border)] bg-slate-950"
                  >
                    <source src={`./${lesson.block.video.src}`} type="video/webm" />
                    {(lesson.block.video.tracks || []).map(tr => {
                      const trackLang = tr.lang || tr.srclang || 'en';
                      return (
                        <track
                          key={trackLang}
                          kind="captions"
                          src={`./${tr.src}`}
                          srcLang={trackLang}
                          label={tr.label}
                          default={trackLang === lang}
                        />
                      );
                    })}
                  </video>
                  <p className="mt-2 text-xs text-[var(--fg-muted)]">{lesson.block.video.description}</p>
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-blue-600/30 bg-blue-500/[0.06] p-5">
                  <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-blue-800 uppercase dark:text-blue-300">
                    <Sparkles className="h-4 w-4" />
                    {copy.learn.keyFact}
                  </div>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-[var(--fg)]">
                    {lesson.block?.keyFact || lesson.briefing?.takeaway}
                  </p>
                </div>

                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                  <div className="text-xs font-bold tracking-wide text-[var(--fg-muted)] uppercase">
                    {copy.learn.whyItMatters}
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--fg)]">
                    {lesson.briefing?.whyItMatters}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* STEP 2: Core Mental Model, Interactive Simulator & Code */}
          {showStep(1) && (
            <section className="space-y-5">
              <LessonMiniSimulator key={meta.id} lessonId={lesson.id} lang={lang} />
              {(lesson.id === 'warehouse-model' || lesson.id === 'warehouse-economics' || lesson.id === 'materialized-freshness') && (
                <BigQueryBlockPlayground lang={lang} />
              )}
              {(lesson.id === 'event-time' || lesson.id === 'streaming-semantics' || lesson.id === 'pubsub-contracts') && (
                <StreamingWatermarkPlayground lang={lang} />
              )}

              <div className="grid gap-4 md:grid-cols-2">
                {(lesson.sections || []).map((sec, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-700/12 font-mono text-xs font-medium text-blue-800 dark:bg-blue-400/15 dark:text-blue-300">
                        {idx + 1}
                      </span>
                      <h2 className="text-sm font-bold text-[var(--fg)]">{sec.title}</h2>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--fg-muted)]">{sec.body}</p>
                  </div>
                ))}
              </div>

              {lesson.code && (
                <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-slate-950">
                  <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2 text-xs text-slate-300">
                    <span className="font-mono font-medium">Reference snippet</span>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="inline-flex min-h-[28px] items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-100 hover:bg-slate-700"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? copy.learn.copied : copy.learn.copyCode}
                    </button>
                  </div>
                  <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-slate-100">
                    <code>{lesson.code}</code>
                  </pre>
                </div>
              )}
            </section>
          )}

          {/* STEP 3: Exam Trap, Quick Check & Applied Reasoning */}
          {showStep(2) && (
            <section className="space-y-5">
              <div className="rounded-2xl border border-amber-700/40 bg-amber-500/[0.08] p-5">
                <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-amber-900 uppercase dark:text-amber-300">
                  <AlertTriangle className="h-4 w-4" />
                  {copy.learn.examTrap}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[var(--fg)]">{lesson.trap}</p>
              </div>

              {lesson.block?.check && (
                <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs">
                  <div className="text-xs font-bold tracking-wide text-blue-700 uppercase dark:text-blue-400">
                    {copy.learn.quickCheck}
                  </div>
                  <p className="text-sm font-semibold text-[var(--fg)]">{lesson.block.check.question}</p>
                  <div className="space-y-2">
                    {lesson.block.check.choices.map((ch, idx) => {
                      const picked = quickChoice === idx;
                      const revealed = quickChoice !== null;
                      let cls = 'border-[var(--border)] bg-[var(--bg)] hover:border-blue-600/50';
                      if (revealed) {
                        if (ch.correct) cls = 'border-emerald-700 bg-emerald-500/12';
                        else if (picked) cls = 'border-rose-700 bg-rose-500/12';
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setQuickChoice(idx)}
                          className={`w-full rounded-xl border p-3.5 text-left text-xs transition ${cls}`}
                        >
                          <div className="font-semibold text-[var(--fg)]">{ch.text}</div>
                          {revealed && (
                            <div className="mt-1 text-[11px] leading-relaxed text-[var(--fg-muted)]">{ch.why}</div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {lesson.exercise && (
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs">
                  <div className="text-xs font-bold tracking-wide text-[var(--fg-muted)] uppercase">
                    {copy.learn.exercise}
                  </div>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-[var(--fg)]">
                    {lesson.exercise.prompt}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowExercise(v => !v)}
                    className="mt-3 min-h-[36px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2 text-xs font-semibold text-[var(--fg)] hover:border-blue-600"
                  >
                    {showExercise ? copy.learn.hideAnswer : copy.learn.revealAnswer}
                  </button>
                  {showExercise && (
                    <div className="mt-4 space-y-2 border-t border-[var(--border)] pt-4 text-xs leading-relaxed text-[var(--fg)]">
                      <p className="font-medium">{lesson.exercise.answer}</p>
                      <ul className="list-disc space-y-1 pl-5 text-[var(--fg-muted)]">
                        {lesson.exercise.checkpoints.map((cp, i) => (
                          <li key={i}>{cp}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* STEP 4: Real Aligned Exam Questions for THIS Lesson */}
          {showStep(3) && (
            <section className="space-y-4">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--fg)]">
                  <HelpCircle className="h-5 w-5 text-blue-700 dark:text-blue-400" />
                  {copy.learn.alignedTitle} ({alignedQuestions.length})
                </h2>
                <p className="mt-1 text-xs text-[var(--fg-muted)]">{copy.learn.alignedSub}</p>
              </div>
              <InlineLessonQuestions
                key={meta.id}
                questions={alignedQuestions}
                assets={catalog.assets}
                lang={lang}
                copy={copy}
                onRecordAttempt={onRecordAttempt}
                onNavigate={onNavigate}
              />
            </section>
          )}
        </m.div>
      </AnimatePresence>

      {/* Stepper Next Action */}
      {!fullView && (
        <div className="flex items-center justify-between border-t border-[var(--border)] pt-4">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep(s => Math.max(0, s - 1))}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--fg)] disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {copy.canvas.prev}
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep(s => Math.min(3, s + 1))}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
            >
              {copy.learn.steps[step + 1]}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (!completed) onToggleComplete(meta.id);
                if (nextMeta) onNavigate(`#learn/${nextMeta.id}`);
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <CheckCircle2 className="h-4 w-4" />
              {nextMeta ? `${copy.learn.nextLesson}: ${nextMeta.objective}` : copy.learn.doneLabel}
            </button>
          )}
        </div>
      )}

      {/* Official References + Verification Log Date + Previous/Next Lesson */}
      <footer className="space-y-4 border-t border-[var(--border)] pt-6">
        <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--fg-muted)]">
              <BookOpen className="h-3.5 w-3.5" />
              {copy.learn.references}
            </div>
            {verificationEntry && (
              <div className="inline-flex items-center gap-1 text-[11px] text-emerald-800 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                {isEs
                  ? `Verificado el ${verificationEntry.checkedOn} (${verificationEntry.result})`
                  : `Checked ${verificationEntry.checkedOn} (${verificationEntry.result})`}
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {(lesson.references || []).map(refId => {
              const src = catalog.sources[refId];
              if (!src) return null;
              return (
                <a
                  key={refId}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-blue-700 hover:border-blue-600 dark:text-blue-400"
                >
                  {src.title}
                  <ExternalLink className="h-3 w-3" />
                </a>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          {prevMeta ? (
            <button
              type="button"
              onClick={() => onNavigate(`#learn/${prevMeta.id}`)}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--fg)] hover:border-blue-600/50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {prevMeta.objective} · {prevMeta.title}
            </button>
          ) : <div />}

          {nextMeta && (
            <button
              type="button"
              onClick={() => onNavigate(`#learn/${nextMeta.id}`)}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--fg)] hover:border-blue-600/50"
            >
              {nextMeta.objective} · {nextMeta.title}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
