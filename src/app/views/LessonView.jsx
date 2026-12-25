import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { m, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  ExternalLink,
  HelpCircle,
  Sparkles,
  Layers,
  ShieldCheck,
  Lightbulb,
  Scale,
  Zap,
} from 'lucide-react';
import {
  applyImportedReview,
  esStudyNote,
  fetchData,
  importedDomainsFor,
  localizeLesson,
  localizeQuestion,
  localizeDiagram,
  equalAnswers,
  extractHtmlImages,
  DOMAIN_BADGE_COLORS,
} from '../store.js';
import { buildSocraticHints, localizeComparison } from '../tutorHints.js';
import {
  BigQueryBlockPlayground,
  StreamingWatermarkPlayground,
  LessonMiniSimulator,
} from '../components/Playgrounds.jsx';
import { NewWords, RichText } from '../components/Terms.jsx';
import { KeyCheck } from '../components/KeyCheck.jsx';
import { usesSql } from '../terms.js';
import MentalModelStudio from '../components/MentalModelStudio.jsx';

const FlowCanvas = lazy(() => import('../components/FlowCanvas.jsx'));

/* Reusable decision comparison card (used in Step 2, Full Reading, and 5-Min Cram) */
function DecisionTableCard({ lesson, comparisons, copy }) {
  const hasDecision = Boolean(lesson?.decision);
  const hasComparisons = Array.isArray(comparisons) && comparisons.length > 0;
  if (!hasDecision && !hasComparisons) return null;

  return (
    <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs">
      <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-blue-700 uppercase dark:text-blue-400">
        <Scale className="h-4 w-4" />
        {copy.learn.decisionTitle}
      </div>

      {hasDecision && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 text-xs">
            <div className="font-bold text-[var(--fg-muted)]">{copy.learn.decisionUseCase}</div>
            <p className="mt-1 leading-relaxed text-[var(--fg)]">{lesson.decision.useCase}</p>
          </div>
          <div className="rounded-xl border border-emerald-700/30 bg-emerald-500/[0.06] p-3.5 text-xs">
            <div className="font-bold text-emerald-800 dark:text-emerald-300">{copy.learn.decisionAdvantage}</div>
            <p className="mt-1 leading-relaxed text-[var(--fg)]">{lesson.decision.advantage}</p>
          </div>
          <div className="rounded-xl border border-amber-700/30 bg-amber-500/[0.06] p-3.5 text-xs">
            <div className="font-bold text-amber-900 dark:text-amber-300">{copy.learn.decisionLimitation}</div>
            <p className="mt-1 leading-relaxed text-[var(--fg)]">{lesson.decision.limitation}</p>
          </div>
        </div>
      )}

      {hasComparisons &&
        comparisons.map(cmp => (
          <div key={cmp.id} className="space-y-2.5 border-t border-[var(--border)] pt-3 first:border-t-0 first:pt-0">
            <div>
              <div className="text-sm font-bold text-[var(--fg)]">{cmp.title}</div>
              <p className="mt-0.5 text-xs text-[var(--fg-muted)]"><RichText text={cmp.quickRule} /></p>
            </div>
            <div className="grid gap-2.5 md:grid-cols-3">
              {cmp.options.map(opt => (
                <div key={opt.name} className="space-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 text-xs">
                  <div className="font-bold text-[var(--fg)]">{opt.name}</div>
                  <p className="leading-relaxed text-[var(--fg)]">
                    <strong className="text-emerald-800 dark:text-emerald-300">{copy.learn.chooseWhen}:</strong> <RichText text={opt.chooseWhen} />
                  </p>
                  <p className="leading-relaxed text-[var(--fg-muted)]">
                    <strong className="text-amber-900 dark:text-amber-300">{copy.learn.beCarefulWhen}:</strong> <RichText text={opt.beCarefulWhen} />
                  </p>
                </div>
              ))}
            </div>
          </div>
        ))}
    </div>
  );
}

/* Reusable 3-choice lesson quick check (used in Step 3 and 5-Min Cram) */
function QuickCheckCard({ lesson, quickChoice, onPick, copy }) {
  if (!lesson?.block?.check) return null;
  return (
    <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs">
      <div className="text-xs font-bold tracking-wide text-blue-700 uppercase dark:text-blue-400">
        {copy.learn.quickCheck}
      </div>
      <p className="text-sm font-semibold text-[var(--fg)]"><RichText text={lesson.block.check.question} /></p>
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
            <div key={idx} className={`rounded-xl border text-xs transition ${cls}`}>
              <button
                type="button"
                onClick={() => onPick(idx)}
                className={`w-full rounded-xl px-3.5 pt-3.5 text-left font-semibold text-[var(--fg)] ${revealed ? 'pb-1' : 'pb-3.5'}`}
              >
                {ch.text}
              </button>
              {revealed && (
                <div className="px-3.5 pb-3.5 text-[11px] leading-relaxed text-[var(--fg-muted)]"><RichText text={ch.why} /></div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* Splits the questions of a lesson into those a newcomer can answer now and those that need a later lesson. */
function LessonQuestions({ questions, laterIds, copy, ...rest }) {
  const later = questions.filter(q => laterIds.has(q.id));
  const now = questions.filter(q => !laterIds.has(q.id));
  const [showLater, setShowLater] = useState(now.length === 0 && later.length > 0);
  const group = showLater ? later : now;

  return (
    <div className="space-y-4">
      {later.length > 0 && now.length > 0 && (
        <div role="group" aria-label={copy.learn.alignedTitle} className="flex flex-wrap gap-2">
          {[
            [false, copy.learn.forNow, now.length],
            [true, copy.learn.forLater, later.length],
          ].map(([value, label, count]) => (
            <button
              key={label}
              type="button"
              aria-pressed={showLater === value}
              onClick={() => setShowLater(value)}
              className={`min-h-[36px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                showLater === value
                  ? 'border-blue-700 bg-blue-700 text-white'
                  : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)] hover:border-blue-600'
              }`}
            >
              {label} ({count})
            </button>
          ))}
        </div>
      )}
      {showLater && <p className="text-xs text-[var(--fg-muted)]">{copy.learn.laterSub}</p>}
      <InlineLessonQuestions key={String(showLater)} questions={group} copy={copy} {...rest} />
    </div>
  );
}

/* Inline aligned exam practice widget inside Step 4 of every lesson */
function InlineLessonQuestions({ questions, lesson, assets, lang, copy, onRecordAttempt, onNavigate }) {
  const isEs = lang === 'es';
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState([]);
  const [checked, setChecked] = useState(false);
  const [hintLevel, setHintLevel] = useState(0);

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
  const hints = useMemo(() => buildSocraticHints(q, lesson, lang), [q, lesson, lang]);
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

      <p className="whitespace-pre-line text-sm font-semibold leading-relaxed text-[var(--fg)]"><RichText text={q.text} /></p>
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
          const Choice = checked ? 'div' : 'button';
          return (
            <Choice
              key={c.letter}
              type={checked ? undefined : 'button'}
              onClick={() => toggleChoice(c.letter)}
              className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-xs transition ${cls}`}
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] font-mono text-[11px] font-medium">
                {c.letter}
              </span>
              <div className="min-w-0 flex-1 space-y-1.5">
                {displayText && <div className="leading-relaxed text-[var(--fg)]">{checked ? <RichText text={displayText} /> : displayText}</div>}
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
                  <div className="text-[11px] leading-relaxed text-[var(--fg-muted)]"><RichText text={c.why} /></div>
                )}
              </div>
            </Choice>
          );
        })}
      </div>

      {!checked && hints.length > 0 && (
        <div className="space-y-2 rounded-xl border border-amber-600/30 bg-amber-500/[0.06] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={hintLevel >= hints.length}
              onClick={() => setHintLevel(n => Math.min(hints.length, n + 1))}
              className="inline-flex min-h-[30px] items-center gap-1.5 rounded-lg border border-amber-700/40 bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold text-amber-900 hover:border-amber-700 disabled:opacity-50 dark:text-amber-200"
            >
              <Lightbulb className="h-3.5 w-3.5" />
              {hintLevel === 0 ? copy.practice.socraticHint : copy.practice.nextHint}
            </button>
            <span className="font-mono text-[11px] text-[var(--fg-muted)]">
              {copy.practice.hintsUsed}: {hintLevel}/{hints.length}
            </span>
          </div>
          {hintLevel > 0 && (
            <div className="space-y-1.5">
              {hints.slice(0, hintLevel).map(h => (
                <div key={h.level} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-xs leading-relaxed">
                  <div className="font-bold text-amber-900 dark:text-amber-300">{h.title}</div>
                  <p className="mt-0.5 text-[var(--fg-muted)]">{h.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {checked && (
        <div
          className={`space-y-2 rounded-xl border p-4 text-xs leading-relaxed ${
            !isGradable
              ? 'border-violet-600/40 bg-violet-500/10 text-violet-950 dark:text-violet-100'
              : isRight
                ? 'border-emerald-700/40 bg-emerald-500/10 text-emerald-950 dark:text-emerald-100'
                : 'border-amber-700/40 bg-amber-500/10 text-amber-950 dark:text-amber-100'
          }`}
        >
          <div className="font-bold">
            {!isGradable
              ? (isEs ? `Respuesta sin confirmar: ${q.answer.join(', ')}` : `Answer not confirmed: ${q.answer.join(', ')}`)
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
          {q.studySummary && (
            <div className="rounded-lg border border-blue-600/25 bg-[var(--surface)]/80 px-3 py-2 text-[11px] leading-relaxed text-[var(--fg)]">
              <div className="mb-0.5 font-bold tracking-wide text-blue-700 uppercase dark:text-blue-400">
                {copy.practice.studySummary}
              </div>
              <p className="whitespace-pre-line"><RichText text={q.studySummary} /></p>
            </div>
          )}
          {sourceDiffers && !q.explanation && q.sourceExplanation && (
            <div className="font-bold">{isEs ? 'Explicación importada, defiende la clave original' : 'Imported rationale, argues for the source key'}</div>
          )}
          <p className="whitespace-pre-line"><RichText text={q.explanation || q.sourceExplanation} /></p>
          <KeyCheck check={q.keyCheck} lang={lang} />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex gap-2">
          <button
            type="button"
            disabled={idx === 0}
            onClick={() => { setIdx(i => i - 1); setSelected([]); setChecked(false); setHintLevel(0); }}
            className="min-h-[34px] rounded-xl border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--fg)] disabled:opacity-40"
          >
            ← {copy.practice.prevQ}
          </button>
          <button
            type="button"
            disabled={idx + 1 >= questions.length}
            onClick={() => { setIdx(i => i + 1); setSelected([]); setChecked(false); setHintLevel(0); }}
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
              onClick={() => { setIdx(i => i + 1); setSelected([]); setChecked(false); setHintLevel(0); }}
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
  const [comparisons, setComparisons] = useState([]);
  const [comparisonsEs, setComparisonsEs] = useState(null);
  const [verificationEntry, setVerificationEntry] = useState(null);
  const [alignedQuestions, setAlignedQuestions] = useState([]);
  const [laterIds, setLaterIds] = useState(() => new Set());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [step, setStep] = useState(0);
  const [viewMode, setViewMode] = useState('steps'); // steps | cram | full
  const [quickChoice, setQuickChoice] = useState(null);
  const [showExercise, setShowExercise] = useState(false);
  const [esTitles, setEsTitles] = useState(null);
  const titleOf = m => (isEs && esTitles?.[m.id]?.title?.es) || m.title;

  useEffect(() => {
    if (isEs && !esTitles) {
      fetchData('es/titles.json').then(setEsTitles).catch(() => {});
    }
  }, [isEs, esTitles]);

  const loadLessonAll = () => {
    let alive = true;
    setLoading(true);
    setLoadError('');
    setStep(0);
    setQuickChoice(null);
    setShowExercise(false);

    const importedDomains = importedDomainsFor(meta, catalog.questions);
    const loadImported = (folder, fallback) =>
      Promise.all(importedDomains.map(d => fetchData(`${folder}/domain-${d}.json`).catch(() => fallback)));
    const loadOverlay = folder => loadImported(folder, null).then(parts => Object.assign({}, ...parts));

    Promise.all([
      fetchData(`lessons/domain-${meta.domain}.json`),
      isEs ? fetchData(`es/lessons/domain-${meta.domain}.json`).catch(() => null) : Promise.resolve(null),
      fetchData('diagrams.json').catch(() => []),
      isEs ? fetchData('es/diagrams.json').catch(() => null) : Promise.resolve(null),
      fetchData('comparisons.json').catch(() => []),
      isEs ? fetchData('es/comparisons.json').catch(() => null) : Promise.resolve(null),
      fetchData(`questions/domain-${meta.domain}.json`).catch(() => []),
      loadImported('imported', []).then(parts => parts.flat()),
      fetchData('imported-review.json').catch(() => ({ items: {} })),
      loadOverlay('imported-explain'),
      isEs ? loadOverlay('es/imported-explain') : Promise.resolve(null),
      fetchData('verification-log.json').catch(() => []),
      isEs ? fetchData(`es/questions/domain-${meta.domain}.json`).catch(() => null) : Promise.resolve(null),
      isEs ? loadOverlay('es/imported') : Promise.resolve(null),
      import('../components/FlowCanvas.jsx'),
      fetchData('lesson-later.json').catch(() => ({})),
    ])
      .then(([domainLessons, esOverlay, dgs, esDgs, cmps, esCmps, authoredQs, importedQs, impRev, enExplain, esExplain, vlog, esAuthQs, esImpQs, flowMod, later]) => {
        if (!alive) return;
        const found = domainLessons.find(l => l.id === meta.id) || meta;
        const localized = isEs ? localizeLesson(found, esOverlay) : found;
        setLesson(localized);
        setDiagrams(dgs || []);
        setDiagramsEs(esDgs);
        setComparisons(cmps || []);
        setComparisonsEs(esCmps);
        setFlowAdapters({
          diagramSpecToFlow: flowMod.diagramSpecToFlow,
          lessonDiagramToFlow: flowMod.lessonDiagramToFlow,
        });

        const matchingLogs = (vlog || []).filter(v => v.kind === 'lesson' && v.topic === meta.id);
        setVerificationEntry(matchingLogs.length ? matchingLogs[matchingLogs.length - 1] : null);

        const revMap = impRev?.items || {};
        const matchedAuthored = (authoredQs || [])
          .filter(q => q.lesson === meta.id && q.examRelevance !== 'retired' && !q.mockOnly)
          .map(q => (isEs ? localizeQuestion(q, esAuthQs) : q));

        const matchedImported = (importedQs || [])
          .map(q => {
            const rv = revMap[q.id];
            if (!rv) return q;
            const rvEn = { ...rv, ...(enExplain?.[q.id] || {}) };
            const esRv = isEs ? esStudyNote(esExplain?.[q.id]) : null;
            const base = isEs ? localizeQuestion(q, esImpQs) : q;
            return applyImportedReview(base, rvEn, esRv, isEs);
          })
          .filter(q => q.lesson === meta.id && q.examRelevance !== 'retired');

        setAlignedQuestions([...matchedAuthored, ...matchedImported]);
        setLaterIds(new Set(later[meta.id]));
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

  const matchedComparisons = useMemo(() => {
    if (!comparisons?.length) return [];
    return comparisons
      .filter(c => Array.isArray(c.lessons) && c.lessons.includes(meta.id))
      .map(c => (isEs ? localizeComparison(c, comparisonsEs) : c));
  }, [comparisons, comparisonsEs, meta.id, isEs]);

  const partIndex = catalog.route.findIndex(p => p.lessons.includes(meta.id));
  const part = catalog.route[partIndex];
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

  const fullView = viewMode === 'full';
  const cramView = viewMode === 'cram';
  const showStep = idx => fullView || (viewMode === 'steps' && step === idx);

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
          <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-0.5">
            {[
              { id: 'steps', label: copy.learn.stepMode, Icon: Layers },
              { id: 'cram', label: copy.learn.cramMode, Icon: Zap },
              { id: 'full', label: copy.learn.fullMode, Icon: BookOpen },
            ].map(({ id, label, Icon }) => {
              const active = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setViewMode(id)}
                  aria-pressed={active}
                  className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    active ? 'bg-blue-700 text-white' : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
          </div>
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
          <span className="text-xs font-medium text-[var(--fg-muted)]">
            {copy.learn.part} {partIndex + 1} {copy.learn.partOf} {catalog.route.length}: {part.title[isEs ? 'es' : 'en']}
          </span>
        </div>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[var(--fg)] sm:text-3xl">
          {lesson.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)] sm:text-base"><RichText text={lesson.lead} /></p>
        <NewWords lessonId={meta.id} sql={usesSql(lesson)} lang={lang} onNavigate={onNavigate} />

        {/* 4-Step Studio Bar */}
        {viewMode === 'steps' && (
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
          key={cramView ? 'cram' : fullView ? 'full' : `step-${step}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
          className="space-y-6"
        >
          {/* 5-MIN CRAM MODE: Takeaway + Decision Table + Exam Trap + Quick Check */}
          {cramView && (
            <section className="space-y-5">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-blue-600/30 bg-blue-500/[0.06] p-5">
                  <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-blue-800 uppercase dark:text-blue-300">
                    <Sparkles className="h-4 w-4" />
                    {copy.learn.keyFact}
                  </div>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-[var(--fg)]">
                    <RichText text={lesson.block?.keyFact || lesson.briefing?.takeaway} />
                  </p>
                </div>

                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                  <div className="text-xs font-bold tracking-wide text-[var(--fg-muted)] uppercase">
                    {copy.learn.context}
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--fg)]">
                    <RichText text={lesson.briefing?.context} />
                  </p>
                </div>
              </div>

              <DecisionTableCard lesson={lesson} comparisons={matchedComparisons} copy={copy} />

              <div className="rounded-2xl border border-amber-700/40 bg-amber-500/[0.08] p-5">
                <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-amber-900 uppercase dark:text-amber-300">
                  <AlertTriangle className="h-4 w-4" />
                  {copy.learn.examTrap}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[var(--fg)]"><RichText text={lesson.trap} /></p>
              </div>

              <QuickCheckCard lesson={lesson} quickChoice={quickChoice} onPick={setQuickChoice} copy={copy} />

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => { setViewMode('steps'); setStep(3); }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                >
                  {copy.learn.steps[3]}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </section>
          )}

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
                    notes={flowData.notes}
                    selectable={false}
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
                    <RichText text={lesson.block?.keyFact || lesson.briefing?.takeaway} />
                  </p>
                </div>

                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                  <div className="text-xs font-bold tracking-wide text-[var(--fg-muted)] uppercase">
                    {copy.learn.whyItMatters}
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--fg)]">
                    <RichText text={lesson.briefing?.whyItMatters} />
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

              <MentalModelStudio lesson={lesson} lang={lang} copy={copy} fullView={fullView} />
              <DecisionTableCard lesson={lesson} comparisons={matchedComparisons} copy={copy} />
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
                <p className="mt-2 text-sm leading-relaxed text-[var(--fg)]"><RichText text={lesson.trap} /></p>
              </div>

              <QuickCheckCard lesson={lesson} quickChoice={quickChoice} onPick={setQuickChoice} copy={copy} />

              {lesson.exercise && (
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs">
                  <div className="text-xs font-bold tracking-wide text-[var(--fg-muted)] uppercase">
                    {copy.learn.exercise}
                  </div>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-[var(--fg)]">
                    <RichText text={lesson.exercise.prompt} />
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
                      <p className="font-medium"><RichText text={lesson.exercise.answer} /></p>
                      <ul className="list-disc space-y-1 pl-5 text-[var(--fg-muted)]">
                        {lesson.exercise.checkpoints.map((cp, i) => (
                          <li key={i}><RichText text={cp} /></li>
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
              <LessonQuestions
                key={meta.id}
                questions={alignedQuestions}
                laterIds={laterIds}
                lesson={lesson}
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
      {viewMode === 'steps' && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-4">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep(s => Math.max(0, s - 1))}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--fg)] disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {copy.learn.prevStep}
          </button>

          <div className="flex flex-wrap items-center gap-3">
            {step === 2 && lesson.block?.check && quickChoice === null && (
              <span className="text-xs font-medium text-amber-800 dark:text-amber-300">
                {copy.learn.tryCheckNudge}
              </span>
            )}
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
              {prevMeta.objective} · {titleOf(prevMeta)}
            </button>
          ) : <div />}

          {nextMeta && (
            <button
              type="button"
              onClick={() => onNavigate(`#learn/${nextMeta.id}`)}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--fg)] hover:border-blue-600/50"
            >
              {nextMeta.objective} · {titleOf(nextMeta)}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
