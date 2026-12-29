import {
  BadgeDefinition,
  ChallengeItem,
  Chapter,
  ExamRecord,
  RoutineSlot,
  StudyNote,
  StudyOSState,
  StudySession,
  Subject,
  Task,
  UserProfile,
} from '../types';

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

export function getCountdown(targetIso: string, nowMs: number = Date.now()): CountdownParts {
  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: false };
  }
  const diff = targetMs - nowMs;
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, isPast: false };
}

export function toLocalDateStr(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + delta);
  return toLocalDateStr(dt);
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatMinutesHuman(minutes: number, lang: 'bn' | 'en' = 'bn'): string {
  const safe = Math.max(0, Math.round(minutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (lang === 'bn') {
    if (h === 0) return `${m} মি.`;
    if (m === 0) return `${h} ঘ.`;
    return `${h} ঘ. ${m} মি.`;
  }
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function getRemainingSeconds(endTimestampMs: number, nowMs: number = Date.now()): number {
  return Math.max(0, Math.ceil((endTimestampMs - nowMs) / 1000));
}

export function getElapsedSeconds(startTimestampMs: number, accumulatedSeconds: number, nowMs: number = Date.now()): number {
  return Math.max(0, Math.floor(accumulatedSeconds + (nowMs - startTimestampMs) / 1000));
}

export interface LevelInfo {
  level: number;
  currentXp: number;
  xpForCurrentLevel: number;
  xpForNextLevel: number;
  progressPercent: number;
  titleBn: string;
  titleEn: string;
}

const LEVEL_TITLES: Array<{ bn: string; en: string }> = [
  { bn: 'নতুন শিক্ষার্থী', en: 'Fresh Learner' },
  { bn: 'নিয়মিত পাঠক', en: 'Consistent Reader' },
  { bn: 'মনোযোগী যোদ্ধা', en: 'Focused Scholar' },
  { bn: 'রুটিন মাস্টার', en: 'Routine Master' },
  { bn: 'SSC চ্যালেঞ্জার', en: 'SSC Challenger' },
  { bn: 'A+ অভিযাত্রী', en: 'A+ Contender' },
  { bn: 'বিষয় বিশেষজ্ঞ', en: 'Subject Specialist' },
  { bn: 'শীর্ষ মেধাবী', en: 'Apex Merit' },
];

export function calculateLevel(totalXp: number): LevelInfo {
  const xp = Math.max(0, Math.floor(totalXp));
  // Gentle quadratic curve encouraging consistent daily study
  let level = 1;
  while (xp >= getCumulativeXpForLevel(level + 1) && level < 100) {
    level += 1;
  }
  const base = getCumulativeXpForLevel(level);
  const next = getCumulativeXpForLevel(level + 1);
  const span = Math.max(1, next - base);
  const progressPercent = Math.min(100, Math.round(((xp - base) / span) * 100));
  const titleIdx = Math.min(LEVEL_TITLES.length - 1, Math.floor((level - 1) / 2));
  return {
    level,
    currentXp: xp,
    xpForCurrentLevel: base,
    xpForNextLevel: next,
    progressPercent,
    titleBn: LEVEL_TITLES[titleIdx].bn,
    titleEn: LEVEL_TITLES[titleIdx].en,
  };
}

export function getCumulativeXpForLevel(level: number): number {
  if (level <= 1) return 0;
  // Level 2: 200, Level 3: 500, Level 4: 900...
  return Math.round(100 * (level - 1) * (level + 0.5) - 50 * (level - 1));
}

export function calculateTotalXp(
  sessions: StudySession[],
  tasks: Task[],
  chapters: Chapter[],
  bonusXp: number = 0
): number {
  // Cap per-session XP at 120 minutes to reward healthy focus rather than leaving timers running
  const sessionXp = sessions.reduce((sum, s) => sum + Math.min(120, Math.max(0, Math.round(s.durationMinutes))) * 2, 0);
  const taskXp = tasks.filter((t) => t.completed).length * 25;
  const chapterXp = chapters.reduce((sum, c) => {
    if (c.status === 'mastered') return sum + 80;
    if (c.status === 'needs_revision') return sum + 40;
    if (c.status === 'in_progress') return sum + 15;
    return sum;
  }, 0);
  return Math.max(0, sessionXp + taskXp + chapterXp + Math.max(0, Math.round(bonusXp)));
}

export interface StreakInfo {
  current: number;
  longest: number;
  studiedToday: boolean;
}

export function calculateStreak(sessions: StudySession[], todayStr: string = toLocalDateStr()): StreakInfo {
  const uniqueDates = Array.from(new Set(sessions.filter((s) => s.durationMinutes >= 5).map((s) => s.dateStr))).sort();
  if (uniqueDates.length === 0) {
    return { current: 0, longest: 0, studiedToday: false };
  }

  const dateSet = new Set(uniqueDates);
  const studiedToday = dateSet.has(todayStr);

  // Current streak: count backwards from today (or yesterday if not studied yet today)
  let current = 0;
  let cursor = studiedToday ? todayStr : addDays(todayStr, -1);
  while (dateSet.has(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }

  // Longest streak across all history
  let longest = 1;
  let run = 1;
  for (let i = 1; i < uniqueDates.length; i += 1) {
    if (addDays(uniqueDates[i - 1], 1) === uniqueDates[i]) {
      run += 1;
      if (run > longest) longest = run;
    } else {
      run = 1;
    }
  }

  return { current, longest: Math.max(longest, current), studiedToday };
}

export interface GradeInfo {
  percentage: number;
  gpa: number;
  letter: string;
}

export function calculateSSCGradePoint(obtained: number, total: number): GradeInfo {
  if (total <= 0 || obtained < 0) return { percentage: 0, gpa: 0, letter: 'F' };
  const pct = Math.min(100, (obtained / total) * 100);
  const rounded = Math.round(pct * 10) / 10;
  if (pct >= 80) return { percentage: rounded, gpa: 5.0, letter: 'A+' };
  if (pct >= 70) return { percentage: rounded, gpa: 4.0, letter: 'A' };
  if (pct >= 60) return { percentage: rounded, gpa: 3.5, letter: 'A-' };
  if (pct >= 50) return { percentage: rounded, gpa: 3.0, letter: 'B' };
  if (pct >= 40) return { percentage: rounded, gpa: 2.0, letter: 'C' };
  if (pct >= 33) return { percentage: rounded, gpa: 1.0, letter: 'D' };
  return { percentage: rounded, gpa: 0.0, letter: 'F' };
}

export function calculateOverallGPA(exams: ExamRecord[]): { gpa: number; avgPercent: number; completedCount: number } {
  const graded = exams.filter((e) => !e.isUpcoming && typeof e.obtainedMarks === 'number' && e.totalMarks > 0);
  if (graded.length === 0) return { gpa: 0, avgPercent: 0, completedCount: 0 };

  let totalGpa = 0;
  let totalPct = 0;
  for (const e of graded) {
    const info = calculateSSCGradePoint(e.obtainedMarks || 0, e.totalMarks);
    totalGpa += info.gpa;
    totalPct += info.percentage;
  }
  return {
    gpa: Math.round((totalGpa / graded.length) * 100) / 100,
    avgPercent: Math.round((totalPct / graded.length) * 10) / 10,
    completedCount: graded.length,
  };
}

export function calculateChapterCompletion(chapter: Chapter): number {
  if (chapter.topics && chapter.topics.length > 0) {
    const done = chapter.topics.filter((t) => t.done).length;
    return Math.round((done / chapter.topics.length) * 100);
  }
  switch (chapter.status) {
    case 'mastered':
      return 100;
    case 'needs_revision':
      return 75;
    case 'in_progress':
      return 40;
    default:
      return 0;
  }
}

export function calculateSubjectCompletion(chapters: Chapter[], subjectId: string): number {
  const list = chapters.filter((c) => c.subjectId === subjectId);
  if (list.length === 0) return 0;
  const total = list.reduce((sum, c) => sum + calculateChapterCompletion(c), 0);
  return Math.round(total / list.length);
}

export function getWeeklyMinutes(sessions: StudySession[], todayStr: string = toLocalDateStr()): number {
  const start = addDays(todayStr, -6);
  return sessions
    .filter((s) => s.dateStr >= start && s.dateStr <= todayStr)
    .reduce((sum, s) => sum + s.durationMinutes, 0);
}

export function getDailyMinutes(sessions: StudySession[], dateStr: string = toLocalDateStr()): number {
  return sessions
    .filter((s) => s.dateStr === dateStr)
    .reduce((sum, s) => sum + s.durationMinutes, 0);
}

export function getWeeklyChartData(
  sessions: StudySession[],
  lang: 'bn' | 'en',
  todayStr: string = toLocalDateStr()
): Array<{ dateStr: string; label: string; minutes: number; hours: number }> {
  const dayNamesBn = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];
  const dayNamesEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const result: Array<{ dateStr: string; label: string; minutes: number; hours: number }> = [];

  for (let offset = -6; offset <= 0; offset += 1) {
    const dStr = addDays(todayStr, offset);
    const [y, m, d] = dStr.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    const dayIdx = dt.getDay();
    const minutes = getDailyMinutes(sessions, dStr);
    result.push({
      dateStr: dStr,
      label: lang === 'bn' ? dayNamesBn[dayIdx] : dayNamesEn[dayIdx],
      minutes,
      hours: Math.round((minutes / 60) * 10) / 10,
    });
  }
  return result;
}

export function generateSmartRoutine(
  subjects: Subject[],
  weakSubjectIds: string[],
  prefs: Pick<UserProfile, 'schoolStart' | 'schoolEnd' | 'tuitionHoursPerDay' | 'language'>
): RoutineSlot[] {
  const active = subjects.filter((s) => s.isActive);
  if (active.length === 0) return [];

  // Prioritize weak subjects by giving them double weight in rotation queue
  const weakSet = new Set(weakSubjectIds);
  const pool: Subject[] = [];
  for (const subj of active) {
    pool.push(subj);
    if (weakSet.has(subj.id) || subj.isWeak) {
      pool.push(subj);
    }
  }

  const slots: RoutineSlot[] = [];
  let ptr = 0;

  // Bangladesh academic week: 0 = Saturday ... 6 = Friday (Friday is weekend!)
  for (let day = 0; day <= 6; day += 1) {
    const isWeekend = day === 6; // Friday

    // Morning focused self-study (hardest/weakest subject while mind is fresh)
    const morningSubj = pool[ptr++ % pool.length];
    slots.push({
      id: `auto-${day}-m1`,
      dayIndex: day,
      startTime: '06:00',
      durationMinutes: 60,
      title: prefs.language === 'bn' ? morningSubj.nameBn : morningSubj.nameEn,
      subjectId: morningSubj.id,
      category: 'study',
    });

    if (!isWeekend) {
      // School block
      slots.push({
        id: `auto-${day}-school`,
        dayIndex: day,
        startTime: prefs.schoolStart || '08:30',
        durationMinutes: 270,
        title: prefs.language === 'bn' ? 'স্কুল ক্লাস' : 'School Classes',
        subjectId: '',
        category: 'school',
      });

      // Tuition / Coaching block if configured
      if (prefs.tuitionHoursPerDay > 0) {
        slots.push({
          id: `auto-${day}-tuition`,
          dayIndex: day,
          startTime: '16:00',
          durationMinutes: Math.min(240, Math.round(prefs.tuitionHoursPerDay * 60)),
          title: prefs.language === 'bn' ? 'প্রাইভেট / কোচিং' : 'Tuition / Coaching',
          subjectId: '',
          category: 'tuition',
        });
      }
    } else {
      // Friday extended revision + mock test slot
      const revSubj = pool[ptr++ % pool.length];
      slots.push({
        id: `auto-${day}-rev1`,
        dayIndex: day,
        startTime: '09:30',
        durationMinutes: 90,
        title: prefs.language === 'bn' ? `${revSubj.nameBn} — মডেল টেস্ট` : `${revSubj.nameEn} — Model Test`,
        subjectId: revSubj.id,
        category: 'revision',
      });
    }

    // Evening focus block 1
    const eveningSubj1 = pool[ptr++ % pool.length];
    slots.push({
      id: `auto-${day}-e1`,
      dayIndex: day,
      startTime: '19:00',
      durationMinutes: 60,
      title: prefs.language === 'bn' ? eveningSubj1.nameBn : eveningSubj1.nameEn,
      subjectId: eveningSubj1.id,
      category: 'study',
    });

    // Healthy short break
    slots.push({
      id: `auto-${day}-brk`,
      dayIndex: day,
      startTime: '20:00',
      durationMinutes: 30,
      title: prefs.language === 'bn' ? 'বিরতি ও রাতের খাবার' : 'Break & Dinner',
      subjectId: '',
      category: 'break',
    });

    // Night revision block
    const eveningSubj2 = pool[ptr++ % pool.length];
    slots.push({
      id: `auto-${day}-e2`,
      dayIndex: day,
      startTime: '20:30',
      durationMinutes: 60,
      title: prefs.language === 'bn' ? eveningSubj2.nameBn : eveningSubj2.nameEn,
      subjectId: eveningSubj2.id,
      category: 'revision',
    });
  }

  return slots;
}

export function evaluateBadges(params: {
  sessions: StudySession[];
  tasks: Task[];
  chapters: Chapter[];
  notes: StudyNote[];
  exams: ExamRecord[];
  streak: StreakInfo;
  level: number;
}): BadgeDefinition[] {
  const totalMinutes = params.sessions.reduce((sum, s) => sum + s.durationMinutes, 0);
  const completedTasks = params.tasks.filter((t) => t.completed).length;
  const masteredChapters = params.chapters.filter((c) => c.status === 'mastered').length;
  const uniqueSubjectsStudied = new Set(params.sessions.filter((s) => s.subjectId).map((s) => s.subjectId)).size;
  const formulaCount = params.notes.filter((n) => n.kind === 'formula').length;
  const gradedExams = params.exams.filter((e) => !e.isUpcoming && typeof e.obtainedMarks === 'number');
  const hasAPlus = gradedExams.some((e) => calculateSSCGradePoint(e.obtainedMarks || 0, e.totalMarks).letter === 'A+');

  const defs: Array<Omit<BadgeDefinition, 'unlocked'>> = [
    {
      id: 'first-step',
      titleBn: 'প্রথম পদক্ষেপ',
      titleEn: 'First Step',
      descBn: 'প্রথম স্টাডি সেশন সম্পন্ন করুন',
      descEn: 'Complete your first study session',
      color: '#0D9488',
      icon: 'compass',
      progress: Math.min(1, params.sessions.length),
      target: 1,
    },
    {
      id: 'streak-3',
      titleBn: '৩ দিনের ধারাবাহিকতা',
      titleEn: '3-Day Streak',
      descBn: 'টানা ৩ দিন পড়াশোনা করুন',
      descEn: 'Study for 3 consecutive days',
      color: '#F59E0B',
      icon: 'flame',
      progress: Math.min(3, params.streak.longest),
      target: 3,
    },
    {
      id: 'streak-7',
      titleBn: 'সাপ্তাহিক চ্যাম্পিয়ন',
      titleEn: 'Weekly Champion',
      descBn: 'টানা ৭ দিনের স্টাডি স্ট্রিক গড়ুন',
      descEn: 'Maintain a 7-day study streak',
      color: '#EA580C',
      icon: 'shield',
      progress: Math.min(7, params.streak.longest),
      target: 7,
    },
    {
      id: 'hours-10',
      titleBn: '১০ ঘণ্টা ফোকাস',
      titleEn: '10 Focus Hours',
      descBn: 'মোট ১০ ঘণ্টা মনোযোগী পড়াশোনা',
      descEn: 'Log 10 total hours of focus study',
      color: '#2563EB',
      icon: 'clock',
      progress: Math.min(600, totalMinutes),
      target: 600,
    },
    {
      id: 'tasks-10',
      titleBn: 'কাজের পাকা',
      titleEn: 'Task Finisher',
      descBn: '১০টি টাস্ক বা হোমওয়ার্ক শেষ করুন',
      descEn: 'Complete 10 tasks or homework items',
      color: '#16A34A',
      icon: 'check',
      progress: Math.min(10, completedTasks),
      target: 10,
    },
    {
      id: 'chapters-5',
      titleBn: 'অধ্যায় বিজয়ী',
      titleEn: 'Chapter Master',
      descBn: '৫টি অধ্যায় আয়ত্ত করুন',
      descEn: 'Master 5 syllabus chapters',
      color: '#7C3AED',
      icon: 'book',
      progress: Math.min(5, masteredChapters),
      target: 5,
    },
    {
      id: 'balanced-5',
      titleBn: 'ভারসাম্যপূর্ণ প্রস্তুতি',
      titleEn: 'Balanced Scholar',
      descBn: '৫টি ভিন্ন বিষয়ে সেশন সম্পন্ন করুন',
      descEn: 'Study across 5 distinct subjects',
      color: '#0891B2',
      icon: 'target',
      progress: Math.min(5, uniqueSubjectsStudied),
      target: 5,
    },
    {
      id: 'formulas-5',
      titleBn: 'সূত্র সংগ্রাহক',
      titleEn: 'Formula Keeper',
      descBn: 'নোটবুকে ৫টি গুরুত্বপূর্ণ সূত্র লিখুন',
      descEn: 'Save 5 formulas in your notebook',
      color: '#4F46E5',
      icon: 'zap',
      progress: Math.min(5, formulaCount),
      target: 5,
    },
    {
      id: 'aplus-club',
      titleBn: 'A+ ক্লাব',
      titleEn: 'A+ Club',
      descBn: 'যেকোনো পরীক্ষায় ৮০%+ নম্বর অর্জন',
      descEn: 'Score 80%+ (A+) on any tracked exam',
      color: '#E11D48',
      icon: 'trophy',
      progress: hasAPlus ? 1 : 0,
      target: 1,
    },
    {
      id: 'level-5',
      titleBn: 'লেভেল ৫ তারকা',
      titleEn: 'Level 5 Rising Star',
      descBn: 'লেভেল ৫-এ পৌঁছান',
      descEn: 'Reach student level 5',
      color: '#CA8A04',
      icon: 'star',
      progress: Math.min(5, params.level),
      target: 5,
    },
    {
      id: 'sessions-20',
      titleBn: 'পোমোডোরো প্রো',
      titleEn: 'Pomodoro Pro',
      descBn: 'মোট ২০টি ফোকাস সেশন সম্পন্ন করুন',
      descEn: 'Finish 20 focus sessions',
      color: '#0D9488',
      icon: 'award',
      progress: Math.min(20, params.sessions.length),
      target: 20,
    },
    {
      id: 'streak-14',
      titleBn: 'অদম্য SSC যোদ্ধা',
      titleEn: 'Unstoppable SSC Warrior',
      descBn: 'টানা ১৪ দিন সুস্থ ধারাবাহিকতা',
      descEn: 'Keep a healthy 14-day study streak',
      color: '#DB2777',
      icon: 'calendar',
      progress: Math.min(14, params.streak.longest),
      target: 14,
    },
  ];

  return defs.map((d) => ({ ...d, unlocked: d.progress >= d.target }));
}

export function evaluateChallenges(
  sessions: StudySession[],
  tasks: Task[],
  dailyGoalMinutes: number,
  todayStr: string = toLocalDateStr()
): ChallengeItem[] {
  const todayMins = getDailyMinutes(sessions, todayStr);
  const todayTasksDone = tasks.filter((t) => t.completed && t.deadline === todayStr).length;
  const weekStart = addDays(todayStr, -6);
  const weekSessions = sessions.filter((s) => s.dateStr >= weekStart && s.dateStr <= todayStr);
  const weekDaysStudied = new Set(weekSessions.filter((s) => s.durationMinutes >= 15).map((s) => s.dateStr)).size;
  const weekSubjects = new Set(weekSessions.filter((s) => s.subjectId).map((s) => s.subjectId)).size;

  const healthyGoal = Math.min(360, Math.max(60, dailyGoalMinutes));

  return [
    {
      id: 'daily-focus',
      period: 'daily',
      titleBn: 'আজকের ফোকাস লক্ষ্য',
      titleEn: 'Daily Focus Goal',
      descBn: `বিরতিসহ ${healthyGoal} মিনিট মনোযোগ দিয়ে পড়ুন`,
      descEn: `Study ${healthyGoal} focused minutes with breaks`,
      xpReward: 60,
      progress: Math.min(healthyGoal, todayMins),
      target: healthyGoal,
      completed: todayMins >= healthyGoal,
    },
    {
      id: 'daily-tasks',
      period: 'daily',
      titleBn: 'আজকের ৩টি কাজ শেষ করুন',
      titleEn: 'Finish 3 Daily Tasks',
      descBn: 'আজকের নির্ধারিত যেকোনো ৩টি টাস্ক সম্পন্ন করুন',
      descEn: 'Complete 3 tasks scheduled for today',
      xpReward: 45,
      progress: Math.min(3, todayTasksDone),
      target: 3,
      completed: todayTasksDone >= 3,
    },
    {
      id: 'weekly-consistency',
      period: 'weekly',
      titleBn: '৫ দিনের সুস্থ রুটিন',
      titleEn: '5-Day Healthy Rhythm',
      descBn: 'গত ৭ দিনে অন্তত ৫ দিন ১৫+ মিনিট পড়ুন',
      descEn: 'Study at least 15m on 5 of the last 7 days',
      xpReward: 150,
      progress: Math.min(5, weekDaysStudied),
      target: 5,
      completed: weekDaysStudied >= 5,
    },
    {
      id: 'weekly-variety',
      period: 'weekly',
      titleBn: '৪টি বিষয়ে ভারসাম্য',
      titleEn: '4-Subject Balance',
      descBn: 'এক সপ্তাহে অন্তত ৪টি ভিন্ন বিষয় রিভিশন করুন',
      descEn: 'Cover at least 4 different subjects this week',
      xpReward: 120,
      progress: Math.min(4, weekSubjects),
      target: 4,
      completed: weekSubjects >= 4,
    },
  ];
}

export function validateImportPayload(raw: unknown): { ok: true; data: Partial<StudyOSState> } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Invalid JSON file format.' };
  }
  const obj = raw as Record<string, unknown>;
  const hasKnownKey = ['profile', 'subjects', 'chapters', 'tasks', 'routine', 'sessions', 'exams', 'notes'].some(
    (k) => k in obj
  );
  if (!hasKnownKey) {
    return { ok: false, error: 'No Sohoz Pora data sections found in file.' };
  }
  const clean: Partial<StudyOSState> = {};
  if (obj.profile && typeof obj.profile === 'object' && !Array.isArray(obj.profile)) {
    clean.profile = obj.profile as UserProfile;
  }
  if (Array.isArray(obj.subjects)) clean.subjects = obj.subjects.slice(0, 50) as Subject[];
  if (Array.isArray(obj.chapters)) clean.chapters = obj.chapters.slice(0, 300) as Chapter[];
  if (Array.isArray(obj.tasks)) clean.tasks = obj.tasks.slice(0, 500) as Task[];
  if (Array.isArray(obj.routine)) clean.routine = obj.routine.slice(0, 150) as RoutineSlot[];
  if (Array.isArray(obj.sessions)) clean.sessions = obj.sessions.slice(0, 2000) as StudySession[];
  if (Array.isArray(obj.exams)) clean.exams = obj.exams.slice(0, 200) as ExamRecord[];
  if (Array.isArray(obj.notes)) clean.notes = obj.notes.slice(0, 500) as StudyNote[];
  return { ok: true, data: clean };
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 100);
  return cleaned.length > 0 ? cleaned : `id-${Date.now()}`;
}

export function createId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return sanitizeId(`${prefix}-${Date.now().toString(36)}-${rand}`);
}

export function isValidTaskInput(title: string, deadline: string): { valid: boolean; reason?: 'empty_title' | 'bad_date' } {
  if (!title.trim()) return { valid: false, reason: 'empty_title' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return { valid: false, reason: 'bad_date' };
  return { valid: true };
}
