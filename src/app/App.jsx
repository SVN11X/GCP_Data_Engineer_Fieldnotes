import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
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
  touchStreak,
} from './store.js';
import { useCopy } from './i18n.js';
import CommandPalette from './components/CommandPalette.jsx';
import HomeView from './views/HomeView.jsx';
const LearnView = lazy(() => import('./views/LearnView.jsx'));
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
  const [focusMode, setFocusMode] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  const copy = useCopy(lang);

  // Sync theme to documentElement
  const resolvedTheme = useMemo(() => {
    if (progress.theme === 'dark' || progress.theme === 'light') return progress.theme;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }, [progress.theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedTheme);
    document.documentElement.setAttribute('lang', lang);
  }, [resolvedTheme, lang]);

  // Load boot catalog once
  const loadCatalog = () => {
    setError('');
    fetchData('boot-catalog.json')
      .then(setCatalog)
      .catch(err => setError(err.message || 'Load error'));
  };

  useEffect(() => {
    loadCatalog();
  }, []);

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

  // Global Cmd/Ctrl+K shortcut
  useEffect(() => {
    const onKey = e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(v => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const navigate = href => {
    if (window.location.hash === href) {
      setRoute(parseRoute(href));
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else {
      window.location.hash = href;
    }
  };

  const updateProgress = updater => {
    setProgress(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveProgress(next);
      return next;
    });
  };

  const handleToggleComplete = lessonId => {
    updateProgress(prev => {
      const set = new Set(prev.completed || []);
      if (set.has(lessonId)) set.delete(lessonId);
      else set.add(lessonId);
      return { ...prev, completed: [...set], streak: touchStreak(prev.streak) };
    });
  };

  const handleRecordAttempt = (q, selected, correct) => {
    updateProgress(prev => ({
      ...prev,
      attempts: [
        ...(prev.attempts || []).slice(-499),
        { id: q.id, domain: q.domain, lesson: q.lesson, selected, correct, at: new Date().toISOString() },
      ],
      streak: touchStreak(prev.streak),
    }));
  };

  const handleToggleBookmark = qid => {
    updateProgress(prev => {
      const set = new Set(prev.bookmarks || []);
      if (set.has(qid)) set.delete(qid);
      else set.add(qid);
      return { ...prev, bookmarks: [...set] };
    });
  };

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
    : primaryNav.some(n => n.id === route.view)
      ? route.view
      : '';

  const moreItems = [
    { href: '#review', label: copy.nav.review },
    { href: '#diagnostic', label: copy.nav.diagnostic },
    { href: '#english', label: copy.nav.english },
    { href: '#progress', label: copy.nav.progress },
    { href: '#resources', label: copy.nav.resources },
    { href: '#sources', label: copy.nav.sources },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)]">
      {/* Top Floating App Bar (Zero left documentation sidebar!) */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/85 backdrop-blur-md">
        <div className="mx-auto flex h-15 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => navigate('#home')}
            className="flex items-center gap-2.5 text-left"
          >
            <img src="./assets/icons/gcp/google-cloud.svg" alt="" width="28" height="28" className="h-7 w-7 shrink-0" />
            <div className="leading-tight">
              <div className="text-sm font-extrabold tracking-tight text-[var(--fg)]">{copy.brand}</div>
              <div className="hidden text-[10px] font-semibold text-[var(--fg-muted)] sm:block">
                {copy.brandSub}
              </div>
            </div>
          </button>

          {/* Primary Center Nav Pills */}
          {!focusMode && (
            <nav className="hidden items-center gap-1 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-1 md:flex" aria-label="Main navigation">
              {primaryNav.map(item => {
                const active = activeNavId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.href)}
                    className={`relative rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      active ? 'text-white' : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                    }`}
                  >
                    {active && (
                      <m.span
                        layoutId="top-nav-pill"
                        transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                        className="absolute inset-0 rounded-xl bg-blue-600"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}

              {/* Tools Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMoreOpen(v => !v)}
                  aria-expanded={moreOpen}
                  className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)]"
                >
                  {copy.nav.more}
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                {moreOpen && (
                  <div className="absolute right-0 mt-2 w-48 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-xl">
                    {moreItems.map(mi => (
                      <button
                        key={mi.href}
                        type="button"
                        onClick={() => navigate(mi.href)}
                        className="block w-full rounded-xl px-3 py-2 text-left text-xs font-semibold text-[var(--fg)] hover:bg-[var(--surface-2)]"
                      >
                        {mi.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </nav>
          )}

          {/* Right Controls: Search ⌘K, Lang ES/EN, Focus, Theme */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label={copy.search}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--fg-muted)] transition hover:border-blue-500/50 hover:text-[var(--fg)]"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">{copy.search}</span>
              <kbd className="hidden rounded border border-[var(--border)] px-1 font-mono text-[10px] sm:inline">⌘K</kbd>
            </button>

            <button
              type="button"
              onClick={toggleLang}
              aria-label="Toggle language"
              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-xs font-bold text-[var(--fg)] transition hover:border-blue-500/50"
            >
              {lang === 'es' ? 'ES' : 'EN'}
            </button>

            <button
              type="button"
              onClick={() => setFocusMode(v => !v)}
              aria-pressed={focusMode}
              title={copy.focusMode}
              className={`hidden rounded-xl border p-1.5 transition sm:inline-flex ${
                focusMode
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
              }`}
            >
              <Focus className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={resolvedTheme === 'dark' ? copy.themeLight : copy.themeDark}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1.5 text-[var(--fg-muted)] transition hover:border-blue-500/50 hover:text-[var(--fg)]"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenu(v => !v)}
              aria-label="Menu"
              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1.5 text-[var(--fg)] md:hidden"
            >
              {mobileMenu ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenu && (
          <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 md:hidden">
            <div className="grid grid-cols-2 gap-1.5">
              {[...primaryNav, ...moreItems].map(item => (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => navigate(item.href)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-left text-xs font-semibold text-[var(--fg)]"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Main Content Workspace */}
      <main id="main" className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8">
        {error ? (
          <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-center">
            <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">
              {copy.errorLoad} ({error})
            </p>
            <button
              type="button"
              onClick={loadCatalog}
              className="mt-3 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
            >
              {copy.retry}
            </button>
          </div>
        ) : !catalog ? (
          <div className="flex min-h-[50vh] items-center justify-center text-sm text-[var(--fg-muted)]">
            {copy.loading}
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
            )}

            {['lab', 'architectures', 'workshops', 'compare'].includes(route.view) && (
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
                onNavigate={navigate}
              />
            )}

            {route.view === 'practice' && (
              <PracticeView
                initialQuestionId={route.param}
                catalog={catalog}
                progress={progress}
                lang={lang}
                copy={copy}
                onRecordAttempt={handleRecordAttempt}
                onToggleBookmark={handleToggleBookmark}
                onNavigate={navigate}
              />
            )}

            {route.view === 'exam' && (
              <ExamView
                catalog={catalog}
                progress={progress}
                lang={lang}
                copy={copy}
                onRecordAttempt={handleRecordAttempt}
                onSaveExam={exam => updateProgress(prev => ({ ...prev, exam }))}
              />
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

            {route.view === 'english' && <EnglishView catalog={catalog} lang={lang} />}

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

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={navigate}
        copy={copy}
        lang={lang}
      />
    </div>
  );
}
