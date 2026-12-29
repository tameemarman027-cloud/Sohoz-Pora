import { SSCGroup, StudyOSState, Subject, UserProfile } from '../types';

export const RELIGION_OPTIONS = [
  { id: 'islam', nameEn: 'Islam and Moral Education', nameBn: 'ইসলাম ও নৈতিক শিক্ষা', code: '111' },
  { id: 'hindu', nameEn: 'Hindu Religion and Moral Education', nameBn: 'হিন্দুধর্ম ও নৈতিক শিক্ষা', code: '112' },
  { id: 'buddhist', nameEn: 'Buddhist Religion and Moral Education', nameBn: 'বৌদ্ধধর্ম ও নৈতিক শিক্ষা', code: '113' },
  { id: 'christian', nameEn: 'Christian Religion and Moral Education', nameBn: 'খ্রিষ্টধর্ম ও নৈতিক শিক্ষা', code: '114' },
];

export const MOTIVATIONAL_QUOTES: Array<{ bn: string; en: string; authorBn: string; authorEn: string }> = [
  {
    bn: 'প্রতিদিনের ছোট ছোট নিয়মিত প্রচেষ্টাই তোমাকে A+ এর শীর্ষে পৌঁছে দেবে।',
    en: 'Small, steady efforts every day carry you straight to an A+.',
    authorBn: 'আজকের অনুপ্রেরণা',
    authorEn: 'Daily Focus',
  },
  {
    bn: 'রাত জেগে মুখস্থ করার চেয়ে পরিষ্কার মাথায় ৫০ মিনিট মনোযোগ দিয়ে পড়া অনেক কার্যকর।',
    en: 'Fifty focused minutes with a rested mind beat hours of exhausted cramming.',
    authorBn: 'সুস্থ পড়ার কৌশল',
    authorEn: 'Healthy Study Rule',
  },
  {
    bn: 'কঠিন অধ্যায়গুলোই পরীক্ষার আগে সবচেয়ে বেশি নম্বর এনে দেয়—আজই একটি শুরু করো।',
    en: 'The chapters you tackle early become your highest-scoring strengths.',
    authorBn: 'প্রস্তুতির মূলমন্ত্র',
    authorEn: 'Exam Mindset',
  },
  {
    bn: 'নিজের গতকালের চেয়ে আজ এক ধাপ এগিয়ে থাকাই আসল সাফল্য।',
    en: 'Real progress is simply doing one step better than you did yesterday.',
    authorBn: 'ধারাবাহিকতা',
    authorEn: 'Consistency',
  },
  {
    bn: 'ভুল হলে থেমে যেও না—প্রতিটি ভুল অধ্যায় তোমাকে বোর্ড পরীক্ষার জন্য আরও প্রস্তুত করে।',
    en: 'Every mistake caught in practice is a mark saved in the board exam.',
    authorBn: 'মডেল টেস্ট টিপস',
    authorEn: 'Practice Wisdom',
  },
];

export function buildSubjectsForGroup(group: SSCGroup, religionId: string = 'islam'): Subject[] {
  const rel = RELIGION_OPTIONS.find((r) => r.id === religionId) || RELIGION_OPTIONS[0];
  const compulsory: Subject[] = [
    { id: 'bangla-1', nameEn: 'Bangla 1st Paper', nameBn: 'বাংলা ১ম পত্র', code: '101', color: '#7C3AED', group: 'compulsory', targetMinutesPerWeek: 180, notes: '', isWeak: false, isActive: true },
    { id: 'bangla-2', nameEn: 'Bangla 2nd Paper', nameBn: 'বাংলা ২য় পত্র', code: '102', color: '#9333EA', group: 'compulsory', targetMinutesPerWeek: 150, notes: '', isWeak: false, isActive: true },
    { id: 'english-1', nameEn: 'English 1st Paper', nameBn: 'ইংরেজি ১ম পত্র', code: '107', color: '#0891B2', group: 'compulsory', targetMinutesPerWeek: 180, notes: '', isWeak: false, isActive: true },
    { id: 'english-2', nameEn: 'English 2nd Paper', nameBn: 'ইংরেজি ২য় পত্র', code: '108', color: '#0284C7', group: 'compulsory', targetMinutesPerWeek: 180, notes: '', isWeak: false, isActive: true },
    { id: 'math', nameEn: 'Mathematics', nameBn: 'সাধারণ গণিত', code: '109', color: '#2563EB', group: 'compulsory', targetMinutesPerWeek: 300, notes: '', isWeak: true, isActive: true },
    { id: 'ict', nameEn: 'ICT', nameBn: 'তথ্য ও যোগাযোগ প্রযুক্তি', code: '154', color: '#0D9488', group: 'compulsory', targetMinutesPerWeek: 120, notes: '', isWeak: false, isActive: true },
    { id: 'religion', nameEn: rel.nameEn, nameBn: rel.nameBn, code: rel.code, color: '#059669', group: 'religion', targetMinutesPerWeek: 90, notes: '', isWeak: false, isActive: true },
  ];

  if (group === 'science') {
    return [
      ...compulsory,
      { id: 'physics', nameEn: 'Physics', nameBn: 'পদার্থবিজ্ঞান', code: '136', color: '#4F46E5', group: 'science', targetMinutesPerWeek: 240, notes: '', isWeak: true, isActive: true },
      { id: 'chemistry', nameEn: 'Chemistry', nameBn: 'রসায়ন', code: '137', color: '#E11D48', group: 'science', targetMinutesPerWeek: 240, notes: '', isWeak: false, isActive: true },
      { id: 'biology', nameEn: 'Biology', nameBn: 'জীববিজ্ঞান', code: '138', color: '#16A34A', group: 'science', targetMinutesPerWeek: 210, notes: '', isWeak: false, isActive: true },
      { id: 'bgs', nameEn: 'Bangladesh & Global Studies', nameBn: 'বাংলাদেশ ও বিশ্বপরিচয়', code: '150', color: '#D97706', group: 'compulsory', targetMinutesPerWeek: 120, notes: '', isWeak: false, isActive: true },
      { id: 'higher-math', nameEn: 'Higher Mathematics', nameBn: 'উচ্চতর গণিত', code: '126', color: '#EA580C', group: 'optional', targetMinutesPerWeek: 240, notes: '', isWeak: true, isActive: true },
    ];
  }

  if (group === 'business') {
    return [
      ...compulsory,
      { id: 'accounting', nameEn: 'Accounting', nameBn: 'হিসাববিজ্ঞান', code: '146', color: '#4F46E5', group: 'business', targetMinutesPerWeek: 240, notes: '', isWeak: true, isActive: true },
      { id: 'finance', nameEn: 'Finance & Banking', nameBn: 'ফিন্যান্স ও ব্যাংকিং', code: '152', color: '#E11D48', group: 'business', targetMinutesPerWeek: 210, notes: '', isWeak: false, isActive: true },
      { id: 'business-ent', nameEn: 'Business Entrepreneurship', nameBn: 'ব্যবসায় উদ্যোগ', code: '143', color: '#16A34A', group: 'business', targetMinutesPerWeek: 180, notes: '', isWeak: false, isActive: true },
      { id: 'general-science', nameEn: 'Science', nameBn: 'বিজ্ঞান', code: '127', color: '#D97706', group: 'compulsory', targetMinutesPerWeek: 120, notes: '', isWeak: false, isActive: true },
      { id: 'agriculture', nameEn: 'Agriculture Studies', nameBn: 'কৃষিশিক্ষা', code: '134', color: '#059669', group: 'optional', targetMinutesPerWeek: 120, notes: '', isWeak: false, isActive: true },
    ];
  }

  return [
    ...compulsory,
    { id: 'history', nameEn: 'History of Bangladesh', nameBn: 'বাংলাদেশের ইতিহাস ও বিশ্বসভ্যতা', code: '153', color: '#4F46E5', group: 'humanities', targetMinutesPerWeek: 210, notes: '', isWeak: false, isActive: true },
    { id: 'civics', nameEn: 'Civics & Citizenship', nameBn: 'পৌরনীতি ও নাগরিকতা', code: '140', color: '#E11D48', group: 'humanities', targetMinutesPerWeek: 180, notes: '', isWeak: false, isActive: true },
    { id: 'geography', nameEn: 'Geography & Environment', nameBn: 'ভূগোল ও পরিবেশ', code: '110', color: '#16A34A', group: 'humanities', targetMinutesPerWeek: 180, notes: '', isWeak: false, isActive: true },
    { id: 'general-science', nameEn: 'Science', nameBn: 'বিজ্ঞান', code: '127', color: '#D97706', group: 'compulsory', targetMinutesPerWeek: 120, notes: '', isWeak: false, isActive: true },
    { id: 'economics', nameEn: 'Economics', nameBn: 'অর্থনীতি', code: '141', color: '#EA580C', group: 'optional', targetMinutesPerWeek: 180, notes: '', isWeak: false, isActive: true },
  ];
}

export function createDefaultState(): StudyOSState {
  const nowIso = new Date().toISOString();

  const profile: UserProfile = {
    displayName: 'শিক্ষার্থী',
    group: 'science',
    religionSubject: 'islam',
    examDate: '2027-03-14T10:00:00+06:00',
    dailyGoalMinutes: 240,
    schoolStart: '08:30',
    schoolEnd: '13:00',
    sleepStart: '23:00',
    sleepEnd: '05:30',
    tuitionHoursPerDay: 2,
    weakSubjects: [],
    language: 'bn',
    theme: 'light',
    examPrepMode: false,
    showOnLeaderboard: false,
    bonusXp: 0,
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    soundEnabled: true,
    notificationsEnabled: false,
    widgets: {
      countdown: true,
      progress: true,
      tasks: true,
      exams: true,
      weeklyChart: true,
      quickTimer: true,
      motivation: true,
    },
    onboardingCompleted: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  return {
    profile,
    subjects: [],
    chapters: [],
    tasks: [],
    routine: [],
    sessions: [],
    exams: [],
    notes: [],
  };
}
