import React, { useMemo, useState } from 'react';
import { MarkerType } from '@xyflow/react';
import { ShieldAlert, CheckCircle2, AlertTriangle } from 'lucide-react';
import FlowCanvas from './FlowCanvas.jsx';

const NODE_DETAILS = {
  en: {
    pubsub: 'Pub/Sub decouples producers from Dataflow. Exam focus: at-least-once delivery, dead-letter topics, seek/replay retention, and why message ordering keys do not replace business deduplication.',
    dataflow: 'Dataflow (Apache Beam) handles both batch and streaming. Exam focus: event-time windows, watermarks, allowed lateness, side outputs for bad records, and Streaming Engine.',
    gate: 'Validation boundary separates schema checks from sink writes. Malformed events keep an ID and reason in Quarantine so valid events keep flowing.',
    bigquery: 'BigQuery stores curated analytics tables. Exam focus: partitioning by DATE/TIMESTAMP, clustering high-cardinality filter keys, Storage Write API, and Editions autoscaling.',
    quarantine: 'Restricted Quarantine holds rejected records with minimal PII for controlled replay after fixing upstream producers.',
    iam: 'IAM Security Gate enforces least privilege. Exam focus: narrow custom/predefined roles per service account instead of project-wide Editor or Owner keys.',
  },
  es: {
    pubsub: 'Pub/Sub desacopla productores de Dataflow. En el examen: entrega at-least-once, temas dead-letter, retención para replay y deduplicación por ID de negocio.',
    dataflow: 'Dataflow (Apache Beam) unifica batch y streaming. En el examen: ventanas por event-time, watermarks, allowed lateness, side outputs para errores y Streaming Engine.',
    gate: 'La frontera de validación separa el control de esquema de la escritura final. Los registros dañados van a Cuarentena sin frenar el flujo válido.',
    bigquery: 'BigQuery guarda tablas analíticas curadas. En el examen: particionamiento por fecha, clustering por columnas de filtro, Storage Write API y Editions.',
    quarantine: 'Cuarentena restringida guarda registros rechazados con datos mínimos para diagnosticar y reprocesar sin perder eventos.',
    iam: 'IAM aplica privilegio mínimo. En el examen: roles acotados por cuenta de servicio y recurso en lugar de claves amplias de Editor u Owner.',
  },
};

export default function HomeHeroFlow({ lang, copy }) {
  const [scenario, setScenario] = useState('normal');
  const [inspected, setInspected] = useState(null);
  const details = NODE_DETAILS[lang === 'es' ? 'es' : 'en'];

  const { nodes, edges } = useMemo(() => {
    const isBad = scenario === 'bad';
    const isIam = scenario === 'iam';

    const ns = [
      {
        id: 'pubsub',
        type: 'gcp',
        position: { x: 20, y: 40 },
        data: {
          title: 'Pub/Sub',
          subtitle: lang === 'es' ? 'Ingesta desacoplada' : 'Decoupled event stream',
          icon: 'pubsub',
          tone: 'storage',
          order: 1,
          detail: details.pubsub,
        },
      },
      {
        id: 'dataflow',
        type: 'gcp',
        position: { x: 335, y: 40 },
        data: {
          title: 'Dataflow / Beam',
          subtitle: lang === 'es' ? 'Ventanas y limpieza' : 'Window, dedupe, validate',
          icon: 'dataflow',
          tone: 'compute',
          order: 2,
          detail: details.dataflow,
        },
      },
      {
        id: 'gate',
        type: 'gcp',
        position: { x: 650, y: 40 },
        data: {
          title: lang === 'es' ? 'Validación' : 'Validation Gate',
          subtitle: isBad ? (lang === 'es' ? 'Esquema inválido' : 'Malformed schema') : (lang === 'es' ? 'Contrato de datos' : 'Schema contract'),
          icon: 'workflows',
          tone: isBad ? 'danger' : 'compute',
          statusBadge: isBad ? 'SPLIT' : '',
          order: 3,
          detail: details.gate,
          highlighted: isBad,
        },
      },
      {
        id: 'bigquery',
        type: 'gcp',
        position: { x: 965, y: 40 },
        data: {
          title: 'BigQuery',
          subtitle: isIam ? (lang === 'es' ? 'Acceso bloqueado' : 'Write denied') : (lang === 'es' ? 'Tablas particionadas' : 'Partitioned warehouse'),
          icon: 'bigquery',
          tone: isIam ? 'danger' : 'analytics',
          statusBadge: isIam ? '403' : '',
          order: 4,
          detail: details.bigquery,
          dimmed: isBad,
          highlighted: isIam || scenario === 'normal',
        },
      },
      {
        id: 'iam',
        type: 'gcp',
        position: { x: 335, y: 225 },
        data: {
          title: 'IAM Policy Gate',
          subtitle: isIam ? (lang === 'es' ? 'Privilegio mínimo activo' : 'Least privilege blocks key') : (lang === 'es' ? 'Roles por servicio' : 'Scoped service accounts'),
          icon: 'security-identity',
          tone: isIam ? 'danger' : 'security',
          statusBadge: isIam ? 'DENY' : '',
          detail: details.iam,
          highlighted: isIam,
        },
      },
      {
        id: 'quarantine',
        type: 'gcp',
        position: { x: 650, y: 225 },
        data: {
          title: lang === 'es' ? 'Cuarentena GCS' : 'Quarantine Bucket',
          subtitle: lang === 'es' ? 'Side output + motivo' : 'Side output + error reason',
          icon: 'ms-warning',
          tone: 'danger',
          statusBadge: isBad ? 'ACTIVE' : '',
          detail: details.quarantine,
          dimmed: !isBad,
          highlighted: isBad,
        },
      },
    ];

    const edge = (id, source, target, opts = {}) => ({
      id,
      source,
      target,
      sourceHandle: opts.sh || 'r-src',
      targetHandle: opts.th || 'l-tgt',
      label: opts.label || '',
      type: 'smoothstep',
      animated: opts.active !== false,
      className: opts.active !== false ? 'edge-flow-active' : '',
      style: {
        stroke: opts.color || '#1d4ed8',
        strokeWidth: opts.active === false ? 1.4 : 2.5,
        strokeDasharray: opts.dashed ? '5 4' : undefined,
        opacity: opts.active === false ? 0.22 : 1,
      },
      labelStyle: { fontSize: 11, fontWeight: 600, fill: 'var(--fg)', opacity: opts.active === false ? 0.35 : 1 },
      labelBgStyle: { fill: 'var(--surface)', fillOpacity: 0.94, rx: 6, ry: 6 },
      labelBgPadding: [6, 3],
      markerEnd: { type: MarkerType.ArrowClosed, color: opts.color || '#1d4ed8' },
    });

    const es = [
      edge('h1', 'pubsub', 'dataflow', { label: lang === 'es' ? 'Pull' : 'Stream', color: '#1d4ed8' }),
      edge('h2', 'dataflow', 'gate', { label: lang === 'es' ? 'Transforma' : 'Transform', color: '#6d28d9' }),
      edge('h3', 'gate', 'bigquery', {
        label: isIam ? '403 Blocked' : (lang === 'es' ? 'Aceptado' : 'Curated'),
        color: isIam ? '#b91c1c' : '#047857',
        active: !isBad,
      }),
      edge('h4', 'gate', 'quarantine', {
        sh: 'b-src',
        th: 't-tgt',
        label: lang === 'es' ? 'Side output' : 'Dead-letter',
        color: '#b91c1c',
        active: isBad,
      }),
      edge('h5', 'iam', 'dataflow', {
        sh: 't-src',
        th: 'b-tgt',
        label: lang === 'es' ? 'Autoriza' : 'Authorizes',
        color: isIam ? '#b91c1c' : '#b45309',
        dashed: true,
        active: true,
      }),
      edge('h6', 'iam', 'bigquery', {
        sh: 'r-src',
        th: 'b-tgt',
        label: isIam ? 'IAM 403' : (lang === 'es' ? 'Rol Writer' : 'Writer role'),
        color: isIam ? '#b91c1c' : '#b45309',
        dashed: true,
        active: isIam || scenario === 'normal',
      }),
    ];

    return { nodes: ns, edges: es };
  }, [scenario, lang, details]);

  const buttons = [
    { id: 'normal', label: copy.home.scenarios.normal, Icon: CheckCircle2, activeCls: 'bg-emerald-700 text-white border-emerald-700' },
    { id: 'bad', label: copy.home.scenarios.bad, Icon: AlertTriangle, activeCls: 'bg-rose-700 text-white border-rose-700' },
    { id: 'iam', label: copy.home.scenarios.iam, Icon: ShieldAlert, activeCls: 'bg-amber-700 text-white border-amber-700' },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-wide text-[var(--fg-muted)] uppercase">
          {copy.home.liveLabel}
        </span>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Pipeline simulation scenarios">
          {buttons.map(({ id, label, Icon, activeCls }) => {
            const on = scenario === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setScenario(id);
                  setInspected(null);
                }}
                aria-pressed={on}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  on
                    ? activeCls
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:border-[var(--border-strong)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <FlowCanvas
        nodes={nodes}
        edges={edges}
        height={335}
        copy={copy}
        resetKey={`${scenario}-${lang}`}
        dimOthers={false}
        onSelectNode={node => setInspected(node.data.detail)}
        footerText={inspected || copy.home.scenarioNotes[scenario]}
      />
    </div>
  );
}
