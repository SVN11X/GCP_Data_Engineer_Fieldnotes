import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { m } from 'motion/react';
import {
  Search,
  Sun,
  Moon,
  Focus,
  ChevronDown,
  Menu,
  X,
} from 'lucide-react';
import {
  fetchData,
  loadProgress,
  saveProgress,
  loadLang,
  saveLang,
  loadFocus,
  saveFocus,
  touchStreak,
  sm2Next,
} from './store.js';
import { useCopy } from './i18n.js';
import CommandPalette from './components/CommandPalette.jsx';
import HomeView from './views/HomeView.jsx';
const LearnView = lazy(() => import('./views/LearnView.jsx'));
const BasicsView = lazy(() => import('./views/BasicsView.jsx'));
const SqlView = lazy(() => import('./views/SqlView.jsx'));
const CloudLabsView = lazy(() => import('./views/CloudLabsView.jsx'));
const ReadyView = lazy(() => import('./views/ReadyView.jsx'));
const TermProvider = lazy(() => import('./components/Terms.jsx').then(m => ({ default: m.TermProvider })));
const LessonView = lazy(() => import('./views/LessonView.jsx'));
const LabView = lazy(() => import('./views/LabView.jsx'));
const PracticeView = lazy(() => import('./views/PracticeView.jsx'));
const ExamView = lazy(() => import('./views/ExamView.jsx'));
const DiagnosticView = lazy(() => import('./views/ToolsViews.jsx').then(m => ({ default: m.DiagnosticView })));
const FastReviewView = lazy(() => import('./views/ToolsViews.jsx').then(m => ({ default: m.FastReviewView })));
const EnglishView = lazy(() => import('./views/ToolsViews.jsx').then(m => ({ default: m.EnglishView })));
const ProgressView = lazy(() => import('./views/ToolsViews.jsx').then(m => ({ default: m.ProgressView })));
const ResourcesView = lazy(() => import('./views/ToolsViews.jsx').then(m => ({ default: m.ResourcesView })));
const SourcesView = lazy(() => import('./views/ToolsViews.jsx').then(m => ({ default: m.SourcesView })));

const KNOWN_VIEWS = new Set([
  '', 'home', 'basics', 'sql', 'learn', 'lab', 'architectures', 'workshops', 'compare',
  'practice', 'exam', 'diagnostic', 'review', 'english', 'cloud-labs', 'ready', 'progress', 'resources', 'sources',
]);
const TOOL_VIEWS = new Set(['review', 'diagnostic', 'english', 'cloud-labs', 'ready', 'progress', 'resources', 'sources']);

function parseRoute(hash) {
  const clean = (hash || '#home').replace(/^#/, '') || 'home';
  const [pathPart, queryPart] = clean.split('?');
  const parts = pathPart.split('/').filter(Boolean);
  const params = new URLSearchParams(queryPart || '');
  return {
    view: parts[0] || 'home',
    param: parts[1] || '',
    domain: Number(params.get('domain') || 0),
  };
}

export default function App() {
  const [catalog, setCatalog] = useState(null);
  const [error, setError] = useState('');
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));
  const [progress, setProgress] = useState(() => loadProgress());
  const [lang, setLang] = useState(() => loadLang());
  const [focusMode, setFocusMode] = useState(() => loadFocus());
  const [systemDark, setSystemDark] = useState(
    () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches),
  );
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const moreRef = useRef(null);

  const copy = useCopy(lang);
  const isEs = lang === 'es';

  // Subscribe to OS color-scheme changes for theme === 'system'
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const onChange = () => setSystemDark(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme = useMemo(() => {
    if (progress.theme === 'dark' || progress.theme === 'light') return progress.theme;
    return systemDark ? 'dark' : 'light';
  }, [progress.theme, systemDark]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedTheme);
    document.documentElement.setAttribute('lang', lang);
  }, [resolvedTheme, lang]);

  // Persist focus mode under FOCUS_KEY
  const setFocus = useCallback(updater => {
    setFocusMode(prev => {
      const next = typeof updater === 'function' ? updater(prev) : Boolean(updater);
      saveFocus(next);
      return next;
    });
  }, []);

  // Load boot catalog once
  const loadCatalog = useCallback(() => {
    setError('');
    fetchData('boot-catalog.json')
      .then(setCatalog)
      .catch(err => setError(err.message || 'Load error'));
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  // Hash navigation listener
  useEffect(() => {
    const onHash = () => {
      setRoute(parseRoute(window.location.hash));
      setMoreOpen(false);
      setMobileMenu(false);
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Dismiss Tools dropdown on outside click
  useEffect(() => {
    if (!moreOpen) return;
    const onDown = e => {
      if (moreRef.current && !moreRef.current.contains(e.target)) setMoreOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [moreOpen]);

  // Global keyboard shortcuts: Cmd/Ctrl+K, /, F (focus mode), Escape (dropdown/focus/mobile)
  useEffect(() => {
    const onKey = e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(v => !v);
        return;
      }
      if (e.key === 'Escape') {
        if (moreOpen) { setMoreOpen(false); return; }
        if (mobileMenu) { setMobileMenu(false); return; }
        if (!paletteOpen && focusMode) { setFocus(false); return; }
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey || paletteOpen) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;
      if (e.key === '/') {
        e.preventDefault();
        setPaletteOpen(true);
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        setFocus(v => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moreOpen, mobileMenu, paletteOpen, focusMode, setFocus]);

  const navigate = useCallback(href => {
    if (window.location.hash === href) {
      setRoute(parseRoute(href));
      setMoreOpen(false);
      setMobileMenu(false);
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else {
      window.location.hash = href;
    }
  }, []);

  const updateProgress = useCallback(updater => {
    setProgress(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveProgress(next);
      return next;
    });
  }, []);

  const handleToggleComplete = useCallback(lessonId => {
    updateProgress(prev => {
      const set = new Set(prev.completed || []);
      if (set.has(lessonId)) set.delete(lessonId);
      else set.add(lessonId);
      return { ...prev, completed: [...set], streak: touchStreak(prev.streak) };
    });
  }, [updateProgress]);

  const handleRecordAttempt = useCallback((q, selected, correct) => {
    updateProgress(prev => ({
      ...prev,
      attempts: [
        ...(prev.attempts || []).slice(-1999),
        { id: q.id, domain: q.domain, lesson: q.lesson, selected, correct, at: Date.now() },
      ],
      srs: {
        ...(prev.srs || {}),
        [q.id]: sm2Next(prev.srs?.[q.id], correct),
      },
      streak: touchStreak(prev.streak),
    }));
  }, [updateProgress]);

  const handleToggleReady = useCallback(id => {
    updateProgress(prev => {
      const set = new Set(prev.ready || []);
      if (set.has(id)) set.delete(id);
      else set.add(id);
      return { ...prev, ready: [...set] };
    });
  }, [updateProgress]);

  const handleToggleBookmark = useCallback(qid => {
    updateProgress(prev => {
      const set = new Set(prev.bookmarks || []);
      if (set.has(qid)) set.delete(qid);
      else set.add(qid);
      return { ...prev, bookmarks: [...set] };
    });
  }, [updateProgress]);

  const toggleTheme = () => {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark';
    updateProgress(prev => ({ ...prev, theme: next }));
  };

  const toggleLang = () => {
    const next = lang === 'es' ? 'en' : 'es';
    setLang(next);
    saveLang(next);
  };

  const primaryNav = [
    { id: 'home', href: '#home', label: copy.nav.home },
    { id: 'learn', href: '#learn', label: copy.nav.learn },
    { id: 'lab', href: '#lab', label: copy.nav.lab },
    { id: 'practice', href: '#practice', label: copy.nav.practice },
    { id: 'exam', href: '#exam', label: copy.nav.exam },
  ];

  const activeNavId = ['architectures', 'workshops', 'compare'].includes(route.view)
    ? 'lab'
    : ['basics', 'sql'].includes(route.view)
    ? 'learn'
    : primaryNav.some(n => n.id === route.view)
      ? route.view
      : '';
  const isToolRoute = TOOL_VIEWS.has(route.view);

  const moreItems = [
    { href: '#review', label: copy.nav.review },
    { href: '#diagnostic', label: copy.nav.diagnostic },
    { href: '#english', label: copy.nav.english },
    { href: '#cloud-labs', label: copy.nav.cloudLabs },
    { href: '#ready', label: copy.nav.ready },
    { href: '#progress', label: copy.nav.progress },
    { href: '#resources', label: copy.nav.resources },
    { href: '#sources', label: copy.nav.sources },
  ];

  const closePalette = useCallback(() => setPaletteOpen(false), []);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--fg)]">
      {/* WCAG Skip Link */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-xl focus:bg-blue-700 focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        {isEs ? 'Saltar al contenido principal' : 'Skip to main content'}
      </a>

      {/* Top Solid Crisp App Bar (no unapproved glass blur) */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => navigate('#home')}
            className="flex min-h-[40px] items-center gap-2.5 text-left"
          >
            <img src="./assets/icons/gcp/google-cloud.svg" alt="" width="28" height="28" className="h-7 w-7 shrink-0 max-[359px]:hidden" />
            <div className="leading-tight">
              <div className="text-sm font-extrabold tracking-tight text-[var(--fg)]">{copy.brand}</div>
              <div className="hidden text-[10px] font-semibold text-[var(--fg-muted)] sm:block">
                {copy.brandSub}
              </div>
            </div>
          </button>

          {/* Primary Center Nav Pills */}
          {!focusMode && (
            <nav className="hidden items-center gap-1 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-1 lg:flex" aria-label={isEs ? 'Navegación principal' : 'Main navigation'}>
              {primaryNav.map(item => {
                const active = activeNavId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.href)}
                    className={`relative min-h-[34px] rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      active ? 'text-white' : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                    }`}
                  >
                    {active && (
                      <m.span
                        layoutId="top-nav-pill"
                        transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                        className="absolute inset-0 rounded-xl bg-blue-700"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}

              {/* Accessible Tools Dropdown */}
              <div className="relative" ref={moreRef}>
                <button
                  type="button"
                  onClick={() => setMoreOpen(v => !v)}
                  aria-expanded={moreOpen}
                  aria-haspopup="menu"
                  className={`inline-flex min-h-[34px] items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    isToolRoute
                      ? 'bg-blue-700 text-white'
                      : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  {copy.nav.more}
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                {moreOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-52 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-xl"
                  >
                    {moreItems.map(mi => (
                      <button
                        key={mi.href}
                        type="button"
                        role="menuitem"
                        onClick={() => navigate(mi.href)}
                        className="block min-h-[36px] w-full rounded-xl px-3 py-2 text-left text-xs font-semibold text-[var(--fg)] hover:bg-[var(--surface-2)]"
                      >
                        {mi.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </nav>
          )}

          {/* Right Controls: Search ⌘K, Lang, Focus (F), Theme */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label={copy.search}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--fg-muted)] hover:border-blue-600/50 hover:text-[var(--fg)]"
            >
              <Search className="h-4 w-4" />
              <span className="hidden lg:inline">{copy.search}</span>
              <kbd className="hidden rounded border border-[var(--border)] px-1 font-mono text-[10px] sm:inline">⌘K</kbd>
            </button>

            <button
              type="button"
              onClick={toggleLang}
              lang={lang === 'es' ? 'en' : 'es'}
              className="min-h-[40px] min-w-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-blue-600/50"
            >
              {lang === 'es' ? 'English' : 'Español'}
            </button>

            <button
              type="button"
              onClick={() => setFocus(v => !v)}
              aria-pressed={focusMode}
              aria-label={copy.focusMode}
              title={`${copy.focusMode} (F)`}
              className={`hidden min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border p-1.5 transition sm:inline-flex ${
                focusMode
                  ? 'border-blue-700 bg-blue-700 text-white'
                  : 'border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
              }`}
            >
              <Focus className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={resolvedTheme === 'dark' ? copy.themeLight : copy.themeDark}
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1.5 text-[var(--fg-muted)] hover:border-blue-600/50 hover:text-[var(--fg)]"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenu(v => !v)}
              aria-label={isEs ? 'Menú' : 'Menu'}
              aria-expanded={mobileMenu}
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1.5 text-[var(--fg)] lg:hidden"
            >
              {mobileMenu ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenu && (
          <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 lg:hidden">
            <div className="grid grid-cols-2 gap-1.5">
              {[...primaryNav, ...moreItems].map(item => (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => navigate(item.href)}
                  className="min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-left text-xs font-semibold text-[var(--fg)]"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Main Content Workspace */}
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 sm:px-6 sm:pt-8">
        {error ? (
          <div className="rounded-2xl border border-rose-600/40 bg-rose-500/10 p-6 text-center">
            <p className="text-sm font-semibold text-rose-800 dark:text-rose-200">
              {copy.errorLoad} ({error})
            </p>
            <button
              type="button"
              onClick={loadCatalog}
              className="mt-3 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
            >
              {copy.retry}
            </button>
          </div>
        ) : !catalog ? (
          <div className="flex min-h-[50vh] items-center justify-center text-sm text-[var(--fg-muted)]">
            {copy.loading}
          </div>
        ) : !KNOWN_VIEWS.has(route.view) ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
            <h1 className="text-xl font-extrabold text-[var(--fg)]">
              {isEs ? 'Vista no encontrada' : 'Page not found'}
            </h1>
            <p className="mt-2 text-xs text-[var(--fg-muted)]">
              {isEs ? 'La ruta solicitada no existe en este estudio.' : 'The requested route does not exist in this study studio.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('#home')}
              className="mt-4 min-h-[38px] rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
            >
              {isEs ? 'Volver al inicio' : 'Back to Studio'}
            </button>
          </div>
        ) : (
          <Suspense fallback={<div className="flex min-h-[45vh] items-center justify-center text-sm text-[var(--fg-muted)]">{copy.loading}</div>}>
            {(route.view === 'home' || route.view === '') && (
              <HomeView
                catalog={catalog}
                progress={progress}
                lang={lang}
                copy={copy}
                onNavigate={navigate}
              />
            )}

            {route.view === 'basics' && <BasicsView catalog={catalog} lang={lang} onNavigate={navigate} />}

            {route.view === 'sql' && (
              <TermProvider lang={lang} onNavigate={navigate}>
                <SqlView catalog={catalog} lang={lang} param={route.param} onNavigate={navigate} />
              </TermProvider>
            )}

            {route.view === 'learn' && !route.param && (
              <LearnView
                catalog={catalog}
                progress={progress}
                lang={lang}
                copy={copy}
                initialDomain={route.domain}
                onNavigate={navigate}
              />
            )}

            {route.view === 'learn' && route.param && (
              <TermProvider lang={lang} onNavigate={navigate}>
                <LessonView
                  lessonId={route.param}
                  catalog={catalog}
                  progress={progress}
                  lang={lang}
                  copy={copy}
                  onToggleComplete={handleToggleComplete}
                  onRecordAttempt={handleRecordAttempt}
                  onNavigate={navigate}
                />
              </TermProvider>
            )}

            {['lab', 'architectures', 'workshops', 'compare'].includes(route.view) && (
              <TermProvider lang={lang} onNavigate={navigate}>
              <LabView
                catalog={catalog}
                lang={lang}
                copy={copy}
                initialTab={
                  route.view === 'architectures'
                    ? 'architectures'
                    : route.view === 'workshops'
                      ? 'workshops'
                      : route.view === 'compare'
                        ? 'compare'
                        : 'architectures'
                }
                initialItemId={route.param}
                onNavigate={navigate}
              />
              </TermProvider>
            )}

            {route.view === 'practice' && (
              <TermProvider lang={lang} onNavigate={navigate}>
              <PracticeView
                initialQuestionId={route.param}
                initialDomain={route.domain}
                catalog={catalog}
                progress={progress}
                lang={lang}
                copy={copy}
                paletteOpen={paletteOpen}
                onRecordAttempt={handleRecordAttempt}
                onToggleBookmark={handleToggleBookmark}
                onNavigate={navigate}
              />
              </TermProvider>
            )}

            {route.view === 'exam' && (
              <TermProvider lang={lang} onNavigate={navigate}>
              <ExamView
                catalog={catalog}
                progress={progress}
                lang={lang}
                copy={copy}
                onRecordAttempt={handleRecordAttempt}
                onSaveExam={exam => updateProgress(prev => ({ ...prev, exam }))}
                onFinishExam={ids => updateProgress(prev => ({ ...prev, exam: null, mockSeen: [...new Set([...(prev.mockSeen || []), ...ids])] }))}
                onToggleLang={toggleLang}
              />
              </TermProvider>
            )}

            {route.view === 'diagnostic' && (
              <DiagnosticView catalog={catalog} lang={lang} onNavigate={navigate} />
            )}

            {route.view === 'review' && (
              <FastReviewView
                catalog={catalog}
                progress={progress}
                lang={lang}
                onNavigate={navigate}
              />
            )}

            {route.view === 'english' && (
              <EnglishView lang={lang} initialTermId={route.param} />
            )}

            {route.view === 'cloud-labs' && (
              <TermProvider lang={lang} onNavigate={navigate}>
                <CloudLabsView catalog={catalog} lang={lang} param={route.param} onNavigate={navigate} />
              </TermProvider>
            )}

            {route.view === 'ready' && (
              <ReadyView
                catalog={catalog}
                progress={progress}
                lang={lang}
                onNavigate={navigate}
                onToggleReady={handleToggleReady}
              />
            )}

            {route.view === 'progress' && (
              <ProgressView
                catalog={catalog}
                progress={progress}
                lang={lang}
                onRestoreProgress={next => updateProgress(next)}
              />
            )}

            {route.view === 'resources' && <ResourcesView catalog={catalog} lang={lang} />}

            {route.view === 'sources' && <SourcesView catalog={catalog} lang={lang} />}
          </Suspense>
        )}
      </main>

      {/* Independent / Not-Affiliated Global Footer (docs/goals.md requirement) */}
      <footer className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-5 text-xs text-[var(--fg-muted)] sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <p>
            {isEs
              ? 'Guía independiente de estudio basada en documentación oficial de Google Cloud. No está afiliada ni respaldada por Google LLC.'
              : 'Independent study studio grounded in official Google Cloud documentation. Not affiliated with or endorsed by Google LLC.'}
          </p>
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => navigate('#sources')} className="font-semibold text-[var(--fg)] hover:underline">
              {copy.nav.sources}
            </button>
            <a href="./credits.html" className="font-semibold text-blue-700 hover:underline dark:text-blue-400">
              {isEs ? 'Créditos y licencias' : 'Credits & licenses'}
            </a>
          </div>
        </div>
      </footer>

      <CommandPalette
        open={paletteOpen}
        onClose={closePalette}
        onNavigate={navigate}
        copy={copy}
        lang={lang}
        catalog={catalog}
      />
    </div>
  );
}
