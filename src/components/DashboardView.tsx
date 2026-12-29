import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell,
} from 'recharts';
import {
  ArrowRight,
  CalendarClock,
  Check,
  Clock,
  Flame,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import heroStudyBanner from '../assets/images/hero_study_banner_1798525217277.jpg';
import { MOTIVATIONAL_QUOTES } from '../data/sscDefaults';
import { useStudy } from '../context/StudyContext';
import { tx } from '../i18n/translations';
import {
  addDays,
  formatDuration,
  formatMinutesHuman,
  getCountdown,
  getWeeklyChartData,
  toLocalDateStr,
} from '../utils/studyLogic';

export const DashboardView: React.FC = () => {
  const {
    state,
    lang,
    setActiveSection,
    todayMinutes,
    todaySessionsCount,
    totalXp,
    levelInfo,
    streakInfo,
    weeklyMinutes,
    toggleTaskComplete,
    addTask,
    timer,
    startTimer,
    pauseTimer,
    resetTimer,
    updateProfile,
    updateWidgets,
  } = useStudy();

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [quickTask, setQuickTask] = useState('');
  const [widgetMenuOpen, setWidgetMenuOpen] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const countdown = useMemo(() => getCountdown(state.profile.examDate, nowMs), [state.profile.examDate, nowMs]);
  const goalPct = Math.min(100, Math.round((todayMinutes / Math.max(15, state.profile.dailyGoalMinutes)) * 100));
  const todayStr = toLocalDateStr();
  const weeklyData = useMemo(() => getWeeklyChartData(state.sessions, lang, todayStr), [state.sessions, lang, todayStr]);

  const todayTasks = useMemo(() => {
    const list = state.tasks.filter((t) => t.deadline === todayStr || (!t.completed && t.deadline < todayStr));
    return list.sort((a, b) => Number(a.completed) - Number(b.completed)).slice(0, 6);
  }, [state.tasks, todayStr]);

  const upcomingExams = useMemo(
    () =>
      state.exams
        .filter((e) => e.isUpcoming && e.dateStr >= todayStr)
        .sort((a, b) => a.dateStr.localeCompare(b.dateStr))
        .slice(0, 4),
    [state.exams, todayStr]
  );

  const quoteIdx = useMemo(() => {
    const dayOfYear = Math.floor(Date.now() / 86400000);
    return dayOfYear % MOTIVATIONAL_QUOTES.length;
  }, []);
  const quote = MOTIVATIONAL_QUOTES[quoteIdx];

  const subjectMap = useMemo(() => new Map(state.subjects.map((s) => [s.id, s])), [state.subjects]);

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTask.trim()) return;
    addTask({
      title: quickTask.trim(),
      subjectId: state.subjects[0]?.id || '',
      deadline: todayStr,
      priority: 'medium',
      recurrence: 'none',
      completed: false,
      notes: '',
    });
    setQuickTask('');
  };

  const w = state.profile.widgets;

  return (
    <div className="space-y-6">
      {/* Top Toolbar: Greeting + Exam Mode + Widget Customizer */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {tx(lang, `শুভ দিন, ${state.profile.displayName}`, `Welcome back, ${state.profile.displayName}`)}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {new Date().toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </div>

        <div className="relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => updateProfile({ examPrepMode: !state.profile.examPrepMode })}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              state.profile.examPrepMode
                ? 'bg-rose-600 text-white border-rose-600'
                : 'bg-white dark:bg-[#131C31] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            {tx(lang, 'এক্সাম মোড', 'Exam Prep Mode')}
          </button>

          <button
            type="button"
            onClick={() => setWidgetMenuOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {tx(lang, 'উইজেট', 'Widgets')}
          </button>

          {widgetMenuOpen && (
            <div className="absolute right-0 top-11 z-30 w-56 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] p-3 shadow-xl space-y-1.5">
              <div className="text-xs font-bold text-slate-500 dark:text-slate-400 px-2 pb-1">
                {tx(lang, 'ড্যাশবোর্ড উইজেট দেখান', 'Show Widgets')}
              </div>
              {(
                [
                  ['countdown', tx(lang, 'SSC কাউন্টডাউন', 'SSC Countdown')],
                  ['progress', tx(lang, 'আজকের অগ্রগতি', 'Daily Progress')],
                  ['quickTimer', tx(lang, 'কুইক টাইমার', 'Quick Timer')],
                  ['tasks', tx(lang, 'আজকের টাস্ক', 'Today Tasks')],
                  ['weeklyChart', tx(lang, 'সাপ্তাহিক চার্ট', 'Weekly Chart')],
                  ['exams', tx(lang, 'আসন্ন পরীক্ষা', 'Upcoming Exams')],
                  ['motivation', tx(lang, 'অনুপ্রেরণা বার্তা', 'Daily Quote')],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 text-xs cursor-pointer"
                >
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={w[key]}
                    onChange={(e) => updateWidgets({ [key]: e.target.checked })}
                    className="h-4 w-4 accent-teal-600 rounded"
                  />
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Hero Countdown Banner */}
      {w.countdown && (
        <section className="relative overflow-hidden rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] shadow-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between hero-mesh">
              <div>
                <p className="text-xs font-semibold text-teal-700 dark:text-teal-300 tracking-wide mb-2">
                  {tx(lang, 'SSC ২০২৭ পরীক্ষার বাকি সময়', 'Countdown to SSC 2027 Examination')}
                </p>
                <div className="grid grid-cols-4 gap-2.5 sm:gap-4 max-w-lg mt-3">
                  {[
                    { val: countdown.days, label: tx(lang, 'দিন', 'Days'), color: 'text-teal-700 dark:text-teal-300' },
                    { val: String(countdown.hours).padStart(2, '0'), label: tx(lang, 'ঘণ্টা', 'Hours'), color: 'text-blue-700 dark:text-blue-300' },
                    { val: String(countdown.minutes).padStart(2, '0'), label: tx(lang, 'মিনিট', 'Mins'), color: 'text-indigo-700 dark:text-indigo-300' },
                    { val: String(countdown.seconds).padStart(2, '0'), label: tx(lang, 'সেকেন্ড', 'Secs'), color: 'text-rose-600 dark:text-rose-400' },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl bg-white/90 dark:bg-[#0F172A]/90 border border-slate-200/70 dark:border-slate-700/70 py-3 px-2 text-center shadow-xs"
                    >
                      <div className={`font-mono text-2xl sm:text-3xl font-bold tabular-nums leading-none ${item.color}`}>
                        {item.val}
                      </div>
                      <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-1.5">
                        {item.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setActiveSection('timer')}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-5 py-2.5 text-sm font-semibold transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer shadow-sm"
                >
                  <Play className="h-4 w-4 fill-current" />
                  {tx(lang, 'এখনই পড়া শুরু করুন', 'Start Focus Session')}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('routine')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 px-4 py-2.5 text-sm font-semibold hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {tx(lang, 'আজকের রুটিন', 'View Routine')}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="hidden lg:block lg:col-span-5 relative overflow-hidden bg-gradient-to-br from-teal-50 to-blue-50 dark:from-slate-800 dark:to-slate-900">
              <img
                src={heroStudyBanner}
                alt={tx(lang, 'পড়ার টেবিল ও নোটবুকের রঙিন ইলাস্ট্রেশন', 'Illustrated colorful student study desk')}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </section>
      )}

      {/* Primary KPI Strip */}
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4">
        {[
          {
            label: tx(lang, 'আজকের পড়া', 'Today Study'),
            value: formatMinutesHuman(todayMinutes, lang),
            sub: tx(lang, `লক্ষ্য ${formatMinutesHuman(state.profile.dailyGoalMinutes, lang)}`, `Goal ${formatMinutesHuman(state.profile.dailyGoalMinutes, lang)}`),
            icon: Clock,
            color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
            barColor: 'bg-blue-600',
            pct: goalPct,
          },
          {
            label: tx(lang, 'সম্পন্ন সেশন', 'Sessions Done'),
            value: String(todaySessionsCount),
            sub: tx(lang, `এই সপ্তাহে ${formatMinutesHuman(weeklyMinutes, lang)}`, `${formatMinutesHuman(weeklyMinutes, lang)} this week`),
            icon: Target,
            color: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
            barColor: 'bg-teal-500',
            pct: Math.min(100, todaySessionsCount * 20),
          },
          {
            label: tx(lang, 'বর্তমান স্ট্রিক', 'Current Streak'),
            value: tx(lang, `${streakInfo.current} দিন`, `${streakInfo.current} days`),
            sub: tx(lang, `সর্বোচ্চ ${streakInfo.longest} দিন`, `Best ${streakInfo.longest} days`),
            icon: Flame,
            color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
            barColor: 'bg-amber-500',
            pct: Math.min(100, Math.round((streakInfo.current / Math.max(7, streakInfo.longest)) * 100)),
          },
          {
            label: tx(lang, `লেভেল ${levelInfo.level}`, `Level ${levelInfo.level}`),
            value: `${totalXp} XP`,
            sub: lang === 'bn' ? levelInfo.titleBn : levelInfo.titleEn,
            icon: Trophy,
            color: 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
            barColor: 'bg-violet-600',
            pct: levelInfo.progressPercent,
          },
        ].map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05, duration: 0.28 }}
            className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-4 sm:p-5 flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{card.label}</p>
                <p className="mt-1 text-base sm:text-2xl font-extrabold font-mono tabular-nums whitespace-nowrap text-slate-900 dark:text-white">
                  {card.value}
                </p>
              </div>
              <div className={`h-8 w-8 sm:h-9 sm:w-9 rounded-xl flex items-center justify-center shrink-0 ${card.color}`}>
                <card.icon className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3.5">
              <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${card.barColor}`}
                  style={{ width: `${card.pct}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">{card.sub}</p>
            </div>
          </motion.div>
        ))}
      </section>

      {/* Main Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Today's Study Progress Ring & Quick Timer */}
          {(w.progress || w.quickTimer) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {w.progress && (
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-5 flex items-center gap-5">
                  <div className="relative h-24 w-24 shrink-0">
                    <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="10" className="text-slate-100 dark:text-slate-800" />
                      <motion.circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke="url(#goalGrad)"
                        strokeWidth="10"
                        strokeLinecap="round"
                        initial={{ strokeDashoffset: 264 }}
                        animate={{ strokeDashoffset: 264 - (264 * goalPct) / 100 }}
                        strokeDasharray="264"
                        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                      />
                      <defs>
                        <linearGradient id="goalGrad" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#0D9488" />
                          <stop offset="100%" stopColor="#2563EB" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-mono text-xl font-extrabold tabular-nums">{goalPct}%</span>
                    </div>
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {tx(lang, 'আজকের লক্ষ্য অগ্রগতি', "Today's Goal")}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {tx(
                        lang,
                        `${formatMinutesHuman(todayMinutes, lang)} / ${formatMinutesHuman(state.profile.dailyGoalMinutes, lang)} সম্পন্ন`,
                        `${formatMinutesHuman(todayMinutes, lang)} of ${formatMinutesHuman(state.profile.dailyGoalMinutes, lang)}`
                      )}
                    </p>
                    <p className="text-xs font-semibold text-teal-600 dark:text-teal-400 mt-2">
                      {goalPct >= 100
                        ? tx(lang, 'দারুণ! আজকের লক্ষ্য পূরণ!', 'Goal reached today!')
                        : tx(
                            lang,
                            `আরও ${formatMinutesHuman(Math.max(0, state.profile.dailyGoalMinutes - todayMinutes), lang)} বাকি`,
                            `${formatMinutesHuman(Math.max(0, state.profile.dailyGoalMinutes - todayMinutes), lang)} left`
                          )}
                    </p>
                  </div>
                </div>
              )}

              {w.quickTimer && (
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-gradient-to-br from-blue-600 to-indigo-700 text-white p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-blue-100">
                      {tx(lang, 'কুইক ফোকাস টাইমার', 'Quick Focus Timer')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveSection('timer')}
                      className="text-xs font-semibold text-white/90 hover:text-white underline cursor-pointer"
                    >
                      {tx(lang, 'পূর্ণ ভিউ', 'Full View')}
                    </button>
                  </div>
                  <div className="font-mono text-4xl font-extrabold tabular-nums tracking-tight my-2">
                    {formatDuration(timer.remainingSeconds)}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={timer.isRunning ? pauseTimer : startTimer}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white text-blue-700 hover:bg-blue-50 py-2 text-xs font-bold transition-colors cursor-pointer"
                    >
                      {timer.isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                      {timer.isRunning ? tx(lang, 'বিরতি', 'Pause') : tx(lang, 'শুরু', 'Start')}
                    </button>
                    <button
                      type="button"
                      onClick={resetTimer}
                      aria-label={tx(lang, 'রিসেট', 'Reset')}
                      className="h-8 w-8 inline-flex items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Weekly Productivity Chart */}
          {w.weeklyChart && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {tx(lang, 'সাপ্তাহিক পড়ার গ্রাফ (গত ৭ দিন)', 'Weekly Study Productivity')}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {tx(lang, `মোট ${formatMinutesHuman(weeklyMinutes, lang)} সম্পন্ন`, `${formatMinutesHuman(weeklyMinutes, lang)} logged this week`)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('analytics')}
                  className="text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                >
                  {tx(lang, 'বিস্তারিত', 'Analytics')}
                </button>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyData} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit={lang === 'bn' ? 'মি' : 'm'} />
                    <Tooltip
                      cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid rgba(148,163,184,0.25)',
                        fontSize: '12px',
                      }}
                      formatter={(val: unknown) => [`${val} ${lang === 'bn' ? 'মিনিট' : 'min'}`, tx(lang, 'পড়া', 'Studied')]}
                    />
                    <Bar dataKey="minutes" radius={[8, 8, 4, 4]} maxBarSize={42}>
                      {weeklyData.map((entry) => (
                        <Cell
                          key={entry.dateStr}
                          fill={entry.dateStr === todayStr ? '#0D9488' : entry.minutes >= state.profile.dailyGoalMinutes ? '#2563EB' : '#60A5FA'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>

        {/* Right Column (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Today's Tasks */}
          {w.tasks && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {tx(lang, 'আজকের জরুরি কাজ', "Today's Tasks")}
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveSection('tasks')}
                  className="text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                >
                  {tx(lang, 'সব দেখুন', 'View all')}
                </button>
              </div>

              <form onSubmit={handleQuickAdd} className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={quickTask}
                  onChange={(e) => setQuickTask(e.target.value)}
                  placeholder={tx(lang, 'নতুন টাস্ক লিখুন...', 'Quick add a task...')}
                  aria-label={tx(lang, 'নতুন টাস্ক', 'Quick add task')}
                  className="flex-1 min-w-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
                <button
                  type="submit"
                  aria-label={tx(lang, 'যোগ করুন', 'Add task')}
                  className="inline-flex items-center justify-center rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-3 py-2 text-xs font-semibold transition-colors cursor-pointer shrink-0"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </form>

              {todayTasks.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                  {tx(lang, 'আজকের সব কাজ শেষ! চমৎকার!', 'All clear for today! Great work.')}
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {todayTasks.map((task) => {
                    const subj = subjectMap.get(task.subjectId);
                    const overdue = !task.completed && task.deadline < todayStr;
                    return (
                      <li key={task.id} className="py-2.5 flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => toggleTaskComplete(task.id)}
                          aria-label={`${task.completed ? 'Mark incomplete' : 'Mark complete'}: ${task.title}`}
                          className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                            task.completed
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-slate-300 dark:border-slate-600 hover:border-teal-500'
                          }`}
                        >
                          {task.completed && <Check className="h-3.5 w-3.5" />}
                        </button>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-sm leading-snug ${
                              task.completed
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-800 dark:text-slate-100 font-medium'
                            }`}
                          >
                            {task.title}
                          </p>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
                            {subj && (
                              <span style={{ color: subj.color }} className="font-semibold">
                                {lang === 'bn' ? subj.nameBn : subj.nameEn}
                              </span>
                            )}
                            {overdue && (
                              <>
                                <span>·</span>
                                <span className="text-rose-600 dark:text-rose-400 font-semibold">
                                  {tx(lang, 'বাকি ছিল', 'Overdue')}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {/* Upcoming Exams */}
          {w.exams && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <CalendarClock className="h-4 w-4 text-rose-500" />
                  {tx(lang, 'আসন্ন পরীক্ষা', 'Upcoming Exams')}
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveSection('calendar')}
                  className="text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                >
                  {tx(lang, 'ক্যালেন্ডার', 'Calendar')}
                </button>
              </div>
              {upcomingExams.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                  {tx(lang, 'কোনো আসন্ন পরীক্ষা যোগ করা হয়নি।', 'No upcoming exams scheduled yet.')}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {upcomingExams.map((ex) => {
                    const subj = subjectMap.get(ex.subjectId);
                    const daysLeft = Math.max(
                      0,
                      Math.round((new Date(ex.dateStr).getTime() - new Date(todayStr).getTime()) / 86400000)
                    );
                    return (
                      <div
                        key={ex.id}
                        className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0 border-slate-100 dark:border-slate-800/80"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{ex.title}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {subj ? (lang === 'bn' ? subj.nameBn : subj.nameEn) : ''} · {ex.dateStr}
                          </p>
                        </div>
                        <span
                          className={`font-mono text-xs font-bold tabular-nums whitespace-nowrap shrink-0 ${
                            daysLeft <= 3 ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {daysLeft === 0
                            ? tx(lang, 'আজ', 'Today')
                            : tx(lang, `${daysLeft} দিন বাকি`, `${daysLeft}d left`)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Daily Motivation */}
          {w.motivation && (
            <div className="rounded-2xl border border-amber-200/80 dark:border-amber-500/20 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-500/10 dark:to-orange-500/5 p-5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400 mb-2">
                <Zap className="h-3.5 w-3.5" />
                {lang === 'bn' ? quote.authorBn : quote.authorEn}
              </div>
              <p className="text-sm font-medium leading-relaxed text-slate-800 dark:text-slate-100">
                “{lang === 'bn' ? quote.bn : quote.en}”
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Healthy Study Reminder Strip when overdue tasks exist */}
      {state.tasks.some((t) => !t.completed && t.deadline < addDays(todayStr, 0)) && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131C31] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-slate-600 dark:text-slate-300">
            {tx(
              lang,
              'গত দিনের কিছু অসম্পন্ন কাজ আছে—চাপ না নিয়ে আজকের সুবিধাজনক সময়ে সেগুলো রি-শিডিউল করুন।',
              'You have unfinished tasks from earlier days—reschedule them comfortably for today.'
            )}
          </span>
          <button
            type="button"
            onClick={() => setActiveSection('tasks')}
            className="font-semibold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
          >
            {tx(lang, 'টাস্ক ম্যানেজ করুন →', 'Manage tasks →')}
          </button>
        </div>
      )}
    </div>
  );
};
