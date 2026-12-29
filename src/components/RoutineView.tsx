import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, GripVertical, Plus, Trash2, Wand2, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { DAY_NAMES, ROUTINE_CAT_LABELS, tx } from '../i18n/translations';
import { RoutineCategory } from '../types';
import { generateSmartRoutine } from '../utils/studyLogic';

const CAT_COLORS: Record<RoutineCategory, string> = {
  study: '#2563EB',
  school: '#0D9488',
  tuition: '#7C3AED',
  revision: '#D97706',
  break: '#16A34A',
};

export const RoutineView: React.FC = () => {
  const { state, lang, addRoutineSlot, updateRoutineSlot, deleteRoutineSlot, replaceRoutine, pushToast } = useStudy();

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverDay, setDragOverDay] = useState<number | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const [dayIndex, setDayIndex] = useState(0);
  const [startTime, setStartTime] = useState('18:30');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(state.subjects[0]?.id || '');
  const [category, setCategory] = useState<RoutineCategory>('study');

  const subjectMap = useMemo(() => new Map(state.subjects.map((s) => [s.id, s])), [state.subjects]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const subj = subjectMap.get(subjectId);
    const finalTitle = title.trim() || (subj ? (lang === 'bn' ? subj.nameBn : subj.nameEn) : '');
    if (!finalTitle) {
      pushToast(tx(lang, 'রুটিনের নাম লিখুন।', 'Enter a slot title.'), 'error');
      return;
    }
    addRoutineSlot({
      dayIndex,
      startTime,
      durationMinutes: Math.max(15, Math.min(360, durationMinutes)),
      title: finalTitle,
      subjectId: category === 'study' || category === 'revision' ? subjectId : '',
      category,
    });
    setTitle('');
    setShowAdd(false);
    pushToast(tx(lang, 'রুটিনে যুক্ত হয়েছে।', 'Added to routine.'), 'success');
  };

  const handleAutoGenerate = () => {
    if (state.subjects.length === 0) {
      pushToast(
        tx(lang, 'রুটিন তৈরি করতে আগে "আমার বিষয়" থেকে বিষয় যোগ করুন।', 'Add at least one subject in My Subjects before generating a routine.'),
        'info'
      );
      return;
    }
    const generated = generateSmartRoutine(
      state.subjects,
      state.subjects.filter((s) => s.isWeak).map((s) => s.id),
      state.profile
    );
    replaceRoutine(generated);
  };

  const handleDropOnDay = (targetDay: number) => {
    if (draggingId) {
      updateRoutineSlot(draggingId, { dayIndex: targetDay });
      pushToast(tx(lang, 'রুটিন ব্লক সরানো হয়েছে।', 'Moved routine block.'), 'success');
    }
    setDraggingId(null);
    setDragOverDay(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">{tx(lang, 'সাপ্তাহিক ড্র্যাগ-অ্যান্ড-ড্রপ রুটিন', 'Weekly Drag & Drop Routine')}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {tx(
              lang,
              'যেকোনো কার্ড টেনে অন্য দিনে সরিয়ে নিন (অথবা তীর বাটন ব্যবহার করুন)।',
              'Drag any block to another day to reorganize, or use the quick move arrows.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAutoGenerate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-teal-600 hover:opacity-95 text-white px-4 py-2 text-xs font-semibold transition-opacity cursor-pointer shadow-xs"
          >
            <Wand2 className="h-3.5 w-3.5" />
            {tx(lang, 'স্মার্ট রুটিন তৈরি করুন', 'Create Smart Routine')}
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            {showAdd ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {tx(lang, 'স্লট যোগ করুন', 'Add Block')}
          </button>
        </div>
      </div>

      {/* Category Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
        {(Object.keys(CAT_COLORS) as RoutineCategory[]).map((cat) => (
          <span key={cat} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CAT_COLORS[cat] }} />
            {ROUTINE_CAT_LABELS[cat][lang]}
          </span>
        ))}
      </div>

      {showAdd && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-teal-200 dark:border-teal-500/30 bg-white dark:bg-[#131C31] p-5 grid grid-cols-1 sm:grid-cols-6 gap-3"
        >
          <select
            value={dayIndex}
            onChange={(e) => setDayIndex(Number(e.target.value))}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs font-medium"
          >
            {DAY_NAMES[lang].map((d, i) => (
              <option key={d} value={i}>{d}</option>
            ))}
          </select>
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs font-mono"
          />
          <input
            type="number"
            min={15}
            max={360}
            step={15}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value) || 60)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs font-mono"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as RoutineCategory)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs font-medium"
          >
            {(Object.keys(ROUTINE_CAT_LABELS) as RoutineCategory[]).map((cat) => (
              <option key={cat} value={cat}>{ROUTINE_CAT_LABELS[cat][lang]}</option>
            ))}
          </select>
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs font-medium"
          >
            {state.subjects.length === 0 ? (
              <option value="">{tx(lang, 'সাধারণ পড়া', 'General Study')}</option>
            ) : (
              state.subjects.map((s) => (
                <option key={s.id} value={s.id}>{lang === 'bn' ? s.nameBn : s.nameEn}</option>
              ))
            )}
          </select>
          <button type="submit" className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold cursor-pointer">
            {tx(lang, 'যোগ করুন', 'Save')}
          </button>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={tx(lang, 'কাস্টম শিরোনাম (ঐচ্ছিক)', 'Custom title (optional)')}
            className="sm:col-span-6 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs"
          />
        </form>
      )}

      {/* 7-Day Drag-and-Drop Timetable */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
        {DAY_NAMES[lang].map((dayName, dIdx) => {
          const slots = state.routine
            .filter((r) => r.dayIndex === dIdx)
            .sort((a, b) => a.startTime.localeCompare(b.startTime));
          const isOver = dragOverDay === dIdx;

          return (
            <div
              key={dayName}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverDay(dIdx);
              }}
              onDragLeave={() => setDragOverDay(null)}
              onDrop={() => handleDropOnDay(dIdx)}
              className={`rounded-2xl border p-3 min-h-[260px] flex flex-col transition-colors ${
                isOver
                  ? 'border-teal-500 bg-teal-50/70 dark:bg-teal-500/10'
                  : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31]'
              }`}
            >
              <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white">{dayName}</span>
                <button
                  type="button"
                  onClick={() => {
                    setDayIndex(dIdx);
                    setShowAdd(true);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  aria-label={`Add slot on ${dayName}`}
                  className="h-6 w-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-500/15 transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="space-y-2 flex-1">
                {slots.length === 0 ? (
                  <p className="text-[11px] text-slate-400 text-center py-6">
                    {tx(lang, 'ফাঁকা দিন', 'No slots')}
                  </p>
                ) : (
                  slots.map((slot) => {
                    const subj = subjectMap.get(slot.subjectId);
                    const accent = subj?.color || CAT_COLORS[slot.category];
                    return (
                      <div
                        key={slot.id}
                        draggable
                        onDragStart={() => setDraggingId(slot.id)}
                        onDragEnd={() => {
                          setDraggingId(null);
                          setDragOverDay(null);
                        }}
                        className="group rounded-xl p-2.5 border border-slate-200/70 dark:border-slate-700/70 bg-slate-50 dark:bg-[#0F172A] cursor-grab active:cursor-grabbing hover:shadow-xs transition-all"
                        style={{ borderTop: `3px solid ${accent}` }}
                      >
                        <div className="flex items-center justify-between gap-1 text-[10px] font-mono font-semibold text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-0.5">
                            <GripVertical className="h-3 w-3 opacity-50" />
                            {slot.startTime}
                          </span>
                          <span>{slot.durationMinutes}m</span>
                        </div>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-100 mt-1 leading-snug">
                          {slot.title}
                        </p>
                        <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-slate-200/60 dark:border-slate-800">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => updateRoutineSlot(slot.id, { dayIndex: (dIdx + 6) % 7 })}
                              aria-label="Move to previous day"
                              className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 cursor-pointer"
                            >
                              <ArrowLeft className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => updateRoutineSlot(slot.id, { dayIndex: (dIdx + 1) % 7 })}
                              aria-label="Move to next day"
                              className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 cursor-pointer"
                            >
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => deleteRoutineSlot(slot.id)}
                            aria-label={`Delete ${slot.title}`}
                            className="p-0.5 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
