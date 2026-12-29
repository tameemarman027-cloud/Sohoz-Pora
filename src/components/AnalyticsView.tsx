import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStudy } from '../context/StudyContext';
import { tx } from '../i18n/translations';
import {
  addDays,
  calculateSSCGradePoint,
  calculateSubjectCompletion,
  formatMinutesHuman,
  getDailyMinutes,
  toLocalDateStr,
} from '../utils/studyLogic';

export const AnalyticsView: React.FC = () => {
  const { state, lang, streakInfo } = useStudy();
  const todayStr = toLocalDateStr();
  const [range, setRange] = useState<'7' | '30'>('7');

  const totalMinutes = useMemo(
    () => state.sessions.reduce((sum, s) => sum + s.durationMinutes, 0),
    [state.sessions]
  );

  const daysData = useMemo(() => {
    const count = Number(range);
    const arr: Array<{ label: string; minutes: number; hours: number; dateStr: string }> = [];
    for (let i = -(count - 1); i <= 0; i += 1) {
      const ds = addDays(todayStr, i);
      const mins = getDailyMinutes(state.sessions, ds);
      arr.push({
        dateStr: ds,
        label: ds.slice(5),
        minutes: mins,
        hours: Math.round((mins / 60) * 10) / 10,
      });
    }
    return arr;
  }, [range, state.sessions, todayStr]);

  const subjectDistribution = useMemo(() => {
    const totals = new Map<string, number>();
    for (const s of state.sessions) {
      if (!s.subjectId) continue;
      totals.set(s.subjectId, (totals.get(s.subjectId) || 0) + s.durationMinutes);
    }
    return state.subjects
      .map((subj) => ({
        name: lang === 'bn' ? subj.nameBn : subj.nameEn,
        value: totals.get(subj.id) || 0,
        color: subj.color,
      }))
      .filter((d) => d.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [state.sessions, state.subjects, lang]);

  const chapterProgress = useMemo(() => {
    return state.subjects
      .map((subj) => ({
        name: (lang === 'bn' ? subj.nameBn : subj.nameEn).slice(0, 14),
        pct: calculateSubjectCompletion(state.chapters, subj.id),
        color: subj.color,
      }))
      .filter((d) => d.pct > 0);
  }, [state.subjects, state.chapters, lang]);

  const heatmap = useMemo(() => {
    const cells: Array<{ dateStr: string; mins: number }> = [];
    for (let i = -34; i <= 0; i += 1) {
      const ds = addDays(todayStr, i);
      cells.push({ dateStr: ds, mins: getDailyMinutes(state.sessions, ds) });
    }
    return cells;
  }, [state.sessions, todayStr]);

  const examTrend = useMemo(() => {
    return state.exams
      .filter((e) => !e.isUpcoming && typeof e.obtainedMarks === 'number')
      .sort((a, b) => a.dateStr.localeCompare(b.dateStr))
      .map((e) => ({
        name: e.title.slice(0, 14),
        percent: calculateSSCGradePoint(e.obtainedMarks || 0, e.totalMarks).percentage,
      }));
  }, [state.exams]);

  const daysHitGoal = useMemo(() => {
    let hit = 0;
    for (let i = -6; i <= 0; i += 1) {
      if (getDailyMinutes(state.sessions, addDays(todayStr, i)) >= state.profile.dailyGoalMinutes) hit += 1;
    }
    return Math.round((hit / 7) * 100);
  }, [state.sessions, state.profile.dailyGoalMinutes, todayStr]);

  const masteredCount = state.chapters.filter((c) => c.status === 'mastered').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">{tx(lang, 'পড়াশোনার বিশ্লেষণ ও পারফরম্যান্স', 'Study Analytics & Insights')}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {tx(lang, 'আপনার প্রকৃত সেশন ও পরীক্ষার ফলাফলের ওপর ভিত্তি করে লাইভ চার্ট।', 'Live metrics calculated directly from your logged sessions and exams.')}
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
          <button
            type="button"
            onClick={() => setRange('7')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              range === '7' ? 'bg-white dark:bg-[#131C31] shadow-xs text-slate-900 dark:text-white' : 'text-slate-500'
            }`}
          >
            {tx(lang, '৭ দিন', '7 Days')}
          </button>
          <button
            type="button"
            onClick={() => setRange('30')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              range === '30' ? 'bg-white dark:bg-[#131C31] shadow-xs text-slate-900 dark:text-white' : 'text-slate-500'
            }`}
          >
            {tx(lang, '৩০ দিন', '30 Days')}
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: tx(lang, 'মোট পড়ার সময়', 'Total Study Time'), value: formatMinutesHuman(totalMinutes, lang), color: 'text-blue-600 dark:text-blue-400' },
          { label: tx(lang, 'লক্ষ্য পূরণের হার', 'Weekly Goal Rate'), value: `${daysHitGoal}%`, color: 'text-teal-600 dark:text-teal-400' },
          { label: tx(lang, 'আয়ত্ত অধ্যায়', 'Chapters Mastered'), value: `${masteredCount}/${state.chapters.length}`, color: 'text-violet-600 dark:text-violet-400' },
          { label: tx(lang, 'সর্বোচ্চ স্ট্রিক', 'Longest Streak'), value: tx(lang, `${streakInfo.longest} দিন`, `${streakInfo.longest} days`), color: 'text-amber-600 dark:text-amber-400' },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{kpi.label}</p>
            <p className={`mt-1.5 font-mono text-2xl font-extrabold tabular-nums ${kpi.color}`}>{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-5">
          <h3 className="text-sm font-bold mb-4">
            {tx(lang, `গত ${range} দিনের পড়ার প্রবণতা`, `Study Hours (Last ${range} Days)`)}
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={daysData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="areaTeal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D9488" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#0D9488" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="m" />
                <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} />
                <Area type="monotone" dataKey="minutes" stroke="#0D9488" strokeWidth={2.5} fill="url(#areaTeal)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-5">
          <h3 className="text-sm font-bold mb-4">{tx(lang, 'বিষয়ভিত্তিক সময় বণ্টন', 'Time by Subject')}</h3>
          {subjectDistribution.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-16">{tx(lang, 'এখনো কোনো ডেটা নেই।', 'No session data yet.')}</p>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="h-52 w-52 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={subjectDistribution} dataKey="value" nameKey="name" innerRadius={52} outerRadius={80} paddingAngle={3}>
                      {subjectDistribution.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val: unknown) => [`${val}m`, '']} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5 text-xs flex-1 min-w-0 w-full">
                {subjectDistribution.slice(0, 6).map((item) => (
                  <div key={item.name} className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="font-mono font-semibold tabular-nums shrink-0">{formatMinutesHuman(item.value, lang)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-5">
          <h3 className="text-sm font-bold mb-4">{tx(lang, '৩৫ দিনের ধারাবাহিকতা হিটম্যাপ', '35-Day Consistency Heatmap')}</h3>
          <div className="grid grid-cols-7 gap-2">
            {heatmap.map((cell) => {
              const intensity =
                cell.mins === 0
                  ? 'bg-slate-100 dark:bg-slate-800'
                  : cell.mins < 30
                  ? 'bg-teal-200 dark:bg-teal-900'
                  : cell.mins < 60
                  ? 'bg-teal-400 dark:bg-teal-700'
                  : 'bg-teal-600 dark:bg-teal-500';
              return (
                <div
                  key={cell.dateStr}
                  title={`${cell.dateStr}: ${cell.mins}m`}
                  className={`h-9 rounded-lg flex items-center justify-center text-[10px] font-mono tabular-nums transition-transform hover:scale-105 ${intensity} ${
                    cell.mins >= 60 ? 'text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {cell.dateStr.slice(8)}
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-5">
          <h3 className="text-sm font-bold mb-4">
            {examTrend.length > 0
              ? tx(lang, 'পরীক্ষার নম্বরের অগ্রগতি (%)', 'Exam Score Trend (%)')
              : tx(lang, 'বিষয়ভিত্তিক অধ্যায় অগ্রগতি (%)', 'Chapter Completion (%)')}
          </h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={
                  examTrend.length > 0
                    ? examTrend.map((e, i) => ({ name: e.name, value: e.percent, color: i % 2 === 0 ? '#4F46E5' : '#0D9488' }))
                    : chapterProgress.map((c) => ({ name: c.name, value: c.pct, color: c.color }))
                }
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
              >
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} />
                <Bar dataKey="value" radius={[8, 8, 4, 4]} maxBarSize={38}>
                  {(examTrend.length > 0
                    ? examTrend.map((e, i) => ({ name: e.name, color: i % 2 === 0 ? '#4F46E5' : '#0D9488' }))
                    : chapterProgress.map((c) => ({ name: c.name, color: c.color }))
                  ).map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
