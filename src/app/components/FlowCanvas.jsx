import React, { useEffect, useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  Handle,
  Position,
  MarkerType,
  BackgroundVariant,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { ChevronLeft, ChevronRight, RotateCcw, Sparkles } from 'lucide-react';
import { gcpIconFor, roleToneFor } from '../store.js';

/* WCAG 2.2 AA badge fills (all >= 4.5:1 with #ffffff) */
const TONE_STYLES = {
  storage: {
    ring: 'border-blue-600/40 dark:border-blue-400/40',
    ringActive: 'border-blue-700 dark:border-blue-400 ring-4 ring-blue-500/20',
    iconBg: 'bg-blue-500/10 dark:bg-blue-400/15',
    badge: 'bg-blue-700 text-white',
  },
  compute: {
    ring: 'border-violet-600/40 dark:border-violet-400/40',
    ringActive: 'border-violet-700 dark:border-violet-400 ring-4 ring-violet-500/20',
    iconBg: 'bg-violet-500/10 dark:bg-violet-400/15',
    badge: 'bg-violet-700 text-white',
  },
  analytics: {
    ring: 'border-emerald-700/40 dark:border-emerald-400/40',
    ringActive: 'border-emerald-700 dark:border-emerald-400 ring-4 ring-emerald-500/20',
    iconBg: 'bg-emerald-500/10 dark:bg-emerald-400/15',
    badge: 'bg-emerald-700 text-white',
  },
  security: {
    ring: 'border-amber-700/45 dark:border-amber-400/45',
    ringActive: 'border-amber-700 dark:border-amber-400 ring-4 ring-amber-500/20',
    iconBg: 'bg-amber-500/12 dark:bg-amber-400/15',
    badge: 'bg-amber-700 text-white',
  },
  danger: {
    ring: 'border-rose-600/50 dark:border-rose-400/50',
    ringActive: 'border-rose-700 dark:border-rose-400 ring-4 ring-rose-500/25',
    iconBg: 'bg-rose-500/12 dark:bg-rose-400/20',
    badge: 'bg-rose-700 text-white',
  },
};

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function useIsNarrow() {
  const [narrow, setNarrow] = useState(() => (typeof window !== 'undefined' ? window.innerWidth < 640 : false));
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = () => setNarrow(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return narrow;
}

function GcpFlowNode({ data }) {
  const tone = TONE_STYLES[data.tone] || TONE_STYLES.storage;
  const dimmed = data.dimmed;
  const highlighted = data.highlighted;
  return (
    <div
      className={`group relative flex min-w-[200px] max-w-[240px] items-center gap-3 rounded-2xl border bg-[var(--surface)] px-3.5 py-3 shadow-xs transition-all duration-200 ${
        highlighted ? tone.ringActive : tone.ring
      } ${dimmed ? 'opacity-30' : 'opacity-100'}`}
    >
      {/* Paired source + target handles on all 4 sides so control-plane edges never drop */}
      <Handle type="target" position={Position.Left} id="l-tgt" className="!h-2 !w-2 !border-0 !bg-slate-400/70" />
      <Handle type="source" position={Position.Left} id="l-src" className="!h-2 !w-2 !border-0 !opacity-0" />
      <Handle type="target" position={Position.Top} id="t-tgt" className="!h-2 !w-2 !border-0 !bg-slate-400/70" />
      <Handle type="source" position={Position.Top} id="t-src" className="!h-2 !w-2 !border-0 !opacity-0" />
      <div className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone.iconBg}`}>
        <img
          src={`./assets/icons/gcp/${data.icon || 'cloud-storage'}.svg`}
          alt=""
          width="28"
          height="28"
          className="h-7 w-7 object-contain"
        />
        {data.order ? (
          <span className={`absolute -top-1.5 -left-1.5 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold shadow ${tone.badge}`}>
            {data.order}
          </span>
        ) : null}
      </div>
      <div className="min-w-0 flex-1 text-left">
        <div className="flex items-center gap-1.5">
          <div className="truncate text-[13px] font-semibold leading-tight text-[var(--fg)]">{data.title}</div>
          {data.statusBadge ? (
            <span className="shrink-0 rounded-md bg-rose-700 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white">
              {data.statusBadge}
            </span>
          ) : null}
        </div>
        {data.subtitle ? (
          <div className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[var(--fg-muted)]">{data.subtitle}</div>
        ) : null}
      </div>
      <Handle type="source" position={Position.Right} id="r-src" className="!h-2 !w-2 !border-0 !bg-slate-400/70" />
      <Handle type="target" position={Position.Right} id="r-tgt" className="!h-2 !w-2 !border-0 !opacity-0" />
      <Handle type="source" position={Position.Bottom} id="b-src" className="!h-2 !w-2 !border-0 !bg-slate-400/70" />
      <Handle type="target" position={Position.Bottom} id="b-tgt" className="!h-2 !w-2 !border-0 !opacity-0" />
    </div>
  );
}

const NODE_TYPES = { gcp: GcpFlowNode };

export function diagramSpecToFlow(spec) {
  if (!spec) return { nodes: [], edges: [], steps: [] };
  const nodes = [];
  const dataPlane = spec.dataPlane || [];
  const transversal = spec.transversalPlane || [];
  const isTree = spec.archetype === 'decision-tree' && dataPlane.length >= 3;

  dataPlane.forEach((n, i) => {
    const pos = isTree
      ? i === 0
        ? { x: 40, y: Math.max(40, ((dataPlane.length - 2) * 115) / 2 + 20) }
        : { x: 400, y: 20 + (i - 1) * 115 }
      : { x: 40 + i * 320, y: 45 };
    nodes.push({
      id: n.id,
      type: 'gcp',
      position: pos,
      data: {
        title: n.title,
        subtitle: n.subtitle || '',
        icon: n.icon || gcpIconFor(n.title),
        tone: n.category || roleToneFor(n.title),
        order: n.order || i + 1,
        detail: `${n.title}: ${n.subtitle || ''}`,
      },
    });
  });

  transversal.forEach((n, i) => {
    const startX = Math.max(40, ((dataPlane.length - transversal.length) * 320) / 2 + 40);
    nodes.push({
      id: n.id,
      type: 'gcp',
      position: { x: startX + i * 320, y: 235 },
      data: {
        title: n.title,
        subtitle: n.subtitle || '',
        icon: n.icon || gcpIconFor(n.title),
        tone: n.category || 'security',
        order: n.order,
        detail: `${n.title}: ${n.subtitle || ''}`,
      },
    });
  });

  const dataIds = new Set(dataPlane.map(n => n.id));
  const edges = (spec.edges || []).map((e, idx) => {
    const isControl = e.plane === 'control' || e.style === 'dashed';
    const fromInData = dataIds.has(e.from);
    const toInData = dataIds.has(e.to);
    let sourceHandle = 'r-src';
    let targetHandle = 'l-tgt';
    if (!fromInData && toInData) {
      sourceHandle = 't-src';
      targetHandle = 'b-tgt';
    } else if (fromInData && !toInData) {
      sourceHandle = 'b-src';
      targetHandle = 't-tgt';
    }
    return {
      id: e.id || `e-${idx}`,
      source: e.from,
      target: e.to,
      sourceHandle,
      targetHandle,
      label: e.verb || '',
      type: 'smoothstep',
      animated: !isControl,
      style: {
        stroke: isControl ? '#b45309' : '#1d4ed8',
        strokeWidth: isControl ? 1.8 : 2.3,
        strokeDasharray: isControl ? '5 4' : undefined,
      },
      labelStyle: { fontSize: 11, fontWeight: 600, fill: 'var(--fg)' },
      labelBgStyle: { fill: 'var(--surface)', fillOpacity: 0.94, rx: 6, ry: 6 },
      labelBgPadding: [6, 3],
      markerEnd: { type: MarkerType.ArrowClosed, color: isControl ? '#b45309' : '#1d4ed8' },
    };
  });

  const steps = (spec.steps || []).map(s => ({
    focus: s.focus || [],
    edges: s.edges || [],
    caption: s.caption || '',
  }));

  return { nodes, edges, steps, title: spec.title, description: spec.description };
}

export function lessonDiagramToFlow(dg) {
  if (!dg || !Array.isArray(dg.nodes)) return { nodes: [], edges: [], steps: [] };
  const sorted = [...dg.nodes].sort((a, b) => a.y - b.y || a.x - b.x);
  const bands = [];
  for (const n of sorted) {
    const last = bands[bands.length - 1];
    if (last && Math.abs(last[0].y - n.y) < 35) last.push(n);
    else bands.push([n]);
  }

  const nodes = [];
  bands.forEach((band, colIdx) => {
    band.forEach((n, rowIdx) => {
      const title = n.lines[0] || n.id;
      const subtitle = n.lines.slice(1).join(' · ');
      const fullText = n.lines.join(' ');
      const tone = roleToneFor(fullText);
      const yOffset = band.length > 1 ? 25 + rowIdx * 130 : 85;
      nodes.push({
        id: n.id,
        type: 'gcp',
        position: { x: 30 + colIdx * 320, y: yOffset },
        data: {
          title,
          subtitle,
          icon: n.icon || gcpIconFor(fullText),
          tone,
          order: nodes.length + 1,
          detail: subtitle ? `${title}: ${subtitle}` : title,
        },
      });
    });
  });

  const edges = (dg.edges || []).map((e, idx) => {
    const isWarn = /403|block|reject|fail|error|den[iy]|late|drop/i.test(e.label || '');
    const color = isWarn ? '#b91c1c' : '#1d4ed8';
    return {
      id: `le-${idx}`,
      source: e.from,
      target: e.to,
      sourceHandle: 'r-src',
      targetHandle: 'l-tgt',
      label: e.label || '',
      type: 'smoothstep',
      animated: true,
      style: { stroke: color, strokeWidth: 2.2 },
      labelStyle: { fontSize: 11, fontWeight: 600, fill: 'var(--fg)' },
      labelBgStyle: { fill: 'var(--surface)', fillOpacity: 0.94, rx: 6, ry: 6 },
      labelBgPadding: [6, 3],
      markerEnd: { type: MarkerType.ArrowClosed, color },
    };
  });

  const steps = nodes.map((n, i) => ({
    focus: [n.id],
    edges: edges.filter(e => e.source === n.id || e.target === n.id).map(e => e.id),
    caption: `${i + 1}. ${n.data.title}${n.data.subtitle ? ': ' + n.data.subtitle : ''}`,
  }));

  return { nodes, edges, steps, title: dg.title, description: dg.description };
}

export function architectureToFlow(arch, mode = 'success') {
  if (!arch) return { nodes: [], edges: [], steps: [] };
  const mainNodes = arch.nodes.filter(n => n.x < 250);
  const sideNodes = arch.nodes.filter(n => n.x >= 250);

  const nodes = [];
  mainNodes.forEach((n, i) => {
    const full = `${n.label} ${n.caption}`;
    nodes.push({
      id: n.id,
      type: 'gcp',
      position: { x: 30 + i * 320, y: 45 },
      data: {
        title: n.label,
        subtitle: n.caption,
        icon: gcpIconFor(full),
        tone: mode === 'failure' && n.id === 'sink' ? 'storage' : roleToneFor(full),
        order: i + 1,
        detail: n.detail,
        dimmed: mode === 'failure' && n.id === 'sink',
      },
    });
  });

  sideNodes.forEach((n, i) => {
    const full = `${n.label} ${n.caption}`;
    const anchorIdx = Math.max(1, mainNodes.length - 2);
    nodes.push({
      id: n.id,
      type: 'gcp',
      position: { x: 30 + anchorIdx * 320 + i * 320, y: 220 },
      data: {
        title: n.label,
        subtitle: n.caption,
        icon: gcpIconFor(full),
        tone: 'danger',
        statusBadge: mode === 'failure' ? 'ACTIVE' : '',
        detail: n.detail,
        dimmed: mode !== 'failure',
        highlighted: mode === 'failure',
      },
    });
  });

  const sideIds = new Set(sideNodes.map(n => n.id));
  const edges = (arch.edges || []).map((e, idx) => {
    const isActive = e.when === 'always' || e.when === mode;
    const isFailEdge = e.when === 'failure';
    const color = isFailEdge ? '#b91c1c' : '#1d4ed8';
    const toSide = sideIds.has(e.to);
    return {
      id: `ae-${idx}`,
      source: e.from,
      target: e.to,
      sourceHandle: toSide ? 'b-src' : 'r-src',
      targetHandle: toSide ? 't-tgt' : 'l-tgt',
      label: e.label,
      type: 'smoothstep',
      animated: isActive,
      className: isActive ? 'edge-flow-active' : '',
      style: {
        stroke: isActive ? color : '#94a3b8',
        strokeWidth: isActive ? 2.5 : 1.4,
        opacity: isActive ? 1 : 0.25,
      },
      labelStyle: { fontSize: 11, fontWeight: 600, fill: 'var(--fg)', opacity: isActive ? 1 : 0.35 },
      labelBgStyle: { fill: 'var(--surface)', fillOpacity: 0.94, rx: 6, ry: 6 },
      labelBgPadding: [6, 3],
      markerEnd: { type: MarkerType.ArrowClosed, color: isActive ? color : '#94a3b8' },
    };
  });

  return { nodes, edges, steps: [], title: arch.title, description: arch.goal };
}

export default function FlowCanvas({
  nodes: rawNodes,
  edges: rawEdges,
  steps = [],
  height = 360,
  copy,
  onSelectNode,
  headerSlot,
  footerText,
  resetKey,
  dimOthers = true,
}) {
  const [activeStep, setActiveStep] = useState(-1);
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [rfInstance, setRfInstance] = useState(null);
  const isNarrow = useIsNarrow();
  const reducedMotion = prefersReducedMotion();

  useEffect(() => {
    setActiveStep(-1);
    setSelectedNodeId(null);
  }, [resetKey, rawNodes.length, steps.length]);

  const { nodes, edges } = useMemo(() => {
    const stepObj = activeStep >= 0 && steps[activeStep] ? steps[activeStep] : null;
    const focusSet = stepObj
      ? new Set(stepObj.focus)
      : selectedNodeId
        ? new Set([selectedNodeId])
        : null;
    const activeEdgeSet = stepObj?.edges?.length ? new Set(stepObj.edges) : null;

    // On mobile (< 640px), stack nodes vertically so nothing clips off-screen horizontally
    const styledNodes = rawNodes.map((n, idx) => ({
      ...n,
      position: isNarrow ? { x: 24, y: 16 + idx * 124 } : n.position,
      data: {
        ...n.data,
        highlighted: focusSet ? focusSet.has(n.id) : Boolean(n.data.highlighted),
        dimmed: focusSet
          ? (stepObj || dimOthers ? !focusSet.has(n.id) : Boolean(n.data.dimmed))
          : Boolean(n.data.dimmed),
      },
    }));

    const styledEdges = rawEdges.map(e => {
      const handles = isNarrow ? { sourceHandle: 'b-src', targetHandle: 't-tgt' } : {};
      if (!stepObj) {
        return {
          ...e,
          ...handles,
          animated: reducedMotion ? false : Boolean(e.animated),
          className: reducedMotion ? '' : e.className || '',
        };
      }
      const on = activeEdgeSet
        ? activeEdgeSet.has(e.id)
        : focusSet && (focusSet.has(e.source) || focusSet.has(e.target));
      return {
        ...e,
        ...handles,
        animated: reducedMotion ? false : Boolean(on),
        className: !reducedMotion && on ? 'edge-flow-active' : '',
        style: {
          ...e.style,
          opacity: on ? 1 : 0.2,
          strokeWidth: on ? 2.8 : 1.4,
        },
      };
    });

    return { nodes: styledNodes, edges: styledEdges };
  }, [rawNodes, rawEdges, steps, activeStep, selectedNodeId, isNarrow, reducedMotion, dimOthers]);

  useEffect(() => {
    if (!rfInstance) return;
    const id = requestAnimationFrame(() => {
      rfInstance.fitView({ padding: isNarrow ? 0.14 : 0.22, duration: 0 });
    });
    return () => cancelAnimationFrame(id);
  }, [rfInstance, resetKey, isNarrow, rawNodes.length]);

  const selectedNode = useMemo(
    () => rawNodes.find(n => n.id === selectedNodeId) || null,
    [rawNodes, selectedNodeId],
  );

  const activeCaption =
    activeStep >= 0 && steps[activeStep]
      ? steps[activeStep].caption
      : selectedNode?.data?.detail || footerText || copy?.canvas?.clickHint || '';

  const effectiveHeight = isNarrow ? Math.min(540, Math.max(300, rawNodes.length * 86)) : height;

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs">
      {(headerSlot || steps.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-2)]/70 px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--fg-muted)]">
            {headerSlot || (
              <>
                <Sparkles className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
                <span>
                  {activeStep >= 0
                    ? `${copy?.canvas?.step || 'Step'} ${activeStep + 1} ${copy?.canvas?.of || 'of'} ${steps.length}`
                    : copy?.canvas?.clickHint || 'Interactive flow'}
                </span>
              </>
            )}
          </div>
          {steps.length > 0 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedNodeId(null);
                  setActiveStep(s => (s <= 0 ? steps.length - 1 : s - 1));
                }}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold text-[var(--fg)] hover:border-blue-600/50"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                {copy?.canvas?.prev || 'Prev'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedNodeId(null);
                  setActiveStep(s => (s + 1 >= steps.length ? 0 : s + 1));
                }}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-blue-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-800"
              >
                {copy?.canvas?.next || 'Next'}
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              {activeStep >= 0 && (
                <button
                  type="button"
                  onClick={() => setActiveStep(-1)}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  title={copy?.canvas?.showAll || 'Show all'}
                  aria-label={copy?.canvas?.showAll || 'Show all'}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <div style={{ height: effectiveHeight }} className="relative w-full bg-[var(--bg)]">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={NODE_TYPES}
          onInit={setRfInstance}
          fitView
          fitViewOptions={{ padding: isNarrow ? 0.14 : 0.22 }}
          minZoom={0.35}
          maxZoom={1.5}
          nodesDraggable={!isNarrow}
          nodesConnectable={false}
          elementsSelectable={true}
          proOptions={{ hideAttribution: true }}
          onNodeClick={(_, node) => {
            setActiveStep(-1);
            setSelectedNodeId(prev => (prev === node.id ? null : node.id));
            if (onSelectNode) onSelectNode(node);
          }}
        >
          <Background variant={BackgroundVariant.Dots} gap={18} size={1.2} color="var(--border-strong)" />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      {activeCaption && (
        <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-xs leading-relaxed text-[var(--fg)]">
          {activeCaption}
        </div>
      )}
    </div>
  );
}
