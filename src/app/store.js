/* Shared data loader, localStorage progress persistence (same keys as v1), and bilingual overlay engine. */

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
  streak: { current: 0, best: 0, lastDate: null },
  focus: null,
  exam: null,
};

export function loadProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      completed: Array.isArray(parsed.completed) ? parsed.completed : [],
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      reviewTopics: Array.isArray(parsed.reviewTopics) ? parsed.reviewTopics : [],
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
      briefed: Array.isArray(parsed.briefed) ? parsed.briefed : [],
      missionCompletions: Array.isArray(parsed.missionCompletions) ? parsed.missionCompletions : [],
      vocab: parsed.vocab && typeof parsed.vocab === 'object' ? parsed.vocab : {},
      labProgress: parsed.labProgress && typeof parsed.labProgress === 'object' ? parsed.labProgress : {},
      streak: parsed.streak && typeof parsed.streak === 'object' ? parsed.streak : { current: 0, best: 0, lastDate: null },
    };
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
    return localStorage.getItem(LANG_KEY) === 'es' ? 'es' : 'en';
  } catch {
    return 'en';
  }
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

export function localDateStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function touchStreak(streak) {
  const today = localDateStr();
  const s = streak || { current: 0, best: 0, lastDate: null };
  if (s.lastDate === today) return s;
  const yesterday = new Date(Date.now() - 86400000);
  const yStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
  const current = s.lastDate === yStr ? (s.current || 0) + 1 : 1;
  return { current, best: Math.max(s.best || 0, current), lastDate: today };
}

export function equalAnswers(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  const sa = [...a].sort();
  const sb = [...b].sort();
  return sa.every((v, i) => v === sb[i]);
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

export function localizeQuestion(q, overlay) {
  if (!q || !overlay?.[q.id]) return q;
  const ov = overlay[q.id];
  const g = (p, fb) => (ov[p]?.es ? ov[p].es : fb);
  return {
    ...q,
    text: g('text', q.text),
    explanation: g('explanation', q.explanation),
    choices: (q.choices || []).map((c, i) => ({
      ...c,
      text: g(`choices.${i}.text`, c.text),
      why: c.why ? g(`choices.${i}.why`, c.why) : c.why,
    })),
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
  if (/dataplex|catalog|lineage|governance|mesh/.test(t)) return 'dataplex';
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
