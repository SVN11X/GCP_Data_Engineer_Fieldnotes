import React, { useEffect, useMemo, useState } from 'react';
import { Timer, Flag, CheckCircle2, XCircle, Play, RotateCcw } from 'lucide-react';
import { fetchData, localizeQuestion, equalAnswers } from '../store.js';

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function ExamView({ catalog, progress, lang, copy, onRecordAttempt, onSaveExam }) {
  const isEs = lang === 'es';
  const [phase, setPhase] = useState('setup'); // setup | running | done
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [flagged, setFlagged] = useState({});
  const [idx, setIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(false);

  const savedExam = progress?.exam && Array.isArray(progress.exam.questionIds) && progress.exam.questionIds.length > 0
    ? progress.exam
    : null;

  // Preserved 124-question authored timed pool (never altered)
  const timedPoolMeta = useMemo(
    () => catalog.questions.filter(q => q.origin === 'authored' && q.timed !== false),
    [catalog.questions],
  );

  useEffect(() => {
    if (phase !== 'running') return;
    const t = setInterval(() => {
      setSecondsLeft(s => {
        if (s <= 1) {
          setPhase('done');
          if (onSaveExam) onSaveExam(null);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [phase]);

  // Persist active exam snapshot to localStorage cleanly
  useEffect(() => {
    if (phase !== 'running' || !questions.length || !onSaveExam) return;
    onSaveExam({
      questionIds: questions.map(q => q.id),
      answers,
      flagged,
      idx,
      secondsLeft,
    });
  }, [phase, questions, answers, flagged, idx]);

  const loadFullTimedPool = async () => {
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
        if (q.timed === false) continue;
        fullPool.push(isEs ? localizeQuestion(q, allEs[i]) : q);
      }
    });
    return fullPool;
  };

  const resumeSession = async () => {
    if (!savedExam) return;
    setLoading(true);
    try {
      const fullPool = await loadFullTimedPool();
      const byId = Object.fromEntries(fullPool.map(q => [q.id, q]));
      const restored = savedExam.questionIds.map(id => byId[id]).filter(Boolean);
      if (!restored.length) return;
      setQuestions(restored);
      setAnswers(savedExam.answers || {});
      setFlagged(savedExam.flagged || {});
      setIdx(Math.min(savedExam.idx || 0, restored.length - 1));
      setSecondsLeft(savedExam.secondsLeft || 1800);
      setPhase('running');
    } finally {
      setLoading(false);
    }
  };

  const startSession = async (count, mins) => {
    setLoading(true);
    try {
      const fullPool = await loadFullTimedPool();

      // Weighted sample by official domain weights
      const picked = [];
      for (const d of catalog.domains) {
        const want = Math.max(1, Math.round((count * d.weight) / 100));
        const dQs = shuffle(fullPool.filter(q => q.domain === d.id));
        picked.push(...dQs.slice(0, want));
      }
      const chosen = shuffle(picked).slice(0, count);
      setQuestions(chosen);
      setAnswers({});
      setFlagged({});
      setIdx(0);
      setSecondsLeft(mins * 60);
      setPhase('running');
    } finally {
      setLoading(false);
    }
  };

  const finishExam = () => {
    for (const q of questions) {
      const sel = answers[q.id] || [];
      if (sel.length) onRecordAttempt(q, sel, equalAnswers(sel, q.answer));
    }
    if (onSaveExam) onSaveExam(null);
    setPhase('done');
  };

  const fmtTime = sec => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (phase === 'setup') {
    return (
      <div className="mx-auto max-w-4xl space-y-6 pb-16">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-7 shadow-sm">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-500/12 px-3 py-1 text-xs font-bold text-blue-700 dark:text-blue-300">
            <Timer className="h-3.5 w-3.5" />
            {timedPoolMeta.length} {isEs ? 'preguntas en el pool cronometrado' : 'questions in timed pool'}
          </div>
          <h1 className="mt-3 text-2xl font-extrabold text-[var(--fg)] sm:text-3xl">{copy.exam.title}</h1>
          <p className="mt-2 text-sm text-[var(--fg-muted)]">{copy.exam.subtitle}</p>

          {savedExam && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4">
              <div className="text-xs font-semibold text-emerald-950 dark:text-emerald-100">
                {isEs
                  ? `Sesión guardada: ${Object.keys(savedExam.answers || {}).length}/${savedExam.questionIds.length} respondidas`
                  : `Saved session: ${Object.keys(savedExam.answers || {}).length}/${savedExam.questionIds.length} answered`}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={resumeSession}
                  className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  {copy.exam.resume}
                </button>
                <button
                  type="button"
                  onClick={() => onSaveExam && onSaveExam(null)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--fg-muted)]"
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
              className="flex flex-col justify-between rounded-2xl border border-blue-600 bg-blue-600 p-5 text-left text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
            >
              <Play className="h-6 w-6" />
              <div className="mt-4">
                <div className="text-base font-bold">{copy.exam.startFull}</div>
                <div className="mt-1 text-xs text-blue-100">
                  {isEs ? 'Simula la duración real del examen oficial.' : 'Mirrors official Google Cloud PDE exam length.'}
                </div>
              </div>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => startSession(15, 30)}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] p-5 text-left text-[var(--fg)] transition hover:border-blue-500 disabled:opacity-50"
            >
              <Timer className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              <div className="mt-4">
                <div className="text-base font-bold">{copy.exam.startSprint}</div>
                <div className="mt-1 text-xs text-[var(--fg-muted)]">
                  {isEs ? 'Sesión corta ponderada para practicar ritmo.' : 'Quick weighted sprint to test pacing.'}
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
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-[var(--fg)]">{copy.exam.scoreTitle}</h1>
              <p className="mt-1 text-xs text-[var(--fg-muted)]">{copy.exam.passHint}</p>
            </div>
            <div className="text-right">
              <div className={`font-mono text-4xl font-extrabold ${pct >= 75 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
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
                  <div className="font-mono text-[11px] font-bold text-[var(--fg-muted)]">D{d.id} ({d.weight}%)</div>
                  <div className="mt-1 font-mono text-lg font-bold text-[var(--fg)]">{dPct}%</div>
                  <div className="text-[11px] text-[var(--fg-muted)]">{dOk}/{dQs.length}</div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {copy.exam.newExam}
          </button>
        </div>

        <div className="space-y-3">
          {questions.map((q, i) => {
            const sel = answers[q.id] || [];
            const ok = equalAnswers(sel, q.answer);
            return (
              <div key={q.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs">
                <div className="flex items-start gap-2">
                  {ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />}
                  <div className="space-y-1">
                    <div className="font-bold text-[var(--fg)]">
                      {i + 1}. {q.text}
                    </div>
                    <div className="text-[var(--fg-muted)]">
                      {isEs ? 'Tu respuesta:' : 'Your answer:'} <strong>{sel.join(', ') || '—'}</strong> ·{' '}
                      {isEs ? 'Correcta:' : 'Correct:'} <strong className="text-emerald-600 dark:text-emerald-400">{q.answer.join(', ')}</strong>
                    </div>
                    <p className="leading-relaxed text-[var(--fg-muted)]">{q.explanation}</p>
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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600/12 px-3 py-1 font-mono text-sm font-bold text-blue-700 dark:text-blue-300">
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
            className="rounded-xl border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--fg-muted)]"
          >
            {copy.exam.discard}
          </button>
          <button
            type="button"
            onClick={finishExam}
            className="rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            {copy.exam.submitExam}
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_240px]">
        <div className="space-y-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-bold text-[var(--fg-muted)]">
              Q{idx + 1} / {questions.length} · D{q.domain}
            </span>
            <button
              type="button"
              onClick={() => setFlagged(f => ({ ...f, [q.id]: !f[q.id] }))}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                flagged[q.id]
                  ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'border-[var(--border)] text-[var(--fg-muted)]'
              }`}
            >
              <Flag className="h-3.5 w-3.5" />
              {flagged[q.id] ? copy.exam.flagged : copy.exam.flag}
            </button>
          </div>

          <h2 className="text-base font-bold leading-relaxed text-[var(--fg)]">{q.text}</h2>
          {multi && (
            <div className="text-xs font-semibold text-blue-600 dark:text-blue-400">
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
                      ? 'border-blue-600 bg-blue-600/10 ring-2 ring-blue-500/20'
                      : 'border-[var(--border)] bg-[var(--bg)] hover:border-blue-500/50'
                  }`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] font-mono text-xs font-bold">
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
              className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-semibold text-[var(--fg)] disabled:opacity-40"
            >
              ← {copy.practice.prevQ}
            </button>
            <button
              type="button"
              disabled={idx + 1 >= questions.length}
              onClick={() => setIdx(i => i + 1)}
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
            >
              {copy.practice.nextQ} →
            </button>
          </div>
        </div>

        {/* Question Navigator Grid */}
        <aside className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="mb-3 text-xs font-bold text-[var(--fg-muted)]">Navigator</div>
          <div className="grid grid-cols-5 gap-1.5">
            {questions.map((item, i) => {
              const ans = (answers[item.id] || []).length > 0;
              const flg = flagged[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setIdx(i)}
                  className={`h-8 rounded-lg font-mono text-xs font-bold transition ${
                    i === idx
                      ? 'bg-blue-600 text-white'
                      : flg
                        ? 'border border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                        : ans
                          ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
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
