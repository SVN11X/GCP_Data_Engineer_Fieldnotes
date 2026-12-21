import fs from 'node:fs';
import path from 'node:path';

const ARCHETYPES = new Set(['pipeline', 'layers', 'decision-tree', 'sequence']);
const DIRECTIONS = new Set(['ltr', 'ttb', 'swimlanes']);
const TRANSVERSAL_PLANES = new Set(['security', 'governance', 'monitoring', 'billing']);
const countWords = s => String(s || '').trim().split(/\s+/).filter(Boolean).length;

/* Validate a single Spec-First diagram definition against topological, plane-separation, and copy limits. */
export function validateDiagramSpec(spec, iconDir) {
  const errors = [];
  const prefix = `diagram "${spec?.id || '?'}"`;
  if (!spec || typeof spec !== 'object') return ['Diagram entry must be an object'];
  if (!spec.id || typeof spec.id !== 'string') errors.push(`${prefix}: missing string id`);
  if (!ARCHETYPES.has(spec.archetype)) errors.push(`${prefix}: invalid archetype "${spec.archetype}"`);
  if (!DIRECTIONS.has(spec.direction)) errors.push(`${prefix}: invalid direction "${spec.direction}"`);
  if (!spec.title || !spec.description) errors.push(`${prefix}: title and description required`);

  const allNodes = [];
  if (spec.macro) {
    allNodes.push({ ...spec.macro, _loc: 'macro' });
    if (spec.macro.inner) allNodes.push({ ...spec.macro.inner, _loc: 'macro.inner' });
  }
  const dataNodes = Array.isArray(spec.dataPlane) ? spec.dataPlane : [];
  const transNodes = Array.isArray(spec.transversalPlane) ? spec.transversalPlane : [];
  if (!dataNodes.length) errors.push(`${prefix}: dataPlane must have at least 1 node`);
  if (dataNodes.length + transNodes.length > 8) errors.push(`${prefix}: too many meso nodes (${dataNodes.length + transNodes.length} > 8)`);

  for (const n of dataNodes) allNodes.push({ ...n, _loc: 'dataPlane' });
  for (const n of transNodes) allNodes.push({ ...n, _loc: 'transversalPlane' });

  const idMap = new Map();
  const orders = [];
  for (const n of allNodes) {
    if (!n.id) errors.push(`${prefix}: node missing id in ${n._loc}`);
    if (idMap.has(n.id)) errors.push(`${prefix}: duplicate node id "${n.id}"`);
    idMap.set(n.id, n);
    if (!Number.isInteger(n.order) || n.order < 1) errors.push(`${prefix}: node "${n.id}" has invalid order ${n.order}`);
    orders.push(n.order);
    if (n.subtitle !== undefined && countWords(n.subtitle) > 5) {
      errors.push(`${prefix}: node "${n.id}" subtitle exceeds 5 words ("${n.subtitle}")`);
    }
    if (n.icon && iconDir && !fs.existsSync(path.join(iconDir, `${n.icon}.svg`))) {
      errors.push(`${prefix}: missing SVG icon "${n.icon}.svg" for node "${n.id}"`);
    }
    if (n._loc === 'dataPlane' && spec.archetype === 'pipeline') {
      if (TRANSVERSAL_PLANES.has(n.plane) || (n.category === 'security' && transNodes.length > 0)) {
        errors.push(`${prefix}: transversal security/control node "${n.id}" cannot sit inside dataPlane`);
      }
    }
  }

  const sorted = [...orders].sort((a, b) => a - b);
  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i] !== i + 1) {
      errors.push(`${prefix}: node order must be sequential 1..${sorted.length} (got [${sorted.join(',')}])`);
      break;
    }
  }

  const edges = Array.isArray(spec.edges) ? spec.edges : [];
  const edgeIds = new Set();
  const connected = new Set();
  for (const ed of edges) {
    if (!ed.id) errors.push(`${prefix}: edge missing id`);
    if (edgeIds.has(ed.id)) errors.push(`${prefix}: duplicate edge id "${ed.id}"`);
    edgeIds.add(ed.id);
    if (!idMap.has(ed.from)) errors.push(`${prefix}: edge "${ed.id}" unknown from "${ed.from}"`);
    if (!idMap.has(ed.to)) errors.push(`${prefix}: edge "${ed.id}" unknown to "${ed.to}"`);
    if (ed.from === ed.to) errors.push(`${prefix}: edge "${ed.id}" self-loop on "${ed.from}"`);
    const vc = countWords(ed.verb);
    if (vc < 1 || vc > 3) errors.push(`${prefix}: edge "${ed.id}" verb must be 1 to 3 words (got "${ed.verb}")`);
    connected.add(ed.from);
    connected.add(ed.to);
  }

  const mesoNodes = [...dataNodes, ...transNodes];
  if (mesoNodes.length >= 2) {
    for (const n of mesoNodes) {
      if (!connected.has(n.id)) errors.push(`${prefix}: orphan meso node "${n.id}" has no connecting edge`);
    }
  }

  if (Array.isArray(spec.steps)) {
    for (const s of spec.steps) {
      for (const fid of s.focus || []) {
        if (!idMap.has(fid)) errors.push(`${prefix}: step ${s.order} unknown focus node "${fid}"`);
      }
      for (const eid of s.edges || []) {
        if (!edgeIds.has(eid)) errors.push(`${prefix}: step ${s.order} unknown edge "${eid}"`);
      }
    }
  }

  if (spec.details && typeof spec.details === 'object') {
    for (const n of allNodes) {
      if (!spec.details[n.id]?.summary) errors.push(`${prefix}: node "${n.id}" missing detail summary`);
    }
  }

  return errors;
}

export function validateDiagramCatalog(specs, iconDir) {
  if (!Array.isArray(specs)) return ['diagrams.json must be an array'];
  const errors = [];
  const ids = new Set();
  for (const s of specs) {
    if (ids.has(s?.id)) errors.push(`Duplicate diagram id "${s.id}"`);
    ids.add(s?.id);
    errors.push(...validateDiagramSpec(s, iconDir));
  }
  return errors;
}
