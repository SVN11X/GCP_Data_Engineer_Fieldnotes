import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, ArrowRight } from 'lucide-react';
import { fetchData, gcpIconFor } from '../store.js';

export default function CommandPalette({ open, onClose, onNavigate, copy, lang, catalog }) {
  const isEs = lang === 'es';
  const [query, setQuery] = useState('');
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [selected, setSelected] = useState(0);
  const inputRef = useRef(null);
  const prevFocusRef = useRef(null);

  const retiredIds = useMemo(() => {
    const set = new Set();
    for (const q of catalog?.questions || []) {
      if (q.examRelevance === 'retired') set.add(q.id);
    }
    return set;
  }, [catalog?.questions]);

  useEffect(() => {
    if (!open) return;
    prevFocusRef.current = document.activeElement;
    setQuery('');
    setSelected(0);
    setLoadError('');
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 20);

    const onEsc = e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onEsc);

    if (docs.length === 0) {
      setLoading(true);
      fetchData('search-index.json')
        .then(res => setDocs(res.documents || []))
        .catch(err => setLoadError(err.message || 'Load error'))
        .finally(() => setLoading(false));
    }

    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', onEsc);
      if (prevFocusRef.current && typeof prevFocusRef.current.focus === 'function') {
        prevFocusRef.current.focus();
      }
    };
  }, [open, docs.length, onClose]);

  const results = useMemo(() => {
    const q = query.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (!q) return docs.filter(d => d.type === 'Lesson' || d.type === 'Architecture').slice(0, 10);
    const terms = q.split(/\s+/).filter(Boolean);
    const activeHits = [];
    const archivedHits = [];
    for (const d of docs) {
      if (terms.every(t => d.search.includes(t))) {
        const isArchived = d.type === 'Practice' && retiredIds.has(d.id);
        if (isArchived) archivedHits.push({ ...d, archived: true });
        else activeHits.push(d);
        if (activeHits.length >= 20 && archivedHits.length >= 4) break;
      }
    }
    return [...activeHits.slice(0, 20), ...archivedHits.slice(0, 4)];
  }, [query, docs, retiredIds]);

  useEffect(() => {
    if (selected >= results.length) setSelected(0);
  }, [results.length, selected]);

  if (!open) return null;

  const pick = item => {
    if (!item) return;
    onClose();
    onNavigate(item.href);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/70 px-4 pt-20"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={copy.search}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-[var(--fg-muted)]" />
          <input
            ref={inputRef}
            type="text"
            aria-label={copy.searchPlaceholder}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelected(s => Math.min(results.length - 1, s + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelected(s => Math.max(0, s - 1));
              } else if (e.key === 'Enter' && results[selected]) {
                e.preventDefault();
                pick(results[selected]);
              }
            }}
            placeholder={copy.searchPlaceholder}
            className="w-full bg-transparent text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={isEs ? 'Cerrar búsqueda' : 'Close search'}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {loadError ? (
            <div className="p-6 text-center text-xs text-rose-700 dark:text-rose-300">
              {copy.errorLoad} ({loadError})
            </div>
          ) : loading ? (
            <div className="p-6 text-center text-xs text-[var(--fg-muted)]">{copy.loading}</div>
          ) : results.length === 0 ? (
            <div className="p-6 text-center text-xs text-[var(--fg-muted)]">
              {isEs ? 'Sin resultados para esa búsqueda.' : 'No matching items found.'}
            </div>
          ) : (
            results.map((item, idx) => (
              <button
                key={`${item.type}-${item.id}`}
                type="button"
                onClick={() => pick(item)}
                onMouseEnter={() => setSelected(idx)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                  idx === selected ? 'bg-blue-700/12 text-[var(--fg)]' : 'text-[var(--fg)] hover:bg-[var(--surface-2)]'
                }`}
              >
                <img
                  src={`./assets/icons/gcp/${gcpIconFor(item.title)}.svg`}
                  alt=""
                  width="22"
                  height="22"
                  className="h-5.5 w-5.5 shrink-0 object-contain"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--fg-muted)]">
                      {item.type}
                    </span>
                    {item.archived && (
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 dark:text-amber-200">
                        {isEs ? 'Archivada' : 'Archived'}
                      </span>
                    )}
                    <span className="truncate text-xs font-semibold">{item.title}</span>
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-[var(--fg-muted)]">{item.summary}</div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--fg-muted)]" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
