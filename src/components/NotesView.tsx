import React, { useMemo, useState } from 'react';
import { Bookmark, FileText, HelpCircle, Plus, Search, Sigma, Trash2, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { tx } from '../i18n/translations';
import { NoteKind } from '../types';

export const NotesView: React.FC = () => {
  const { state, lang, addNote, updateNote, deleteNote, pushToast } = useStudy();
  const [kindFilter, setKindFilter] = useState<'all' | 'bookmarked' | NoteKind>('all');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [kind, setKind] = useState<NoteKind>('formula');
  const [subjectId, setSubjectId] = useState(state.subjects[0]?.id || '');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const subjectMap = useMemo(() => new Map(state.subjects.map((s) => [s.id, s])), [state.subjects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.notes.filter((n) => {
      if (kindFilter === 'bookmarked' && !n.bookmarked) return false;
      if (kindFilter !== 'all' && kindFilter !== 'bookmarked' && n.kind !== kindFilter) return false;
      if (q && !n.title.toLowerCase().includes(q) && !n.content.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [state.notes, kindFilter, search]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      pushToast(tx(lang, 'শিরোনাম ও বিবরণ লিখুন।', 'Enter both title and content.'), 'error');
      return;
    }
    addNote({
      kind,
      subjectId,
      title: title.trim(),
      content: content.trim(),
      bookmarked: kind === 'question',
    });
    setTitle('');
    setContent('');
    setShowForm(false);
    pushToast(tx(lang, 'নোট সেভ করা হয়েছে!', 'Saved to notebook!'), 'success');
  };

  const kindMeta = {
    note: { labelBn: 'নোট', labelEn: 'Note', icon: FileText, color: '#0D9488' },
    formula: { labelBn: 'সূত্র', labelEn: 'Formula', icon: Sigma, color: '#4F46E5' },
    question: { labelBn: 'গুরুত্বপূর্ণ প্রশ্ন', labelEn: 'Important Q', icon: HelpCircle, color: '#E11D48' },
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">{tx(lang, 'নোট, সূত্রের খাতা ও প্রশ্ন বুকমার্ক', 'Notes, Formulas & Question Vault')}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {tx(lang, 'পরীক্ষার আগে দ্রুত রিভিশনের জন্য আপনার সকল সূত্র ও প্রশ্ন এক জায়গায়।', 'Keep your key formulas, notes, and bookmarked questions ready for revision.')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-semibold cursor-pointer"
        >
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {tx(lang, 'নতুন লিখুন', 'New Entry')}
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-xl bg-slate-100 dark:bg-slate-800 p-1 gap-0.5">
          {(
            [
              ['all', tx(lang, 'সব', 'All')],
              ['formula', tx(lang, 'সূত্র', 'Formulas')],
              ['question', tx(lang, 'প্রশ্ন', 'Questions')],
              ['note', tx(lang, 'নোট', 'Notes')],
              ['bookmarked', tx(lang, 'বুকমার্ক', 'Bookmarked')],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setKindFilter(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                kindFilter === id
                  ? 'bg-white dark:bg-[#131C31] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tx(lang, 'খুঁজুন...', 'Search notes & formulas...')}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] pl-9 pr-3 py-2 text-xs"
          />
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="rounded-2xl border border-teal-200 dark:border-teal-500/30 bg-white dark:bg-[#131C31] p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as NoteKind)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm"
            >
              <option value="formula">{tx(lang, 'সূত্র (Formula)', 'Formula')}</option>
              <option value="question">{tx(lang, 'গুরুত্বপূর্ণ প্রশ্ন', 'Important Question')}</option>
              <option value="note">{tx(lang, 'ব্যক্তিগত নোট', 'Personal Note')}</option>
            </select>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm"
            >
              {state.subjects.length === 0 ? (
                <option value="">{tx(lang, 'সাধারণ (বিষয় নেই)', 'General (No subject)')}</option>
              ) : (
                state.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {lang === 'bn' ? s.nameBn : s.nameEn}
                  </option>
                ))
              )}
            </select>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={tx(lang, 'শিরোনাম...', 'Title...')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm"
            />
          </div>
          <textarea
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={tx(lang, 'সূত্র, উত্তর বা নোট লিখুন...', 'Write formula, answer, or study note...')}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] p-3 text-sm font-mono"
          />
          <div className="flex justify-end">
            <button type="submit" className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-5 py-2 text-xs font-bold cursor-pointer">
              {tx(lang, 'সেভ করুন', 'Save Entry')}
            </button>
          </div>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131C31] p-10 text-center text-sm text-slate-500">
          {tx(lang, 'কোনো নোট বা সূত্র পাওয়া যায়নি।', 'No entries found.')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((n) => {
            const meta = kindMeta[n.kind];
            const Icon = meta.icon;
            const subj = subjectMap.get(n.subjectId);
            return (
              <div
                key={n.id}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: meta.color }}>
                      <Icon className="h-3.5 w-3.5" />
                      <span>{lang === 'bn' ? meta.labelBn : meta.labelEn}</span>
                      {subj && (
                        <>
                          <span className="text-slate-300">·</span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {lang === 'bn' ? subj.nameBn : subj.nameEn}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateNote(n.id, { bookmarked: !n.bookmarked })}
                        aria-label="Toggle bookmark"
                        className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                          n.bookmarked ? 'text-amber-500 bg-amber-50 dark:bg-amber-500/15' : 'text-slate-400 hover:text-amber-500'
                        }`}
                      >
                        <Bookmark className={`h-4 w-4 ${n.bookmarked ? 'fill-current' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteNote(n.id)}
                        aria-label={`Delete ${n.title}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">{n.title}</h3>
                  <pre className="whitespace-pre-wrap text-xs sm:text-[13px] leading-relaxed font-sans text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#0F172A] rounded-xl p-3 border border-slate-100 dark:border-slate-800/80">
                    {n.content}
                  </pre>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
