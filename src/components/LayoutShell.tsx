import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  BookOpen,
  Calendar,
  CheckSquare,
  Cloud,
  CloudOff,
  FileText,
  Flame,
  LayoutDashboard,
  Layers,
  Menu,
  Moon,
  RefreshCw,
  Settings,
  Sun,
  Timer,
  Trophy,
  X,
  CalendarRange,
  Globe,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { NAV_LABELS, tx } from '../i18n/translations';
import { NavSection } from '../types';
import { formatDuration } from '../utils/studyLogic';
import { ConfettiBurst } from './ConfettiBurst';

const NAV_ITEMS: Array<{ id: NavSection; icon: React.ComponentType<{ className?: string }>; accent: string }> = [
  { id: 'dashboard', icon: LayoutDashboard, accent: 'text-teal-600 dark:text-teal-400' },
  { id: 'timer', icon: Timer, accent: 'text-blue-600 dark:text-blue-400' },
  { id: 'subjects', icon: BookOpen, accent: 'text-indigo-600 dark:text-indigo-400' },
  { id: 'chapters', icon: Layers, accent: 'text-violet-600 dark:text-violet-400' },
  { id: 'notes', icon: FileText, accent: 'text-purple-600 dark:text-purple-400' },
  { id: 'routine', icon: CalendarRange, accent: 'text-emerald-600 dark:text-emerald-400' },
  { id: 'tasks', icon: CheckSquare, accent: 'text-amber-600 dark:text-amber-400' },
  { id: 'calendar', icon: Calendar, accent: 'text-rose-600 dark:text-rose-400' },
  { id: 'analytics', icon: BarChart3, accent: 'text-sky-600 dark:text-sky-400' },
  { id: 'achievements', icon: Trophy, accent: 'text-yellow-600 dark:text-yellow-400' },
  { id: 'settings', icon: Settings, accent: 'text-slate-600 dark:text-slate-300' },
];

const MOBILE_PRIMARY: NavSection[] = ['dashboard', 'timer', 'tasks', 'routine'];

export const LayoutShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeSection,
    setActiveSection,
    lang,
    theme,
    toggleLanguage,
    toggleTheme,
    levelInfo,
    streakInfo,
    user,
    syncStatus,
    timer,
    toasts,
    confettiKey,
    signInWithGoogle,
    state,
  } = useStudy();

  const [moreOpen, setMoreOpen] = useState(false);

  const handleNav = (id: NavSection) => {
    setActiveSection(id);
    setMoreOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex bg-[#F6F8FC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] transition-colors duration-200">
      <ConfettiBurst triggerKey={confettiKey} />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0F172A] z-30">
        {/* Brand */}
        <div className="px-5 pt-5 pb-4 flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-teal-500 via-emerald-500 to-blue-600 flex items-center justify-center shadow-sm shrink-0">
            <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              <path d="m9 10 2 2 4-4" />
            </svg>
          </div>
          <span className="text-lg font-extrabold tracking-tight whitespace-nowrap shrink-0 bg-gradient-to-r from-teal-700 to-blue-700 dark:from-teal-300 dark:to-blue-300 bg-clip-text text-transparent">
            Sohoz Pora
          </span>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-2 space-y-0.5">
          {NAV_ITEMS.map(({ id, icon: Icon, accent }) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
                className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'text-teal-800 dark:text-teal-200 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-indicator"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-teal-50 dark:bg-teal-500/15 border border-teal-200/70 dark:border-teal-500/30"
                  />
                )}
                <Icon className={`relative z-10 h-4 w-4 shrink-0 ${active ? accent : ''}`} />
                <span className="relative z-10 truncate">{NAV_LABELS[id][lang]}</span>
                {id === 'timer' && timer.isRunning && (
                  <span className="relative z-10 ml-auto font-mono text-[11px] font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                    {formatDuration(timer.remainingSeconds)}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Compact Student Level Strip */}
        <div className="p-4 border-t border-slate-200/80 dark:border-slate-800/80 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[130px]">
              {state.profile.displayName}
            </span>
            <span className="inline-flex items-center gap-1 font-mono font-semibold tabular-nums text-amber-600 dark:text-amber-400">
              <Flame className="h-3.5 w-3.5" />
              {streakInfo.current}d
            </span>
          </div>
          <div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
              <span>{tx(lang, `লেভেল ${levelInfo.level}`, `Level ${levelInfo.level}`)}</span>
              <span className="font-mono tabular-nums">{levelInfo.currentXp} XP</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <motion.div
                initial={false}
                animate={{ width: `${levelInfo.progressPercent}%` }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="h-full rounded-full bg-gradient-to-r from-teal-500 via-emerald-500 to-amber-500"
              />
            </div>
          </div>

          {!user ? (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white py-2 px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Cloud className="h-3.5 w-3.5" />
              {tx(lang, 'Google সিঙ্ক চালু করুন', 'Connect Google Sync')}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNav('settings')}
              className="w-full flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
            >
              {syncStatus === 'syncing' ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-blue-500 shrink-0" />
              ) : syncStatus === 'synced' ? (
                <Cloud className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
              ) : (
                <CloudOff className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              )}
              <span className="truncate">
                {syncStatus === 'syncing'
                  ? tx(lang, 'সিঙ্ক হচ্ছে...', 'Syncing...')
                  : syncStatus === 'synced'
                  ? tx(lang, 'ক্লাউডে সংরক্ষিত', 'Cloud synced')
                  : tx(lang, 'সিঙ্ক ত্রুটি', 'Sync issue')}
              </span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Single-Row Header */}
        <header className="sticky top-0 z-20 h-14 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-[#0B1120]/85 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <span className="lg:hidden font-extrabold text-base tracking-tight whitespace-nowrap shrink-0 bg-gradient-to-r from-teal-700 to-blue-700 dark:from-teal-300 dark:to-blue-300 bg-clip-text text-transparent">
              Sohoz Pora
            </span>
            <h1 className="hidden lg:block text-base font-bold text-slate-900 dark:text-slate-100 truncate">
              {NAV_LABELS[activeSection][lang]}
            </h1>
            {state.profile.examPrepMode && (
              <span className="hidden sm:inline-flex items-center text-xs font-semibold text-rose-600 dark:text-rose-400 whitespace-nowrap shrink-0">
                · {tx(lang, 'এক্সাম মোড', 'Exam Mode')}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {timer.isRunning && activeSection !== 'timer' && (
              <button
                type="button"
                onClick={() => handleNav('timer')}
                aria-label="Open running timer"
                className="flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-2.5 py-1.5 text-xs font-mono font-semibold tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Timer className="h-3.5 w-3.5" />
                {formatDuration(timer.remainingSeconds)}
              </button>
            )}

            <button
              type="button"
              onClick={toggleLanguage}
              aria-label={tx(lang, 'Switch to English', 'বাংলায় পরিবর্তন করুন')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131C31] hover:bg-slate-50 dark:hover:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Globe className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              {lang === 'bn' ? 'EN' : 'বাংলা'}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? tx(lang, 'লাইট মোড', 'Light mode') : tx(lang, 'ডার্ক মোড', 'Dark mode')}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131C31] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-600" />}
            </button>
          </div>
        </header>

        {/* View Canvas */}
        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-5 pb-24 lg:pb-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 px-2 flex items-center justify-around border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md"
      >
        {MOBILE_PRIMARY.map((id) => {
          const item = NAV_ITEMS.find((n) => n.id === id)!;
          const Icon = item.icon;
          const active = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleNav(id)}
              className={`flex flex-col items-center justify-center gap-0.5 min-w-[60px] py-1.5 rounded-xl text-[11px] font-medium transition-colors cursor-pointer ${
                active ? 'text-teal-700 dark:text-teal-300 font-semibold' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="truncate max-w-[68px]">{NAV_LABELS[id][lang]}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-label={tx(lang, 'আরও মেনু', 'More menu')}
          className={`flex flex-col items-center justify-center gap-0.5 min-w-[60px] py-1.5 rounded-xl text-[11px] font-medium transition-colors cursor-pointer ${
            !MOBILE_PRIMARY.includes(activeSection)
              ? 'text-teal-700 dark:text-teal-300 font-semibold'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Menu className="h-5 w-5" />
          <span>{tx(lang, 'আরও', 'More')}</span>
        </button>
      </nav>

      {/* Mobile More Sheet */}
      <AnimatePresence>
        {moreOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex items-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMoreOpen(false)}
              className="absolute inset-0 bg-slate-950/50 backdrop-blur-xs"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative w-full rounded-t-3xl bg-white dark:bg-[#131C31] border-t border-slate-200 dark:border-slate-800 p-5 pb-8 max-h-[75vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold">{tx(lang, 'সকল বিভাগ', 'All Sections')}</h2>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  aria-label="Close menu"
                  className="h-9 w-9 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {NAV_ITEMS.filter((n) => !MOBILE_PRIMARY.includes(n.id)).map(({ id, icon: Icon, accent }) => {
                  const active = activeSection === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleNav(id)}
                      className={`flex items-center gap-2.5 px-3.5 py-3 rounded-xl border text-left text-sm font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-teal-50 dark:bg-teal-500/15 border-teal-300 dark:border-teal-500/40 text-teal-800 dark:text-teal-200'
                          : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700/60 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${accent}`} />
                      <span className="truncate">{NAV_LABELS[id][lang]}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Toasts */}
      <div className="fixed bottom-20 lg:bottom-5 right-4 z-[90] flex flex-col gap-2 max-w-xs w-full pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              role="status"
              className={`pointer-events-auto rounded-xl px-4 py-3 text-xs font-semibold shadow-lg border ${
                toast.tone === 'success'
                  ? 'bg-emerald-600 text-white border-emerald-500'
                  : toast.tone === 'error'
                  ? 'bg-rose-600 text-white border-rose-500'
                  : 'bg-slate-900 text-white border-slate-800 dark:bg-white dark:text-slate-900'
              }`}
            >
              {toast.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};
