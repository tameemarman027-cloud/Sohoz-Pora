import React, { useRef, useState } from 'react';
import {
  Cloud,
  Download,
  LogIn,
  LogOut,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { RELIGION_OPTIONS } from '../data/sscDefaults';
import { useStudy } from '../context/StudyContext';
import { GROUP_LABELS, tx } from '../i18n/translations';
import { SSCGroup } from '../types';
import { validateImportPayload } from '../utils/studyLogic';

export const SettingsView: React.FC = () => {
  const {
    state,
    lang,
    theme,
    user,
    syncStatus,
    lastSyncedAt,
    signInWithGoogle,
    signOutAccount,
    syncNow,
    updateProfile,
    switchGroupSubjects,
    importFullState,
    resetAllData,
    pushToast,
  } = useStudy();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sohoz-pora-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast(tx(lang, 'ব্যাকআপ ফাইল ডাউনলোড হয়েছে।', 'Backup JSON downloaded.'), 'success');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const res = validateImportPayload(parsed);
        if (!res.ok) {
          pushToast(res.error, 'error');
          return;
        }
        importFullState(res.data);
      } catch {
        pushToast(tx(lang, 'ফাইলটি সঠিক JSON ফরম্যাটে নেই।', 'Invalid JSON file.'), 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const examDateInput = state.profile.examDate.slice(0, 10);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-extrabold">{tx(lang, 'সেটিংস, অ্যাকাউন্ট ও ব্যাকআপ', 'Settings, Account & Data')}</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {tx(lang, 'আপনার প্রোফাইল, ভাষা, থিম এবং ক্লাউড সিঙ্ক নিয়ন্ত্রণ করুন।', 'Manage your profile, preferences, privacy, and cloud synchronization.')}
        </p>
      </div>

      {/* Authentication & Cloud Sync Card */}
      <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">
                {user
                  ? user.displayName || user.email
                  : tx(lang, 'Google অ্যাকাউন্ট সংযুক্ত নয়', 'Google Sync Not Connected')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {user
                  ? `${user.email} · ${
                      syncStatus === 'syncing'
                        ? tx(lang, 'সিঙ্ক হচ্ছে...', 'Syncing...')
                        : syncStatus === 'synced'
                        ? tx(lang, 'স্বয়ংক্রিয় ব্যাকআপ সক্রিয়', 'Auto-sync active')
                        : tx(lang, 'সিঙ্ক ত্রুটি', 'Sync error')
                    }${lastSyncedAt ? ` · ${new Date(lastSyncedAt).toLocaleTimeString()}` : ''}`
                  : tx(
                      lang,
                      'বর্তমানে ডেটা শুধু এই ডিভাইসে সংরক্ষিত আছে। একাধিক ডিভাইসে ব্যবহার করতে Google দিয়ে সাইন ইন করুন।',
                      'Data is currently saved locally on this device. Sign in with Google for multi-device sync.'
                    )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={syncNow}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                  {tx(lang, 'এখনই সিঙ্ক করুন', 'Sync Now')}
                </button>
                <button
                  type="button"
                  onClick={signOutAccount}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {tx(lang, 'সাইন আউট', 'Sign Out')}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white px-5 py-2.5 text-xs font-bold cursor-pointer"
              >
                <LogIn className="h-4 w-4" />
                {tx(lang, 'Google দিয়ে সাইন ইন', 'Sign in with Google')}
              </button>
            )}
          </div>
        </div>

        {/* Clear Privacy Disclosure */}
        <div className="rounded-xl bg-slate-50 dark:bg-[#0F172A] border border-slate-200/70 dark:border-slate-800 p-4 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300">
          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            {tx(
              lang,
              'গোপনীয়তা নিশ্চয়তা: Google সাইন ইন করলে আপনার নাম, ইমেইল, বিষয়, অধ্যায়, টাস্ক, রুটিন, স্টাডি সেশন, পরীক্ষার নম্বর ও নোট শুধুমাত্র আপনার নিজস্ব নিরাপদ ক্লাউড ফোল্ডারে সংরক্ষিত থাকে। অন্য কোনো শিক্ষার্থী আপনার ব্যক্তিগত তথ্য বা ইমেইল দেখতে পারে না। লিডারবোর্ডে অংশ নেওয়া সম্পূর্ণ ঐচ্ছিক।',
              'Privacy transparency: Signing in with Google stores your name, email, subjects, chapters, tasks, routine, study sessions, exam scores, and notes strictly under your private user document. No other user can read your data or email. Community leaderboard participation is strictly opt-in.'
            )}
          </p>
        </div>
      </section>

      {/* Profile & Schedule Preferences */}
      <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-6 space-y-5">
        <h3 className="text-base font-bold">{tx(lang, 'শিক্ষার্থী প্রোফাইল ও সময়সূচি', 'Student Profile & Schedule')}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {tx(lang, 'আপনার নাম', 'Your Name')}
            </label>
            <input
              id="prof-name"
              type="text"
              value={state.profile.displayName}
              onChange={(e) => updateProfile({ displayName: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prof-exam-date" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {tx(lang, 'SSC পরীক্ষার তারিখ', 'Target SSC Exam Date')}
            </label>
            <input
              id="prof-exam-date"
              type="date"
              value={examDateInput}
              onChange={(e) => {
                if (e.target.value) updateProfile({ examDate: `${e.target.value}T10:00:00+06:00` });
              }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label htmlFor="prof-group" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {tx(lang, 'বিভাগ (Group)', 'SSC Group')}
            </label>
            <select
              id="prof-group"
              value={state.profile.group}
              onChange={(e) => switchGroupSubjects(e.target.value as SSCGroup, state.profile.religionSubject)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm"
            >
              <option value="science">{GROUP_LABELS.science[lang]}</option>
              <option value="humanities">{GROUP_LABELS.humanities[lang]}</option>
              <option value="business">{GROUP_LABELS.business[lang]}</option>
            </select>
          </div>
          <div>
            <label htmlFor="prof-religion" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {tx(lang, 'ধর্ম ও নৈতিক শিক্ষা', 'Religion Subject')}
            </label>
            <select
              id="prof-religion"
              value={state.profile.religionSubject}
              onChange={(e) => switchGroupSubjects(state.profile.group, e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm"
            >
              {RELIGION_OPTIONS.map((r) => (
                <option key={r.id} value={r.id}>{lang === 'bn' ? r.nameBn : r.nameEn}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="prof-goal" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {tx(lang, 'দৈনিক পড়ার লক্ষ্য (মিনিট)', 'Daily Study Goal (minutes)')}
            </label>
            <input
              id="prof-goal"
              type="number"
              min={30}
              max={720}
              step={15}
              value={state.profile.dailyGoalMinutes}
              onChange={(e) => updateProfile({ dailyGoalMinutes: Math.max(30, Math.min(720, Number(e.target.value) || 240)) })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label htmlFor="prof-tuition" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {tx(lang, 'দৈনিক প্রাইভেট / কোচিং (ঘণ্টা)', 'Daily Tuition / Coaching (hrs)')}
            </label>
            <input
              id="prof-tuition"
              type="number"
              min={0}
              max={8}
              step={0.5}
              value={state.profile.tuitionHoursPerDay}
              onChange={(e) => updateProfile({ tuitionHoursPerDay: Math.max(0, Math.min(8, Number(e.target.value) || 0)) })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label htmlFor="prof-school" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {tx(lang, 'স্কুল শুরুর সময়', 'School Start Time')}
            </label>
            <input
              id="prof-school"
              type="time"
              value={state.profile.schoolStart}
              onChange={(e) => updateProfile({ schoolStart: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label htmlFor="prof-sleep" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {tx(lang, 'ঘুমানোর সময়', 'Sleep Start Time')}
            </label>
            <input
              id="prof-sleep"
              type="time"
              value={state.profile.sleepStart}
              onChange={(e) => updateProfile({ sleepStart: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>
      </section>

      {/* Appearance & Language */}
      <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base font-bold">{tx(lang, 'ভাষা ও থিম', 'Language & Theme')}</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {tx(lang, 'বাংলা বা ইংরেজি এবং লাইট/ডার্ক মোড বেছে নিন।', 'Switch between Bengali/English and Light/Dark themes.')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => updateProfile({ language: 'bn' })}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${lang === 'bn' ? 'bg-white dark:bg-[#131C31] shadow-xs' : 'text-slate-500'}`}
            >
              বাংলা
            </button>
            <button
              type="button"
              onClick={() => updateProfile({ language: 'en' })}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${lang === 'en' ? 'bg-white dark:bg-[#131C31] shadow-xs' : 'text-slate-500'}`}
            >
              English
            </button>
          </div>
          <button
            type="button"
            onClick={() => updateProfile({ theme: theme === 'dark' ? 'light' : 'dark' })}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-600" />}
            {theme === 'dark' ? tx(lang, 'লাইট', 'Light') : tx(lang, 'ডার্ক', 'Dark')}
          </button>
        </div>
      </section>

      {/* Export / Import / Reset */}
      <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-6 space-y-4">
        <h3 className="text-base font-bold">{tx(lang, 'ডেটা ব্যাকআপ, ইম্পোর্ট ও রিসেট', 'Data Export, Import & Reset')}</h3>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 text-xs font-bold cursor-pointer"
          >
            <Download className="h-4 w-4" />
            {tx(lang, 'JSON এক্সপোর্ট করুন', 'Export JSON')}
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            {tx(lang, 'JSON ইম্পোর্ট করুন', 'Import JSON')}
          </button>
          <input ref={fileInputRef} type="file" accept="application/json" onChange={handleImport} className="hidden" />

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-500/40 text-rose-600 dark:text-rose-400 px-4 py-2 text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              {tx(lang, 'সব ডেটা রিসেট', 'Reset Data')}
            </button>
          ) : (
            <div className="ml-auto flex items-center gap-2">
              <span className="text-xs font-semibold text-rose-600">{tx(lang, 'নিশ্চিত?', 'Are you sure?')}</span>
              <button
                type="button"
                onClick={() => {
                  resetAllData();
                  setConfirmReset(false);
                }}
                className="rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
              >
                {tx(lang, 'হ্যাঁ, রিসেট', 'Yes, Reset')}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-1.5 text-xs font-semibold cursor-pointer"
              >
                {tx(lang, 'না', 'Cancel')}
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
