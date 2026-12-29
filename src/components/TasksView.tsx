import React, { useMemo, useState } from 'react';
import { CalendarArrowUp, Check, Plus, Repeat, Trash2, AlertTriangle } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { PRIORITY_LABELS, tx } from '../i18n/translations';
import { TaskPriority, TaskRecurrence } from '../types';
import { isValidTaskInput, toLocalDateStr } from '../utils/studyLogic';

type TaskFilter = 'today' | 'upcoming' | 'missed' | 'completed' | 'all';

const PRIORITY_STYLE: Record<TaskPriority, string> = {
  low: 'text-slate-500 dark:text-slate-400',
  medium: 'text-blue-600 dark:text-blue-400',
  high: 'text-amber-600 dark:text-amber-400',
  urgent: 'text-rose-600 dark:text-rose-400 font-bold',
};

export const TasksView: React.FC = () => {
  const { state, lang, addTask, toggleTaskComplete, updateTask, deleteTask, pushToast } = useStudy();
  const todayStr = toLocalDateStr();

  const [filter, setFilter] = useState<TaskFilter>('all');
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(state.subjects[0]?.id || '');
  const [deadline, setDeadline] = useState(todayStr);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('none');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const subjectMap = useMemo(() => new Map(state.subjects.map((s) => [s.id, s])), [state.subjects]);

  const counts = useMemo(() => {
    const today = state.tasks.filter((t) => t.deadline === todayStr).length;
    const upcoming = state.tasks.filter((t) => !t.completed && t.deadline > todayStr).length;
    const missed = state.tasks.filter((t) => !t.completed && t.deadline < todayStr).length;
    const completed = state.tasks.filter((t) => t.completed).length;
    return { today, upcoming, missed, completed, all: state.tasks.length };
  }, [state.tasks, todayStr]);

  const filtered = useMemo(() => {
    const list = state.tasks.filter((t) => {
      if (filter === 'today') return t.deadline === todayStr;
      if (filter === 'upcoming') return !t.completed && t.deadline > todayStr;
      if (filter === 'missed') return !t.completed && t.deadline < todayStr;
      if (filter === 'completed') return t.completed;
      return true;
    });
    return list.sort((a, b) => {
      if (a.completed !== b.completed) return Number(a.completed) - Number(b.completed);
      return a.deadline.localeCompare(b.deadline);
    });
  }, [state.tasks, filter, todayStr]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = isValidTaskInput(title, deadline);
    if (!check.valid) {
      setFormError(
        check.reason === 'empty_title'
          ? tx(lang, 'টাস্কের নাম লিখুন।', 'Please enter a task title.')
          : tx(lang, 'সঠিক তারিখ নির্বাচন করুন।', 'Please choose a valid deadline.')
      );
      return;
    }
    setFormError('');
    addTask({
      title: title.trim(),
      subjectId,
      deadline,
      priority,
      recurrence,
      completed: false,
      notes: notes.trim(),
    });
    setTitle('');
    setNotes('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold">{tx(lang, 'টাস্ক ও হোমওয়ার্ক ম্যানেজার', 'Tasks & Homework Manager')}</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {tx(
            lang,
            'প্রতিটি কাজ সম্পন্ন করলে +25 XP পাবেন। মিস হওয়া কাজ এক ক্লিকে আজকের জন্য সরিয়ে নিন।',
            'Earn +25 XP for every task completed. Reschedule overdue items to today in one click.'
          )}
        </p>
      </div>

      {/* Create Task Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-5 space-y-3"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (formError) setFormError('');
            }}
            placeholder={tx(lang, 'নতুন টাস্ক বা হোমওয়ার্ক লিখুন...', 'Enter a new study task or homework...')}
            aria-label={tx(lang, 'টাস্কের শিরোনাম', 'Task title')}
            className="md:col-span-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40"
          />
          <select
            aria-label="Subject"
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="md:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2.5 text-xs font-medium"
          >
            {state.subjects.length === 0 ? (
              <option value="">{tx(lang, 'সাধারণ', 'General')}</option>
            ) : (
              state.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {lang === 'bn' ? s.nameBn : s.nameEn}
                </option>
              ))
            )}
          </select>
          <input
            type="date"
            aria-label="Deadline"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="md:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2.5 text-xs font-mono"
          />
          <select
            aria-label="Priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
            className="md:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-2.5 py-2.5 text-xs font-medium"
          >
            <option value="low">{PRIORITY_LABELS.low[lang]}</option>
            <option value="medium">{PRIORITY_LABELS.medium[lang]}</option>
            <option value="high">{PRIORITY_LABELS.high[lang]}</option>
            <option value="urgent">{PRIORITY_LABELS.urgent[lang]}</option>
          </select>
          <select
            aria-label="Recurrence"
            value={recurrence}
            onChange={(e) => setRecurrence(e.target.value as TaskRecurrence)}
            className="md:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-2.5 py-2.5 text-xs font-medium"
          >
            <option value="none">{tx(lang, 'একবার', 'Once')}</option>
            <option value="daily">{tx(lang, 'দৈনিক', 'Daily')}</option>
            <option value="weekly">{tx(lang, 'সাপ্তাহিক', 'Weekly')}</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={tx(lang, 'ছোট নোট (ঐচ্ছিক)...', 'Optional note...')}
            className="flex-1 min-w-[200px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-5 py-2 text-xs font-bold cursor-pointer transition-colors"
          >
            <Plus className="h-4 w-4" />
            {tx(lang, 'টাস্ক যোগ করুন', 'Add Task')}
          </button>
        </div>
        {formError && <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{formError}</p>}
      </form>

      {/* Filter Tabs */}
      <div className="inline-flex flex-wrap rounded-xl bg-slate-100 dark:bg-slate-800 p-1 gap-0.5">
        {(
          [
            ['all', tx(lang, `সব (${counts.all})`, `All (${counts.all})`)],
            ['today', tx(lang, `আজ (${counts.today})`, `Today (${counts.today})`)],
            ['upcoming', tx(lang, `আসন্ন (${counts.upcoming})`, `Upcoming (${counts.upcoming})`)],
            ['missed', tx(lang, `মিস হয়েছে (${counts.missed})`, `Missed (${counts.missed})`)],
            ['completed', tx(lang, `সম্পন্ন (${counts.completed})`, `Done (${counts.completed})`)],
          ] as Array<[TaskFilter, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
              filter === id
                ? 'bg-white dark:bg-[#131C31] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Task List */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            {tx(lang, 'এই তালিকায় কোনো টাস্ক নেই।', 'No tasks in this view.')}
          </div>
        ) : (
          filtered.map((task) => {
            const subj = subjectMap.get(task.subjectId);
            const isMissed = !task.completed && task.deadline < todayStr;
            return (
              <div key={task.id} className="p-4 flex items-start gap-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
                <button
                  type="button"
                  onClick={() => toggleTaskComplete(task.id)}
                  aria-label={`${task.completed ? 'Mark incomplete' : 'Mark complete'}: ${task.title}`}
                  className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                    task.completed
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-300 dark:border-slate-600 hover:border-teal-500'
                  }`}
                >
                  {task.completed && <Check className="h-3.5 w-3.5" />}
                </button>

                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-semibold ${task.completed ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                    {task.title}
                  </p>
                  {task.notes && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{task.notes}</p>
                  )}
                  <div className="flex items-center flex-wrap gap-2 mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {subj && (
                      <span className="font-semibold" style={{ color: subj.color }}>
                        {lang === 'bn' ? subj.nameBn : subj.nameEn}
                      </span>
                    )}
                    <span>·</span>
                    <span className="font-mono tabular-nums">{task.deadline}</span>
                    <span>·</span>
                    <span className={PRIORITY_STYLE[task.priority]}>{PRIORITY_LABELS[task.priority][lang]}</span>
                    {task.recurrence !== 'none' && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Repeat className="h-3 w-3" />
                          {task.recurrence === 'daily' ? tx(lang, 'দৈনিক', 'Daily') : tx(lang, 'সাপ্তাহিক', 'Weekly')}
                        </span>
                      </>
                    )}
                    {isMissed && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-semibold">
                          <AlertTriangle className="h-3 w-3" />
                          {tx(lang, 'মিস হয়েছে', 'Overdue')}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isMissed && (
                    <button
                      type="button"
                      onClick={() => {
                        updateTask(task.id, { deadline: todayStr });
                        pushToast(tx(lang, 'টাস্কটি আজকের তালিকায় সরানো হয়েছে।', 'Rescheduled to today!'), 'success');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 px-2.5 py-1 text-[11px] font-semibold cursor-pointer hover:opacity-90"
                    >
                      <CalendarArrowUp className="h-3.5 w-3.5" />
                      {tx(lang, 'আজ করুন', 'Move to today')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteTask(task.id)}
                    aria-label={`Delete task ${task.title}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
