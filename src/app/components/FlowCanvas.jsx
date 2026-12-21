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

const TONE_STYLES = {
  storage: {
    ring: 'border-blue-500/40 dark:border-blue-400/40',
    ringActive: 'border-blue-600 dark:border-blue-400 ring-4 ring-blue-500/20',
    iconBg: 'bg-blue-500/10 dark:bg-blue-400/15',
    badge: 'bg-blue-600 text-white',
    stroke: '#2563eb',
  },
  compute: {
    ring: 'border-violet-500/40 dark:border-violet-400/40',
    ringActive: 'border-violet-600 dark:border-violet-400 ring-4 ring-violet-500/20',
    iconBg: 'bg-violet-500/10 dark:bg-violet-400/15',
    badge: 'bg-violet-600 text-white',
    stroke: '#7c3aed',
  },
  analytics: {
    ring: 'border-emerald-500/40 dark:border-emerald-400/40',
    ringActive: 'border-emerald-600 dark:border-emerald-400 ring-4 ring-emerald-500/20',
    iconBg: 'bg-emerald-500/10 dark:bg-emerald-400/15',
    badge: 'bg-emerald-600 text-white',
    stroke: '#059669',
  },
  security: {
    ring: 'border-amber-500/45 dark:border-amber-400/45',
    ringActive: 'border-amber-600 dark:border-amber-400 ring-4 ring-amber-500/20',
    iconBg: 'bg-amber-500/12 dark:bg-amber-400/15',
    badge: 'bg-amber-600 text-white',
    stroke: '#d97706',
  },
  danger: {
    ring: 'border-rose-500/50 dark:border-rose-400/50',
    ringActive: 'border-rose-600 dark:border-rose-400 ring-4 ring-rose-500/25',
    iconBg: 'bg-rose-500/12 dark:bg-rose-400/20',
    badge: 'bg-rose-600 text-white',
    stroke: '#dc2626',
  },
};

function GcpFlowNode({ data }) {
  const tone = TONE_STYLES[data.tone] || TONE_STYLES.storage;
  const dimmed = data.dimmed;
  const highlighted = data.highlighted;
  return (
    <div
      className={`group relative flex min-w-[205px] max-w-[245px] items-center gap-3 rounded-2xl border bg-[var(--surface)] px-3.5 py-3 shadow-sm transition-all duration-200 ${
        highlighted ? tone.ringActive : tone.ring
      } ${dimmed ? 'opacity-30 scale-[0.98]' : 'opacity-100 hover:-translate-y-0.5 hover:shadow-md'}`}
    >
      <Handle type="target" position={Position.Left} id="l" className="!h-2 !w-2 !border-0 !bg-slate-400/70" />
      <Handle type="target" position={Position.Top} id="t" className="!h-2 !w-2 !border-0 !bg-slate-400/70" />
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
            <span className="shrink-0 rounded-md bg-rose-600 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
              {data.statusBadge}
            </span>
          ) : null}
        </div>
        {data.subtitle ? (
          <div className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[var(--fg-muted)]">{data.subtitle}</div>
        ) : null}
      </div>
      <Handle type="source" position={Position.Right} id="r" className="!h-2 !w-2 !border-0 !bg-slate-400/70" />
      <Handle type="source" position={Position.Bottom} id="b" className="!h-2 !w-2 !border-0 !bg-slate-400/70" />
    </div>
  );
}

const NODE_TYPES = { gcp: GcpFlowNode };

/* Adapter 1: Convert a content/diagrams.json catalog entry into React Flow nodes + edges */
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
        : { x: 380, y: 20 + (i - 1) * 115 }
      : { x: 40 + i * 290, y: 50 };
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
    const startX = Math.max(40, ((dataPlane.length - transversal.length) * 290) / 2 + 40);
    nodes.push({
      id: n.id,
      type: 'gcp',
      position: { x: startX + i * 290, y: 230 },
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
    let sourceHandle = 'r';
    let targetHandle = 'l';
    if (!fromInData && toInData) {
      sourceHandle = 't';
      targetHandle = 'b';
    } else if (fromInData && !toInData) {
      sourceHandle = 'b';
      targetHandle = 't';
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
        stroke: isControl ? '#d97706' : '#2563eb',
        strokeWidth: isControl ? 1.8 : 2.3,
        strokeDasharray: isControl ? '5 4' : undefined,
      },
      labelStyle: { fontSize: 11, fontWeight: 600, fill: 'var(--fg)' },
      labelBgStyle: { fill: 'var(--surface)', fillOpacity: 0.92, rx: 6, ry: 6 },
      labelBgPadding: [6, 3],
      markerEnd: { type: MarkerType.ArrowClosed, color: isControl ? '#d97706' : '#2563eb' },
    };
  });

  const steps = (spec.steps || []).map(s => ({
    focus: s.focus || [],
    edges: s.edges || [],
    caption: s.caption || '',
  }));

  return { nodes, edges, steps, title: spec.title, description: spec.description };
}

/* Adapter 2: Convert any lesson.block.diagram into a crisp horizontal/layered React Flow graph */
export function lessonDiagramToFlow(dg) {
  if (!dg || !Array.isArray(dg.nodes)) return { nodes: [], edges: [], steps: [] };
  // Group nodes by original y-band so parallel branches stay stacked vertically while pipeline flows left-to-right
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
      const yOffset = band.length > 1 ? 30 + rowIdx * 130 : 90;
      nodes.push({
        id: n.id,
        type: 'gcp',
        position: { x: 30 + colIdx * 275, y: yOffset },
        data: {
          title,
          subtitle,
          icon: gcpIconFor(fullText),
          tone,
          order: nodes.length + 1,
          detail: subtitle ? `${title} — ${subtitle}` : title,
        },
      });
    });
  });

  const edges = (dg.edges || []).map((e, idx) => {
    const isWarn = /403|block|reject|fail|error|den[iy]|late|drop/i.test(e.label || '');
    const color = isWarn ? '#dc2626' : '#2563eb';
    return {
      id: `le-${idx}`,
      source: e.from,
      target: e.to,
      sourceHandle: 'r',
      targetHandle: 'l',
      label: e.label || '',
      type: 'smoothstep',
      animated: true,
      style: { stroke: color, strokeWidth: 2.2 },
      labelStyle: { fontSize: 11, fontWeight: 600, fill: 'var(--fg)' },
      labelBgStyle: { fill: 'var(--surface)', fillOpacity: 0.92, rx: 6, ry: 6 },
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

/* Adapter 3: Convert a content/architectures.json blueprint into a live failure-injectable React Flow canvas */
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
      position: { x: 30 + i * 255, y: 55 },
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
      position: { x: 30 + anchorIdx * 255 + i * 255, y: 215 },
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
    const color = isFailEdge ? '#dc2626' : '#2563eb';
    const toSide = sideIds.has(e.to);
    return {
      id: `ae-${idx}`,
      source: e.from,
      target: e.to,
      sourceHandle: toSide ? 'b' : 'r',
      targetHandle: toSide ? 't' : 'l',
      label: e.label,
      type: 'smoothstep',
      animated: isActive,
      className: isActive ? 'edge-flow-active' : '',
      style: {
        stroke: isActive ? color : '#94a3b8',
        strokeWidth: isActive ? 2.6 : 1.4,
        opacity: isActive ? 1 : 0.25,
      },
      labelStyle: { fontSize: 11, fontWeight: 600, fill: 'var(--fg)', opacity: isActive ? 1 : 0.35 },
      labelBgStyle: { fill: 'var(--surface)', fillOpacity: 0.92, rx: 6, ry: 6 },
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
}) {
  const [activeStep, setActiveStep] = useState(-1); // -1 = overview
  const [selectedNodeId, setSelectedNodeId] = useState(null);

  useEffect(() => {
    setActiveStep(-1);
    setSelectedNodeId(null);
  }, [rawNodes.length, steps.length]);

  const { nodes, edges } = useMemo(() => {
    const stepObj = activeStep >= 0 && steps[activeStep] ? steps[activeStep] : null;
    const focusSet = stepObj
      ? new Set(stepObj.focus)
      : selectedNodeId
        ? new Set([selectedNodeId])
        : null;
    const activeEdgeSet = stepObj?.edges?.length ? new Set(stepObj.edges) : null;

    const styledNodes = rawNodes.map(n => ({
      ...n,
      data: {
        ...n.data,
        highlighted: focusSet ? focusSet.has(n.id) : Boolean(n.data.highlighted),
        dimmed: focusSet ? !focusSet.has(n.id) : Boolean(n.data.dimmed),
      },
    }));

    const styledEdges = rawEdges.map(e => {
      if (!stepObj) return e;
      const on = activeEdgeSet
        ? activeEdgeSet.has(e.id)
        : focusSet && (focusSet.has(e.source) || focusSet.has(e.target));
      return {
        ...e,
        animated: Boolean(on),
        className: on ? 'edge-flow-active' : '',
        style: {
          ...e.style,
          opacity: on ? 1 : 0.2,
          strokeWidth: on ? 2.8 : 1.4,
        },
      };
    });

    return { nodes: styledNodes, edges: styledEdges };
  }, [rawNodes, rawEdges, steps, activeStep, selectedNodeId]);

  const selectedNode = useMemo(
    () => rawNodes.find(n => n.id === selectedNodeId) || null,
    [rawNodes, selectedNodeId],
  );

  const activeCaption =
    activeStep >= 0 && steps[activeStep]
      ? steps[activeStep].caption
      : selectedNode?.data?.detail || footerText || copy?.canvas?.clickHint || '';

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
      {(headerSlot || steps.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-2)]/70 px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--fg-muted)]">
            {headerSlot || (
              <>
                <Sparkles className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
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
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold text-[var(--fg)] transition hover:border-blue-500/50 hover:text-blue-600 dark:hover:text-blue-400"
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
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-blue-700"
              >
                {copy?.canvas?.next || 'Next'}
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              {activeStep >= 0 && (
                <button
                  type="button"
                  onClick={() => setActiveStep(-1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs font-medium text-[var(--fg-muted)] transition hover:text-[var(--fg)]"
                  title={copy?.canvas?.showAll || 'Show all'}
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <div style={{ height }} className="relative w-full bg-[var(--bg)]">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={NODE_TYPES}
          fitView
          fitViewOptions={{ padding: 0.22 }}
          minZoom={0.45}
          maxZoom={1.5}
          nodesDraggable={true}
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
