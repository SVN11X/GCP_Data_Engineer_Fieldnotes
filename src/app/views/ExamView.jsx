import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Timer, Flag, CheckCircle2, XCircle, Play, RotateCcw, Languages } from 'lucide-react';
import { fetchData, localizeQuestion, equalAnswers } from '../store.js';
import { RichText } from '../components/Terms.jsx';

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* Largest-remainder weighted quota allocation so domain counts sum exactly to total */
export function domainQuotas(domains, total) {
  const sumW = domains.reduce((n, d) => n + d.weight, 0) || 100;
  const raw = domains.map(d => {
    const exact = (total * d.weight) / sumW;
    return { id: d.id, floor: Math.floor(exact), rem: exact - Math.floor(exact) };
  });
  let left = total - raw.reduce((n, r) => n + r.floor, 0);
  const byRem = [...raw].sort((a, b) => b.rem - a.rem || a.id - b.id);
  for (let i = 0; i < left; i++) byRem[i % byRem.length].floor += 1;
  return Object.fromEntries(raw.map(r => [r.id, r.floor]));
}

export default function ExamView({ catalog, progress, lang, copy, onRecordAttempt, onSaveExam, onToggleLang }) {
  const isEs = lang === 'es';
  const [phase, setPhase] = useState('setup'); // setup | running | done
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [flagged, setFlagged] = useState({});
  const [idx, setIdx] = useState(0);
  const [deadline, setDeadline] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [expandedChoices, setExpandedChoices] = useState({});
  const finishedRef = useRef(false);

  const savedExam = progress?.exam && Array.isArray(progress.exam.ids) && progress.exam.ids.length > 0
    ? progress.exam
    : null;

  // Authored timed pool. Archived questions are marked timed: false (decision 0018)
  const timedPoolMeta = useMemo(
    () => catalog.questions.filter(q => q.origin === 'authored' && q.timed !== false),
    [catalog.questions],
  );

  const loadAuthoredQuestions = useCallback(async () => {
    const domainNums = [1, 2, 3, 4, 5];
    const [allAuth, allEs] = await Promise.all([
      Promise.all(domainNums.map(d => fetchData(`questions/domain-${d}.json`))),
      isEs
        ? Promise.all(domainNums.map(d => fetchData(`es/questions/domain-${d}.json`).catch(() => null)))
        : Promise.resolve([null, null, null, null, null]),
    ]);
    const fullPool = [];
    allAuth.forEach((arr, i) => {
      for (const q of arr) {
        fullPool.push(isEs ? localizeQuestion(q, allEs[i]) : q);
      }
    });
    return fullPool;
  }, [isEs]);

  // Re-localize active exam questions cleanly when the user toggles EN/ES mid-exam
  useEffect(() => {
    if (phase !== 'running' || !questions.length) return;
    let alive = true;
    loadAuthoredQuestions()
      .then(fullPool => {
        if (!alive) return;
        const byId = Object.fromEntries(fullPool.map(q => [q.id, q]));
        setQuestions(prev => prev.map(q => byId[q.id] || q));
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [isEs]);

  const finishExam = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    for (const q of questions) {
      const sel = answers[q.id] || [];
      if (sel.length) onRecordAttempt(q, sel, equalAnswers(sel, q.answer));
    }
    if (onSaveExam) onSaveExam(null);
    setPhase('done');
  }, [questions, answers, onRecordAttempt, onSaveExam]);

  // Wall-clock deadline tick (no state updates inside another state updater)
  useEffect(() => {
    if (phase !== 'running' || !deadline) return;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSecondsLeft(rem);
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [phase, deadline]);

  // Trigger auto-submit cleanly in its own effect when timer reaches 0
  useEffect(() => {
    if (phase === 'running' && deadline > 0 && secondsLeft === 0) {
      finishExam();
    }
  }, [phase, deadline, secondsLeft, finishExam]);

  // Persist active exam snapshot in v1 schema ({ ids, index, answers, flagged, startedAt, deadline })
  useEffect(() => {
    if (phase !== 'running' || !questions.length || !onSaveExam || !deadline) return;
    onSaveExam({
      ids: questions.map(q => q.id),
      index: idx,
      answers,
      flagged,
      startedAt,
      deadline,
    });
  }, [phase, questions, answers, flagged, idx, startedAt, deadline]);

  const resumeSession = async () => {
    if (!savedExam) return;
    setLoading(true);
    setLoadError('');
    try {
      const fullPool = await loadAuthoredQuestions();
      const byId = Object.fromEntries(fullPool.map(q => [q.id, q]));
      const restored = savedExam.ids.map(id => byId[id]).filter(Boolean);
      if (!restored.length) return;
      finishedRef.current = false;
      const dl = savedExam.deadline > Date.now() ? savedExam.deadline : Date.now() + 60000;
      setQuestions(restored);
      setAnswers(savedExam.answers || {});
      setFlagged(savedExam.flagged || {});
      setIdx(Math.min(savedExam.index || 0, restored.length - 1));
      setStartedAt(savedExam.startedAt || Date.now());
      setDeadline(dl);
      setSecondsLeft(Math.max(1, Math.ceil((dl - Date.now()) / 1000)));
      setPhase('running');
    } catch (err) {
      setLoadError(err.message || 'Load error');
    } finally {
      setLoading(false);
    }
  };

  const startSession = async (count, mins) => {
    setLoading(true);
    setLoadError('');
    try {
      const fullPool = (await loadAuthoredQuestions()).filter(q => q.timed !== false);
      const quotas = domainQuotas(catalog.domains, count);
      const picked = [];
      for (const d of catalog.domains) {
        const dQs = shuffle(fullPool.filter(q => q.domain === d.id));
        picked.push(...dQs.slice(0, quotas[d.id] || 0));
      }
      const chosen = shuffle(picked).slice(0, count);
      const now = Date.now();
      const dl = now + mins * 60000;
      finishedRef.current = false;
      setQuestions(chosen);
      setAnswers({});
      setFlagged({});
      setIdx(0);
      setStartedAt(now);
      setDeadline(dl);
      setSecondsLeft(mins * 60);
      setPhase('running');
    } catch (err) {
      setLoadError(err.message || 'Load error');
    } finally {
      setLoading(false);
    }
  };

  const fmtTime = sec => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (phase === 'setup') {
    return (
      <div className="mx-auto max-w-4xl space-y-6 pb-16">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xs sm:p-7">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-700/12 px-3 py-1 text-xs font-bold text-blue-800 dark:bg-blue-400/15 dark:text-blue-300">
            <Timer className="h-3.5 w-3.5" />
            {timedPoolMeta.length} {isEs ? 'preguntas disponibles' : 'questions available'}
          </div>
          <h1 className="mt-3 text-2xl font-extrabold text-[var(--fg)] sm:text-3xl">{copy.exam.title}</h1>
          <p className="mt-2 text-sm text-[var(--fg-muted)]">{copy.exam.subtitle}</p>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-700/40 bg-amber-500/12 p-4">
            <p className="flex min-w-0 flex-1 basis-64 items-start gap-2.5 text-sm text-[var(--fg)]">
              <Languages className="mt-0.5 h-4 w-4 shrink-0 text-amber-800 dark:text-amber-400" aria-hidden="true" />
              <span>{copy.exam.language}</span>
            </p>
            {isEs && (
              <button
                type="button"
                onClick={onToggleLang}
                className="min-h-[36px] rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--fg)] hover:border-blue-600"
              >
                {copy.exam.languageSwitch}
              </button>
            )}
          </div>

          {loadError && (
            <div className="mt-4 rounded-xl border border-rose-600/40 bg-rose-500/10 p-3 text-xs text-rose-800 dark:text-rose-200">
              {copy.errorLoad} ({loadError})
            </div>
          )}

          {savedExam && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-700/40 bg-emerald-500/10 p-4">
              <div className="text-xs font-semibold text-emerald-950 dark:text-emerald-100">
                {isEs
                  ? `Sesión guardada: ${Object.keys(savedExam.answers || {}).length}/${savedExam.ids.length} respondidas`
                  : `Saved session: ${Object.keys(savedExam.answers || {}).length}/${savedExam.ids.length} answered`}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={resumeSession}
                  className="min-h-[36px] rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  {copy.exam.resume}
                </button>
                <button
                  type="button"
                  onClick={() => onSaveExam && onSaveExam(null)}
                  className="min-h-[36px] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--fg-muted)]"
                >
                  {copy.exam.discard}
                </button>
              </div>
            </div>
          )}

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => startSession(50, 120)}
              className="flex flex-col justify-between rounded-2xl border border-blue-700 bg-blue-700 p-5 text-left text-white shadow-xs transition hover:bg-blue-800 disabled:opacity-50"
            >
              <Play className="h-6 w-6" />
              <div className="mt-4">
                <div className="text-base font-bold">{copy.exam.startFull}</div>
                <div className="mt-1 text-xs text-blue-100">
                  {isEs ? 'Dura lo mismo que el examen oficial.' : 'It lasts the same as the official exam.'}
                </div>
              </div>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => startSession(15, 30)}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] p-5 text-left text-[var(--fg)] transition hover:border-blue-600 disabled:opacity-50"
            >
              <Timer className="h-6 w-6 text-blue-700 dark:text-blue-400" />
              <div className="mt-4">
                <div className="text-base font-bold">{copy.exam.startSprint}</div>
                <div className="mt-1 text-xs text-[var(--fg-muted)]">
                  {isEs ? 'Más corto, para acostumbrarte al tiempo.' : 'Shorter, to get used to the timer.'}
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'done') {
    const correctCount = questions.filter(q => equalAnswers(answers[q.id] || [], q.answer)).length;
    const pct = questions.length ? Math.round((correctCount / questions.length) * 100) : 0;

    return (
      <div className="mx-auto max-w-4xl space-y-6 pb-20">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-[var(--fg)]">{copy.exam.scoreTitle}</h1>
              <p className="mt-1 text-xs text-[var(--fg-muted)]">{copy.exam.passHint}</p>
            </div>
            <div className="text-right">
              <div className={`font-mono text-4xl font-medium ${pct >= 75 ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                {pct}%
              </div>
              <div className="text-xs text-[var(--fg-muted)]">
                {correctCount} / {questions.length}
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-5">
            {catalog.domains.map(d => {
              const dQs = questions.filter(q => q.domain === d.id);
              const dOk = dQs.filter(q => equalAnswers(answers[q.id] || [], q.answer)).length;
              const dPct = dQs.length ? Math.round((dOk / dQs.length) * 100) : 0;
              return (
                <div key={d.id} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
                  <div className="font-mono text-[11px] font-medium text-[var(--fg-muted)]">D{d.id} ({d.weight}%)</div>
                  <div className="mt-1 font-mono text-lg font-medium text-[var(--fg)]">{dPct}%</div>
                  <div className="text-[11px] text-[var(--fg-muted)]">{dOk}/{dQs.length}</div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => { setExpandedChoices({}); setPhase('setup'); }}
            className="mt-5 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {copy.exam.newExam}
          </button>
        </div>

        <div className="space-y-3">
          {questions.map((q, i) => {
            const sel = answers[q.id] || [];
            const ok = equalAnswers(sel, q.answer);
            const showChoices = expandedChoices[q.id] ?? !ok;
            return (
              <div key={q.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs">
                <div className="flex items-start gap-2">
                  {ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700 dark:text-rose-400" />}
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="font-bold text-[var(--fg)]">
                      {i + 1}. <RichText text={q.text} />
                    </div>
                    <div className="text-[var(--fg-muted)]">
                      {isEs ? 'Tu respuesta:' : 'Your answer:'} <strong>{sel.join(', ') || '-'}</strong> ·{' '}
                      {isEs ? 'Correcta:' : 'Correct:'} <strong className="text-emerald-700 dark:text-emerald-400">{q.answer.join(', ')}</strong>
                    </div>
                    <p className="leading-relaxed text-[var(--fg-muted)]"><RichText text={q.explanation} /></p>
                    {Array.isArray(q.choices) && q.choices.some(c => c.why) && (
                      <div>
                        <button
                          type="button"
                          onClick={() => setExpandedChoices(prev => ({ ...prev, [q.id]: !showChoices }))}
                          className="text-[11px] font-semibold text-blue-700 hover:underline dark:text-blue-400"
                        >
                          {showChoices ? copy.exam.hideChoices : copy.exam.showChoices}
                        </button>
                        {showChoices && (
                          <div className="mt-2 space-y-1.5 border-t border-[var(--border)] pt-2">
                            {q.choices.map(c => {
                              const picked = sel.includes(c.letter);
                              const right = q.answer.includes(c.letter);
                              return (
                                <div
                                  key={c.letter}
                                  className={`rounded-lg border px-2.5 py-2 ${
                                    right
                                      ? 'border-emerald-700/40 bg-emerald-500/10'
                                      : picked
                                        ? 'border-rose-700/40 bg-rose-500/10'
                                        : 'border-[var(--border)] bg-[var(--bg)]'
                                  }`}
                                >
                                  <div className="font-semibold text-[var(--fg)]">
                                    <span className="font-mono">{c.letter}.</span> <RichText text={c.text} />
                                  </div>
                                  {c.why && (
                                    <div className="mt-0.5 text-[11px] text-[var(--fg-muted)]"><RichText text={c.why} /></div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Running phase
  const q = questions[idx];
  const sel = answers[q.id] || [];
  const multi = (q.required || 1) > 1;
  const answeredCount = Object.values(answers).filter(a => a.length > 0).length;

  const toggle = letter => {
    setAnswers(prev => {
      const cur = prev[q.id] || [];
      const next = multi ? (cur.includes(letter) ? cur.filter(x => x !== letter) : [...cur, letter]) : [letter];
      return { ...prev, [q.id]: next };
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-20">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700/12 px-3 py-1 font-mono text-sm font-medium text-blue-800 dark:bg-blue-400/15 dark:text-blue-300">
            <Timer className="h-4 w-4" />
            {fmtTime(secondsLeft)}
          </span>
          <span className="text-xs font-semibold text-[var(--fg-muted)]">
            {answeredCount}/{questions.length} {copy.exam.answered}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => { if (onSaveExam) onSaveExam(null); setPhase('setup'); }}
            className="min-h-[34px] rounded-xl border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--fg-muted)]"
          >
            {copy.exam.discard}
          </button>
          <button
            type="button"
            onClick={finishExam}
            className="min-h-[34px] rounded-xl bg-emerald-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            {copy.exam.submitExam}
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_240px]">
        <div className="space-y-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-medium text-[var(--fg-muted)]">
              Q{idx + 1} / {questions.length} · D{q.domain}
            </span>
            <button
              type="button"
              onClick={() => setFlagged(f => ({ ...f, [q.id]: !f[q.id] }))}
              className={`inline-flex min-h-[32px] items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                flagged[q.id]
                  ? 'border-amber-700 bg-amber-500/15 text-amber-900 dark:text-amber-300'
                  : 'border-[var(--border)] text-[var(--fg-muted)]'
              }`}
            >
              <Flag className="h-3.5 w-3.5" />
              {flagged[q.id] ? copy.exam.flagged : copy.exam.flag}
            </button>
          </div>

          <h2 className="text-base font-bold leading-relaxed text-[var(--fg)]">{q.text}</h2>
          {multi && (
            <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">
              {copy.practice.selectN} {q.required} {copy.practice.optionsWord}
            </div>
          )}

          <div className="space-y-2.5">
            {q.choices.map(c => {
              const on = sel.includes(c.letter);
              return (
                <button
                  key={c.letter}
                  type="button"
                  onClick={() => toggle(c.letter)}
                  className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left text-sm transition ${
                    on
                      ? 'border-blue-700 bg-blue-700/10 ring-2 ring-blue-600/20'
                      : 'border-[var(--border)] bg-[var(--bg)] hover:border-blue-600/50'
                  }`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] font-mono text-xs font-medium">
                    {c.letter}
                  </span>
                  <span className="leading-relaxed text-[var(--fg)]">{c.text}</span>
                </button>
              );
            })}
          </div>

          <div className="flex justify-between pt-2">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => setIdx(i => i - 1)}
              className="min-h-[38px] rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-semibold text-[var(--fg)] disabled:opacity-40"
            >
              ← {copy.practice.prevQ}
            </button>
            <button
              type="button"
              disabled={idx + 1 >= questions.length}
              onClick={() => setIdx(i => i + 1)}
              className="min-h-[38px] rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
            >
              {copy.practice.nextQ} →
            </button>
          </div>
        </div>

        {/* Question Navigator Grid */}
        <aside className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="mb-3 text-xs font-bold text-[var(--fg-muted)]">{isEs ? 'Navegador' : 'Navigator'}</div>
          <div className="grid grid-cols-5 gap-1.5">
            {questions.map((item, i) => {
              const ans = (answers[item.id] || []).length > 0;
              const flg = flagged[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setIdx(i)}
                  className={`h-8 rounded-lg font-mono text-xs font-medium transition ${
                    i === idx
                      ? 'bg-blue-700 text-white'
                      : flg
                        ? 'border border-amber-700 bg-amber-500/15 text-amber-900 dark:text-amber-300'
                        : ans
                          ? 'bg-emerald-500/15 text-emerald-900 dark:text-emerald-300'
                          : 'border border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)]'
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
