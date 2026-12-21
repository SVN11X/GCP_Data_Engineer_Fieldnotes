import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Copy,
  Layers,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  highlightTechnicalTokens,
  mentalModelVariantFor,
  partitionMentalModelSections,
} from '../mentalModel.js';

function RichText({ text }) {
  const tokens = useMemo(() => highlightTechnicalTokens(text), [text]);
  return (
    <>
      {tokens.map((tok, i) => {
        if (tok.kind === 'code') {
          const display = tok.text.startsWith('`') && tok.text.endsWith('`')
            ? tok.text.slice(1, -1)
            : tok.text;
          return (
            <code
              key={i}
              className="mx-0.5 break-words rounded border border-[var(--border)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[0.85em] font-medium text-[var(--fg)]"
            >
              {display}
            </code>
          );
        }
        if (tok.kind === 'term') {
          return (
            <strong key={i} className="font-semibold text-[var(--fg)]">
              {tok.text}
            </strong>
          );
        }
        return <React.Fragment key={i}>{tok.text}</React.Fragment>;
      })}
    </>
  );
}

function GcpChipRow({ chips, servicesLabel }) {
  if (!chips || chips.length === 0) return null;
  return (
    <ul aria-label={servicesLabel} className="mt-3 flex flex-wrap items-center gap-1.5">
      {chips.map(chip => (
        <li
          key={chip.label}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--fg)]"
        >
          <img
            src={`./assets/icons/gcp/${chip.icon}.svg`}
            alt=""
            width="16"
            height="16"
            className="h-4 w-4 shrink-0 object-contain"
          />
          <span>{chip.label}</span>
        </li>
      ))}
    </ul>
  );
}

function RoleBadge({ role, mmCopy }) {
  const label = mmCopy.roles[role] || mmCopy.roles.concept;
  const tone =
    role === 'walkthrough'
      ? 'border-emerald-700/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
      : role === 'rule'
        ? 'border-amber-700/30 bg-amber-500/10 text-amber-900 dark:text-amber-300'
        : role === 'deep-dive'
          ? 'border-violet-700/30 bg-violet-500/10 text-violet-900 dark:text-violet-300'
          : 'border-blue-700/30 bg-blue-500/10 text-blue-800 dark:text-blue-300';

  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold tracking-wide uppercase ${tone}`}>
      {label}
    </span>
  );
}

function PillarPanelHeader({ item, total, mmCopy }) {
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <RoleBadge role={item.role} mmCopy={mmCopy} />
        <span className="font-mono text-xs text-[var(--fg-muted)]">
          {item.numLabel} / {String(total).padStart(2, '0')}
        </span>
      </div>
      <h3 className="text-base font-bold leading-snug text-[var(--fg)] sm:text-lg">
        {item.cleanTitle}
      </h3>
    </div>
  );
}

function PillarTabButton({
  item,
  idx,
  selected,
  layout,
  tabId,
  panelId,
  mmCopy,
  buttonRef,
  onSelect,
  onKeyDown,
}) {
  const isStepper = layout === 'stepper';
  return (
    <button
      ref={buttonRef}
      id={tabId}
      type="button"
      role="tab"
      aria-selected={selected}
      aria-controls={panelId}
      tabIndex={selected ? 0 : -1}
      onClick={() => onSelect(idx)}
      onKeyDown={e => onKeyDown(e, idx)}
      className={
        isStepper
          ? `flex min-h-[52px] items-start gap-2.5 p-3.5 text-left transition active:scale-[0.99] ${
              selected
                ? 'bg-[var(--surface)] text-[var(--fg)] shadow-[inset_0_-2px_0_0_var(--accent)]'
                : 'text-[var(--fg-muted)] hover:bg-[var(--surface)]/60 hover:text-[var(--fg)]'
            }`
          : `flex min-h-[56px] items-start gap-3 p-4 text-left transition active:scale-[0.99] ${
              selected
                ? 'border-l-2 border-l-[var(--accent)] bg-[var(--surface)] text-[var(--fg)]'
                : 'border-l-2 border-l-transparent text-[var(--fg-muted)] hover:bg-[var(--surface)]/60 hover:text-[var(--fg)]'
            }`
      }
    >
      {isStepper ? (
        <span
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-medium ${
            selected
              ? 'bg-blue-700 text-white'
              : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]'
          }`}
        >
          {item.numLabel}
        </span>
      ) : (
        <span className="mt-0.5 font-mono text-xs font-medium text-[var(--accent)]">
          {item.numLabel}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-bold tracking-wide text-[var(--fg-muted)] uppercase">
          {mmCopy.roles[item.role]}
        </div>
        <div className={`mt-0.5 text-xs font-semibold leading-snug ${isStepper ? 'line-clamp-2' : ''}`}>
          {item.cleanTitle}
        </div>
      </div>
    </button>
  );
}

function ScannablePillarBody({ item, briefingContext, mmCopy, compact = false }) {
  const showScenario = item.role === 'walkthrough' && Boolean(briefingContext);
  return (
    <div className={compact ? 'space-y-2.5' : 'space-y-3'}>
      {showScenario && (
        <div className="rounded-xl border-l-2 border-emerald-700 bg-[var(--bg)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--fg-muted)] dark:border-emerald-400">
          <span className="font-bold tracking-wide text-emerald-800 uppercase dark:text-emerald-300">
            {mmCopy.scenarioLabel}:{' '}
          </span>
          <span className="text-[var(--fg)]">{briefingContext}</span>
        </div>
      )}

      <p className="max-w-[65ch] text-sm font-semibold leading-relaxed text-[var(--fg)] sm:text-[15px]">
        <RichText text={item.lead} />
      </p>

      {item.points.length > 0 && (
        <ul className="max-w-[65ch] space-y-2 text-sm leading-relaxed text-[var(--fg-muted)]">
          {item.points.map((pt, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
              />
              <span className="min-w-0 flex-1">
                <RichText text={pt} />
              </span>
            </li>
          ))}
        </ul>
      )}

      <GcpChipRow chips={item.chips} servicesLabel={mmCopy.servicesLabel} />
    </div>
  );
}

function CodeSnippetPanel({ code, copy, copyStatus, onCopy }) {
  if (!code) return null;
  const mmCopy = copy.learn.mentalModel;
  const statusText =
    copyStatus === 'copied'
      ? copy.learn.copied
      : copyStatus === 'error'
        ? mmCopy.copyError
        : copy.learn.copyCode;

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-slate-950">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-2 text-xs text-slate-300">
        <span className="font-mono font-medium">{mmCopy.snippetTitle}</span>
        <div className="flex items-center gap-2">
          <span className="sr-only" aria-live="polite">
            {copyStatus !== 'idle' ? statusText : ''}
          </span>
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex min-h-[30px] items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-100 transition hover:bg-slate-700 active:scale-[0.98]"
          >
            {copyStatus === 'copied' ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : copyStatus === 'error' ? (
              <AlertCircle className="h-3.5 w-3.5 text-amber-300" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {statusText}
          </button>
        </div>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-slate-100">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function DeepDiveAccordion({ expansions, open, onToggle, mmCopy }) {
  const panelId = useId();
  if (!expansions || expansions.length === 0) return null;
  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-[var(--surface-2)] active:bg-[var(--surface-2)] sm:px-5"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent-2)]" />
          <div className="min-w-0">
            <div className="text-xs font-bold text-[var(--fg)] sm:text-sm">
              {mmCopy.deepDiveTitle} ({expansions.length})
            </div>
            <div className="text-[11px] text-[var(--fg-muted)]">{mmCopy.deepDiveSub}</div>
          </div>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--fg-muted)] transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div id={panelId} className="divide-y divide-[var(--border)] border-t border-[var(--border)]">
          {expansions.map(item => (
            <div key={item.id} className="p-4 sm:p-5">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-medium text-[var(--fg-muted)]">{item.numLabel}</span>
                <RoleBadge role={item.role} mmCopy={mmCopy} />
                <h3 className="text-sm font-bold text-[var(--fg)]">{item.cleanTitle}</h3>
              </div>
              <ScannablePillarBody item={item} mmCopy={mmCopy} compact />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function MentalModelStudio({ lesson, copy, fullView }) {
  const mmCopy = copy.learn.mentalModel;
  const variant = mentalModelVariantFor(lesson);
  const { core, expansions } = useMemo(
    () => partitionMentalModelSections(lesson?.sections),
    [lesson?.sections],
  );

  const baseId = useId();
  const tabRefs = useRef([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [showAllCore, setShowAllCore] = useState(false);
  const [showDeepDive, setShowDeepDive] = useState(false);
  const [checkedIds, setCheckedIds] = useState({});
  const [copyStatus, setCopyStatus] = useState('idle');
  const copyTimer = useRef(null);

  useEffect(() => () => {
    if (copyTimer.current) clearTimeout(copyTimer.current);
  }, []);

  useEffect(() => {
    setActiveIdx(0);
    setShowAllCore(false);
    setShowDeepDive(false);
    setCheckedIds({});
    setCopyStatus('idle');
  }, [lesson?.id]);

  if (core.length === 0) return null;

  const safeIdx = Math.min(activeIdx, core.length - 1);
  const activeItem = core[safeIdx];
  const checkedCount = core.filter(item => checkedIds[item.id]).length;
  const briefingContext = lesson?.briefing?.context || '';

  const tabId = idx => `${baseId}-tab-${idx}`;
  const panelId = idx => `${baseId}-panel-${idx}`;

  const handleCopyCode = async () => {
    if (!lesson?.code) return;
    if (copyTimer.current) clearTimeout(copyTimer.current);
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(lesson.code);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('error');
    }
    copyTimer.current = setTimeout(() => setCopyStatus('idle'), 2200);
  };

  const toggleCheck = id => {
    setCheckedIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleTabKeyDown = (e, idx) => {
    let nextIdx = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIdx = (idx + 1) % core.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIdx = (idx - 1 + core.length) % core.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = core.length - 1;
    }
    if (nextIdx === null) return;
    e.preventDefault();
    setActiveIdx(nextIdx);
    tabRefs.current[nextIdx]?.focus();
  };

  const showExpandedList = fullView || showAllCore;

  return (
    <div className="space-y-4">
      {/* Pattern Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold tracking-tight text-[var(--fg)] sm:text-lg">
            {mmCopy.heading}
          </h2>
          <p className="text-xs text-[var(--fg-muted)]">
            {mmCopy.variantSub[variant]}
          </p>
        </div>

        {!fullView && variant === 'guided-stepper' && core.length > 1 && (
          <button
            type="button"
            onClick={() => setShowAllCore(v => !v)}
            aria-pressed={showAllCore}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--fg)] transition hover:border-[var(--accent)] active:scale-[0.98]"
          >
            <Layers className="h-3.5 w-3.5" />
            {showAllCore ? mmCopy.oneByOne : mmCopy.showAllCore}
          </button>
        )}

        {variant === 'ops-checklist' && (
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 font-mono text-xs font-medium text-[var(--fg)]">
              {checkedCount} / {core.length} {mmCopy.reviewedUnit}
            </span>
            {checkedCount > 0 && (
              <button
                type="button"
                onClick={() => setCheckedIds({})}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold text-[var(--fg-muted)] transition hover:border-[var(--accent)] hover:text-[var(--fg)] active:scale-[0.98]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {mmCopy.resetChecks}
              </button>
            )}
          </div>
        )}
      </div>

      {/* VARIANT 1: Guided Stepper (Domains 1 & 2, Brilliant-style) */}
      {variant === 'guided-stepper' && !showExpandedList && (
        <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <div
            role="tablist"
            aria-label={mmCopy.heading}
            className="grid divide-y divide-[var(--border)] border-b border-[var(--border)] bg-[var(--bg)] sm:grid-cols-3 sm:divide-x sm:divide-y-0"
          >
            {core.map((item, idx) => (
              <PillarTabButton
                key={item.id}
                item={item}
                idx={idx}
                selected={idx === safeIdx}
                layout="stepper"
                tabId={tabId(idx)}
                panelId={panelId(idx)}
                mmCopy={mmCopy}
                buttonRef={el => { tabRefs.current[idx] = el; }}
                onSelect={setActiveIdx}
                onKeyDown={handleTabKeyDown}
              />
            ))}
          </div>

          <AnimatePresence mode="wait">
            <m.div
              key={activeItem.id}
              id={panelId(safeIdx)}
              role="tabpanel"
              aria-labelledby={tabId(safeIdx)}
              tabIndex={0}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="space-y-3 p-5 sm:p-6"
            >
              <PillarPanelHeader item={activeItem} total={core.length} mmCopy={mmCopy} />

              <ScannablePillarBody
                item={activeItem}
                briefingContext={briefingContext}
                mmCopy={mmCopy}
              />

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-4">
                <button
                  type="button"
                  disabled={safeIdx === 0}
                  onClick={() => setActiveIdx(i => Math.max(0, i - 1))}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--fg)] transition enabled:hover:border-[var(--accent)] enabled:active:scale-[0.98] disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {mmCopy.prevIdea}
                </button>

                {safeIdx + 1 < core.length ? (
                  <button
                    type="button"
                    onClick={() => setActiveIdx(i => Math.min(core.length - 1, i + 1))}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-800 active:scale-[0.98]"
                  >
                    {mmCopy.nextIdea}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : expansions.length > 0 && !showDeepDive ? (
                  <button
                    type="button"
                    onClick={() => setShowDeepDive(true)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--fg)] transition hover:border-[var(--accent)] active:scale-[0.98]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[var(--accent-2)]" />
                    {mmCopy.openDeepDive}
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    {mmCopy.coreDone}
                  </span>
                )}
              </div>
            </m.div>
          </AnimatePresence>
        </div>
      )}

      {/* VARIANT 2: Two-Pane Studio Tabs (Domains 3 & 4, Stripe Docs style) */}
      {variant === 'studio-tabs' && !showExpandedList && (
        <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] lg:grid lg:grid-cols-[270px_1fr]">
          <div
            role="tablist"
            aria-label={mmCopy.heading}
            aria-orientation="vertical"
            className="flex flex-col divide-y divide-[var(--border)] border-b border-[var(--border)] bg-[var(--bg)] lg:border-r lg:border-b-0"
          >
            {core.map((item, idx) => (
              <PillarTabButton
                key={item.id}
                item={item}
                idx={idx}
                selected={idx === safeIdx}
                layout="rail"
                tabId={tabId(idx)}
                panelId={panelId(idx)}
                mmCopy={mmCopy}
                buttonRef={el => { tabRefs.current[idx] = el; }}
                onSelect={setActiveIdx}
                onKeyDown={handleTabKeyDown}
              />
            ))}
          </div>

          <div
            id={panelId(safeIdx)}
            role="tabpanel"
            aria-labelledby={tabId(safeIdx)}
            tabIndex={0}
            className="min-w-0 space-y-5 p-5 sm:p-6"
          >
            <PillarPanelHeader item={activeItem} total={core.length} mmCopy={mmCopy} />

            <ScannablePillarBody
              item={activeItem}
              briefingContext={briefingContext}
              mmCopy={mmCopy}
            />

            {lesson?.code && (
              <CodeSnippetPanel
                code={lesson.code}
                copy={copy}
                copyStatus={copyStatus}
                onCopy={handleCopyCode}
              />
            )}
          </div>
        </div>
      )}

      {/* VARIANT 3: Operations & Recovery Checklist (Domain 5) or Expanded Core Reading */}
      {(variant === 'ops-checklist' || showExpandedList) && (
        <div className="divide-y divide-[var(--border)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          {core.map(item => {
            const isChecked = Boolean(checkedIds[item.id]);
            const isWalkthrough = item.role === 'walkthrough';
            return (
              <div
                key={item.id}
                className={`p-5 transition ${
                  isWalkthrough ? 'border-l-2 border-l-[var(--accent)] bg-[var(--bg)]/40' : ''
                }`}
              >
                <div className="flex items-start gap-3.5">
                  {variant === 'ops-checklist' ? (
                    <button
                      type="button"
                      aria-pressed={isChecked}
                      aria-label={`${mmCopy.checkItemLabel}: ${item.cleanTitle}`}
                      onClick={() => toggleCheck(item.id)}
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition active:scale-[0.96] ${
                        isChecked
                          ? 'border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800'
                          : 'border-[var(--border-strong)] bg-[var(--bg)] text-[var(--fg-muted)] hover:border-[var(--accent)]'
                      }`}
                    >
                      {isChecked ? <Check className="h-4 w-4" /> : <Circle className="h-3.5 w-3.5" />}
                    </button>
                  ) : (
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] font-mono text-xs font-medium text-[var(--accent)]">
                      {item.numLabel}
                    </span>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      {variant === 'ops-checklist' && (
                        <span className="font-mono text-xs font-medium text-[var(--fg-muted)]">
                          {item.numLabel}
                        </span>
                      )}
                      <RoleBadge role={item.role} mmCopy={mmCopy} />
                      {variant === 'ops-checklist' && isChecked && (
                        <span className="rounded-md bg-emerald-500/12 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                          {mmCopy.checkedBadge}
                        </span>
                      )}
                    </div>
                    <h3 className="mb-2.5 text-base font-bold leading-snug text-[var(--fg)]">
                      {item.cleanTitle}
                    </h3>
                    <ScannablePillarBody
                      item={item}
                      briefingContext={briefingContext}
                      mmCopy={mmCopy}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Optional Deep-Dive Accordion (collapsed by default for 25 lessons with expansion: true) */}
      <DeepDiveAccordion
        expansions={expansions}
        open={showDeepDive}
        onToggle={() => setShowDeepDive(v => !v)}
        mmCopy={mmCopy}
      />

      {/* Code Snippet for Guided Stepper, Ops Checklist, or Full Reading mode */}
      {lesson?.code && (variant !== 'studio-tabs' || showExpandedList) && (
        <CodeSnippetPanel
          code={lesson.code}
          copy={copy}
          copyStatus={copyStatus}
          onCopy={handleCopyCode}
        />
      )}
    </div>
  );
}
