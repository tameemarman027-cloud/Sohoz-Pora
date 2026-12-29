export type Language = 'bn' | 'en';
export type ThemeMode = 'light' | 'dark';
export type SSCGroup = 'science' | 'humanities' | 'business';
export type SubjectCategory = 'compulsory' | 'science' | 'humanities' | 'business' | 'religion' | 'optional';
export type ChapterDifficulty = 'easy' | 'medium' | 'hard';
export type ChapterStatus = 'not_started' | 'in_progress' | 'needs_revision' | 'mastered';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskRecurrence = 'none' | 'daily' | 'weekly';
export type RoutineCategory = 'study' | 'school' | 'tuition' | 'revision' | 'break';
export type TimerMode = 'pomodoro' | 'stopwatch';
export type PomodoroPhase = 'focus' | 'short_break' | 'long_break';
export type ExamType = 'model_test' | 'pre_test' | 'half_yearly' | 'class_test' | 'board_practice';
export type NoteKind = 'note' | 'formula' | 'question';

export type NavSection =
  | 'dashboard'
  | 'timer'
  | 'subjects'
  | 'chapters'
  | 'notes'
  | 'routine'
  | 'tasks'
  | 'calendar'
  | 'analytics'
  | 'achievements'
  | 'settings';

export interface ChapterTopic {
  id: string;
  title: string;
  done: boolean;
}

export interface Subject {
  id: string;
  nameEn: string;
  nameBn: string;
  code: string;
  color: string;
  group: SubjectCategory;
  targetMinutesPerWeek: number;
  notes: string;
  isWeak: boolean;
  isActive: boolean;
}

export interface Chapter {
  id: string;
  subjectId: string;
  title: string;
  difficulty: ChapterDifficulty;
  status: ChapterStatus;
  studyMinutes: number;
  notes: string;
  topics: ChapterTopic[];
  lastReviewed?: string;
}

export interface Task {
  id: string;
  title: string;
  subjectId: string;
  deadline: string; // YYYY-MM-DD
  priority: TaskPriority;
  recurrence: TaskRecurrence;
  completed: boolean;
  completedAt?: string;
  notes: string;
}

export interface RoutineSlot {
  id: string;
  dayIndex: number; // 0 = Saturday ... 6 = Friday (Bangladesh academic week)
  startTime: string; // HH:MM
  durationMinutes: number;
  title: string;
  subjectId: string;
  category: RoutineCategory;
}

export interface StudySession {
  id: string;
  subjectId: string;
  durationMinutes: number;
  mode: TimerMode;
  dateStr: string; // YYYY-MM-DD
  completedAt: string; // ISO
}

export interface ExamRecord {
  id: string;
  title: string;
  subjectId: string;
  dateStr: string; // YYYY-MM-DD
  type: ExamType;
  obtainedMarks?: number;
  totalMarks: number;
  isUpcoming: boolean;
  notes: string;
}

export interface StudyNote {
  id: string;
  kind: NoteKind;
  subjectId: string;
  title: string;
  content: string;
  bookmarked: boolean;
  updatedAt: string;
}

export interface DashboardWidgets {
  countdown: boolean;
  progress: boolean;
  tasks: boolean;
  exams: boolean;
  weeklyChart: boolean;
  quickTimer: boolean;
  motivation: boolean;
}

export interface UserProfile {
  displayName: string;
  group: SSCGroup;
  religionSubject: string;
  examDate: string; // ISO string
  dailyGoalMinutes: number;
  schoolStart: string;
  schoolEnd: string;
  sleepStart: string;
  sleepEnd: string;
  tuitionHoursPerDay: number;
  weakSubjects: string[]; // subject IDs, max 6
  language: Language;
  theme: ThemeMode;
  examPrepMode: boolean;
  showOnLeaderboard: boolean;
  bonusXp: number;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  soundEnabled: boolean;
  notificationsEnabled: boolean;
  widgets: DashboardWidgets;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudyOSState {
  profile: UserProfile;
  subjects: Subject[];
  chapters: Chapter[];
  tasks: Task[];
  routine: RoutineSlot[];
  sessions: StudySession[];
  exams: ExamRecord[];
  notes: StudyNote[];
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  group: SSCGroup;
  xp: number;
  level: number;
  streak: number;
  weeklyMinutes: number;
  isPublic: boolean;
  updatedAt: string;
}

export interface BadgeDefinition {
  id: string;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  color: string;
  icon: 'flame' | 'clock' | 'book' | 'target' | 'trophy' | 'star' | 'zap' | 'shield' | 'award' | 'calendar' | 'check' | 'compass';
  progress: number;
  target: number;
  unlocked: boolean;
}

export interface ChallengeItem {
  id: string;
  period: 'daily' | 'weekly';
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  xpReward: number;
  progress: number;
  target: number;
  completed: boolean;
}
