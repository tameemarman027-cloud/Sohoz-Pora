import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Clock, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { DIFFICULTY_LABELS, STATUS_LABELS, tx } from '../i18n/translations';
import { ChapterDifficulty, ChapterStatus } from '../types';
import { calculateChapterCompletion, createId, formatMinutesHuman, toLocalDateStr } from '../utils/studyLogic';

const STATUS_STYLE: Record<ChapterStatus, string> = {
  not_started: 'text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800',
  in_progress: 'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-500/15',
  needs_revision: 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15',
  mastered: 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15',
};

export const ChaptersView: React.FC = () => {
  const { state, lang, addChapter, updateChapter, deleteChapter, pushToast } = useStudy();

  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ChapterStatus>('all');
  const [revisionMode, setRevisionMode] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(state.chapters[0]?.id || null);

  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubj, setNewSubj] = useState(state.subjects[0]?.id || '');
  const [newDiff, setNewDiff] = useState<ChapterDifficulty>('medium');
  const [topicDrafts, setTopicDrafts] = useState<Record<string, string>>({});

  const subjectMap = useMemo(() => new Map(state.subjects.map((s) => [s.id, s])), [state.subjects]);

  const filtered = useMemo(() => {
    return state.chapters.filter((c) => {
      if (subjectFilter !== 'all' && c.subjectId !== subjectFilter) return false;
      if (revisionMode && c.status !== 'needs_revision') return false;
      if (!revisionMode && statusFilter !== 'all' && c.status !== statusFilter) return false;
      return true;
    });
  }, [state.chapters, subjectFilter, statusFilter, revisionMode]);

  const revisionCount = state.chapters.filter((c) => c.status === 'needs_revision').length;

  const handleAddChapter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSubj) {
      pushToast(tx(lang, 'অধ্যায়ের নাম ও বিষয় নির্বাচন করুন।', 'Enter chapter title and subject.'), 'error');
      return;
    }
    addChapter({
      subjectId: newSubj,
      title: newTitle.trim(),
      difficulty: newDiff,
      status: 'not_started',
      studyMinutes: 0,
      notes: '',
      topics: [],
    });
    setNewTitle('');
    setShowAdd(false);
    pushToast(tx(lang, 'নতুন অধ্যায় যোগ হয়েছে।', 'Chapter added.'), 'success');
  };

  const handleAddTopic = (chapterId: string) => {
    const text = (topicDrafts[chapterId] || '').trim();
    if (!text) return;
    const ch = state.chapters.find((c) => c.id === chapterId);
    if (!ch) return;
    updateChapter(chapterId, {
      topics: [...ch.topics, { id: createId('tp'), title: text, done: false }],
    });
    setTopicDrafts((prev) => ({ ...prev, [chapterId]: '' }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">{tx(lang, 'অধ্যায়, টপিক ও রিভিশন প্ল্যানার', 'Chapters & Revision Planner')}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {tx(
              lang,
              `মোট ${state.chapters.length}টি অধ্যায় · রিভিশন বাকি ${revisionCount}টি`,
              `${state.chapters.length} chapters total · ${revisionCount} need revision`
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRevisionMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
              revisionMode
                ? 'bg-amber-500 text-white border-amber-500'
                : 'bg-white dark:bg-[#131C31] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {tx(lang, `রিভিশন প্ল্যানার (${revisionCount})`, `Revision (${revisionCount})`)}
          </button>

          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            {showAdd ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {tx(lang, 'নতুন অধ্যায়', 'Add Chapter')}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="Filter by subject"
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] px-3 py-2 text-xs font-semibold"
        >
          <option value="all">{tx(lang, 'সকল বিষয়', 'All Subjects')}</option>
          {state.subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {lang === 'bn' ? s.nameBn : s.nameEn}
            </option>
          ))}
        </select>

        {!revisionMode && (
          <div className="inline-flex flex-wrap rounded-xl bg-slate-100 dark:bg-slate-800 p-1 gap-0.5">
            {(['all', 'not_started', 'in_progress', 'needs_revision', 'mastered'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-white dark:bg-[#131C31] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {st === 'all' ? tx(lang, 'সব', 'All') : STATUS_LABELS[st][lang]}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Add Chapter Form */}
      {showAdd && (
        <form
          onSubmit={handleAddChapter}
          className="rounded-2xl border border-teal-200 dark:border-teal-500/30 bg-white dark:bg-[#131C31] p-5 grid grid-cols-1 sm:grid-cols-12 gap-3"
        >
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder={tx(lang, 'অধ্যায়ের নাম (যেমন: অধ্যায় ৫: পদার্থের অবস্থা)', 'Chapter title')}
            className="sm:col-span-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm"
          />
          <select
            value={newSubj}
            onChange={(e) => setNewSubj(e.target.value)}
            className="sm:col-span-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm"
          >
            {state.subjects.length === 0 ? (
              <option value="">{tx(lang, 'আগে বিষয় যোগ করুন', 'Add a subject first')}</option>
            ) : (
              state.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {lang === 'bn' ? s.nameBn : s.nameEn}
                </option>
              ))
            )}
          </select>
          <select
            value={newDiff}
            onChange={(e) => setNewDiff(e.target.value as ChapterDifficulty)}
            className="sm:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm"
          >
            <option value="easy">{DIFFICULTY_LABELS.easy[lang]}</option>
            <option value="medium">{DIFFICULTY_LABELS.medium[lang]}</option>
            <option value="hard">{DIFFICULTY_LABELS.hard[lang]}</option>
          </select>
          <button
            type="submit"
            className="sm:col-span-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold cursor-pointer"
          >
            {tx(lang, 'যোগ করুন', 'Save')}
          </button>
        </form>
      )}

      {/* Chapter Accordion List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131C31] p-10 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {tx(lang, 'এই ফিল্টারে কোনো অধ্যায় পাওয়া যায়নি।', 'No chapters match this filter.')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((ch) => {
            const subj = subjectMap.get(ch.subjectId);
            const pct = calculateChapterCompletion(ch);
            const open = expandedId === ch.id;

            return (
              <div
                key={ch.id}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] overflow-hidden"
              >
                <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setExpandedId(open ? null : ch.id)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <span
                      className="h-3 w-3 rounded-full shrink-0"
                      style={{ backgroundColor: subj?.color || '#0D9488' }}
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">{ch.title}</h3>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap mt-0.5">
                        {subj && <span>{lang === 'bn' ? subj.nameBn : subj.nameEn}</span>}
                        <span>·</span>
                        <span>{DIFFICULTY_LABELS[ch.difficulty][lang]}</span>
                        <span>·</span>
                        <span className="font-mono tabular-nums inline-flex items-center gap-0.5">
                          <Clock className="h-3 w-3" />
                          {formatMinutesHuman(ch.studyMinutes, lang)}
                        </span>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-bold tabular-nums text-slate-700 dark:text-slate-200 shrink-0">
                      {pct}%
                    </span>
                    {open ? <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" /> : <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />}
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      aria-label={`Status for ${ch.title}`}
                      value={ch.status}
                      onChange={(e) =>
                        updateChapter(ch.id, {
                          status: e.target.value as ChapterStatus,
                          lastReviewed: toLocalDateStr(),
                        })
                      }
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold border-0 cursor-pointer ${STATUS_STYLE[ch.status]}`}
                    >
                      <option value="not_started">{STATUS_LABELS.not_started[lang]}</option>
                      <option value="in_progress">{STATUS_LABELS.in_progress[lang]}</option>
                      <option value="needs_revision">{STATUS_LABELS.needs_revision[lang]}</option>
                      <option value="mastered">{STATUS_LABELS.mastered[lang]}</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => updateChapter(ch.id, { studyMinutes: ch.studyMinutes + 15, lastReviewed: toLocalDateStr() })}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-mono font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      +15m
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteChapter(ch.id)}
                      aria-label={`Delete ${ch.title}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Progress Strip */}
                <div className="h-1 w-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: subj?.color || '#0D9488' }}
                  />
                </div>

                {open && (
                  <div className="p-4 sm:p-5 bg-slate-50/60 dark:bg-[#0F172A]/60 grid grid-cols-1 lg:grid-cols-2 gap-5 border-t border-slate-100 dark:border-slate-800">
                    {/* Topics Checklist */}
                    <div>
                      <h4 className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2.5">
                        {tx(lang, 'টপিক চেকলিস্ট', 'Topics Checklist')}
                      </h4>
                      <ul className="space-y-2 mb-3">
                        {ch.topics.map((tp) => (
                          <li key={tp.id} className="flex items-center gap-2.5 text-sm">
                            <button
                              type="button"
                              onClick={() =>
                                updateChapter(ch.id, {
                                  topics: ch.topics.map((t) => (t.id === tp.id ? { ...t, done: !t.done } : t)),
                                })
                              }
                              aria-label={`Toggle topic ${tp.title}`}
                              className={`h-5 w-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${
                                tp.done
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-[#131C31]'
                              }`}
                            >
                              {tp.done && <Check className="h-3.5 w-3.5" />}
                            </button>
                            <span className={tp.done ? 'line-through text-slate-400 flex-1' : 'flex-1'}>{tp.title}</span>
                            <button
                              type="button"
                              onClick={() =>
                                updateChapter(ch.id, { topics: ch.topics.filter((t) => t.id !== tp.id) })
                              }
                              aria-label={`Delete topic ${tp.title}`}
                              className="text-slate-400 hover:text-rose-500 cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={topicDrafts[ch.id] || ''}
                          onChange={(e) => setTopicDrafts((prev) => ({ ...prev, [ch.id]: e.target.value }))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddTopic(ch.id);
                            }
                          }}
                          placeholder={tx(lang, 'নতুন টপিক যোগ করুন...', 'Add a topic...')}
                          className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] px-3 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddTopic(ch.id)}
                          className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Chapter Notes */}
                    <div>
                      <h4 className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2.5">
                        {tx(lang, 'ব্যক্তিগত নোট ও গুরুত্বপূর্ণ পয়েন্ট', 'Personal Chapter Notes')}
                      </h4>
                      <textarea
                        rows={4}
                        value={ch.notes}
                        onChange={(e) => updateChapter(ch.id, { notes: e.target.value })}
                        placeholder={tx(lang, 'কোন বোর্ড প্রশ্ন বা সূত্র মনে রাখতে হবে লিখে রাখুন...', 'Save key points, board refs, or reminders...')}
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] p-3 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
