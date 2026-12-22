/* Pure Socratic progressive hint builder and comparison localization re-export.
   Imported lazily by LessonView and PracticeView so initial critical-path payload stays under budget. */

export { localizeComparison } from './store.js';

function leaksCorrectLetter(why, answerLetters) {
  const text = String(why || '');
  return answerLetters.some(ans => {
    const escaped = ans.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(
      `(?:option|choice|answer|opci[oó]n|respuesta|alternativa)\\s+${escaped}(?![a-z])|\\b${escaped}\\s+(?:is|are|es)\\s+(?:right|correct|better|best|correcta|mejor)`,
      'i',
    );
    return re.test(text);
  });
}

function isModernBridgeSafe(question, answers) {
  if (!question?.modernEquivalent) return false;
  const raw = String(question.modernEquivalent);
  const formerlyMatch = /\(formerly\s+([^)]+)\)/i.exec(raw);
  const legacyTerm = (formerlyMatch ? formerlyMatch[1] : raw.split('(')[0]).trim();
  if (!legacyTerm) return false;
  const re = new RegExp(legacyTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  if (re.test(String(question.text || ''))) return true;
  const choices = Array.isArray(question.choices) ? question.choices : [];
  const inDistractor = choices.some(c => c && !answers.includes(c.letter) && re.test(String(c.text || '')));
  if (inDistractor) return true;
  const inCorrect = choices.some(c => c && answers.includes(c.letter) && re.test(String(c.text || '')));
  return !inCorrect;
}

/**
 * Build up to 2 progressive Socratic hints for a question without revealing any correct answer letter.
 */
export function buildSocraticHints(question, lessonMeta = null, lang = 'en') {
  if (!question) return [];
  const isEs = lang === 'es';
  const hints = [];
  const answers = Array.isArray(question.answer) ? question.answer : [];

  // Hint 1: concept anchor + safe 2026 naming bridge (never mentions any choice letter or leaks answer)
  const obj = lessonMeta?.objective || question.objective || '';
  const title = lessonMeta?.title || '';
  const lead = lessonMeta?.lead || '';
  const focusLabel = [obj, title].filter(Boolean).join(' · ');

  if (isModernBridgeSafe(question, answers)) {
    hints.push({
      level: 1,
      kind: 'concept',
      title: isEs ? 'Pista 1 · Enfoque y nombre 2026' : 'Hint 1 · Concept & 2026 naming',
      text: isEs
        ? `Esta pregunta usa un nombre anterior. Equivalente actual: ${question.modernEquivalent}.${focusLabel ? ` Revisa la regla de: ${focusLabel}.` : ''}`
        : `This question uses an older service name. Current 2026 equivalent: ${question.modernEquivalent}.${focusLabel ? ` Focus on: ${focusLabel}.` : ''}`,
    });
  } else if (focusLabel || lead) {
    hints.push({
      level: 1,
      kind: 'concept',
      title: isEs ? 'Pista 1 · Regla clave' : 'Hint 1 · Decision rule',
      text: isEs
        ? `Identifica la restricción principal de ${focusLabel || 'esta lección'}.${lead ? ` ${lead}` : ''}`
        : `Identify the core constraint in ${focusLabel || 'this lesson'}.${lead ? ` ${lead}` : ''}`,
    });
  }

  // Hint 2: eliminate one concrete distractor using its own rationale (falling back to lesson trap)
  const safeDistractor = (question.choices || []).find(
    c =>
      c &&
      c.letter &&
      !answers.includes(c.letter) &&
      typeof c.why === 'string' &&
      c.why.trim().length > 0 &&
      !leaksCorrectLetter(c.why, answers),
  );

  if (safeDistractor) {
    hints.push({
      level: 2,
      kind: 'eliminate',
      eliminatedLetter: safeDistractor.letter,
      title: isEs
        ? `Pista 2 · Descarta la opción ${safeDistractor.letter}`
        : `Hint 2 · Rule out option ${safeDistractor.letter}`,
      text: safeDistractor.why.trim(),
    });
  } else if (lessonMeta?.trap) {
    hints.push({
      level: 2,
      kind: 'trap',
      title: isEs ? 'Pista 2 · Trampa frecuente' : 'Hint 2 · Watch this trap',
      text: lessonMeta.trap,
    });
  }

  return hints;
}
