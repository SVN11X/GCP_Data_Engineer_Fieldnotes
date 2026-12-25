/* Shared data loader, v1-compatible localStorage persistence, SRS scheduler, and bilingual overlay engine. */

export const PROGRESS_KEY = 'data-engineer-fieldnotes.v1';
export const PATH_KEY = 'data-engineer-fieldnotes.path.v1';
export const LANG_KEY = 'data-engineer-fieldnotes.lang.v1';
export const FOCUS_KEY = 'data-engineer-fieldnotes.focus.v1';

const DEFAULT_PROGRESS = {
  version: 1,
  theme: 'system',
  english: true,
  completed: [],
  bookmarks: [],
  reviewTopics: [],
  attempts: [],
  vocab: {},
  labProgress: {},
  briefed: [],
  missionCompletions: [],
  ready: [],
  srs: {},
  streak: { days: 0, best: 0, last: null },
  focus: null,
  exam: null,
  mockSeen: [],
};

export function localDateStr(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function sanitizeStreak(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { days: 0, best: 0, last: null };
  }
  const daysRaw = Number(raw.days ?? raw.current ?? 0);
  const bestRaw = Number(raw.best ?? 0);
  const lastRaw = typeof raw.last === 'string' ? raw.last : typeof raw.lastDate === 'string' ? raw.lastDate : null;
  const validDate = lastRaw && /^\d{4}-\d{2}-\d{2}$/.test(lastRaw) ? lastRaw : null;
  const days = Number.isFinite(daysRaw) ? Math.max(0, Math.min(3650, Math.floor(daysRaw))) : 0;
  const best = Number.isFinite(bestRaw) ? Math.max(days, Math.min(3650, Math.floor(bestRaw))) : days;
  return { days, best, last: validDate };
}

export function sanitizeExam(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const ids = Array.isArray(raw.ids) ? raw.ids : Array.isArray(raw.questionIds) ? raw.questionIds : null;
  if (!ids || !ids.length || !ids.every(x => typeof x === 'string')) return null;
  const idxRaw = Number(raw.index ?? raw.idx ?? 0);
  const index = Number.isFinite(idxRaw) ? Math.max(0, Math.min(ids.length - 1, Math.floor(idxRaw))) : 0;
  const answers = raw.answers && typeof raw.answers === 'object' && !Array.isArray(raw.answers)
    ? Object.fromEntries(
        Object.entries(raw.answers)
          .filter(([k, v]) => typeof k === 'string' && Array.isArray(v) && v.every(x => typeof x === 'string'))
      )
    : {};
  const flagged = raw.flagged && typeof raw.flagged === 'object' && !Array.isArray(raw.flagged)
    ? Object.fromEntries(Object.entries(raw.flagged).filter(([k, v]) => typeof k === 'string' && Boolean(v)))
    : {};
  const now = Date.now();
  const startedAt = Number.isFinite(Number(raw.startedAt)) ? Number(raw.startedAt) : now;
  const deadline = Number.isFinite(Number(raw.deadline))
    ? Number(raw.deadline)
    : Number.isFinite(Number(raw.secondsLeft))
      ? now + Math.max(0, Number(raw.secondsLeft)) * 1000
      : now + 30 * 60000;
  return { ids, index, answers, flagged, startedAt, deadline };
}

export function sanitizeSrs(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  for (const [id, entry] of Object.entries(raw)) {
    if (typeof id !== 'string' || !entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const due = typeof entry.due === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(entry.due) ? entry.due : localDateStr();
    const interval = Number.isFinite(Number(entry.interval)) ? Math.max(1, Math.min(365, Math.floor(Number(entry.interval)))) : 1;
    const ease = Number.isFinite(Number(entry.ease)) ? Math.max(1.3, Math.min(3.0, Number(entry.ease))) : 2.5;
    const reps = Number.isFinite(Number(entry.reps)) ? Math.max(0, Math.floor(Number(entry.reps))) : 0;
    const lapses = Number.isFinite(Number(entry.lapses)) ? Math.max(0, Math.floor(Number(entry.lapses))) : 0;
    out[id] = { due, interval, ease, reps, lapses };
  }
  return out;
}

export function sanitizeProgress(raw, catalog = null) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Progress data must be a JSON object.', data: { ...DEFAULT_PROGRESS } };
  }
  if (raw.version !== undefined && raw.version !== 1) {
    return { ok: false, error: 'Unsupported progress schema version.', data: { ...DEFAULT_PROGRESS } };
  }
  const lessonSet = catalog ? new Set((catalog.lessons || []).map(l => l.id)) : null;
  const questionSet = catalog ? new Set((catalog.questions || []).map(q => q.id)) : null;

  const strArray = (val, allowed = null) => {
    if (!Array.isArray(val)) return [];
    const seen = new Set();
    const res = [];
    for (const item of val) {
      if (typeof item !== 'string') continue;
      if (allowed && !allowed.has(item)) continue;
      if (!seen.has(item)) {
        seen.add(item);
        res.push(item);
      }
    }
    return res;
  };

  const attempts = Array.isArray(raw.attempts)
    ? raw.attempts
        .filter(a => a && typeof a === 'object' && typeof a.id === 'string' && (!questionSet || questionSet.has(a.id)))
        .slice(-2000)
        .map(a => ({
          id: a.id,
          domain: Number.isFinite(Number(a.domain)) ? Number(a.domain) : 0,
          lesson: typeof a.lesson === 'string' ? a.lesson : '',
          selected: Array.isArray(a.selected) ? a.selected.filter(x => typeof x === 'string') : [],
          correct: Boolean(a.correct),
          at: typeof a.at === 'number' && Number.isFinite(a.at)
            ? a.at
            : typeof a.at === 'string' && Number.isFinite(Date.parse(a.at))
              ? Date.parse(a.at)
              : Date.now(),
        }))
    : [];

  const theme = raw.theme === 'dark' || raw.theme === 'light' || raw.theme === 'system' ? raw.theme : 'system';

  const data = {
    version: 1,
    theme,
    english: typeof raw.english === 'boolean' ? raw.english : true,
    completed: strArray(raw.completed, lessonSet),
    bookmarks: strArray(raw.bookmarks, questionSet),
    reviewTopics: strArray(raw.reviewTopics),
    attempts,
    vocab: raw.vocab && typeof raw.vocab === 'object' && !Array.isArray(raw.vocab) ? raw.vocab : {},
    labProgress: raw.labProgress && typeof raw.labProgress === 'object' && !Array.isArray(raw.labProgress) ? raw.labProgress : {},
    briefed: strArray(raw.briefed, lessonSet),
    missionCompletions: strArray(raw.missionCompletions),
    ready: strArray(raw.ready),
    mockSeen: strArray(raw.mockSeen, questionSet),
    srs: sanitizeSrs(raw.srs),
    streak: sanitizeStreak(raw.streak),
    focus: raw.focus ?? null,
    exam: sanitizeExam(raw.exam),
  };

  return { ok: true, error: null, data };
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw);
    const res = sanitizeProgress(parsed);
    return res.ok ? res.data : { ...DEFAULT_PROGRESS };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(state) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(state));
  } catch {
    // Storage full or unavailable
  }
}

export function loadLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'es' || saved === 'en') return saved;
  } catch {
    // Storage unavailable
  }
  return /^es\b/i.test(navigator.languages?.[0] ?? navigator.language ?? '') ? 'es' : 'en';
}

export function saveLang(lang) {
  try {
    localStorage.setItem(LANG_KEY, lang === 'es' ? 'es' : 'en');
  } catch {}
}

export function loadPath() {
  try {
    const v = localStorage.getItem(PATH_KEY);
    return v === 'new' || v === 'know' ? v : null;
  } catch {
    return null;
  }
}

export function savePath(val) {
  try {
    if (val === 'new' || val === 'know') localStorage.setItem(PATH_KEY, val);
    else localStorage.removeItem(PATH_KEY);
  } catch {}
}

export function loadFocus() {
  try {
    return localStorage.getItem(FOCUS_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveFocus(on) {
  try {
    localStorage.setItem(FOCUS_KEY, on ? '1' : '0');
  } catch {}
}

export function touchStreak(streak, now = new Date()) {
  const today = localDateStr(now);
  const s = sanitizeStreak(streak);
  if (s.last === today) return s;
  const yesterday = new Date(now.getTime() - 86400000);
  const yStr = localDateStr(yesterday);
  const days = s.last === yStr ? s.days + 1 : 1;
  return { days, best: Math.max(s.best, days), last: today };
}

/* SM-2 / Leitner spaced-repetition interval update per question */
export function sm2Next(card, correct, now = new Date()) {
  const prev = card || { interval: 0, ease: 2.5, reps: 0, lapses: 0 };
  let reps = prev.reps || 0;
  let ease = prev.ease || 2.5;
  let interval = prev.interval || 0;
  let lapses = prev.lapses || 0;

  if (correct) {
    reps += 1;
    if (reps === 1) interval = 1;
    else if (reps === 2) interval = 3;
    else interval = Math.min(90, Math.round(interval * ease));
    ease = Math.min(3.0, Number((ease + 0.1).toFixed(2)));
  } else {
    reps = 0;
    interval = 1;
    lapses += 1;
    ease = Math.max(1.3, Number((ease - 0.2).toFixed(2)));
  }

  const dueDate = new Date(now.getTime() + interval * 86400000);
  return { due: localDateStr(dueDate), interval, ease, reps, lapses };
}

export function equalAnswers(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  const sa = [...a].sort();
  const sb = [...b].sort();
  return sa.every((v, i) => v === sb[i]);
}

/* Extract image filenames from an HTML string (separates stem vs choice images cleanly) */
export function extractHtmlImages(html) {
  const files = [];
  const seen = new Set();
  for (const m of String(html || '').matchAll(/assets\/images\/([^"/]+)"/g)) {
    if (!seen.has(m[1])) {
      seen.add(m[1]);
      files.push(m[1]);
    }
  }
  return files;
}

/* Safely convert simple HTML (from imported-d*.json overlays) into clean readable text */
export function htmlToPlainText(html) {
  if (!html) return '';
  return String(html)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/* Demand-loaded JSON cache */
const cache = new Map();
export async function fetchData(relPath) {
  if (cache.has(relPath)) return cache.get(relPath);
  const promise = fetch(`./data/${relPath}`, { credentials: 'omit' }).then(r => {
    if (!r.ok) throw new Error(`Failed to load ${relPath} (${r.status})`);
    return r.json();
  });
  cache.set(relPath, promise);
  try {
    return await promise;
  } catch (err) {
    cache.delete(relPath);
    throw err;
  }
}

/* Apply a Spanish lesson overlay cleanly without mutating the English base */
export function localizeLesson(lesson, overlay) {
  if (!lesson || !overlay?.[lesson.id]) return lesson;
  const ov = overlay[lesson.id];
  const g = (p, fb) => (ov[p]?.es ? ov[p].es : fb);
  return {
    ...lesson,
    title: g('title', lesson.title),
    lead: g('lead', lesson.lead),
    trap: g('trap', lesson.trap),
    briefing: lesson.briefing
      ? {
          ...lesson.briefing,
          context: g('briefing.context', lesson.briefing.context),
          whyItMatters: g('briefing.whyItMatters', lesson.briefing.whyItMatters),
          takeaway: g('briefing.takeaway', lesson.briefing.takeaway),
        }
      : lesson.briefing,
    sections: (lesson.sections || []).map((s, i) => ({
      ...s,
      title: g(`sections.${i}.title`, s.title),
      body: g(`sections.${i}.body`, s.body),
    })),
    exercise: lesson.exercise
      ? {
          ...lesson.exercise,
          prompt: g('exercise.prompt', lesson.exercise.prompt),
          answer: g('exercise.answer', lesson.exercise.answer),
          checkpoints: (lesson.exercise.checkpoints || []).map((c, i) => g(`exercise.checkpoints.${i}`, c)),
        }
      : lesson.exercise,
    decision: lesson.decision
      ? {
          ...lesson.decision,
          useCase: g('decision.useCase', lesson.decision.useCase),
          advantage: g('decision.advantage', lesson.decision.advantage),
          limitation: g('decision.limitation', lesson.decision.limitation),
        }
      : lesson.decision,
    block: lesson.block
      ? {
          ...lesson.block,
          keyFact: g('block.keyFact', lesson.block.keyFact),
          diagram: lesson.block.diagram
            ? {
                ...lesson.block.diagram,
                title: g('block.diagram.title', lesson.block.diagram.title),
                description: g('block.diagram.description', lesson.block.diagram.description),
                nodes: (lesson.block.diagram.nodes || []).map((n, ni) => ({
                  ...n,
                  lines: (n.lines || []).map((ln, li) => g(`block.diagram.nodes.${ni}.lines.${li}`, ln)),
                })),
                edges: (lesson.block.diagram.edges || []).map((e, ei) => ({
                  ...e,
                  label: e.label ? g(`block.diagram.edges.${ei}.label`, e.label) : e.label,
                })),
              }
            : lesson.block.diagram,
          check: lesson.block.check
            ? {
                ...lesson.block.check,
                question: g('block.check.question', lesson.block.check.question),
                choices: (lesson.block.check.choices || []).map((c, i) => ({
                  ...c,
                  text: g(`block.check.choices.${i}.text`, c.text),
                  why: g(`block.check.choices.${i}.why`, c.why),
                })),
              }
            : lesson.block.check,
        }
      : lesson.block,
  };
}

export function localizeDiagram(spec, overlay) {
  if (!spec || !overlay?.[spec.id]) return spec;
  const ov = overlay[spec.id];
  return {
    ...spec,
    title: ov.title || spec.title,
    description: ov.description || spec.description,
    dataPlane: (spec.dataPlane || []).map(n => ({
      ...n,
      title: ov.nodes?.[n.id]?.title || n.title,
      subtitle: ov.nodes?.[n.id]?.subtitle || n.subtitle,
    })),
    transversalPlane: (spec.transversalPlane || []).map(n => ({
      ...n,
      title: ov.nodes?.[n.id]?.title || n.title,
      subtitle: ov.nodes?.[n.id]?.subtitle || n.subtitle,
    })),
    edges: (spec.edges || []).map(e => ({
      ...e,
      verb: ov.edges?.[e.id] || e.verb,
    })),
    steps: (spec.steps || []).map((s, i) => ({
      ...s,
      caption: ov.steps?.[i] || s.caption,
    })),
  };
}

export function localizeService(svc, overlay) {
  if (!svc || !overlay?.[svc.id]) return svc;
  const ov = overlay[svc.id];
  const g = (p, fb) => (ov[p]?.es ? ov[p].es : fb);
  return {
    ...svc,
    fit: g('fit', svc.fit),
    signal: g('signal', svc.signal),
    caution: g('caution', svc.caution),
  };
}

export function localizeArchitecture(arch, overlay) {
  if (!arch || !overlay?.[arch.id]) return arch;
  const ov = overlay[arch.id];
  const g = (p, fb) => (ov[p]?.es ? ov[p].es : fb);
  return {
    ...arch,
    title: g('title', arch.title),
    goal: g('goal', arch.goal),
    success: g('success', arch.success),
    failure: g('failure', arch.failure),
    scope: g('scope', arch.scope),
    nodes: (arch.nodes || []).map((n, i) => ({
      ...n,
      label: g(`nodes.${i}.label`, n.label),
      caption: g(`nodes.${i}.caption`, n.caption),
      detail: g(`nodes.${i}.detail`, n.detail),
    })),
    edges: (arch.edges || []).map((e, i) => ({
      ...e,
      label: g(`edges.${i}.label`, e.label),
    })),
  };
}

export function localizeWorkshop(w, overlay) {
  if (!w || !overlay?.[w.id]) return w;
  const ov = overlay[w.id];
  const g = (p, fb) => (ov[p]?.es ? ov[p].es : fb);
  return {
    ...w,
    title: g('title', w.title),
    goal: g('goal', w.goal),
    explanation: g('explanation', w.explanation),
    steps: (w.steps || []).map((s, i) => ({
      ...s,
      text: g(`steps.${i}.text`, s.text),
    })),
    prediction: w.prediction
      ? {
          ...w.prediction,
          prompt: g('prediction.prompt', w.prediction.prompt),
          unit: g('prediction.unit', w.prediction.unit),
        }
      : w.prediction,
  };
}

export function localizeComparison(cmp, overlay) {
  if (!cmp || !overlay?.[cmp.id]) return cmp;
  const ov = overlay[cmp.id];
  const g = (p, fb) => (ov[p]?.es ? ov[p].es : fb);
  return {
    ...cmp,
    title: g('title', cmp.title),
    question: g('question', cmp.question),
    quickRule: g('quickRule', cmp.quickRule),
    options: (cmp.options || []).map((o, i) => ({
      ...o,
      chooseWhen: g(`options.${i}.chooseWhen`, o.chooseWhen),
      beCarefulWhen: g(`options.${i}.beCarefulWhen`, o.beCarefulWhen),
    })),
  };
}

/* The catalog lists lessons in route order. Views about one domain follow the exam guide instead. */
export const byObjective = lessons => [...lessons].sort((a, b) => a.objective.localeCompare(b.objective));

/* Imported questions are filed by their source domain, but the review can assign one to a lesson of another domain. */
export function importedDomainsFor(lesson, questions) {
  const domains = new Set(
    questions
      .filter(q => q.origin === 'imported' && q.lesson === lesson.id && q.examRelevance !== 'retired')
      .map(q => q.domain),
  );
  const own = d => (d === lesson.domain ? 0 : 1);
  return [...domains].sort((a, b) => own(a) - own(b) || a - b);
}

/* Supports BOTH authored overlays (text, choices.i.text, explanation) AND imported overlays (html, choices.i.html, sourceExplanation, reviewNote). */
export function localizeQuestion(q, overlay) {
  if (!q || !overlay?.[q.id]) return q;
  const ov = overlay[q.id];
  const g = (p, fb) => (ov[p]?.es ? ov[p].es : fb);
  const esHtml = ov.html?.es || null;
  const text = ov.text?.es || (esHtml ? htmlToPlainText(esHtml) : q.text);
  const html = esHtml || q.html;
  const explanation = g('explanation', q.explanation);
  const sourceExplanation = g('sourceExplanation', q.sourceExplanation);
  const reviewNote = g('reviewNote', q.reviewNote);

  return {
    ...q,
    text,
    html,
    explanation,
    sourceExplanation,
    reviewNote,
    retiredReason: q.retiredReasonEs || q.retiredReason,
    choices: (q.choices || []).map((c, i) => {
      const cEsHtml = ov[`choices.${i}.html`]?.es || null;
      const cText = ov[`choices.${i}.text`]?.es || (cEsHtml ? htmlToPlainText(cEsHtml) : c.text);
      return {
        ...c,
        text: cText,
        html: cEsHtml || c.html,
        why: c.why ? g(`choices.${i}.why`, c.why) : c.why,
      };
    }),
  };
}

/* Turns a Spanish study-note overlay entry ({studySummary:{es}, 'choiceWhy.A':{es}}) into the plain shape that applyImportedReview reads. */
export function esStudyNote(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const note = { choiceWhy: {} };
  if (entry.studySummary?.es) note.studySummary = entry.studySummary.es;
  for (const [key, value] of Object.entries(entry)) {
    if (key.startsWith('choiceWhy.') && value?.es) note.choiceWhy[key.slice(10)] = value.es;
  }
  return note;
}

/* Applies non-destructive imported-review.json (and optional ES overlay) without mutating sourceAnswer or sourceExplanation. */
export function applyImportedReview(q, reviewItem, esReviewItem = null, useEs = false) {
  if (!q || !reviewItem) return q;
  const studySummary = (useEs && esReviewItem?.studySummary) || reviewItem.studySummary || '';
  const enWhy = reviewItem.choiceWhy || null;
  const esWhy = (useEs && esReviewItem?.choiceWhy) || null;
  return {
    ...q,
    lesson: reviewItem.lesson || q.lesson,
    examRelevance: reviewItem.examRelevance || q.examRelevance,
    modernEquivalent: reviewItem.modernEquivalent ?? q.modernEquivalent,
    retiredReason: (useEs && reviewItem.retiredReasonEs) || (reviewItem.retiredReason ?? q.retiredReason),
    duplicateOf: reviewItem.duplicateOf ?? q.duplicateOf,
    displayChoices: useEs ? undefined : (reviewItem.displayChoices ?? q.displayChoices),
    ...(studySummary ? { studySummary } : {}),
    ...(reviewItem.keyCheck ? { keyCheck: reviewItem.keyCheck } : {}),
    gradable: reviewItem.keyCheck?.verdict === 'confirmed' || q.gradable,
    ...(reviewItem.reviewedAnswer ? { answer: reviewItem.reviewedAnswer, reviewNote: '' } : {}),
    choices: (q.choices || []).map(c => {
      const overlayWhy = esWhy?.[c.letter] || enWhy?.[c.letter];
      return overlayWhy && !c.why ? { ...c, why: overlayWhy } : c;
    }),
  };
}

export function gcpIconFor(text) {
  const t = String(text || '').toLowerCase();
  if (/pub\/sub|pubsub|publish|subscrib|topic|message|mensaj|event|dead-letter/.test(t)) return 'pubsub';
  if (/dataproc|spark|hadoop/.test(t)) return 'dataproc';
  if (/bigtable|sensor|millisecond|keyed/.test(t)) return 'bigtable';
  if (/alloydb/.test(t)) return 'alloydb';
  if (/spanner/.test(t)) return 'cloud-spanner';
  if (/cloud sql|transaction|oltp|postgres|mysql/.test(t)) return 'cloud-sql';
  if (/datastream|change capture|\bcdc\b/.test(t)) return 'datastream';
  if (/looker|dashboard|visual|bi engine/.test(t)) return 'looker';
  if (/dataform|assertion|quality|workflow|validation/.test(t)) return 'workflows';
  if (/composer|airflow|\bdag\b/.test(t)) return 'cloud-composer';
  if (/dataplex|knowledge catalog|catalog|lineage|governance|mesh/.test(t)) return 'dataplex';
  if (/vertex|\bml\b|model|feature|embed|\brag\b|gemini|vector/.test(t)) return 'vertex-ai';
  if (/monitor|observab|\bslo\b|backlog|recover|runbook|diagnos|alert|log/.test(t)) return 'observability';
  if (/\biam\b|service account|cuenta de servicio|principal|\brole\b|policy|permission|permiso|privilege|privilegio|\bkey\b|dlp|sensitive|cmek|kms|mask|token/.test(t)) return 'security-identity';
  if (/quarantine|reject|error|fail|dead|block|den[iy]|malformed/.test(t)) return 'ms-warning';
  if (/\bvpc\b|network|route|firewall|perimeter/.test(t)) return 'networking';
  if (/dataflow|beam|worker|window|watermark|transform|pipeline|loader/.test(t)) return 'dataflow';
  if (/bigquery|biglake|iceberg|dataset|table|warehouse|partition|cluster|\bsql\b|view|slot/.test(t)) return 'bigquery';
  if (/transfer|migrat|appliance/.test(t)) return 'migration';
  if (/cloud run|function/.test(t)) return 'cloud-run';
  return 'cloud-storage';
}

export function roleToneFor(text) {
  const t = String(text || '').toLowerCase();
  if (/trap|error|fail|malformed|drop|block|den[iy]|reject|alert|quarantine|expos/.test(t)) return 'danger';
  if (/iam|service account|cuenta de servicio|identity|principal|role|key|secret|encrypt|policy|audit|permission|permiso|privilege|privilegio|dlp|cmek|vpc/.test(t)) return 'security';
  if (/bigquery|biglake|iceberg|dataset|table|warehouse|sql|view|analytics|metric|query|looker|curated|ml|model|gemini|vector/.test(t)) return 'analytics';
  if (/dataflow|worker|spark|dataproc|beam|transform|pipeline|composer|airflow|workflow|dataform|datastream|cdc/.test(t)) return 'compute';
  return 'storage';
}

export const DOMAIN_ICONS = {
  1: 'security-identity',
  2: 'data-analytics',
  3: 'bigquery',
  4: 'vertex-ai',
  5: 'observability',
};

/* WCAG 2.2 AA accessible filled badge colors (all >= 4.5:1 contrast with #ffffff) */
export const DOMAIN_BADGE_COLORS = {
  1: '#1d4ed8',
  2: '#9a4e00',
  3: '#0f6b5e',
  4: '#6d3a91',
  5: '#a33b33',
};
