import React, { useMemo, useState } from 'react';
import { MarkerType } from '@xyflow/react';
import { ShieldAlert, CheckCircle2, AlertTriangle } from 'lucide-react';
import FlowCanvas from './FlowCanvas.jsx';

const NODE_DETAILS = {
  en: {
    pubsub: 'Pub/Sub receives messages and keeps them until another system reads them. The exam asks what to do when a message arrives twice, or when it fails many times.',
    dataflow: 'Dataflow cleans and changes the data while it travels. The exam asks how to group events by time and what to do with the ones that arrive late.',
    gate: 'This step checks each record before saving it. A bad record goes to quarantine with the reason, and the good ones continue.',
    bigquery: 'BigQuery saves the tables and answers questions in SQL. The exam asks how to organize a table so each query reads less data and costs less.',
    quarantine: 'Quarantine keeps the bad records apart, and few people can read them. After fixing the cause, you process them again.',
    iam: 'IAM decides who can do what. The exam prefers to give each program only the permission it needs, and not broad roles such as Editor or Owner.',
  },
  es: {
    pubsub: 'Pub/Sub recibe mensajes y los guarda hasta que otro sistema los lee. El examen pregunta qué hacer cuando un mensaje llega dos veces o falla muchas veces.',
    dataflow: 'Dataflow limpia y transforma los datos mientras viajan. El examen pregunta cómo agrupar eventos por tiempo y qué hacer con los que llegan tarde.',
    gate: 'Este paso revisa cada registro antes de guardarlo. Uno malo va a cuarentena con el motivo, y los buenos continúan.',
    bigquery: 'BigQuery guarda las tablas y responde preguntas en SQL. El examen pregunta cómo organizar una tabla para que cada consulta lea menos datos y cueste menos.',
    quarantine: 'La cuarentena guarda aparte los registros malos, y pocas personas pueden leerlos. Tras corregir la causa, se procesan otra vez.',
    iam: 'IAM decide quién puede hacer qué. El examen prefiere dar a cada programa solo el permiso que necesita, y no roles amplios como Editor u Owner.',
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
          subtitle: lang === 'es' ? 'Recibe los mensajes' : 'Receives messages',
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
          subtitle: lang === 'es' ? 'Limpia y agrupa' : 'Cleans and groups',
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
          title: lang === 'es' ? 'Revisión' : 'Check',
          subtitle: isBad ? (lang === 'es' ? 'Datos malos' : 'Bad data') : (lang === 'es' ? '¿Datos correctos?' : 'Is the data right?'),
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
          subtitle: isIam ? (lang === 'es' ? 'Acceso bloqueado' : 'Write denied') : (lang === 'es' ? 'Tablas para consultar' : 'Tables to query'),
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
          title: 'IAM',
          subtitle: isIam ? (lang === 'es' ? 'Permiso denegado' : 'Permission denied') : (lang === 'es' ? 'Quién puede hacer qué' : 'Who can do what'),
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
          title: lang === 'es' ? 'Cuarentena' : 'Quarantine',
          subtitle: lang === 'es' ? 'Registros malos' : 'Bad records',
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
        label: lang === 'es' ? 'Apartar' : 'Put apart',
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
