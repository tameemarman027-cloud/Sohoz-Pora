import React, { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  CloudRain,
  Coffee,
  Maximize2,
  Minimize2,
  Music,
  Pause,
  Play,
  RotateCcw,
  Save,
  SkipForward,
  Volume2,
  VolumeX,
  Wind,
  Radio,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { tx } from '../i18n/translations';
import { PomodoroPhase } from '../types';
import { AmbientTrackId } from '../utils/ambientAudio';
import { formatDuration, formatMinutesHuman, toLocalDateStr } from '../utils/studyLogic';

const AMBIENT_TRACKS: Array<{
  id: AmbientTrackId;
  labelBn: string;
  labelEn: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}> = [
  { id: 'rain', labelBn: 'হালকা বৃষ্টি', labelEn: 'Soft Rain', icon: CloudRain, color: '#0284C7' },
  { id: 'brown', labelBn: 'ডিপ ফোকাস নয়েজ', labelEn: 'Brown Noise', icon: Radio, color: '#0D9488' },
  { id: 'lofi', labelBn: 'শান্ত লো-ফাই প্যাড', labelEn: 'Calm Lo-Fi Pad', icon: Music, color: '#7C3AED' },
  { id: 'breeze', labelBn: 'বাতাসের শব্দ', labelEn: 'Forest Breeze', icon: Wind, color: '#16A34A' },
  { id: 'cafe', labelBn: 'স্টাডি ক্যাফে', labelEn: 'Study Café', icon: Coffee, color: '#D97706' },
];

export const StudyTimerView: React.FC = () => {
  const {
    state,
    lang,
    timer,
    todayMinutes,
    todaySessionsCount,
    setTimerMode,
    setTimerPhase,
    setTimerSubject,
    startTimer,
    pauseTimer,
    resetTimer,
    skipTimerPhase,
    saveStopwatchSession,
    setTimerFullscreen,
    updateProfile,
    ambientVolumes,
    setAmbientVolume,
    stopAllAmbient,
    pushToast,
  } = useStudy();

  const phaseTotalSeconds = useMemo(() => {
    if (timer.mode === 'stopwatch') return 3600;
    if (timer.phase === 'focus') return state.profile.focusMinutes * 60;
    if (timer.phase === 'short_break') return state.profile.shortBreakMinutes * 60;
    return state.profile.longBreakMinutes * 60;
  }, [timer.mode, timer.phase, state.profile.focusMinutes, state.profile.shortBreakMinutes, state.profile.longBreakMinutes]);

  const progress =
    timer.mode === 'pomodoro'
      ? Math.max(0, Math.min(1, 1 - timer.remainingSeconds / Math.max(1, phaseTotalSeconds)))
      : (timer.remainingSeconds % 3600) / 3600;

  const radius = 126;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  const selectedSubject = state.subjects.find((s) => s.id === timer.subjectId);
  const ringColor =
    timer.mode === 'stopwatch'
      ? '#0D9488'
      : timer.phase === 'focus'
      ? selectedSubject?.color || '#2563EB'
      : timer.phase === 'short_break'
      ? '#16A34A'
      : '#7C3AED';

  const todayStr = toLocalDateStr();
  const todaySessions = useMemo(
    () =>
      state.sessions
        .filter((s) => s.dateStr === todayStr)
        .slice()
        .reverse(),
    [state.sessions, todayStr]
  );

  const subjectMap = useMemo(() => new Map(state.subjects.map((s) => [s.id, s])), [state.subjects]);

  const requestNotifications = async () => {
    if (typeof Notification === 'undefined') {
      pushToast(lang === 'bn' ? 'এই ব্রাউজারে নোটিফিকেশন সাপোর্ট নেই।' : 'Notifications not supported in this browser.', 'info');
      return;
    }
    const perm = await Notification.requestPermission();
    updateProfile({ notificationsEnabled: perm === 'granted' });
    pushToast(
      perm === 'granted'
        ? tx(lang, 'সেশন সম্পন্ন নোটিফিকেশন চালু হয়েছে!', 'Completion notifications enabled!')
        : tx(lang, 'নোটিফিকেশন অনুমতি দেওয়া হয়নি।', 'Notification permission denied.'),
      perm === 'granted' ? 'success' : 'info'
    );
  };

  const phaseLabel =
    timer.mode === 'stopwatch'
      ? tx(lang, 'ফ্রি স্টাডি স্টপওয়াচ', 'Open Study Stopwatch')
      : timer.phase === 'focus'
      ? tx(lang, 'গভীর মনোযোগ (Focus)', 'Deep Focus')
      : timer.phase === 'short_break'
      ? tx(lang, 'ছোট বিরতি', 'Short Break')
      : tx(lang, 'দীর্ঘ বিরতি', 'Long Break');

  const timerCircle = (isFs: boolean) => (
    <div className={`relative flex items-center justify-center ${isFs ? 'w-80 h-80 sm:w-96 sm:h-96' : 'w-72 h-72 sm:w-80 sm:h-80'}`}>
      {/* Subtle breathing glow when running */}
      <AnimatePresence>
        {timer.isRunning && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: [0.18, 0.34, 0.18], scale: [0.97, 1.04, 0.97] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-4 rounded-full blur-2xl pointer-events-none"
            style={{ backgroundColor: ringColor }}
          />
        )}
      </AnimatePresence>

      <svg className="w-full h-full -rotate-90" viewBox="0 0 300 300">
        <circle
          cx="150"
          cy="150"
          r={radius}
          fill="none"
          stroke={ringColor}
          strokeOpacity="0.14"
          strokeWidth="12"
        />
        <circle
          cx="150"
          cy="150"
          r={radius - 16}
          fill="none"
          stroke={ringColor}
          strokeOpacity="0.08"
          strokeWidth="2"
          strokeDasharray="4 6"
        />
        <motion.circle
          cx="150"
          cy="150"
          r={radius}
          fill="none"
          stroke={ringColor}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          animate={{ strokeDashoffset }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
        />
        <circle cx={150 + radius} cy="150" r="6" fill={ringColor} />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-wide mb-2">
          {phaseLabel}
        </span>
        <div
          className={`font-mono font-extrabold tabular-nums tracking-tight leading-none ${
            isFs ? 'text-6xl sm:text-7xl text-white' : 'text-5xl sm:text-6xl text-slate-900 dark:text-white'
          }`}
        >
          {formatDuration(timer.remainingSeconds)}
        </div>
        {selectedSubject && (
          <span
            className="mt-3 text-xs font-semibold"
            style={{ color: isFs ? '#E2E8F0' : selectedSubject.color }}
          >
            {lang === 'bn' ? selectedSubject.nameBn : selectedSubject.nameEn}
          </span>
        )}
        {timer.mode === 'pomodoro' && (
          <span className="mt-1.5 text-[11px] font-mono text-slate-400">
            {tx(lang, `রাউন্ড ${timer.completedRounds + 1}`, `Round ${timer.completedRounds + 1}`)}
          </span>
        )}
      </div>
    </div>
  );

  const anyAmbientPlaying = Object.values(ambientVolumes).some((v) => v > 0);

  return (
    <div className="space-y-6">
      {/* Main Timer Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Timer Card */}
        <div className="lg:col-span-7 rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-6 sm:p-8 flex flex-col items-center">
          {/* Mode Switcher */}
          <div className="w-full flex flex-wrap items-center justify-between gap-3 mb-6">
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => setTimerMode('pomodoro')}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  timer.mode === 'pomodoro'
                    ? 'bg-white dark:bg-[#131C31] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tx(lang, 'পোমোডোরো', 'Pomodoro')}
              </button>
              <button
                type="button"
                onClick={() => setTimerMode('stopwatch')}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  timer.mode === 'stopwatch'
                    ? 'bg-white dark:bg-[#131C31] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tx(lang, 'স্টপওয়াচ', 'Stopwatch')}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setTimerFullscreen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              {tx(lang, 'ফোকাস মোড', 'Focus Mode')}
            </button>
          </div>

          {/* Pomodoro Phase Selector */}
          {timer.mode === 'pomodoro' && (
            <div className="flex flex-wrap justify-center gap-2 mb-5">
              {(
                [
                  ['focus', tx(lang, `পড়া (${state.profile.focusMinutes}মি)`, `Focus (${state.profile.focusMinutes}m)`)],
                  ['short_break', tx(lang, `ছোট বিরতি (${state.profile.shortBreakMinutes}মি)`, `Short (${state.profile.shortBreakMinutes}m)`)],
                  ['long_break', tx(lang, `দীর্ঘ বিরতি (${state.profile.longBreakMinutes}মি)`, `Long (${state.profile.longBreakMinutes}m)`)],
                ] as Array<[PomodoroPhase, string]>
              ).map(([ph, label]) => (
                <button
                  key={ph}
                  type="button"
                  onClick={() => setTimerPhase(ph)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    timer.phase === ph
                      ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-500/40'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {/* Circular Animated Timer */}
          {timerCircle(false)}

          {/* Subject Selection */}
          <div className="mt-6 w-full max-w-xs">
            <label htmlFor="timer-subject-select" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5 text-center">
              {tx(lang, 'কোন বিষয়ে পড়ছেন?', 'Select Subject')}
            </label>
            <select
              id="timer-subject-select"
              value={timer.subjectId}
              onChange={(e) => setTimerSubject(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/40"
            >
              {state.subjects.length === 0 ? (
                <option value="">{tx(lang, 'সাধারণ পড়া (বিষয় নেই)', 'General Study (No subject)')}</option>
              ) : (
                state.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {lang === 'bn' ? s.nameBn : s.nameEn}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Transport Controls */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={resetTimer}
              aria-label={tx(lang, 'রিসেট করুন', 'Reset timer')}
              className="h-12 w-12 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={timer.isRunning ? pauseTimer : startTimer}
              className="h-12 px-8 rounded-2xl text-white font-bold text-sm inline-flex items-center gap-2 shadow-md transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              style={{ backgroundColor: ringColor }}
            >
              {timer.isRunning ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 fill-current" />}
              {timer.isRunning ? tx(lang, 'বিরতি দিন', 'Pause') : tx(lang, 'শুরু করুন', 'Start')}
            </button>

            {timer.mode === 'pomodoro' ? (
              <button
                type="button"
                onClick={skipTimerPhase}
                aria-label={tx(lang, 'পরবর্তী ধাপ', 'Skip phase')}
                className="h-12 w-12 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                <SkipForward className="h-5 w-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={saveStopwatchSession}
                className="h-12 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Save className="h-4 w-4" />
                {tx(lang, 'সেভ', 'Save')}
              </button>
            )}
          </div>
        </div>

        {/* Right Controls Column */}
        <div className="lg:col-span-5 space-y-5">
          {/* Custom Duration Settings */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-5">
            <h3 className="text-sm font-bold mb-4">{tx(lang, 'টাইমার সময় কাস্টমাইজ করুন', 'Customize Durations')}</h3>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="focus-min" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  {tx(lang, 'ফোকাস (মি)', 'Focus (m)')}
                </label>
                <input
                  id="focus-min"
                  type="number"
                  min={5}
                  max={180}
                  value={state.profile.focusMinutes}
                  onChange={(e) => updateProfile({ focusMinutes: Math.max(5, Math.min(180, Number(e.target.value) || 25)) })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm font-mono font-bold tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="short-min" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  {tx(lang, 'ছোট বিরতি', 'Short (m)')}
                </label>
                <input
                  id="short-min"
                  type="number"
                  min={1}
                  max={60}
                  value={state.profile.shortBreakMinutes}
                  onChange={(e) => updateProfile({ shortBreakMinutes: Math.max(1, Math.min(60, Number(e.target.value) || 5)) })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm font-mono font-bold tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="long-min" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  {tx(lang, 'দীর্ঘ বিরতি', 'Long (m)')}
                </label>
                <input
                  id="long-min"
                  type="number"
                  min={5}
                  max={90}
                  value={state.profile.longBreakMinutes}
                  onChange={(e) => updateProfile({ longBreakMinutes: Math.max(5, Math.min(90, Number(e.target.value) || 15)) })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm font-mono font-bold tabular-nums"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => updateProfile({ soundEnabled: !state.profile.soundEnabled })}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold border cursor-pointer transition-colors ${
                  state.profile.soundEnabled
                    ? 'border-teal-300 dark:border-teal-500/40 bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-500'
                }`}
              >
                {state.profile.soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                {tx(lang, 'সমাপ্তি শব্দ', 'Chime')}
              </button>
              <button
                type="button"
                onClick={requestNotifications}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold border cursor-pointer transition-colors ${
                  state.profile.notificationsEnabled
                    ? 'border-blue-300 dark:border-blue-500/40 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-500'
                }`}
              >
                <Bell className="h-3.5 w-3.5" />
                {tx(lang, 'ব্রাউজার অ্যালার্ট', 'Alerts')}
              </button>
            </div>
          </div>

          {/* Ambient Sound Mixer (Pure Web Audio API) */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold">{tx(lang, 'শান্ত ব্যাকগ্রাউন্ড সাউন্ড', 'Ambient Study Sounds')}</h3>
              {anyAmbientPlaying && (
                <button
                  type="button"
                  onClick={stopAllAmbient}
                  className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  {tx(lang, 'সব বন্ধ করুন', 'Mute All')}
                </button>
              )}
            </div>
            <div className="space-y-3">
              {AMBIENT_TRACKS.map((track) => {
                const Icon = track.icon;
                const vol = ambientVolumes[track.id];
                return (
                  <div key={track.id} className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setAmbientVolume(track.id, vol > 0 ? 0 : 0.45)}
                      aria-label={`Toggle ${track.labelEn}`}
                      className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                      style={{
                        backgroundColor: vol > 0 ? `${track.color}20` : 'rgba(148,163,184,0.12)',
                        color: vol > 0 ? track.color : '#64748B',
                      }}
                    >
                      <Icon className="h-4 w-4" />
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-medium truncate">{lang === 'bn' ? track.labelBn : track.labelEn}</span>
                        <span className="font-mono text-[11px] tabular-nums text-slate-400">{Math.round(vol * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={vol}
                        onChange={(e) => setAmbientVolume(track.id, Number(e.target.value))}
                        aria-label={`${track.labelEn} volume`}
                        className="w-full h-1.5 rounded-lg appearance-none bg-slate-200 dark:bg-slate-700 accent-teal-600 cursor-pointer"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Daily Focus Stats */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold">{tx(lang, 'আজকের সেশন লগ', "Today's Sessions")}</h3>
              <span className="font-mono text-xs font-bold tabular-nums text-teal-600 dark:text-teal-400">
                {todaySessionsCount} · {formatMinutesHuman(todayMinutes, lang)}
              </span>
            </div>
            {todaySessions.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                {tx(lang, 'আজ এখনো কোনো সেশন সম্পন্ন হয়নি।', 'No completed sessions today yet.')}
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-48 overflow-y-auto">
                {todaySessions.map((ss) => {
                  const subj = subjectMap.get(ss.subjectId);
                  return (
                    <li key={ss.id} className="py-2 flex items-center justify-between text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold truncate" style={{ color: subj?.color }}>
                          {subj ? (lang === 'bn' ? subj.nameBn : subj.nameEn) : tx(lang, 'সাধারণ পড়া', 'General Study')}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {ss.mode === 'pomodoro' ? 'Pomodoro' : 'Stopwatch'}
                        </p>
                      </div>
                      <span className="font-mono font-bold tabular-nums text-slate-700 dark:text-slate-200">
                        +{ss.durationMinutes}m
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Fullscreen Distraction-Free Focus Mode */}
      <AnimatePresence>
        {timer.fullscreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-[#0B1120] text-white flex flex-col items-center justify-center p-6"
          >
            <button
              type="button"
              onClick={() => setTimerFullscreen(false)}
              className="absolute top-6 right-6 inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-700 px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              <Minimize2 className="h-4 w-4" />
              {tx(lang, 'বের হন', 'Exit Focus')}
            </button>

            {timerCircle(true)}

            <div className="mt-8 flex items-center gap-4">
              <button
                type="button"
                onClick={resetTimer}
                aria-label="Reset timer"
                className="h-14 w-14 rounded-2xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={timer.isRunning ? pauseTimer : startTimer}
                className="h-14 px-10 rounded-2xl font-bold text-base inline-flex items-center gap-2 cursor-pointer"
                style={{ backgroundColor: ringColor }}
              >
                {timer.isRunning ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 fill-current" />}
                {timer.isRunning ? tx(lang, 'বিরতি', 'Pause') : tx(lang, 'শুরু', 'Start')}
              </button>
            </div>

            <p className="mt-8 text-xs text-slate-400">
              {tx(lang, 'মনোযোগ ধরে রাখো—ট্যাব পরিবর্তন করলেও টাইমার সঠিকভাবে চলবে।', 'Stay focused—this timer stays accurate even if you switch tabs.')}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
