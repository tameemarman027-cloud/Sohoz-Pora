import React, { useMemo, useState } from 'react';
import { Award, ChevronLeft, ChevronRight, Plus, Trash2, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { EXAM_TYPE_LABELS, tx } from '../i18n/translations';
import { ExamType } from '../types';
import { calculateOverallGPA, calculateSSCGradePoint, toLocalDateStr } from '../utils/studyLogic';

export const CalendarExamsView: React.FC = () => {
  const { state, lang, addExam, updateExam, deleteExam, pushToast } = useStudy();
  const todayStr = toLocalDateStr();

  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [selectedDay, setSelectedDay] = useState<string>(todayStr);
  const [showExamForm, setShowExamForm] = useState(false);

  const [exTitle, setExTitle] = useState('');
  const [exSubj, setExSubj] = useState(state.subjects[0]?.id || '');
  const [exDate, setExDate] = useState(todayStr);
  const [exType, setExType] = useState<ExamType>('model_test');
  const [exTotal, setExTotal] = useState(100);
  const [exObtained, setExObtained] = useState('');
  const [exUpcoming, setExUpcoming] = useState(false);

  const subjectMap = useMemo(() => new Map(state.subjects.map((s) => [s.id, s])), [state.subjects]);
  const gpaSummary = useMemo(() => calculateOverallGPA(state.exams), [state.exams]);

  // Build month grid
  const monthDays = useMemo(() => {
    const first = new Date(cursor.year, cursor.month, 1);
    const startWeekday = first.getDay(); // 0=Sun
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
    const cells: Array<string | null> = [];
    for (let i = 0; i < startWeekday; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push(
        `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      );
    }
    return cells;
  }, [cursor]);

  const monthLabel = new Date(cursor.year, cursor.month, 1).toLocaleDateString(
    lang === 'bn' ? 'bn-BD' : 'en-US',
    { month: 'long', year: 'numeric' }
  );

  const sessionsByDay = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of state.sessions) map.set(s.dateStr, (map.get(s.dateStr) || 0) + s.durationMinutes);
    return map;
  }, [state.sessions]);

  const dayTasks = state.tasks.filter((t) => t.deadline === selectedDay);
  const dayExams = state.exams.filter((e) => e.dateStr === selectedDay);
  const dayMins = sessionsByDay.get(selectedDay) || 0;

  const handleSaveExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exTitle.trim()) {
      pushToast(tx(lang, 'পরীক্ষার নাম লিখুন।', 'Enter exam title.'), 'error');
      return;
    }
    const obtNum = !exUpcoming && exObtained !== '' ? Math.max(0, Math.min(exTotal, Number(exObtained))) : undefined;
    addExam({
      title: exTitle.trim(),
      subjectId: exSubj,
      dateStr: exDate,
      type: exType,
      totalMarks: Math.max(1, exTotal),
      obtainedMarks: obtNum,
      isUpcoming: exUpcoming,
      notes: '',
    });
    setExTitle('');
    setExObtained('');
    setShowExamForm(false);
    pushToast(tx(lang, 'পরীক্ষার তথ্য সেভ হয়েছে!', 'Exam record saved!'), 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">{tx(lang, 'ক্যালেন্ডার ও পরীক্ষার ফলাফল ট্র্যাকার', 'Calendar & Exam GPA Tracker')}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {tx(lang, 'তারিখ অনুযায়ী কাজ, পরীক্ষা এবং বাংলাদেশ SSC ৫.০০ স্কেলে GPA ট্র্যাক করুন।', 'Review deadlines, exams, and calculate your GPA on the Bangladesh 5.00 scale.')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowExamForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 text-xs font-semibold cursor-pointer"
        >
          {showExamForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {tx(lang, 'পরীক্ষা / নম্বর যোগ করুন', 'Add Exam / Result')}
        </button>
      </div>

      {showExamForm && (
        <form onSubmit={handleSaveExam} className="rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-white dark:bg-[#131C31] p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
            <input
              type="text"
              value={exTitle}
              onChange={(e) => setExTitle(e.target.value)}
              placeholder={tx(lang, 'পরীক্ষার নাম (যেমন: প্রি-টেস্ট গণিত)', 'Exam title')}
              className="sm:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm"
            />
            <select
              value={exSubj}
              onChange={(e) => setExSubj(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs"
            >
              {state.subjects.length === 0 ? (
                <option value="">{tx(lang, 'সাধারণ', 'General')}</option>
              ) : (
                state.subjects.map((s) => (
                  <option key={s.id} value={s.id}>{lang === 'bn' ? s.nameBn : s.nameEn}</option>
                ))
              )}
            </select>
            <select
              value={exType}
              onChange={(e) => setExType(e.target.value as ExamType)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs"
            >
              {(Object.keys(EXAM_TYPE_LABELS) as ExamType[]).map((t) => (
                <option key={t} value={t}>{EXAM_TYPE_LABELS[t][lang]}</option>
              ))}
            </select>
            <input
              type="date"
              value={exDate}
              onChange={(e) => setExDate(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs font-mono"
            />
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={exUpcoming}
                onChange={(e) => setExUpcoming(e.target.checked)}
                className="h-4 w-4 accent-rose-600"
              />
              {tx(lang, 'আসন্ন পরীক্ষা', 'Upcoming')}
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {!exUpcoming && (
                <input
                  type="number"
                  min={0}
                  max={exTotal}
                  value={exObtained}
                  onChange={(e) => setExObtained(e.target.value)}
                  placeholder={tx(lang, 'প্রাপ্ত নম্বর', 'Marks scored')}
                  className="w-32 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs font-mono"
                />
              )}
              <input
                type="number"
                min={1}
                max={1000}
                value={exTotal}
                onChange={(e) => setExTotal(Number(e.target.value) || 100)}
                placeholder={tx(lang, 'পূর্ণমান', 'Total')}
                className="w-28 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs font-mono"
              />
            </div>
            <button type="submit" className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-5 py-2 text-xs font-bold cursor-pointer">
              {tx(lang, 'সেভ করুন', 'Save Exam')}
            </button>
          </div>
        </form>
      )}

      {/* Calendar Grid + Day Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold">{monthLabel}</h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setCursor((c) => (c.month === 0 ? { year: c.year - 1, month: 11 } : { ...c, month: c.month - 1 }))}
                className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setCursor((c) => (c.month === 11 ? { year: c.year + 1, month: 0 } : { ...c, month: c.month + 1 }))}
                className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-slate-500 mb-2">
            {(lang === 'bn' ? ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']).map((d) => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {monthDays.map((dateStr, idx) => {
              if (!dateStr) return <div key={`empty-${idx}`} />;
              const dayNum = Number(dateStr.split('-')[2]);
              const isToday = dateStr === todayStr;
              const isSelected = dateStr === selectedDay;
              const hasExam = state.exams.some((e) => e.dateStr === dateStr);
              const hasTask = state.tasks.some((t) => t.deadline === dateStr);
              const mins = sessionsByDay.get(dateStr) || 0;

              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => setSelectedDay(dateStr)}
                  className={`relative h-14 sm:h-16 rounded-xl border p-1.5 flex flex-col items-start justify-between text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-teal-500 bg-teal-50 dark:bg-teal-500/15'
                      : isToday
                      ? 'border-blue-400 bg-blue-50/60 dark:bg-blue-500/10'
                      : 'border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <span className="font-mono text-xs font-bold tabular-nums">{dayNum}</span>
                  <div className="flex items-center gap-1">
                    {mins > 0 && <span className="h-2 w-2 rounded-full bg-teal-500" title={`${mins}m studied`} />}
                    {hasTask && <span className="h-2 w-2 rounded-full bg-amber-500" title="Task due" />}
                    {hasExam && <span className="h-2 w-2 rounded-full bg-rose-500" title="Exam" />}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-teal-500" /> {tx(lang, 'পড়া হয়েছে', 'Studied')}</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-500" /> {tx(lang, 'টাস্ক', 'Tasks')}</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-rose-500" /> {tx(lang, 'পরীক্ষা', 'Exams')}</span>
          </div>
        </div>

        {/* Selected Day Details */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold font-mono">{selectedDay}</h3>
              <span className="text-xs font-mono font-bold text-teal-600 dark:text-teal-400">{dayMins}m</span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <p className="font-bold text-slate-500 dark:text-slate-400 mb-1.5">{tx(lang, 'পরীক্ষা', 'Exams')}</p>
                {dayExams.length === 0 ? (
                  <p className="text-slate-400">{tx(lang, 'এই দিনে কোনো পরীক্ষা নেই।', 'No exams on this date.')}</p>
                ) : (
                  dayExams.map((ex) => (
                    <div key={ex.id} className="py-1.5 font-semibold text-rose-600 dark:text-rose-400">
                      {ex.title}
                    </div>
                  ))
                )}
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <p className="font-bold text-slate-500 dark:text-slate-400 mb-1.5">{tx(lang, 'টাস্ক', 'Tasks')}</p>
                {dayTasks.length === 0 ? (
                  <p className="text-slate-400">{tx(lang, 'এই দিনে কোনো টাস্ক নেই।', 'No tasks due.')}</p>
                ) : (
                  dayTasks.map((t) => (
                    <div key={t.id} className={`py-1 ${t.completed ? 'line-through text-slate-400' : 'font-medium'}`}>
                      {t.title}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* GPA Summary Card */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-100 mb-1">
              <Award className="h-4 w-4" />
              {tx(lang, 'গড় SSC GPA ট্র্যাকার', 'Average SSC GPA')}
            </div>
            <div className="font-mono text-4xl font-extrabold tabular-nums">
              {gpaSummary.completedCount > 0 ? gpaSummary.gpa.toFixed(2) : '—'}
              <span className="text-base font-medium text-emerald-200 ml-1">/ 5.00</span>
            </div>
            <p className="text-xs text-emerald-100 mt-1.5">
              {tx(
                lang,
                `${gpaSummary.completedCount}টি মূল্যায়িত পরীক্ষা · গড় ${gpaSummary.avgPercent}%`,
                `${gpaSummary.completedCount} graded exams · ${gpaSummary.avgPercent}% average`
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Exam Results Table */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-bold">{tx(lang, 'সকল পরীক্ষা ও ফলাফল', 'All Exams & Results')}</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3 font-semibold">{tx(lang, 'পরীক্ষা', 'Exam')}</th>
                <th className="px-4 py-3 font-semibold">{tx(lang, 'বিষয়', 'Subject')}</th>
                <th className="px-4 py-3 font-semibold">{tx(lang, 'তারিখ', 'Date')}</th>
                <th className="px-4 py-3 font-semibold text-right">{tx(lang, 'নম্বর', 'Marks')}</th>
                <th className="px-4 py-3 font-semibold text-right">GPA</th>
                <th className="px-4 py-3 font-semibold text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {state.exams
                .slice()
                .sort((a, b) => b.dateStr.localeCompare(a.dateStr))
                .map((ex) => {
                  const subj = subjectMap.get(ex.subjectId);
                  const grade =
                    !ex.isUpcoming && typeof ex.obtainedMarks === 'number'
                      ? calculateSSCGradePoint(ex.obtainedMarks, ex.totalMarks)
                      : null;
                  return (
                    <tr key={ex.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                      <td className="px-5 py-3 font-semibold">
                        {ex.title}
                        <div className="text-[11px] font-normal text-slate-400">{EXAM_TYPE_LABELS[ex.type][lang]}</div>
                      </td>
                      <td className="px-4 py-3 font-medium" style={{ color: subj?.color }}>
                        {subj ? (lang === 'bn' ? subj.nameBn : subj.nameEn) : '—'}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-500">{ex.dateStr}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-right">
                        {ex.isUpcoming ? (
                          <button
                            type="button"
                            onClick={() => updateExam(ex.id, { isUpcoming: false, obtainedMarks: 0 })}
                            className="text-rose-600 dark:text-rose-400 font-semibold hover:underline cursor-pointer"
                          >
                            {tx(lang, 'নম্বর বসান', 'Log score')}
                          </button>
                        ) : (
                          `${ex.obtainedMarks ?? 0} / ${ex.totalMarks}`
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold tabular-nums text-right">
                        {grade ? `${grade.letter} (${grade.gpa.toFixed(1)})` : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => deleteExam(ex.id)}
                          aria-label={`Delete exam ${ex.title}`}
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
