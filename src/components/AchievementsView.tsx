import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  Shield,
  Star,
  Target,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import achievementTrophy from '../assets/images/achievement_trophy_emblem_1798525217593.jpg';
import { useStudy } from '../context/StudyContext';
import { fetchLeaderboard } from '../firebase/sync';
import { GROUP_LABELS, tx } from '../i18n/translations';
import { BadgeDefinition, LeaderboardEntry } from '../types';
import { evaluateBadges, evaluateChallenges, formatMinutesHuman } from '../utils/studyLogic';

const ICON_MAP: Record<BadgeDefinition['icon'], React.ComponentType<{ className?: string }>> = {
  flame: Flame,
  clock: Clock,
  book: BookOpen,
  target: Target,
  trophy: Trophy,
  star: Star,
  zap: Zap,
  shield: Shield,
  award: Award,
  calendar: Calendar,
  check: CheckCircle2,
  compass: Compass,
};

export const AchievementsView: React.FC = () => {
  const {
    state,
    lang,
    user,
    totalXp,
    levelInfo,
    streakInfo,
    updateProfile,
    signInWithGoogle,
    syncNow,
  } = useStudy();

  const [board, setBoard] = useState<LeaderboardEntry[]>([]);
  const [boardLoading, setBoardLoading] = useState(false);

  const badges = useMemo(
    () =>
      evaluateBadges({
        sessions: state.sessions,
        tasks: state.tasks,
        chapters: state.chapters,
        notes: state.notes,
        exams: state.exams,
        streak: streakInfo,
        level: levelInfo.level,
      }),
    [state.sessions, state.tasks, state.chapters, state.notes, state.exams, streakInfo, levelInfo.level]
  );

  const challenges = useMemo(
    () => evaluateChallenges(state.sessions, state.tasks, state.profile.dailyGoalMinutes),
    [state.sessions, state.tasks, state.profile.dailyGoalMinutes]
  );

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  useEffect(() => {
    if (!user) return;
    setBoardLoading(true);
    fetchLeaderboard()
      .then((rows) => setBoard(rows))
      .catch(() => setBoard([]))
      .finally(() => setBoardLoading(false));
  }, [user, state.profile.showOnLeaderboard]);

  const handleToggleOptIn = async () => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    updateProfile({ showOnLeaderboard: !state.profile.showOnLeaderboard });
    window.setTimeout(() => {
      syncNow().catch(() => {});
    }, 300);
  };

  return (
    <div className="space-y-6">
      {/* Level & Trophy Hero */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6 hero-mesh">
        <div className="h-28 w-28 sm:h-32 sm:w-32 rounded-3xl overflow-hidden border border-amber-200/70 dark:border-amber-500/30 bg-white shrink-0 shadow-sm">
          <img
            src={achievementTrophy}
            alt={tx(lang, 'অর্জন ট্রফি ব্যাজ', 'Achievement trophy emblem')}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
        <div className="flex-1 text-center sm:text-left min-w-0 w-full">
          <p className="text-xs font-bold text-amber-600 dark:text-amber-400">
            {tx(lang, `লেভেল ${levelInfo.level} · ${levelInfo.titleBn}`, `Level ${levelInfo.level} · ${levelInfo.titleEn}`)}
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums mt-1">
            {totalXp} XP
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {tx(
              lang,
              `পরবর্তী লেভেলে যেতে আরও ${levelInfo.xpForNextLevel - levelInfo.currentXp} XP · ${unlockedCount}/${badges.length} ব্যাজ অর্জিত`,
              `${levelInfo.xpForNextLevel - levelInfo.currentXp} XP to next level · ${unlockedCount}/${badges.length} badges unlocked`
            )}
          </p>
          <div className="mt-3 h-2.5 w-full max-w-md mx-auto sm:mx-0 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${levelInfo.progressPercent}%` }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="h-full rounded-full bg-gradient-to-r from-amber-500 via-teal-500 to-blue-600"
            />
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            {tx(
              lang,
              'সুস্থ ও নিয়মিত পড়াশোনায় XP দেওয়া হয় (প্রতি সেশনে সর্বোচ্চ ১২০ মিনিট গণনা করা হয়)।',
              'Rewards prioritize healthy consistency (XP caps at 120 minutes per single session).'
            )}
          </p>
        </div>
      </div>

      {/* Daily & Weekly Challenges */}
      <section className="space-y-3">
        <h3 className="text-base font-extrabold">{tx(lang, 'দৈনিক ও সাপ্তাহিক চ্যালেঞ্জ', 'Daily & Weekly Challenges')}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {challenges.map((ch) => {
            const pct = Math.min(100, Math.round((ch.progress / Math.max(1, ch.target)) * 100));
            return (
              <div
                key={ch.id}
                className={`rounded-2xl border p-5 bg-white dark:bg-[#131C31] ${
                  ch.completed ? 'border-emerald-300 dark:border-emerald-500/40' : 'border-slate-200/80 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold text-teal-600 dark:text-teal-400">
                      {ch.period === 'daily' ? tx(lang, 'দৈনিক', 'Daily') : tx(lang, 'সাপ্তাহিক', 'Weekly')}
                    </span>
                    <h4 className="text-sm font-bold mt-0.5">{lang === 'bn' ? ch.titleBn : ch.titleEn}</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {lang === 'bn' ? ch.descBn : ch.descEn}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400 shrink-0">
                    +{ch.xpReward} XP
                  </span>
                </div>
                <div className="mt-3.5">
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 mb-1">
                    <span>{ch.progress}/{ch.target}</span>
                    <span>{ch.completed ? tx(lang, 'সম্পন্ন', 'Completed') : `${pct}%`}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${ch.completed ? 'bg-emerald-500' : 'bg-blue-600'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Achievement Badges */}
      <section className="space-y-3">
        <h3 className="text-base font-extrabold">{tx(lang, 'অর্জন ব্যাজসমূহ', 'Achievement Badges')}</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {badges.map((badge) => {
            const Icon = ICON_MAP[badge.icon];
            const pct = Math.min(100, Math.round((badge.progress / Math.max(1, badge.target)) * 100));
            return (
              <div
                key={badge.id}
                className={`rounded-2xl border p-4 transition-all ${
                  badge.unlocked
                    ? 'bg-white dark:bg-[#131C31] border-slate-200 dark:border-slate-700 shadow-xs'
                    : 'bg-slate-50/70 dark:bg-[#0F172A]/60 border-slate-200/60 dark:border-slate-800/70 opacity-75'
                }`}
              >
                <div
                  className="h-10 w-10 rounded-xl flex items-center justify-center mb-3"
                  style={{
                    backgroundColor: badge.unlocked ? `${badge.color}1E` : 'rgba(148,163,184,0.16)',
                    color: badge.unlocked ? badge.color : '#64748B',
                  }}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h4 className="text-sm font-bold leading-snug">{lang === 'bn' ? badge.titleBn : badge.titleEn}</h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {lang === 'bn' ? badge.descBn : badge.descEn}
                </p>
                <div className="mt-3">
                  <div className="h-1.5 w-full rounded-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: badge.unlocked ? badge.color : '#94A3B8' }}
                    />
                  </div>
                  <p className="mt-1 text-[10px] font-mono tabular-nums text-slate-400">
                    {badge.progress}/{badge.target}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Real Optional Firestore Leaderboard */}
      <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131C31] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-extrabold flex items-center gap-2">
              <Users className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              {tx(lang, 'কমিউনিটি লিডারবোর্ড (ঐচ্ছিক)', 'Community Leaderboard (Optional)')}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {tx(
                lang,
                'শুধুমাত্র আপনার নাম, বিভাগ, লেভেল, XP ও স্ট্রিক দেখানো হবে—কোনো ইমেইল শেয়ার করা হয় না।',
                'Only your display name, group, level, XP, and streak are shared—never your email.'
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleOptIn}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
              state.profile.showOnLeaderboard && user
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white'
            }`}
          >
            {!user
              ? tx(lang, 'অংশ নিতে Google সাইন ইন', 'Sign in to join')
              : state.profile.showOnLeaderboard
              ? tx(lang, 'লিডারবোর্ডে যুক্ত আছেন', 'Joined (Click to hide)')
              : tx(lang, 'লিডারবোর্ডে অংশ নিন', 'Join Leaderboard')}
          </button>
        </div>

        {!user ? (
          <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            {tx(
              lang,
              'প্রকৃত শিক্ষার্থীদের র‍্যাঙ্কিং দেখতে Google অ্যাকাউন্ট দিয়ে সাইন ইন করুন।',
              'Sign in with Google to view live rankings from participating students.'
            )}
          </div>
        ) : boardLoading ? (
          <div className="py-8 text-center text-xs text-slate-400">
            {tx(lang, 'লিডারবোর্ড লোড হচ্ছে...', 'Loading leaderboard...')}
          </div>
        ) : board.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            {tx(
              lang,
              'এখনো কেউ লিডারবোর্ডে যোগ দেয়নি। প্রথম হিসেবে আপনিই যোগ দিন!',
              'No students have opted in yet. Be the first to join!'
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {board.map((entry, idx) => (
              <div
                key={entry.uid}
                className={`py-3 flex items-center justify-between gap-3 ${
                  entry.uid === user.uid ? 'bg-teal-50/60 dark:bg-teal-500/10 -mx-3 px-3 rounded-xl' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-sm font-extrabold tabular-nums w-7 text-center text-slate-500">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">
                      {entry.displayName} {entry.uid === user.uid ? tx(lang, '(আপনি)', '(You)') : ''}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {GROUP_LABELS[entry.group][lang]} · Lv {entry.level} · {entry.streak}d streak
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-sm font-extrabold tabular-nums text-teal-600 dark:text-teal-400">
                    {entry.xp} XP
                  </p>
                  <p className="text-[10px] font-mono text-slate-400">{formatMinutesHuman(entry.weeklyMinutes, lang)}/wk</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
