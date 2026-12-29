import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, BookOpen, Clock, Layers, Plus, Trash2, X } from 'lucide-react';
import { RELIGION_OPTIONS } from '../data/sscDefaults';
import { useStudy } from '../context/StudyContext';
import { GROUP_LABELS, tx } from '../i18n/translations';
import { SSCGroup } from '../types';
import { calculateSubjectCompletion, formatMinutesHuman } from '../utils/studyLogic';

const COLOR_SWATCHES = ['#0D9488', '#2563EB', '#4F46E5', '#7C3AED', '#E11D48', '#16A34A', '#D97706', '#0891B2', '#EA580C'];

export const SubjectsView: React.FC = () => {
  const {
    state,
    lang,
    addSubject,
    updateSubject,
    deleteSubject,
    switchGroupSubjects,
    setActiveSection,
    updateProfile,
    pushToast,
  } = useStudy();

  const [showAdd, setShowAdd] = useState(false);
  const [nameBn, setNameBn] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [code, setCode] = useState('');
  const [color, setColor] = useState(COLOR_SWATCHES[0]);
  const [targetHours, setTargetHours] = useState(3);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const studyMinutesBySubject = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of state.sessions) {
      if (s.subjectId) map.set(s.subjectId, (map.get(s.subjectId) || 0) + s.durationMinutes);
    }
    return map;
  }, [state.sessions]);

  const chapterCounts = useMemo(() => {
    const map = new Map<string, { total: number; mastered: number }>();
    for (const c of state.chapters) {
      const cur = map.get(c.subjectId) || { total: 0, mastered: 0 };
      cur.total += 1;
      if (c.status === 'mastered') cur.mastered += 1;
      map.set(c.subjectId, cur);
    }
    return map;
  }, [state.chapters]);

  const weakCount = state.subjects.filter((s) => s.isWeak).length;

  const handleToggleWeak = (id: string, currentlyWeak: boolean) => {
    if (!currentlyWeak && weakCount >= 6) {
      pushToast(tx(lang, 'সর্বোচ্চ ৬টি দুর্বল বিষয় নির্বাচন করা যায়।', 'You can mark up to 6 weak subjects to prioritize.'), 'info');
      return;
    }
    updateSubject(id, { isWeak: !currentlyWeak });
    const nextWeak = !currentlyWeak
      ? Array.from(new Set([...state.profile.weakSubjects, id])).slice(0, 6)
      : state.profile.weakSubjects.filter((w) => w !== id);
    updateProfile({ weakSubjects: nextWeak });
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameBn.trim() && !nameEn.trim()) {
      pushToast(tx(lang, 'বিষয়ের নাম লিখুন।', 'Please enter a subject name.'), 'error');
      return;
    }
    addSubject({
      nameBn: nameBn.trim() || nameEn.trim(),
      nameEn: nameEn.trim() || nameBn.trim(),
      code: code.trim() || '—',
      color,
      group: state.profile.group,
      targetMinutesPerWeek: Math.max(30, targetHours * 60),
      notes: '',
      isWeak: false,
      isActive: true,
    });
    setNameBn('');
    setNameEn('');
    setCode('');
    setShowAdd(false);
    pushToast(tx(lang, 'নতুন বিষয় যোগ হয়েছে!', 'Subject added!'), 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header & Group Preset Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold">{tx(lang, 'আমার SSC বিষয়সমূহ', 'My SSC Subjects')}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {tx(
              lang,
              `দুর্বল বিষয় হিসেবে চিহ্নিত: ${weakCount}/৬ (রুটিনে অগ্রাধিকার পাবে)`,
              `Weak subjects prioritized: ${weakCount}/6 (boosted in smart routine)`
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
        >
          {showAdd ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {tx(lang, 'বিষয় যোগ করুন', 'Add Subject')}
        </button>
      </div>

      {/* Group & Religion Quick Selector (Reference Site Feature Upgraded) */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-4 flex flex-wrap items-center gap-3">
        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
          {tx(lang, 'বিভাগ:', 'Group:')}
        </span>
        <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
          {(['science', 'humanities', 'business'] as SSCGroup[]).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => switchGroupSubjects(g, state.profile.religionSubject)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                state.profile.group === g
                  ? 'bg-white dark:bg-[#131C31] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {GROUP_LABELS[g][lang]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <label htmlFor="religion-select" className="text-xs font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {tx(lang, 'ধর্ম:', 'Religion:')}
          </label>
          <select
            id="religion-select"
            value={state.profile.religionSubject}
            onChange={(e) => switchGroupSubjects(state.profile.group, e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-1.5 text-xs font-medium"
          >
            {RELIGION_OPTIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {lang === 'bn' ? r.nameBn : r.nameEn}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Add Custom Subject Form */}
      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-teal-200 dark:border-teal-500/30 bg-white dark:bg-[#131C31] p-5 space-y-4"
        >
          <h3 className="text-sm font-bold">{tx(lang, 'নতুন বিষয় যোগ করুন', 'Add Custom Subject')}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              value={nameBn}
              onChange={(e) => setNameBn(e.target.value)}
              placeholder={tx(lang, 'বাংলা নাম (যেমন: বাংলা সহপাঠ)', 'Bengali name')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder={tx(lang, 'ইংরেজি নাম', 'English name')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={tx(lang, 'বিষয় কোড (ঐচ্ছিক)', 'Code (optional)')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm font-mono"
            />
            <input
              type="number"
              min={1}
              max={30}
              value={targetHours}
              onChange={(e) => setTargetHours(Number(e.target.value) || 3)}
              placeholder={tx(lang, 'সাপ্তাহিক ঘণ্টা', 'Hours/week')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm font-mono"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">{tx(lang, 'রঙ:', 'Color:')}</span>
              {COLOR_SWATCHES.map((sw) => (
                <button
                  key={sw}
                  type="button"
                  onClick={() => setColor(sw)}
                  aria-label={`Select color ${sw}`}
                  className={`h-6 w-6 rounded-full cursor-pointer transition-transform ${
                    color === sw ? 'ring-2 ring-offset-2 ring-slate-400 scale-110' : ''
                  }`}
                  style={{ backgroundColor: sw }}
                />
              ))}
            </div>
            <button
              type="submit"
              className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-5 py-2 text-xs font-bold cursor-pointer"
            >
              {tx(lang, 'সেভ করুন', 'Save Subject')}
            </button>
          </div>
        </form>
      )}

      {/* Subject Cards Grid or Empty State */}
      {state.subjects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131C31] px-6 py-12 text-center space-y-5">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-teal-50 dark:bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center">
            <BookOpen className="h-7 w-7" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              {tx(lang, 'এখনও কোনো বিষয় যোগ করা হয়নি', 'No subjects added yet')}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {tx(
                lang,
                'এক ক্লিকে আপনার SSC বিভাগের সব বিষয় লোড করুন, অথবা নিজে একটি করে কাস্টম বিষয় যোগ করুন।',
                'Load your SSC group subjects in one click, or add your own custom subjects individually.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {(['science', 'humanities', 'business'] as SSCGroup[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => switchGroupSubjects(g, state.profile.religionSubject)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-teal-400 dark:hover:border-teal-500/50 hover:text-teal-700 dark:hover:text-teal-300 px-4 py-2 text-xs font-bold transition-colors cursor-pointer"
              >
                <Layers className="h-3.5 w-3.5" />
                {tx(lang, `${GROUP_LABELS[g].bn} লোড করুন`, `Load ${GROUP_LABELS[g].en}`)}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              {tx(lang, 'নিজে যোগ করুন', 'Add Custom')}
            </button>
          </div>
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {state.subjects.map((subj, idx) => {
          const completion = calculateSubjectCompletion(state.chapters, subj.id);
          const mins = studyMinutesBySubject.get(subj.id) || 0;
          const counts = chapterCounts.get(subj.id) || { total: 0, mastered: 0 };
          const isExpanded = expandedId === subj.id;

          return (
            <motion.div
              key={subj.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(idx * 0.03, 0.25), duration: 0.24 }}
              className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-5 flex flex-col justify-between hover:shadow-sm transition-shadow"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0 text-white font-mono text-xs font-bold shadow-xs"
                      style={{ backgroundColor: subj.color }}
                    >
                      {subj.code !== '—' ? subj.code : <BookOpen className="h-4 w-4" />}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {lang === 'bn' ? subj.nameBn : subj.nameEn}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {lang === 'bn' ? subj.nameEn : subj.nameBn}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleWeak(subj.id, subj.isWeak)}
                    className={`text-[11px] font-semibold px-2 py-1 rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      subj.isWeak
                        ? 'border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {subj.isWeak ? tx(lang, 'দুর্বল', 'Priority') : tx(lang, 'চিহ্নিত', 'Mark')}
                    </span>
                  </button>
                </div>

                {/* Progress Bar */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-500 dark:text-slate-400">
                      {tx(lang, 'সিলেবাস অগ্রগতি', 'Syllabus Progress')}
                    </span>
                    <span className="font-mono font-bold tabular-nums" style={{ color: subj.color }}>
                      {completion}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${completion}%`, backgroundColor: subj.color }}
                    />
                  </div>
                </div>

                <div className="mt-3.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Layers className="h-3.5 w-3.5" />
                    {counts.mastered}/{counts.total} {tx(lang, 'অধ্যায়', 'chapters')}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <Clock className="h-3.5 w-3.5" />
                    {formatMinutesHuman(mins, lang)}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setActiveSection('chapters')}
                  className="text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                >
                  {tx(lang, 'অধ্যায় দেখুন →', 'Open chapters →')}
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : subj.id)}
                    className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 px-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {tx(lang, 'নোট', 'Notes')}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSubject(subj.id)}
                    aria-label={`Delete ${subj.nameEn}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <textarea
                    rows={3}
                    value={subj.notes}
                    onChange={(e) => updateSubject(subj.id, { notes: e.target.value })}
                    placeholder={tx(lang, 'এই বিষয়ের ব্যক্তিগত লক্ষ্য বা নোট লিখুন...', 'Personal subject notes...')}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                  />
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
      )}
    </div>
  );
};
