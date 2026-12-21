import React, { useEffect, useMemo, useState } from 'react';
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
} from 'lucide-react';
import {
  fetchData,
  localizeQuestion,
  equalAnswers,
} from '../store.js';

function extractImageFiles(q) {
  const htmls = [q?.html || '', ...(q?.choices || []).map(c => c.html || '')];
  const files = new Set();
  for (const h of htmls) {
    for (const m of h.matchAll(/assets\/images\/([^"/]+)"/g)) files.add(m[1]);
  }
  return [...files];
}

export default function PracticeView({
  initialQuestionId,
  catalog,
  progress,
  lang,
  copy,
  onRecordAttempt,
  onToggleBookmark,
  onNavigate,
}) {
  const isEs = lang === 'es';
  const [scope, setScope] = useState('active'); // active | all | archived | authored | bookmarked | missed
  const [domain, setDomain] = useState(0);
  const [lessonFilter, setLessonFilter] = useState('');
  const [query, setQuery] = useState('');
  const [catalogSearch, setCatalogSearch] = useState(null);
  const [currentId, setCurrentId] = useState(initialQuestionId || '');
  const [fullQ, setFullQ] = useState(null);
  const [origQ, setOrigQ] = useState(null);
  const [showOriginalEn, setShowOriginalEn] = useState(false);
  const [loadingQ, setLoadingQ] = useState(false);
  const [selected, setSelected] = useState([]);
  const [checked, setChecked] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [zoomedImg, setZoomedImg] = useState(null);

  useEffect(() => {
    if (initialQuestionId) {
      setCurrentId(initialQuestionId);
      const meta = catalog.questions.find(q => q.id === initialQuestionId);
      if (meta?.examRelevance === 'retired') setScope('all');
    }
  }, [initialQuestionId, catalog.questions]);

  useEffect(() => {
    if (query.trim() && !catalogSearch) {
      fetchData('imported/catalog.json')
        .then(items => setCatalogSearch(Object.fromEntries(items.map(i => [i.id, i.search || '']))))
        .catch(() => {});
    }
  }, [query, catalogSearch]);

  const bookmarkSet = useMemo(() => new Set(progress.bookmarks || []), [progress.bookmarks]);
  const missedSet = useMemo(() => {
    const latest = {};
    for (const a of progress.attempts || []) latest[a.id] = a.correct;
    return new Set(Object.entries(latest).filter(([, ok]) => !ok).map(([id]) => id));
  }, [progress.attempts]);

  const counts = useMemo(() => {
    let active = 0;
    let archived = 0;
    let authored = 0;
    for (const q of catalog.questions) {
      if (q.origin === 'authored') authored++;
      if (q.examRelevance === 'retired') archived++;
      else active++;
    }
    return { active, archived, authored, all: catalog.questions.length };
  }, [catalog.questions]);

  const filtered = useMemo(() => {
    const qNorm = query.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return catalog.questions.filter(item => {
      if (scope === 'active' && item.examRelevance === 'retired') return false;
      if (scope === 'archived' && item.examRelevance !== 'retired') return false;
      if (scope === 'authored' && item.origin !== 'authored') return false;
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
  }, [catalog.questions, scope, domain, lessonFilter, query, bookmarkSet, missedSet, catalogSearch]);

  const currentIdx = useMemo(() => {
    if (!filtered.length) return -1;
    const i = filtered.findIndex(q => q.id === currentId);
    return i >= 0 ? i : 0;
  }, [filtered, currentId]);

  const activeMeta = currentIdx >= 0 ? filtered[currentIdx] : null;

  useEffect(() => {
    if (!activeMeta) {
      setFullQ(null);
      return;
    }
    let alive = true;
    setLoadingQ(true);
    setSelected([]);
    setChecked(false);
    setShowTranscript(false);

    const file = activeMeta.origin === 'authored'
      ? `questions/domain-${activeMeta.domain}.json`
      : `imported/domain-${activeMeta.domain}.json`;
    const esFile = activeMeta.origin === 'authored'
      ? `es/questions/domain-${activeMeta.domain}.json`
      : `es/imported/domain-${activeMeta.domain}.json`;

    Promise.all([
      fetchData(file),
      fetchData('imported-review.json').catch(() => ({ items: {} })),
      isEs ? fetchData(esFile).catch(() => null) : Promise.resolve(null),
    ])
      .then(([list, impRev, esOv]) => {
        if (!alive) return;
        const found = list.find(x => x.id === activeMeta.id);
        if (!found) return;
        const rv = impRev?.items?.[found.id];
        const enriched = rv
          ? {
              ...found,
              lesson: rv.lesson,
              examRelevance: rv.examRelevance,
              modernEquivalent: rv.modernEquivalent,
              retiredReason: rv.retiredReason,
              duplicateOf: rv.duplicateOf,
              displayChoices: rv.displayChoices,
            }
          : found;
        setOrigQ(enriched);
        setShowOriginalEn(false);
        setFullQ(isEs ? localizeQuestion(enriched, esOv) : enriched);
      })
      .finally(() => {
        if (alive) setLoadingQ(false);
      });

    return () => { alive = false; };
  }, [activeMeta?.id, activeMeta?.origin, activeMeta?.domain, isEs]);

  const move = delta => {
    if (!filtered.length) return;
    const next = Math.max(0, Math.min(filtered.length - 1, currentIdx + delta));
    setCurrentId(filtered[next].id);
  };

  const toggleChoice = letter => {
    if (!fullQ || checked) return;
    const multi = (fullQ.required || 1) > 1;
    if (multi) {
      setSelected(prev => (prev.includes(letter) ? prev.filter(x => x !== letter) : [...prev, letter]));
    } else {
      setSelected([letter]);
    }
  };

  const checkAnswer = () => {
    if (!fullQ || !selected.length || checked) return;
    setChecked(true);
    onRecordAttempt(fullQ, selected, equalAnswers(selected, fullQ.answer));
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;
      if (!fullQ) return;
      if (['1', '2', '3', '4', '5'].includes(e.key)) {
        const ch = fullQ.choices[Number(e.key) - 1];
        if (ch) toggleChoice(ch.letter);
      } else if (e.key === 'Enter' && selected.length && !checked) {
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
  });

  const displayQ = showOriginalEn && origQ ? origQ : fullQ;
  const images = useMemo(() => (displayQ ? extractImageFiles(displayQ) : []), [displayQ]);
  const linkedLesson = displayQ ? catalog.lessons.find(l => l.id === displayQ.lesson) : null;
  const isCorrect = displayQ && checked && equalAnswers(selected, displayQ.answer);
  const bookmarked = displayQ && bookmarkSet.has(displayQ.id);

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-20">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--fg)] sm:text-3xl">
          {copy.practice.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--fg-muted)]">{copy.practice.subtitle}</p>
      </div>

      {/* Scope Pills */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { id: 'active', label: `${copy.practice.scopes.active} (${counts.active})` },
          { id: 'authored', label: copy.practice.scopes.authored },
          { id: 'archived', label: copy.practice.scopes.archived },
          { id: 'all', label: copy.practice.scopes.all },
          { id: 'bookmarked', label: `${copy.practice.scopes.bookmarked} (${bookmarkSet.size})` },
          { id: 'missed', label: `${copy.practice.scopes.missed} (${missedSet.size})` },
        ].map(s => (
          <button
            key={s.id}
            type="button"
            onClick={() => setScope(s.id)}
            aria-pressed={scope === s.id}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              scope === s.id
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:border-blue-500/50'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Domain + Lesson + Search Filter Row */}
      <div className="grid gap-2.5 sm:grid-cols-3">
        <select
          aria-label="Filter by domain"
          value={domain}
          onChange={e => { setDomain(Number(e.target.value)); setLessonFilter(''); }}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
        >
          <option value={0}>{copy.practice.allDomains}</option>
          {catalog.domains.map(d => (
            <option key={d.id} value={d.id}>
              D{d.id} · {d.name} ({d.weight}%)
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by lesson"
          value={lessonFilter}
          onChange={e => setLessonFilter(e.target.value)}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
        >
          <option value="">{copy.practice.allLessons}</option>
          {catalog.lessons
            .filter(l => !domain || l.domain === domain)
            .map(l => (
              <option key={l.id} value={l.id}>
                {l.objective} · {l.title}
              </option>
            ))}
        </select>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-muted)]" />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={copy.practice.searchPlaceholder}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] py-2 pr-3 pl-8 text-xs text-[var(--fg)] outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Question Card */}
      {!filtered.length ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
          <p className="text-sm text-[var(--fg-muted)]">{copy.practice.empty}</p>
          <button
            type="button"
            onClick={() => { setScope('active'); setDomain(0); setLessonFilter(''); setQuery(''); }}
            className="mt-3 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
          >
            {copy.practice.resetFilters}
          </button>
        </div>
      ) : loadingQ || !fullQ ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center text-xs text-[var(--fg-muted)]">
          {copy.loading}
        </div>
      ) : (
        <article className="space-y-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-7">
          {/* Card Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-blue-600 px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                {currentIdx + 1} / {filtered.length}
              </span>
              <span className="rounded-md bg-[var(--surface-2)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--fg)]">
                {fullQ.origin === 'authored'
                  ? `${copy.practice.authoredLabel} · ${fullQ.id}`
                  : `${copy.practice.sourceKeyLabel} #${fullQ.number}`}
              </span>
              <span className="rounded-md border border-[var(--border)] px-2 py-0.5 text-[11px] font-semibold text-[var(--fg-muted)]">
                D{fullQ.domain}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {isEs && origQ && (
                <button
                  type="button"
                  onClick={() => setShowOriginalEn(v => !v)}
                  aria-pressed={showOriginalEn}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    showOriginalEn
                      ? 'border-blue-600 bg-blue-600 text-white'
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
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-semibold text-blue-600 hover:border-blue-500 dark:text-blue-400"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  {linkedLesson.objective}
                </button>
              )}
              <button
                type="button"
                onClick={() => onToggleBookmark(fullQ.id)}
                aria-pressed={bookmarked}
                aria-label="Bookmark question"
                className={`rounded-lg border p-1.5 transition ${
                  bookmarked
                    ? 'border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                    : 'border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                }`}
              >
                <Bookmark className="h-4 w-4" fill={bookmarked ? 'currentColor' : 'none'} />
              </button>
            </div>
          </div>

          {/* 2026 Relevance Banners (Retired / Renamed / Near-Duplicate) */}
          {fullQ.examRelevance === 'retired' && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-950 dark:text-amber-100">
              <Archive className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <div>
                <div className="font-bold">{copy.practice.archivedBanner}</div>
                <p className="mt-0.5">{fullQ.retiredReason}</p>
              </div>
            </div>
          )}

          {fullQ.examRelevance === 'renamed' && fullQ.modernEquivalent && (
            <div className="flex items-start gap-2.5 rounded-xl border border-blue-500/35 bg-blue-500/10 p-3.5 text-xs text-blue-950 dark:text-blue-100">
              <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
              <div>
                <span className="font-bold">{copy.practice.renamedBanner}:</span> {fullQ.modernEquivalent}
              </div>
            </div>
          )}

          {fullQ.duplicateOf && (
            <div className="text-xs text-[var(--fg-muted)]">
              {copy.practice.duplicateNote}{' '}
              <button
                type="button"
                onClick={() => onNavigate(`#practice/${fullQ.duplicateOf}`)}
                className="font-mono font-semibold text-blue-600 underline dark:text-blue-400"
              >
                {fullQ.duplicateOf}
              </button>
            </div>
          )}

          {/* Question Stem */}
          <div className="space-y-3">
            <h2 className="text-base font-bold leading-relaxed text-[var(--fg)] sm:text-lg">
              {displayQ.text}
            </h2>
            {(displayQ.required || 1) > 1 && (
              <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                {copy.practice.selectN} {displayQ.required} {copy.practice.optionsWord}
              </p>
            )}
          </div>

          {/* Preserved Source Images + Accessible Visually-Checked Transcriptions */}
          {images.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-3">
                {images.map(file => (
                  <div key={file} className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2">
                    <img
                      src={`./assets/images/${file}`}
                      alt={`Source diagram ${file}`}
                      width={catalog.assets?.[file]?.width || 800}
                      height={catalog.assets?.[file]?.height || 450}
                      className="max-h-64 w-auto rounded-lg object-contain"
                    />
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setZoomedImg(`./assets/images/${file}`)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline dark:text-blue-400"
                      >
                        <ZoomIn className="h-3.5 w-3.5" />
                        {copy.practice.zoomImage}
                      </button>
                      {catalog.assets?.[file]?.transcription && (
                        <button
                          type="button"
                          onClick={() => setShowTranscript(v => !v)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)]"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          {showTranscript ? copy.practice.hideTranscript : copy.practice.showTranscript}
                        </button>
                      )}
                    </div>
                    {showTranscript && catalog.assets?.[file]?.transcription && (
                      <div className="mt-2 max-w-xl rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 font-mono text-[11px] whitespace-pre-wrap text-[var(--fg)]">
                        {catalog.assets[file].transcription.kind === 'text'
                          ? catalog.assets[file].transcription.text
                          : (catalog.assets[file].transcription.groups || [])
                              .map(g => `${g.row} (${g.name}): ${g.components.map(c => c.join(' | ')).join('; ')}`)
                              .join('\n')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Choices */}
          <div className="space-y-2.5">
            {displayQ.choices.map((c, idx) => {
              const picked = selected.includes(c.letter);
              const rightChoice = displayQ.answer.includes(c.letter);
              const displayText = displayQ.displayChoices?.[c.letter] || c.text;
              let cls = 'border-[var(--border)] bg-[var(--bg)] hover:border-blue-500/50';
              if (checked) {
                if (rightChoice) cls = 'border-emerald-600 bg-emerald-500/12';
                else if (picked) cls = 'border-rose-600 bg-rose-500/12';
              } else if (picked) {
                cls = 'border-blue-600 bg-blue-600/10 ring-2 ring-blue-500/20';
              }
              return (
                <button
                  key={c.letter}
                  type="button"
                  onClick={() => toggleChoice(c.letter)}
                  className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left text-sm transition ${cls}`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] font-mono text-xs font-bold">
                    {c.letter}
                  </span>
                  <div className="flex-1 space-y-1">
                    <div className="leading-relaxed text-[var(--fg)]">{displayText}</div>
                    {checked && c.why && (
                      <div className="text-xs leading-relaxed text-[var(--fg-muted)]">{c.why}</div>
                    )}
                  </div>
                  <span className="hidden font-mono text-[11px] text-[var(--fg-muted)] sm:inline">{idx + 1}</span>
                </button>
              );
            })}
          </div>

          {/* Rationale Reveal */}
          {checked && (
            <div
              className={`rounded-2xl border p-4 text-sm leading-relaxed ${
                isCorrect
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-950 dark:text-emerald-100'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-950 dark:text-rose-100'
              }`}
            >
              <div className="flex items-center gap-2 font-bold">
                {isCorrect ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                {isCorrect
                  ? `${copy.practice.correct} (${fullQ.answer.join(', ')})`
                  : `${copy.practice.incorrect} · ${fullQ.answer.join(', ')}`}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed">{displayQ.explanation || displayQ.sourceExplanation}</p>
              {fullQ.origin === 'imported' && fullQ.status && (
                <p className="mt-2 font-mono text-[11px] opacity-80">
                  Review label: {fullQ.status}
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
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs font-semibold text-[var(--fg)] disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                {copy.practice.prevQ}
              </button>
              <button
                type="button"
                disabled={currentIdx + 1 >= filtered.length}
                onClick={() => move(1)}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs font-semibold text-[var(--fg)] disabled:opacity-40"
              >
                {copy.practice.nextQ}
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {!checked ? (
              <button
                type="button"
                disabled={!selected.length}
                onClick={checkAnswer}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-40"
              >
                {copy.practice.checkAnswer}
              </button>
            ) : (
              <button
                type="button"
                disabled={currentIdx + 1 >= filtered.length}
                onClick={() => move(1)}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-40"
              >
                {copy.practice.nextQ} →
              </button>
            )}
          </div>

          <div className="text-[11px] text-[var(--fg-muted)]">{copy.practice.shortcuts}</div>
        </article>
      )}

      {/* Image Lightbox */}
      {zoomedImg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
          onClick={() => setZoomedImg(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="relative max-h-[90vh] max-w-4xl overflow-auto rounded-2xl bg-[var(--surface)] p-3" onClick={e => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setZoomedImg(null)}
              aria-label="Close image"
              className="absolute top-3 right-3 rounded-lg bg-slate-900/80 p-1.5 text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <img src={zoomedImg} alt="Zoomed source diagram" width="1200" height="720" className="max-h-[82vh] w-auto rounded-lg" />
          </div>
        </div>
      )}
    </div>
  );
}
