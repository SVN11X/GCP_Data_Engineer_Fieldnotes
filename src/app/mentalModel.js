/* Pure helpers for transforming lesson.sections into scannable, domain-varied Mental Model experiences. */

const ABBREVIATIONS = /(?:e\.g|i\.e|etc|vs|approx|min|max)$/i;

export function stripLeadingNumber(title) {
  return String(title || '')
    .replace(/^\s*\d+[.)]\s+/, '')
    .trim();
}

export function splitIntoLeadAndPoints(body) {
  const clean = String(body || '').trim();
  if (!clean) return { lead: '', points: [] };

  const sentences = [];
  let start = 0;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (ch !== '.' && ch !== '!' && ch !== '?') continue;

    const next = clean[i + 1];
    const isEnd = i === clean.length - 1;
    const followedBySpace = next === ' ' || next === '\n' || next === '\t';
    if (!isEnd && !followedBySpace) continue;

    if (ch === '.') {
      const sliceBefore = clean.slice(start, i);
      if (ABBREVIATIONS.test(sliceBefore)) continue;
      if (/\b[A-Z]$/.test(sliceBefore)) continue;
    }

    const piece = clean.slice(start, i + 1).trim();
    if (piece) sentences.push(piece);
    start = i + 1;
    while (start < clean.length && /\s/.test(clean[start])) start += 1;
    i = start - 1;
  }

  if (start < clean.length) {
    const tail = clean.slice(start).trim();
    if (tail) sentences.push(tail);
  }

  if (sentences.length === 0) return { lead: clean, points: [] };
  return {
    lead: sentences[0],
    points: sentences.slice(1),
  };
}

const GCP_CHIP_RULES = [
  { pattern: /\bBigQuery ML\b|\bML\.[A-Z_]+\b/, label: 'BigQuery ML', icon: 'vertex-ai' },
  { pattern: /\bBigLake\b/i, label: 'BigLake', icon: 'bigquery' },
  { pattern: /\bBigQuery\b|\bBI Engine\b/i, label: 'BigQuery', icon: 'bigquery' },
  { pattern: /\bCloud Bigtable\b|\bBigtable\b/i, label: 'Bigtable', icon: 'bigtable' },
  { pattern: /\bCloud Storage\b|\bGCS\b/i, label: 'Cloud Storage', icon: 'cloud-storage' },
  { pattern: /\bPub\/Sub\b/i, label: 'Pub/Sub', icon: 'pubsub' },
  { pattern: /\bDataflow\b|\bApache Beam\b/i, label: 'Dataflow', icon: 'dataflow' },
  { pattern: /\bDataproc\b|\bPySpark\b|\bSpark\b/i, label: 'Dataproc', icon: 'dataproc' },
  { pattern: /\bDataform\b/i, label: 'Dataform', icon: 'workflows' },
  { pattern: /\bWorkflows\b/i, label: 'Workflows', icon: 'workflows' },
  { pattern: /\bData Fusion\b/i, label: 'Data Fusion', icon: 'integration-services' },
  { pattern: /\bDataplex\b|\bData Catalog\b|\bKnowledge Catalog\b/i, label: 'Dataplex', icon: 'dataplex' },
  { pattern: /\bDatastream\b/i, label: 'Datastream', icon: 'datastream' },
  { pattern: /\bCloud Composer\b|\bAirflow\b/i, label: 'Cloud Composer', icon: 'cloud-composer' },
  { pattern: /\bCloud SQL\b|\bPostgreSQL\b|\bMySQL\b/i, label: 'Cloud SQL', icon: 'cloud-sql' },
  { pattern: /\bAlloyDB\b/i, label: 'AlloyDB', icon: 'alloydb' },
  { pattern: /\bSpanner\b/i, label: 'Cloud Spanner', icon: 'cloud-spanner' },
  { pattern: /\bLooker\b/i, label: 'Looker', icon: 'looker' },
  { pattern: /\bVertex AI\b|\bGemini\b|\bVector Search\b/i, label: 'Vertex AI', icon: 'vertex-ai' },
  { pattern: /\bWorkload Identity Federation\b/i, label: 'Workload Identity', icon: 'ms-vpn-key' },
  { pattern: /\bService Account\b|\bcuenta de servicio\b/i, label: 'Service Account', icon: 'ms-person' },
  { pattern: /\bIAM\b/, label: 'IAM', icon: 'iam' },
  { pattern: /\bCMEK\b|\bCloud KMS\b|\bSensitive Data Protection\b|\bCloud DLP\b/i, label: 'KMS / DLP', icon: 'ms-shield-lock' },
  { pattern: /\bVPC Service Controls\b|\bPrivate Service Connect\b|\bVPC\b/i, label: 'VPC Security', icon: 'vpc' },
  { pattern: /\bCloud Monitoring\b|\bCloud Logging\b|\bAudit Logs\b/i, label: 'Observability', icon: 'cloud-monitoring' },
  { pattern: /\bCloud Run\b|\bCloud Functions\b/i, label: 'Cloud Run', icon: 'cloud-run' },
  { pattern: /\bGKE\b/i, label: 'GKE', icon: 'gke' },
  { pattern: /\bStorage Transfer\b|\bTransfer Appliance\b/i, label: 'Transfer', icon: 'migration' },
];

export function extractGcpChips(text, max = 4) {
  const source = String(text || '');
  if (!source) return [];
  const chips = [];
  const seenLabels = new Set();

  for (const rule of GCP_CHIP_RULES) {
    if (rule.pattern.test(source) && !seenLabels.has(rule.label)) {
      seenLabels.add(rule.label);
      chips.push({ label: rule.label, icon: rule.icon });
      if (chips.length >= max) break;
    }
  }
  return chips;
}

function classifyRole(cleanTitle, idx) {
  if (/example|walk\s*through|paso a paso|escenario|ejemplo|recorre/i.test(cleanTitle)) {
    return 'walkthrough';
  }
  if (/choose|choice|avoid|elige|evita|separa|decide|audit|revisa|check|compare|compara|plan/i.test(cleanTitle)) {
    return 'rule';
  }
  if (idx === 2) return 'walkthrough';
  if (idx === 1) return 'rule';
  return 'concept';
}

function enrichSection(sec, idx, isExpansion) {
  const cleanTitle = stripLeadingNumber(sec?.title);
  const { lead, points } = splitIntoLeadAndPoints(sec?.body);
  const chips = extractGcpChips(`${cleanTitle} ${sec?.body || ''}`, 4);
  return {
    id: `sec-${idx + 1}`,
    index: idx,
    numLabel: String(idx + 1).padStart(2, '0'),
    rawTitle: sec?.title || '',
    cleanTitle,
    lead,
    points,
    chips,
    role: isExpansion ? 'deep-dive' : classifyRole(cleanTitle, idx),
    references: Array.isArray(sec?.references) ? sec.references : [],
    expansion: Boolean(sec?.expansion),
  };
}

export function partitionMentalModelSections(sections) {
  const list = Array.isArray(sections) ? sections : [];
  const rawCore = list.filter(s => !s?.expansion);
  const rawExp = list.filter(s => Boolean(s?.expansion));

  const coreSource = rawCore.length > 0 ? rawCore : rawExp;
  const expSource = rawCore.length > 0 ? rawExp : [];

  const core = coreSource.map((s, idx) => enrichSection(s, idx, false));
  const expansions = expSource.map((s, idx) => enrichSection(s, core.length + idx, true));

  return { core, expansions };
}

export function mentalModelVariantFor(lesson) {
  const domain = Number(lesson?.domain || 1);
  if (domain === 3 || domain === 4) return 'studio-tabs';
  if (domain === 5) return 'ops-checklist';
  return 'guided-stepper';
}

const TOKEN_PATTERN = /(`[^`]+`|\broles\/[a-zA-Z0-9_.-]+|\bML\.[A-Z0-9_]+|\b(?:PARTITION BY|CLUSTER BY|SELECT|WHERE|GROUP BY|LIMIT)\b|\b(?:Workload Identity Federation|Cloud Composer|Cloud Spanner|Cloud Storage|Cloud Monitoring|Cloud Logging|Cloud SQL|Vertex AI|BigQuery ML|BigQuery|BigLake|Bigtable|Dataflow|Dataproc|Datastream|Dataplex|Dataform|AlloyDB|Looker|Pub\/Sub)\b|\b(?:CMEK|IAM|RPO|RTO|ETL|ELT|CDC|VPC|SQL|SLO|SLA|TTL|DLP|GKE)\b)/g;

const CODE_TOKEN = /^(`|`[^`]+`|roles\/|ML\.|PARTITION BY$|CLUSTER BY$|SELECT$|WHERE$|GROUP BY$|LIMIT$)/;

export function highlightTechnicalTokens(text) {
  const str = String(text || '');
  if (!str) return [];

  const tokens = [];
  let lastIndex = 0;
  TOKEN_PATTERN.lastIndex = 0;

  let match;
  while ((match = TOKEN_PATTERN.exec(str)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ text: str.slice(lastIndex, match.index), kind: 'plain' });
    }
    const val = match[0];
    const kind = CODE_TOKEN.test(val) ? 'code' : 'term';
    tokens.push({ text: val, kind });
    lastIndex = match.index + val.length;
  }

  if (lastIndex < str.length) {
    tokens.push({ text: str.slice(lastIndex), kind: 'plain' });
  }
  return tokens;
}
