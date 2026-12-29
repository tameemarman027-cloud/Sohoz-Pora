import { Language, NavSection } from '../types';

export const NAV_LABELS: Record<NavSection, { bn: string; en: string }> = {
  dashboard: { bn: 'ড্যাশবোর্ড', en: 'Dashboard' },
  timer: { bn: 'স্টাডি টাইমার', en: 'Study Timer' },
  subjects: { bn: 'আমার বিষয়', en: 'My Subjects' },
  chapters: { bn: 'অধ্যায় ও টপিক', en: 'Chapters' },
  notes: { bn: 'নোট ও সূত্র', en: 'Notes & Formulas' },
  routine: { bn: 'পড়ার রুটিন', en: 'Study Routine' },
  tasks: { bn: 'টাস্ক ও কাজ', en: 'Tasks' },
  calendar: { bn: 'ক্যালেন্ডার ও পরীক্ষা', en: 'Calendar' },
  analytics: { bn: 'অ্যানালিটিক্স', en: 'Analytics' },
  achievements: { bn: 'অর্জন ও লিডারবোর্ড', en: 'Achievements' },
  settings: { bn: 'সেটিংস', en: 'Settings' },
};

export const DAY_NAMES = {
  bn: ['শনিবার', 'রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার'],
  en: ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
};

export const DAY_SHORT = {
  bn: ['শনি', 'রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র'],
  en: ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
};

export const GROUP_LABELS = {
  science: { bn: 'বিজ্ঞান বিভাগ', en: 'Science' },
  humanities: { bn: 'মানবিক বিভাগ', en: 'Humanities' },
  business: { bn: 'ব্যবসায় শিক্ষা', en: 'Business Studies' },
};

export const STATUS_LABELS = {
  not_started: { bn: 'শুরু হয়নি', en: 'Not Started' },
  in_progress: { bn: 'চলমান', en: 'In Progress' },
  needs_revision: { bn: 'রিভিশন দরকার', en: 'Needs Revision' },
  mastered: { bn: 'আয়ত্ত হয়েছে', en: 'Mastered' },
};

export const DIFFICULTY_LABELS = {
  easy: { bn: 'সহজ', en: 'Easy' },
  medium: { bn: 'মাঝারি', en: 'Medium' },
  hard: { bn: 'কঠিন', en: 'Hard' },
};

export const PRIORITY_LABELS = {
  low: { bn: 'কম', en: 'Low' },
  medium: { bn: 'মাঝারি', en: 'Medium' },
  high: { bn: 'উচ্চ', en: 'High' },
  urgent: { bn: 'জরুরি', en: 'Urgent' },
};

export const ROUTINE_CAT_LABELS = {
  study: { bn: 'সেলফ স্টাডি', en: 'Self Study' },
  school: { bn: 'স্কুল', en: 'School' },
  tuition: { bn: 'প্রাইভেট / কোচিং', en: 'Tuition' },
  revision: { bn: 'রিভিশন', en: 'Revision' },
  break: { bn: 'বিরতি', en: 'Break' },
};

export const EXAM_TYPE_LABELS = {
  model_test: { bn: 'মডেল টেস্ট', en: 'Model Test' },
  pre_test: { bn: 'প্রি-টেস্ট', en: 'Pre-Test' },
  half_yearly: { bn: 'অর্ধ-বার্ষিক', en: 'Half-Yearly' },
  class_test: { bn: 'ক্লাস টেস্ট', en: 'Class Test' },
  board_practice: { bn: 'বোর্ড প্র্যাকটিস', en: 'Board Practice' },
};

export function tx(lang: Language, bn: string, en: string): string {
  return lang === 'bn' ? bn : en;
}
