import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Search,
  Archive,
  RefreshCw,
  BookOpen,
  ZoomIn,
  X,
  FileText,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Shuffle,
  CalendarClock,
  Info,
  Lightbulb,
} from 'lucide-react';
import {
  byObjective,
  applyImportedReview,
  esStudyNote,
  fetchData,
  localizeQuestion,
  equalAnswers,
  extractHtmlImages,
  localDateStr,
} from '../store.js';
import { buildSocraticHints } from '../tutorHints.js';
import { DOMAIN_NAMES_ES } from '../i18n.js';
import { RichText } from '../components/Terms.jsx';
import { isReserved, seenIds } from '../mock.js';
import { KeyCheck } from '../components/KeyCheck.jsx';

function isTinyPlaceholder(meta) {
  return Boolean(meta && meta.width > 0 && meta.height > 0 && meta.width <= 20 && meta.height <= 20);
}

function imageAltText(file, assets, fallbackLabel) {
  const tr = assets?.[file]?.transcription;
  if (tr?.kind === 'text' && tr.text) {
    const first = tr.text.split('\n')[0].trim().slice(0, 90);
    return first || fallbackLabel;
  }
  if (tr?.kind === 'table' && tr.title) return tr.title;
  return fallbackLabel;
}

function ImageAttachment({ file, assets, label, isEs, copy, onZoom }) {
  const [openTx, setOpenTx] = useState(false);
  const meta = assets?.[file];
  if (isTinyPlaceholder(meta)) return null;
  const alt = imageAltText(file, assets, label);
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2">
      <img
        src={`./assets/images/${file}`}
        alt={alt}
        width={meta?.width || 800}
        height={meta?.height || 450}
        className="max-h-56 w-auto rounded-lg object-contain"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={e => { e.stopPropagation(); onZoom({ src: `./assets/images/${file}`, alt }); }}
          className="inline-flex min-h-[28px] items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline dark:text-blue-400"
        >
          <ZoomIn className="h-3.5 w-3.5" />
          {copy.practice.zoomImage}
        </button>
        {meta?.transcription && (
          <button
            type="button"
            onClick={e => { e.stopPropagation(); setOpenTx(v => !v); }}
            className="inline-flex min-h-[28px] items-center gap-1 text-[11px] font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            <FileText className="h-3.5 w-3.5" />
            {openTx ? copy.practice.hideTranscript : copy.practice.showTranscript}
          </button>
        )}
      </div>
      {openTx && meta?.transcription && (
        <div className="mt-2 max-w-xl rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 font-mono text-[11px] whitespace-pre-wrap text-[var(--fg)]">
          {meta.transcription.kind === 'text'
            ? meta.transcription.text
            : (meta.transcription.groups || [])
                .map(g => `${g.row} (${g.name}): ${g.components.map(c => c.join(' | ')).join(', ')}`)
                .join('\n')}
        </div>
      )}
    </div>
  );
}

function deterministicShuffle(list, seed) {
  const arr = [...list];
  let s = seed || 1;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function PracticeView({
  initialQuestionId,
  initialDomain,
  catalog,
  progress,
  lang,
  copy,
  paletteOpen,
  onRecordAttempt,
  onToggleBookmark,
  onNavigate,
}) {
  const isEs = lang === 'es';
  const [scope, setScope] = useState('active'); // active | due | all | archived | authored | bookmarked | missed
  const [domain, setDomain] = useState(initialDomain || 0);
  const [lessonFilter, setLessonFilter] = useState('');
  const [query, setQuery] = useState('');
  const [shuffleSeed, setShuffleSeed] = useState(0); // 0 = sequential, >0 = interleaved mixed order
  const [catalogSearch, setCatalogSearch] = useState(null);
  const [esTitles, setEsTitles] = useState(null);
  const [currentId, setCurrentId] = useState(initialQuestionId || '');
  const [fullQ, setFullQ] = useState(null);
  const [origQ, setOrigQ] = useState(null);
  const [showOriginalEn, setShowOriginalEn] = useState(false);
  const [loadingQ, setLoadingQ] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [selected, setSelected] = useState([]);
  const [checked, setChecked] = useState(false);
  const [hintLevel, setHintLevel] = useState(0);
  const [zoomedImg, setZoomedImg] = useState(null);

  useEffect(() => {
    if (initialQuestionId) {
      setCurrentId(initialQuestionId);
      const meta = catalog.questions.find(q => q.id === initialQuestionId);
      if (meta?.examRelevance === 'retired') setScope('all');
    }
  }, [initialQuestionId, catalog.questions]);

  useEffect(() => {
    if (isEs && !esTitles) {
      fetchData('es/titles.json').then(setEsTitles).catch(() => {});
    }
  }, [isEs, esTitles]);

  useEffect(() => {
    if (query.trim() && !catalogSearch) {
      fetchData('imported/catalog.json')
        .then(items => setCatalogSearch(Object.fromEntries(items.map(i => [i.id, i.search || '']))))
        .catch(() => {});
    }
  }, [query, catalogSearch]);

  const today = localDateStr();
  const bookmarkSet = useMemo(() => new Set(progress.bookmarks || []), [progress.bookmarks]);
  const missedSet = useMemo(() => {
    const latest = {};
    for (const a of progress.attempts || []) latest[a.id] = a.correct;
    return new Set(Object.entries(latest).filter(([, ok]) => !ok).map(([id]) => id));
  }, [progress.attempts]);

  const dueSet = useMemo(() => {
    const srs = progress.srs || {};
    return new Set(
      Object.entries(srs)
        .filter(([, card]) => card && card.due && card.due <= today)
        .map(([id]) => id),
    );
  }, [progress.srs, today]);

  const practiceQuestions = useMemo(() => {
    const seen = seenIds(progress);
    return catalog.questions.filter(q => !isReserved(q, seen));
  }, [catalog.questions, progress.attempts, progress.mockSeen]);

  const counts = useMemo(() => {
    let active = 0;
    let archived = 0;
    let authored = 0;
    for (const q of practiceQuestions) {
      if (q.origin === 'authored' && q.examRelevance !== 'retired') authored++;
      if (q.examRelevance === 'retired') archived++;
      else active++;
    }
    return { active, archived, authored, all: practiceQuestions.length };
  }, [practiceQuestions]);

  const filtered = useMemo(() => {
    const qNorm = query.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const list = practiceQuestions.filter(item => {
      if (scope === 'active' && item.examRelevance === 'retired') return false;
      if (scope === 'due' && !dueSet.has(item.id)) return false;
      if (scope === 'archived' && item.examRelevance !== 'retired') return false;
      if (scope === 'authored' && (item.origin !== 'authored' || item.examRelevance === 'retired')) return false;
      if (scope === 'bookmarked' && !bookmarkSet.has(item.id)) return false;
      if (scope === 'missed' && !missedSet.has(item.id)) return false;
      if (domain && item.domain !== domain) return false;
      if (lessonFilter && item.lesson !== lessonFilter) return false;
      if (qNorm) {
        const hay = `${item.id} ${item.number || ''} ${item.text || ''} ${item.modernEquivalent || ''} ${catalogSearch?.[item.id] || ''}`.toLowerCase();
        if (!hay.includes(qNorm)) return false;
      }
      return true;
    });
    return shuffleSeed > 0 ? deterministicShuffle(list, shuffleSeed) : list;
  }, [practiceQuestions, scope, domain, lessonFilter, query, bookmarkSet, missedSet, dueSet, catalogSearch, shuffleSeed]);

  const currentIdx = useMemo(() => {
    if (!filtered.length) return -1;
    const i = filtered.findIndex(q => q.id === currentId);
    return i >= 0 ? i : 0;
  }, [filtered, currentId]);

  const activeMeta = currentIdx >= 0 ? filtered[currentIdx] : null;

  const loadCurrentQuestion = useCallback(() => {
    if (!activeMeta) {
      setFullQ(null);
      setOrigQ(null);
      return () => {};
    }
    let alive = true;
    setLoadingQ(true);
    setLoadError('');
    setSelected([]);
    setChecked(false);
    setHintLevel(0);

    const file = activeMeta.origin === 'authored'
      ? `questions/domain-${activeMeta.domain}.json`
      : `imported/domain-${activeMeta.domain}.json`;
    const esFile = activeMeta.origin === 'authored'
      ? `es/questions/domain-${activeMeta.domain}.json`
      : `es/imported/domain-${activeMeta.domain}.json`;

    const isImp = activeMeta.origin === 'imported';
    const noteFile = `imported-explain/domain-${activeMeta.domain}.json`;

    Promise.all([
      fetchData(file),
      isImp ? fetchData('imported-review.json').catch(() => ({ items: {} })) : Promise.resolve(null),
      isEs ? fetchData(esFile).catch(() => null) : Promise.resolve(null),
      isImp ? fetchData(noteFile).catch(() => null) : Promise.resolve(null),
      isEs && isImp ? fetchData(`es/${noteFile}`).catch(() => null) : Promise.resolve(null),
    ])
      .then(([list, impRev, esOv, enNotes, esNotes]) => {
        if (!alive) return;
        const found = list.find(x => x.id === activeMeta.id);
        if (!found) {
          setLoadError('Question record not found.');
          return;
        }
        const rv = impRev?.items?.[found.id];
        const rvEn = rv ? { ...rv, ...(enNotes?.[found.id] || {}) } : null;
        const esRv = esStudyNote(esNotes?.[found.id]);
        const origEn = rvEn ? applyImportedReview(found, rvEn, null, false) : found;
        const localized = isEs
          ? (rvEn ? applyImportedReview(localizeQuestion(found, esOv), rvEn, esRv, true) : localizeQuestion(found, esOv))
          : origEn;
        setOrigQ(origEn);
        setShowOriginalEn(false);
        setFullQ(localized);
      })
      .catch(err => {
        if (alive) setLoadError(err.message || 'Failed to load question.');
      })
      .finally(() => {
        if (alive) setLoadingQ(false);
      });

    return () => { alive = false; };
  }, [activeMeta?.id, activeMeta?.origin, activeMeta?.domain, isEs]);

  useEffect(() => loadCurrentQuestion(), [loadCurrentQuestion]);

  const move = useCallback(delta => {
    if (!filtered.length) return;
    const next = Math.max(0, Math.min(filtered.length - 1, currentIdx + delta));
    setCurrentId(filtered[next].id);
  }, [filtered, currentIdx]);

  const toggleChoice = useCallback(letter => {
    if (!fullQ || checked) return;
    const multi = (fullQ.required || 1) > 1;
    if (multi) {
      setSelected(prev => (prev.includes(letter) ? prev.filter(x => x !== letter) : [...prev, letter]));
    } else {
      setSelected([letter]);
    }
  }, [fullQ, checked]);

  const checkAnswer = useCallback(() => {
    if (!fullQ || checked) return;
    const isGradable = fullQ.gradable !== false;
    if (isGradable && !selected.length) return;
    setChecked(true);
    if (isGradable) {
      onRecordAttempt(fullQ, selected, equalAnswers(selected, fullQ.answer));
    }
  }, [fullQ, selected, checked, onRecordAttempt]);

  // Clean keyboard shortcuts with modifier, editable, modal, and Escape guards
  useEffect(() => {
    const onKey = e => {
      if (zoomedImg) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setZoomedImg(null);
        }
        return;
      }
      if (paletteOpen || e.target?.closest?.('[aria-haspopup="dialog"], [popover]')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;
      if (!fullQ) return;
      if (['1', '2', '3', '4', '5'].includes(e.key)) {
        const ch = fullQ.choices[Number(e.key) - 1];
        if (ch) toggleChoice(ch.letter);
      } else if (e.key === 'Enter' && (selected.length || fullQ.gradable === false) && !checked) {
        checkAnswer();
      } else if (e.key === 'ArrowRight' || e.key === 'n') {
        move(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'p') {
        move(-1);
      } else if (e.key === 'b') {
        onToggleBookmark(fullQ.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomedImg, paletteOpen, fullQ, selected, checked, toggleChoice, checkAnswer, move, onToggleBookmark]);

  const displayQ = showOriginalEn && origQ ? origQ : fullQ;
  const stemImages = useMemo(() => (displayQ ? extractHtmlImages(displayQ.html) : []), [displayQ]);
  const linkedLesson = displayQ ? catalog.lessons.find(l => l.id === displayQ.lesson) : null;
  const localizedLinkedLesson = useMemo(() => {
    if (!linkedLesson) return null;
    if (!isEs || !esTitles?.[linkedLesson.id]) return linkedLesson;
    const ov = esTitles[linkedLesson.id];
    return {
      ...linkedLesson,
      title: ov.title?.es || linkedLesson.title,
      lead: ov.lead?.es || linkedLesson.lead,
    };
  }, [linkedLesson, isEs, esTitles]);
  const socraticHints = useMemo(
    () => buildSocraticHints(displayQ, localizedLinkedLesson, lang),
    [displayQ, localizedLinkedLesson, lang],
  );
  const isGradable = displayQ ? displayQ.gradable !== false : true;
  const isCorrect = displayQ && checked && isGradable && equalAnswers(selected, displayQ.answer);
  const bookmarked = displayQ && bookmarkSet.has(displayQ.id);
  const sourceDiffers =
    displayQ &&
    displayQ.origin === 'imported' &&
    Array.isArray(displayQ.sourceAnswer) &&
    displayQ.sourceAnswer.length > 0 &&
    !equalAnswers(displayQ.sourceAnswer, displayQ.answer);
  const srsCard = displayQ ? progress.srs?.[displayQ.id] : null;

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-20">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--fg)] sm:text-3xl">
            {copy.practice.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">{copy.practice.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setShuffleSeed(s => (s > 0 ? 0 : Date.now() % 100000))}
          aria-pressed={shuffleSeed > 0}
          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
            shuffleSeed > 0
              ? 'border-violet-700 bg-violet-700 text-white'
              : 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:border-blue-600/50'
          }`}
        >
          <Shuffle className="h-3.5 w-3.5" />
          {shuffleSeed > 0
            ? (isEs ? 'Temas mezclados' : 'Topics mixed')
            : (isEs ? 'Mezclar temas' : 'Mix topics')}
        </button>
      </div>

      {/* Scope Pills including Spaced Retrieval "Due today" */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { id: 'active', label: `${copy.practice.scopes.active} (${counts.active})` },
          { id: 'due', label: `${isEs ? 'Repasar hoy' : 'Due today'} (${dueSet.size})`, Icon: CalendarClock },
          { id: 'authored', label: `${copy.practice.scopes.authored} (${counts.authored})` },
          { id: 'archived', label: `${copy.practice.scopes.archived} (${counts.archived})` },
          { id: 'all', label: copy.practice.scopes.all },
          { id: 'bookmarked', label: `${copy.practice.scopes.bookmarked} (${bookmarkSet.size})` },
          { id: 'missed', label: `${copy.practice.scopes.missed} (${missedSet.size})` },
        ].map(s => (
          <button
            key={s.id}
            type="button"
            onClick={() => setScope(s.id)}
            aria-pressed={scope === s.id}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              scope === s.id
                ? 'border-blue-700 bg-blue-700 text-white'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:border-blue-600/50'
            }`}
          >
            {s.Icon && <s.Icon className="h-3.5 w-3.5" />}
            {s.label}
          </button>
        ))}
      </div>

      {/* Localized Domain + Lesson + Search Filter Row */}
      <div className="grid gap-2.5 sm:grid-cols-3">
        <select
          aria-label={isEs ? 'Filtrar por dominio' : 'Filter by domain'}
          value={domain}
          onChange={e => { setDomain(Number(e.target.value)); setLessonFilter(''); }}
          className="min-h-[38px] min-w-0 w-full max-w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
        >
          <option value={0}>{copy.practice.allDomains}</option>
          {catalog.domains.map(d => (
            <option key={d.id} value={d.id}>
              D{d.id} · {(isEs && DOMAIN_NAMES_ES[d.id]?.name) || d.name} ({d.weight}%)
            </option>
          ))}
        </select>

        <select
          aria-label={isEs ? 'Filtrar por lección' : 'Filter by lesson'}
          value={lessonFilter}
          onChange={e => setLessonFilter(e.target.value)}
          className="min-h-[38px] min-w-0 w-full max-w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
        >
          <option value="">{copy.practice.allLessons}</option>
          {byObjective(catalog.lessons)
            .filter(l => !domain || l.domain === domain)
            .map(l => (
              <option key={l.id} value={l.id}>
                {l.objective} · {(isEs && esTitles?.[l.id]?.title?.es) || l.title}
              </option>
            ))}
        </select>

        <div className="relative min-w-0 w-full">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-muted)]" />
          <input
            type="text"
            aria-label={copy.practice.searchPlaceholder}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={copy.practice.searchPlaceholder}
            className="min-h-[38px] min-w-0 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] py-2 pr-3 pl-8 text-xs text-[var(--fg)]"
          />
        </div>
      </div>

      {/* Question Card */}
      {loadError ? (
        <div className="rounded-2xl border border-rose-600/40 bg-rose-500/10 p-8 text-center">
          <p className="text-sm font-semibold text-rose-800 dark:text-rose-200">
            {copy.errorLoad} ({loadError})
          </p>
          <button
            type="button"
            onClick={loadCurrentQuestion}
            className="mt-3 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
          >
            {copy.retry}
          </button>
        </div>
      ) : !filtered.length ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
          <p className="text-sm text-[var(--fg-muted)]">
            {scope === 'due'
              ? (isEs ? 'Hoy no tienes nada que repasar. Responde preguntas y el sitio te dirá cuándo repetirlas.' : 'You have nothing to review today. Answer questions and the site will tell you when to repeat them.')
              : copy.practice.empty}
          </p>
          <button
            type="button"
            onClick={() => { setScope('active'); setDomain(0); setLessonFilter(''); setQuery(''); }}
            className="mt-3 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
          >
            {copy.practice.resetFilters}
          </button>
        </div>
      ) : loadingQ || !displayQ ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center text-xs text-[var(--fg-muted)]">
          {copy.loading}
        </div>
      ) : (
        <article className="space-y-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs sm:p-7">
          {/* Card Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-blue-700 px-2.5 py-0.5 font-mono text-xs font-medium text-white">
                {currentIdx + 1} / {filtered.length}
              </span>
              <span className="rounded-md bg-[var(--surface-2)] px-2.5 py-0.5 font-mono text-xs font-medium text-[var(--fg)]">
                {displayQ.origin === 'authored'
                  ? `${copy.practice.authoredLabel} · ${displayQ.id}`
                  : `${copy.practice.sourceKeyLabel} #${displayQ.number}`}
              </span>
              <span className="rounded-md border border-[var(--border)] px-2 py-0.5 text-[11px] font-semibold text-[var(--fg-muted)]">
                D{displayQ.domain}
              </span>
              {srsCard && (
                <span className="rounded-md bg-emerald-700/12 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300">
                  {isEs ? `Próx. repaso: ${srsCard.due}` : `Next review: ${srsCard.due}`}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isEs && origQ && (
                <button
                  type="button"
                  onClick={() => setShowOriginalEn(v => !v)}
                  aria-pressed={showOriginalEn}
                  className={`min-h-[32px] rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    showOriginalEn
                      ? 'border-blue-700 bg-blue-700 text-white'
                      : 'border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  {showOriginalEn ? 'Ver en español' : 'Ver inglés original'}
                </button>
              )}
              {linkedLesson && (
                <button
                  type="button"
                  onClick={() => onNavigate(`#learn/${linkedLesson.id}`)}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-semibold text-blue-700 hover:border-blue-600 dark:text-blue-400"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  {linkedLesson.objective}
                </button>
              )}
              <button
                type="button"
                onClick={() => onToggleBookmark(displayQ.id)}
                aria-pressed={bookmarked}
                aria-label={isEs ? 'Guardar pregunta' : 'Bookmark question'}
                className={`min-h-[32px] min-w-[32px] rounded-lg border p-1.5 transition ${
                  bookmarked
                    ? 'border-amber-700 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    : 'border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                }`}
              >
                <Bookmark className="h-4 w-4" fill={bookmarked ? 'currentColor' : 'none'} />
              </button>
            </div>
          </div>

          {/* 2026 Relevance Banners + Non-Gradable Review Notice */}
          {displayQ.examRelevance === 'retired' && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-700/40 bg-amber-500/10 p-3.5 text-xs text-amber-950 dark:text-amber-100">
              <Archive className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
              <div>
                <div className="font-bold">{copy.practice.archivedBanner}</div>
                <p className="mt-0.5">{displayQ.retiredReason}</p>
              </div>
            </div>
          )}

          {displayQ.examRelevance === 'renamed' && displayQ.modernEquivalent && (
            <div className="flex items-start gap-2.5 rounded-xl border border-blue-600/35 bg-blue-500/10 p-3.5 text-xs text-blue-950 dark:text-blue-100">
              <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
              <div>
                <span className="font-bold">{copy.practice.renamedBanner}:</span> {displayQ.modernEquivalent}
              </div>
            </div>
          )}

          {!isGradable && (
            <div className="flex items-start gap-2.5 rounded-xl border border-violet-600/35 bg-violet-500/10 p-3.5 text-xs text-violet-950 dark:text-violet-100">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-violet-700 dark:text-violet-300" />
              <div>
                <div className="font-bold">
                  {isEs
                    ? `Pregunta sin puntaje (${displayQ.status || 'disputed'})`
                    : `Question without score (${displayQ.status || 'disputed'})`}
                </div>
                <p className="mt-0.5">
                  {isEs
                    ? 'La respuesta de esta pregunta importada es dudosa o le faltan datos. No cuenta en tu puntaje.'
                    : 'The answer of this imported question is in doubt or some data is missing. It does not count in your score.'}
                </p>
              </div>
            </div>
          )}

          {displayQ.duplicateOf && (
            <div className="text-xs text-[var(--fg-muted)]">
              {copy.practice.duplicateNote}{' '}
              <button
                type="button"
                onClick={() => onNavigate(`#practice/${displayQ.duplicateOf}`)}
                className="font-mono font-medium text-blue-700 underline dark:text-blue-400"
              >
                {displayQ.duplicateOf}
              </button>
            </div>
          )}

          {/* Question Stem */}
          <div className="space-y-3">
            <h2 className="whitespace-pre-line text-base font-bold leading-relaxed text-[var(--fg)] sm:text-lg">
              <RichText text={displayQ.text} />
            </h2>
            {(displayQ.required || 1) > 1 && (
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                {copy.practice.selectN} {displayQ.required} {copy.practice.optionsWord}
              </p>
            )}
          </div>

          {/* Stem-Only Preserved Source Images */}
          {stemImages.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {stemImages.map((file, idx) => (
                <ImageAttachment
                  key={file}
                  file={file}
                  assets={catalog.assets}
                  label={isEs ? `Diagrama del enunciado ${idx + 1}` : `Question stem diagram ${idx + 1}`}
                  isEs={isEs}
                  copy={copy}
                  onZoom={setZoomedImg}
                />
              ))}
            </div>
          )}

          {/* Choices (with per-choice embedded images for imp-243 and imp-44!) */}
          <div className="space-y-2.5">
            {displayQ.choices.map((c, idx) => {
              const picked = selected.includes(c.letter);
              const rightChoice = displayQ.answer.includes(c.letter);
              const displayText = displayQ.displayChoices?.[c.letter] || c.text;
              const choiceImgs = extractHtmlImages(c.html);
              let cls = 'border-[var(--border)] bg-[var(--bg)] hover:border-blue-600/50';
              if (checked) {
                if (rightChoice) cls = 'border-emerald-700 bg-emerald-500/12';
                else if (picked) cls = 'border-rose-700 bg-rose-500/12';
              } else if (picked) {
                cls = 'border-blue-700 bg-blue-700/10 ring-2 ring-blue-600/20';
              }
              return (
                <div
                  key={c.letter}
                  role={checked ? undefined : 'button'}
                  tabIndex={checked ? undefined : 0}
                  onClick={() => toggleChoice(c.letter)}
                  onKeyDown={checked ? undefined : e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleChoice(c.letter);
                    }
                  }}
                  aria-pressed={checked ? undefined : picked}
                  className={`flex w-full ${checked ? '' : 'cursor-pointer'} items-start gap-3 rounded-2xl border p-4 text-left text-sm transition ${cls}`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] font-mono text-xs font-medium">
                    {c.letter}
                  </span>
                  <div className="min-w-0 flex-1 space-y-2">
                    {displayText ? (
                      <div className="whitespace-pre-line leading-relaxed text-[var(--fg)]">{checked ? <RichText text={displayText} /> : displayText}</div>
                    ) : choiceImgs.length > 0 ? (
                      <div className="text-xs font-semibold text-[var(--fg-muted)]">
                        {isEs ? `Opción ${c.letter} (imagen)` : `Option ${c.letter} (diagram)`}
                      </div>
                    ) : null}

                    {choiceImgs.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {choiceImgs.map(file => (
                          <ImageAttachment
                            key={file}
                            file={file}
                            assets={catalog.assets}
                            label={isEs ? `Imagen de opción ${c.letter}` : `Option ${c.letter} diagram`}
                            isEs={isEs}
                            copy={copy}
                            onZoom={setZoomedImg}
                          />
                        ))}
                      </div>
                    )}

                    {checked && c.why && (
                      <div className="text-xs leading-relaxed text-[var(--fg-muted)]"><RichText text={c.why} /></div>
                    )}
                  </div>
                  <span className="hidden font-mono text-[11px] text-[var(--fg-muted)] sm:inline">{idx + 1}</span>
                </div>
              );
            })}
          </div>

          {/* Progressive Socratic Hints (before submitting) */}
          {!checked && socraticHints.length > 0 && (
            <div className="space-y-2.5 rounded-2xl border border-amber-600/30 bg-amber-500/[0.06] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={hintLevel >= socraticHints.length}
                  onClick={() => setHintLevel(n => Math.min(socraticHints.length, n + 1))}
                  className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-amber-700/40 bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-amber-900 hover:border-amber-700 disabled:opacity-50 dark:text-amber-200"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  {hintLevel === 0 ? copy.practice.socraticHint : copy.practice.nextHint}
                </button>
                <span className="font-mono text-[11px] text-[var(--fg-muted)]">
                  {copy.practice.hintsUsed}: {hintLevel}/{socraticHints.length}
                </span>
              </div>
              {hintLevel > 0 && (
                <div className="space-y-2">
                  {socraticHints.slice(0, hintLevel).map(h => (
                    <div
                      key={h.level}
                      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-xs leading-relaxed text-[var(--fg)]"
                    >
                      <div className="font-bold text-amber-900 dark:text-amber-300">{h.title}</div>
                      <p className="mt-0.5 text-[var(--fg-muted)]">{h.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Rationale Reveal (preserving sourceAnswer vs reviewed answer distinctly) */}
          {checked && (
            <div
              className={`space-y-2 rounded-2xl border p-4 text-sm leading-relaxed ${
                !isGradable
                  ? 'border-violet-600/40 bg-violet-500/10 text-violet-950 dark:text-violet-100'
                  : isCorrect
                    ? 'border-emerald-700/40 bg-emerald-500/10 text-emerald-950 dark:text-emerald-100'
                    : 'border-rose-700/40 bg-rose-500/10 text-rose-950 dark:text-rose-100'
              }`}
            >
              <div className="flex items-center gap-2 font-bold">
                {isCorrect ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                {!isGradable
                  ? (isEs ? `Respuesta sin confirmar: ${displayQ.answer.join(', ')}` : `Answer not confirmed: ${displayQ.answer.join(', ')}`)
                  : isCorrect
                    ? `${copy.practice.correct} (${displayQ.answer.join(', ')})`
                    : `${copy.practice.incorrect} · ${displayQ.answer.join(', ')}`}
              </div>

              {sourceDiffers && (
                <div className="rounded-lg border border-amber-700/35 bg-amber-500/12 px-3 py-2 text-xs">
                  <strong>{isEs ? 'Respuesta que traía la pregunta:' : 'Answer that came with the question:'}</strong>{' '}
                  {displayQ.sourceAnswer.join(', ')} ·{' '}
                  <strong>{isEs ? 'Respuesta tras la revisión técnica:' : 'Answer after the technical review:'}</strong>{' '}
                  {displayQ.answer.join(', ')}
                </div>
              )}

              {displayQ.studySummary && (
                <div className="rounded-xl border border-blue-600/25 bg-[var(--surface)]/80 px-3 py-2.5 text-xs leading-relaxed text-[var(--fg)]">
                  <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                    {isEs ? 'Nota de estudio (revisión 2026)' : 'Study note (2026 review)'}
                  </div>
                  <p className="whitespace-pre-line"><RichText text={displayQ.studySummary} /></p>
                </div>
              )}

              {(displayQ.explanation || displayQ.sourceExplanation) && (
                <div className="space-y-1">
                  {displayQ.origin === 'imported' && (
                    <div className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                      {displayQ.explanation
                        ? (isEs ? 'Explicación revisada' : 'Reviewed explanation')
                        : sourceDiffers
                          ? (isEs ? 'Explicación importada, defiende la respuesta original' : 'Imported explanation, it defends the original answer')
                          : (isEs ? 'Explicación importada' : 'Imported explanation')}
                    </div>
                  )}
                  <p className="whitespace-pre-line text-xs leading-relaxed">
                    <RichText text={displayQ.explanation || displayQ.sourceExplanation} />
                  </p>
                </div>
              )}

              <KeyCheck check={displayQ.keyCheck} lang={lang} />

              {displayQ.reviewNote && displayQ.keyCheck?.verdict !== 'confirmed' && (
                <p className="text-xs italic opacity-90">{displayQ.reviewNote}</p>
              )}

              {Array.isArray(displayQ.issues) && displayQ.issues.length > 0 && (
                <p className="font-mono text-[11px] opacity-85">
                  {isEs ? 'Notas de revisión:' : 'Review flags:'} {displayQ.issues.join(', ')}
                </p>
              )}

              {displayQ.origin === 'imported' && displayQ.status && (
                <p className="font-mono text-[11px] opacity-80">
                  {isEs ? 'Etiqueta original:' : 'Original label:'} {displayQ.status}
                </p>
              )}
            </div>
          )}

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIdx <= 0}
                onClick={() => move(-1)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs font-semibold text-[var(--fg)] disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                {copy.practice.prevQ}
              </button>
              <button
                type="button"
                disabled={currentIdx + 1 >= filtered.length}
                onClick={() => move(1)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs font-semibold text-[var(--fg)] disabled:opacity-40"
              >
                {copy.practice.nextQ}
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {!checked ? (
              <button
                type="button"
                disabled={isGradable && !selected.length}
                onClick={checkAnswer}
                className="min-h-[38px] rounded-xl bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-800 disabled:opacity-40"
              >
                {isGradable ? copy.practice.checkAnswer : (isEs ? 'Ver revisión técnica' : 'Show technical review')}
              </button>
            ) : (
              <button
                type="button"
                disabled={currentIdx + 1 >= filtered.length}
                onClick={() => move(1)}
                className="min-h-[38px] rounded-xl bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-800 disabled:opacity-40"
              >
                {copy.practice.nextQ} →
              </button>
            )}
          </div>

          <div className="text-[11px] text-[var(--fg-muted)]">{copy.practice.shortcuts}</div>
        </article>
      )}

      {/* Image Lightbox (closes on backdrop click and Escape) */}
      {zoomedImg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
          onClick={() => setZoomedImg(null)}
          role="dialog"
          aria-modal="true"
          aria-label={zoomedImg.alt}
        >
          <div className="relative max-h-[90vh] max-w-4xl overflow-auto rounded-2xl bg-[var(--surface)] p-3" onClick={e => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setZoomedImg(null)}
              aria-label={isEs ? 'Cerrar imagen' : 'Close image'}
              className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900/90 text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <img src={zoomedImg.src} alt={zoomedImg.alt} width="1200" height="720" className="max-h-[82vh] w-auto rounded-lg" />
          </div>
        </div>
      )}
    </div>
  );
}
