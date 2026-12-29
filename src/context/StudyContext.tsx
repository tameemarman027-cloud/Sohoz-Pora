import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { createDefaultState, buildSubjectsForGroup } from '../data/sscDefaults';
import { auth, googleProvider, testFirestoreConnection } from '../firebase/client';
import { deleteCloudSubdoc, pullStateFromCloud, pushAllStateToCloud, syncLeaderboardEntry } from '../firebase/sync';
import {
  Chapter,
  DashboardWidgets,
  ExamRecord,
  Language,
  NavSection,
  PomodoroPhase,
  RoutineSlot,
  SSCGroup,
  StudyNote,
  StudyOSState,
  StudySession,
  Subject,
  Task,
  ThemeMode,
  TimerMode,
  UserProfile,
} from '../types';
import { ambientAudio, AmbientTrackId } from '../utils/ambientAudio';
import {
  calculateLevel,
  calculateStreak,
  calculateTotalXp,
  createId,
  getElapsedSeconds,
  getRemainingSeconds,
  getWeeklyMinutes,
  toLocalDateStr,
} from '../utils/studyLogic';

const STORAGE_KEY = 'sohoz-pora-state-v2';

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'error';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'error';
}

export interface TimerState {
  mode: TimerMode;
  phase: PomodoroPhase;
  isRunning: boolean;
  subjectId: string;
  endTimestampMs: number | null; // for Pomodoro countdown
  remainingSeconds: number;
  startTimestampMs: number | null; // for Stopwatch
  accumulatedSeconds: number;
  completedRounds: number;
  fullscreen: boolean;
}

interface StudyContextValue {
  state: StudyOSState;
  lang: Language;
  theme: ThemeMode;
  activeSection: NavSection;
  setActiveSection: (s: NavSection) => void;

  // Derived metrics
  totalXp: number;
  levelInfo: ReturnType<typeof calculateLevel>;
  streakInfo: ReturnType<typeof calculateStreak>;
  weeklyMinutes: number;
  todayMinutes: number;
  todaySessionsCount: number;

  // Auth & Sync
  user: User | null;
  authReady: boolean;
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutAccount: () => Promise<void>;
  syncNow: () => Promise<void>;

  // Profile / Settings
  updateProfile: (patch: Partial<UserProfile>) => void;
  toggleLanguage: () => void;
  toggleTheme: () => void;
  updateWidgets: (patch: Partial<DashboardWidgets>) => void;
  switchGroupSubjects: (group: SSCGroup, religionId: string) => void;
  resetAllData: () => void;
  importFullState: (partial: Partial<StudyOSState>) => void;

  // Subjects
  addSubject: (subj: Omit<Subject, 'id'>) => void;
  updateSubject: (id: string, patch: Partial<Subject>) => void;
  deleteSubject: (id: string) => void;

  // Chapters
  addChapter: (ch: Omit<Chapter, 'id'>) => void;
  updateChapter: (id: string, patch: Partial<Chapter>) => void;
  deleteChapter: (id: string) => void;

  // Tasks
  addTask: (t: Omit<Task, 'id'>) => void;
  updateTask: (id: string, patch: Partial<Task>) => void;
  toggleTaskComplete: (id: string) => void;
  deleteTask: (id: string) => void;

  // Routine
  addRoutineSlot: (slot: Omit<RoutineSlot, 'id'>) => void;
  updateRoutineSlot: (id: string, patch: Partial<RoutineSlot>) => void;
  deleteRoutineSlot: (id: string) => void;
  replaceRoutine: (slots: RoutineSlot[]) => void;

  // Exams
  addExam: (exam: Omit<ExamRecord, 'id'>) => void;
  updateExam: (id: string, patch: Partial<ExamRecord>) => void;
  deleteExam: (id: string) => void;

  // Notes / Formulas / Questions
  addNote: (note: Omit<StudyNote, 'id' | 'updatedAt'>) => void;
  updateNote: (id: string, patch: Partial<StudyNote>) => void;
  deleteNote: (id: string) => void;

  // Sessions
  logSession: (session: Omit<StudySession, 'id'>) => void;

  // Timer
  timer: TimerState;
  setTimerMode: (mode: TimerMode) => void;
  setTimerPhase: (phase: PomodoroPhase) => void;
  setTimerSubject: (subjectId: string) => void;
  startTimer: () => void;
  pauseTimer: () => void;
  resetTimer: () => void;
  skipTimerPhase: () => void;
  saveStopwatchSession: () => void;
  setTimerFullscreen: (open: boolean) => void;

  // Ambient Audio
  ambientVolumes: Record<AmbientTrackId, number>;
  setAmbientVolume: (track: AmbientTrackId, vol: number) => void;
  stopAllAmbient: () => void;

  // UI feedback
  toasts: ToastItem[];
  pushToast: (message: string, tone?: ToastItem['tone']) => void;
  confettiKey: number;
  celebrate: () => void;
}

const StudyContext = createContext<StudyContextValue | null>(null);

function loadInitialState(): StudyOSState {
  const defaults = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<StudyOSState>;
    return {
      profile: {
        ...defaults.profile,
        ...(parsed.profile || {}),
        widgets: { ...defaults.profile.widgets, ...(parsed.profile?.widgets || {}) },
      },
      subjects: Array.isArray(parsed.subjects) ? parsed.subjects : defaults.subjects,
      chapters: Array.isArray(parsed.chapters) ? parsed.chapters : defaults.chapters,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : defaults.tasks,
      routine: Array.isArray(parsed.routine) ? parsed.routine : defaults.routine,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : defaults.sessions,
      exams: Array.isArray(parsed.exams) ? parsed.exams : defaults.exams,
      notes: Array.isArray(parsed.notes) ? parsed.notes : defaults.notes,
    };
  } catch {
    return defaults;
  }
}

export const StudyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<StudyOSState>(() => loadInitialState());
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confettiKey, setConfettiKey] = useState(0);

  const [ambientVolumes, setAmbientVolumes] = useState<Record<AmbientTrackId, number>>({
    rain: 0,
    brown: 0,
    lofi: 0,
    breeze: 0,
    cafe: 0,
  });

  const [timer, setTimer] = useState<TimerState>(() => ({
    mode: 'pomodoro',
    phase: 'focus',
    isRunning: false,
    subjectId: state.subjects[4]?.id || state.subjects[0]?.id || '',
    endTimestampMs: null,
    remainingSeconds: state.profile.focusMinutes * 60,
    startTimestampMs: null,
    accumulatedSeconds: 0,
    completedRounds: 0,
    fullscreen: false,
  }));

  const stateRef = useRef(state);
  stateRef.current = state;
  const userRef = useRef<User | null>(null);
  userRef.current = user;
  const syncTimerRef = useRef<number | null>(null);
  const skipInitialCloudPushRef = useRef(true);

  const lang = state.profile.language;
  const theme = state.profile.theme;

  const pushToast = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = createId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const celebrate = useCallback(() => {
    setConfettiKey((k) => k + 1);
  }, []);

  // Theme class sync on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    root.lang = lang;
  }, [theme, lang]);

  // Local-first persistence
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full or unavailable
    }
  }, [state]);

  // Derived metrics
  const todayStr = toLocalDateStr();
  const totalXp = useMemo(
    () => calculateTotalXp(state.sessions, state.tasks, state.chapters, state.profile.bonusXp),
    [state.sessions, state.tasks, state.chapters, state.profile.bonusXp]
  );
  const levelInfo = useMemo(() => calculateLevel(totalXp), [totalXp]);
  const streakInfo = useMemo(() => calculateStreak(state.sessions, todayStr), [state.sessions, todayStr]);
  const weeklyMinutes = useMemo(() => getWeeklyMinutes(state.sessions, todayStr), [state.sessions, todayStr]);
  const todayMinutes = useMemo(
    () => state.sessions.filter((s) => s.dateStr === todayStr).reduce((sum, s) => sum + s.durationMinutes, 0),
    [state.sessions, todayStr]
  );
  const todaySessionsCount = useMemo(
    () => state.sessions.filter((s) => s.dateStr === todayStr).length,
    [state.sessions, todayStr]
  );

  // Firebase startup connection check + auth listener
  useEffect(() => {
    testFirestoreConnection().catch(() => {});
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setSyncStatus('local');
        return;
      }
      setSyncStatus('syncing');
      try {
        const cloud = await pullStateFromCloud(nextUser.uid, stateRef.current.profile);
        if (cloud) {
          skipInitialCloudPushRef.current = true;
          setState((prev) => ({
            profile: cloud.profile ? { ...prev.profile, ...cloud.profile } : prev.profile,
            subjects: cloud.subjects || prev.subjects,
            chapters: cloud.chapters || prev.chapters,
            tasks: cloud.tasks || prev.tasks,
            routine: cloud.routine || prev.routine,
            sessions: cloud.sessions || prev.sessions,
            exams: cloud.exams || prev.exams,
            notes: cloud.notes || prev.notes,
          }));
          setLastSyncedAt(new Date().toISOString());
          setSyncStatus('synced');
        } else {
          // Brand new cloud user — seed their current local-first workspace
          await pushAllStateToCloud(nextUser.uid, nextUser.email, {
            ...stateRef.current,
            profile: {
              ...stateRef.current.profile,
              displayName:
                stateRef.current.profile.displayName === 'শিক্ষার্থী' && nextUser.displayName
                  ? nextUser.displayName
                  : stateRef.current.profile.displayName,
            },
          });
          setLastSyncedAt(new Date().toISOString());
          setSyncStatus('synced');
        }
      } catch (err) {
        console.error('Initial cloud sync failed:', err);
        setSyncStatus('error');
      }
    });
    return () => unsub();
  }, []);

  // Debounced cloud sync on state changes when signed in
  useEffect(() => {
    if (!authReady || !user) return;
    if (skipInitialCloudPushRef.current) {
      skipInitialCloudPushRef.current = false;
      return;
    }
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    setSyncStatus('syncing');
    syncTimerRef.current = window.setTimeout(async () => {
      try {
        await pushAllStateToCloud(user.uid, user.email, stateRef.current);
        const curXp = calculateTotalXp(
          stateRef.current.sessions,
          stateRef.current.tasks,
          stateRef.current.chapters,
          stateRef.current.profile.bonusXp
        );
        const curLvl = calculateLevel(curXp);
        const curStreak = calculateStreak(stateRef.current.sessions);
        const curWeekly = getWeeklyMinutes(stateRef.current.sessions);
        await syncLeaderboardEntry(user.uid, {
          displayName: stateRef.current.profile.displayName,
          group: stateRef.current.profile.group,
          xp: curXp,
          level: curLvl.level,
          streak: curStreak.current,
          weeklyMinutes: curWeekly,
          isPublic: stateRef.current.profile.showOnLeaderboard,
        });
        setLastSyncedAt(new Date().toISOString());
        setSyncStatus('synced');
      } catch (err) {
        console.error('Cloud sync failed:', err);
        setSyncStatus('error');
      }
    }, 1800);

    return () => {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, [state, user, authReady]);

  const syncNow = useCallback(async () => {
    const activeUser = userRef.current;
    if (!activeUser) {
      pushToast(lang === 'bn' ? 'ক্লাউড সিঙ্ক করতে প্রথমে Google দিয়ে সাইন ইন করুন।' : 'Sign in with Google to sync to the cloud.', 'info');
      return;
    }
    setSyncStatus('syncing');
    try {
      await pushAllStateToCloud(activeUser.uid, activeUser.email, stateRef.current);
      await syncLeaderboardEntry(activeUser.uid, {
        displayName: stateRef.current.profile.displayName,
        group: stateRef.current.profile.group,
        xp: totalXp,
        level: levelInfo.level,
        streak: streakInfo.current,
        weeklyMinutes,
        isPublic: stateRef.current.profile.showOnLeaderboard,
      });
      setLastSyncedAt(new Date().toISOString());
      setSyncStatus('synced');
      pushToast(lang === 'bn' ? 'ক্লাউডে ব্যাকআপ সম্পন্ন হয়েছে!' : 'Cloud backup completed!', 'success');
    } catch {
      setSyncStatus('error');
      pushToast(lang === 'bn' ? 'সিঙ্ক করতে সমস্যা হয়েছে।' : 'Sync failed. Please try again.', 'error');
    }
  }, [lang, pushToast, totalXp, levelInfo.level, streakInfo.current, weeklyMinutes]);

  const signInWithGoogle = useCallback(async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user.displayName && stateRef.current.profile.displayName === 'শিক্ষার্থী') {
        setState((prev) => ({
          ...prev,
          profile: { ...prev.profile, displayName: cred.user.displayName || prev.profile.displayName },
        }));
      }
      pushToast(lang === 'bn' ? 'Google অ্যাকাউন্ট সংযুক্ত হয়েছে!' : 'Signed in with Google!', 'success');
    } catch (err) {
      console.error('Google Sign-In error:', err);
      pushToast(lang === 'bn' ? 'সাইন ইন বাতিল বা ব্যর্থ হয়েছে।' : 'Google Sign-In was cancelled or failed.', 'error');
    }
  }, [lang, pushToast]);

  const signOutAccount = useCallback(async () => {
    try {
      await signOut(auth);
      setSyncStatus('local');
      pushToast(lang === 'bn' ? 'সফলভাবে সাইন আউট হয়েছে। লোকাল ডেটা সংরক্ষিত আছে।' : 'Signed out. Local data remains saved.', 'info');
    } catch {
      pushToast(lang === 'bn' ? 'সাইন আউট করা যায়নি।' : 'Could not sign out.', 'error');
    }
  }, [lang, pushToast]);

  // Ambient Audio Controls
  const setAmbientVolume = useCallback((track: AmbientTrackId, vol: number) => {
    setAmbientVolumes((prev) => ({ ...prev, [track]: vol }));
    ambientAudio.setTrackVolume(track, vol);
  }, []);

  const stopAllAmbient = useCallback(() => {
    ambientAudio.stopAll();
    setAmbientVolumes({ rain: 0, brown: 0, lofi: 0, breeze: 0, cafe: 0 });
  }, []);

  useEffect(() => () => ambientAudio.stopAll(), []);

  // Drift-free timer loop (works reliably even when browser tab is inactive!)
  const logSession = useCallback(
    (session: Omit<StudySession, 'id'>) => {
      const entry: StudySession = { ...session, id: createId('ss') };
      setState((prev) => ({
        ...prev,
        sessions: [...prev.sessions, entry],
      }));
      celebrate();
      pushToast(
        lang === 'bn'
          ? `+${Math.min(120, Math.round(entry.durationMinutes)) * 2} XP অর্জিত! (${entry.durationMinutes} মিনিট)`
          : `+${Math.min(120, Math.round(entry.durationMinutes)) * 2} XP earned! (${entry.durationMinutes}m)`,
        'success'
      );
    },
    [celebrate, lang, pushToast]
  );

  const getPhaseDurationSeconds = useCallback((phase: PomodoroPhase, p: UserProfile) => {
    if (phase === 'focus') return p.focusMinutes * 60;
    if (phase === 'short_break') return p.shortBreakMinutes * 60;
    return p.longBreakMinutes * 60;
  }, []);

  useEffect(() => {
    if (!timer.isRunning) return;

    const tick = () => {
      const now = Date.now();
      setTimer((prev) => {
        if (!prev.isRunning) return prev;
        if (prev.mode === 'pomodoro' && prev.endTimestampMs) {
          const remaining = getRemainingSeconds(prev.endTimestampMs, now);
          if (remaining <= 0) {
            const p = stateRef.current.profile;
            if (p.soundEnabled) ambientAudio.playCompletionChime();
            if (p.notificationsEnabled && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
              try {
                new Notification(prev.phase === 'focus' ? 'Sohoz Pora — Focus Complete!' : 'Break Complete!', {
                  body: prev.phase === 'focus' ? 'Great job! Take a healthy break.' : 'Ready for the next study session?',
                });
              } catch {}
            }

            if (prev.phase === 'focus') {
              const durationMins = Math.max(1, p.focusMinutes);
              // Record completed focus session asynchronously outside setState
              window.setTimeout(() => {
                logSession({
                  subjectId: prev.subjectId,
                  durationMinutes: durationMins,
                  mode: 'pomodoro',
                  dateStr: toLocalDateStr(),
                  completedAt: new Date().toISOString(),
                });
              }, 0);
              const nextRound = prev.completedRounds + 1;
              const nextPhase: PomodoroPhase = nextRound % 4 === 0 ? 'long_break' : 'short_break';
              return {
                ...prev,
                isRunning: false,
                endTimestampMs: null,
                phase: nextPhase,
                completedRounds: nextRound,
                remainingSeconds: getPhaseDurationSeconds(nextPhase, p),
              };
            }
            return {
              ...prev,
              isRunning: false,
              endTimestampMs: null,
              phase: 'focus',
              remainingSeconds: getPhaseDurationSeconds('focus', p),
            };
          }
          if (remaining === prev.remainingSeconds) return prev;
          return { ...prev, remainingSeconds: remaining };
        }

        if (prev.mode === 'stopwatch' && prev.startTimestampMs) {
          const elapsed = getElapsedSeconds(prev.startTimestampMs, prev.accumulatedSeconds, now);
          if (elapsed === prev.remainingSeconds) return prev;
          return { ...prev, remainingSeconds: elapsed };
        }
        return prev;
      });
    };

    tick();
    const id = window.setInterval(tick, 500);
    const onVis = () => {
      if (!document.hidden) tick();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [timer.isRunning, getPhaseDurationSeconds, logSession]);

  // Update browser tab title when timer is actively running
  useEffect(() => {
    if (timer.isRunning) {
      const m = Math.floor(timer.remainingSeconds / 60);
      const s = timer.remainingSeconds % 60;
      document.title = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')} • Sohoz Pora`;
    } else {
      document.title = 'Sohoz Pora — সহজ পড়া';
    }
  }, [timer.isRunning, timer.remainingSeconds]);

  const setTimerMode = useCallback(
    (mode: TimerMode) => {
      setTimer((prev) => ({
        ...prev,
        mode,
        isRunning: false,
        endTimestampMs: null,
        startTimestampMs: null,
        accumulatedSeconds: 0,
        remainingSeconds: mode === 'pomodoro' ? getPhaseDurationSeconds(prev.phase, stateRef.current.profile) : 0,
      }));
    },
    [getPhaseDurationSeconds]
  );

  const setTimerPhase = useCallback(
    (phase: PomodoroPhase) => {
      setTimer((prev) => ({
        ...prev,
        mode: 'pomodoro',
        phase,
        isRunning: false,
        endTimestampMs: null,
        remainingSeconds: getPhaseDurationSeconds(phase, stateRef.current.profile),
      }));
    },
    [getPhaseDurationSeconds]
  );

  const setTimerSubject = useCallback((subjectId: string) => {
    setTimer((prev) => ({ ...prev, subjectId }));
  }, []);

  const startTimer = useCallback(() => {
    setTimer((prev) => {
      if (prev.isRunning) return prev;
      const now = Date.now();
      if (prev.mode === 'pomodoro') {
        const secs = prev.remainingSeconds > 0 ? prev.remainingSeconds : getPhaseDurationSeconds(prev.phase, stateRef.current.profile);
        return { ...prev, isRunning: true, remainingSeconds: secs, endTimestampMs: now + secs * 1000 };
      }
      return { ...prev, isRunning: true, startTimestampMs: now };
    });
  }, [getPhaseDurationSeconds]);

  const pauseTimer = useCallback(() => {
    setTimer((prev) => {
      if (!prev.isRunning) return prev;
      const now = Date.now();
      if (prev.mode === 'pomodoro') {
        const remaining = prev.endTimestampMs ? getRemainingSeconds(prev.endTimestampMs, now) : prev.remainingSeconds;
        return { ...prev, isRunning: false, endTimestampMs: null, remainingSeconds: remaining };
      }
      const elapsed = prev.startTimestampMs ? getElapsedSeconds(prev.startTimestampMs, prev.accumulatedSeconds, now) : prev.accumulatedSeconds;
      return { ...prev, isRunning: false, startTimestampMs: null, accumulatedSeconds: elapsed, remainingSeconds: elapsed };
    });
  }, []);

  const resetTimer = useCallback(() => {
    setTimer((prev) => ({
      ...prev,
      isRunning: false,
      endTimestampMs: null,
      startTimestampMs: null,
      accumulatedSeconds: 0,
      remainingSeconds: prev.mode === 'pomodoro' ? getPhaseDurationSeconds(prev.phase, stateRef.current.profile) : 0,
    }));
  }, [getPhaseDurationSeconds]);

  const skipTimerPhase = useCallback(() => {
    setTimer((prev) => {
      const next: PomodoroPhase = prev.phase === 'focus' ? 'short_break' : 'focus';
      return {
        ...prev,
        isRunning: false,
        endTimestampMs: null,
        phase: next,
        remainingSeconds: getPhaseDurationSeconds(next, stateRef.current.profile),
      };
    });
  }, [getPhaseDurationSeconds]);

  const saveStopwatchSession = useCallback(() => {
    const mins = Math.max(1, Math.round(timer.remainingSeconds / 60));
    if (timer.remainingSeconds < 30) {
      pushToast(lang === 'bn' ? 'কমপক্ষে ১ মিনিট পড়ার পর সেশন সেভ করুন।' : 'Study at least 1 minute before saving.', 'info');
      return;
    }
    logSession({
      subjectId: timer.subjectId,
      durationMinutes: mins,
      mode: 'stopwatch',
      dateStr: toLocalDateStr(),
      completedAt: new Date().toISOString(),
    });
    resetTimer();
  }, [timer.remainingSeconds, timer.subjectId, lang, logSession, pushToast, resetTimer]);

  const setTimerFullscreen = useCallback((open: boolean) => {
    setTimer((prev) => ({ ...prev, fullscreen: open }));
  }, []);

  // CRUD Mutators
  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setState((prev) => {
      const nextProfile = { ...prev.profile, ...patch, updatedAt: new Date().toISOString() };
      return { ...prev, profile: nextProfile };
    });
    if (patch.focusMinutes && !timer.isRunning && timer.mode === 'pomodoro' && timer.phase === 'focus') {
      setTimer((prev) => ({ ...prev, remainingSeconds: patch.focusMinutes! * 60 }));
    }
  }, [timer.isRunning, timer.mode, timer.phase]);

  const toggleLanguage = useCallback(() => {
    updateProfile({ language: lang === 'bn' ? 'en' : 'bn' });
  }, [lang, updateProfile]);

  const toggleTheme = useCallback(() => {
    updateProfile({ theme: theme === 'dark' ? 'light' : 'dark' });
  }, [theme, updateProfile]);

  const updateWidgets = useCallback((patch: Partial<DashboardWidgets>) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        widgets: { ...prev.profile.widgets, ...patch },
        updatedAt: new Date().toISOString(),
      },
    }));
  }, []);

  const switchGroupSubjects = useCallback(
    (group: SSCGroup, religionId: string) => {
      const nextSubjects = buildSubjectsForGroup(group, religionId);
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, group, religionSubject: religionId, updatedAt: new Date().toISOString() },
        subjects: nextSubjects,
      }));
      pushToast(lang === 'bn' ? 'বিভাগ অনুযায়ী বিষয় তালিকা আপডেট হয়েছে।' : 'Subject list updated for your group.', 'success');
    },
    [lang, pushToast]
  );

  const resetAllData = useCallback(() => {
    const fresh = createDefaultState();
    setState(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    pushToast(lang === 'bn' ? 'সব ডেটা রিসেট করা হয়েছে।' : 'All data has been reset.', 'info');
  }, [lang, pushToast]);

  const importFullState = useCallback(
    (partial: Partial<StudyOSState>) => {
      setState((prev) => ({
        profile: partial.profile ? { ...prev.profile, ...partial.profile, updatedAt: new Date().toISOString() } : prev.profile,
        subjects: partial.subjects || prev.subjects,
        chapters: partial.chapters || prev.chapters,
        tasks: partial.tasks || prev.tasks,
        routine: partial.routine || prev.routine,
        sessions: partial.sessions || prev.sessions,
        exams: partial.exams || prev.exams,
        notes: partial.notes || prev.notes,
      }));
      pushToast(lang === 'bn' ? 'ডেটা সফলভাবে ইম্পোর্ট হয়েছে!' : 'Data imported successfully!', 'success');
    },
    [lang, pushToast]
  );

  const removeCloudIfSignedIn = useCallback((col: string, id: string) => {
    const active = userRef.current;
    if (active) deleteCloudSubdoc(active.uid, col, id).catch(() => {});
  }, []);

  const addSubject = useCallback((subj: Omit<Subject, 'id'>) => {
    setState((prev) => ({ ...prev, subjects: [...prev.subjects, { ...subj, id: createId('subj') }] }));
  }, []);
  const updateSubject = useCallback((id: string, patch: Partial<Subject>) => {
    setState((prev) => ({ ...prev, subjects: prev.subjects.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
  }, []);
  const deleteSubject = useCallback((id: string) => {
    setState((prev) => ({ ...prev, subjects: prev.subjects.filter((s) => s.id !== id) }));
    removeCloudIfSignedIn('subjects', id);
  }, [removeCloudIfSignedIn]);

  const addChapter = useCallback((ch: Omit<Chapter, 'id'>) => {
    setState((prev) => ({ ...prev, chapters: [...prev.chapters, { ...ch, id: createId('ch') }] }));
  }, []);
  const updateChapter = useCallback((id: string, patch: Partial<Chapter>) => {
    setState((prev) => ({ ...prev, chapters: prev.chapters.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
  }, []);
  const deleteChapter = useCallback((id: string) => {
    setState((prev) => ({ ...prev, chapters: prev.chapters.filter((c) => c.id !== id) }));
    removeCloudIfSignedIn('chapters', id);
  }, [removeCloudIfSignedIn]);

  const addTask = useCallback((t: Omit<Task, 'id'>) => {
    setState((prev) => ({ ...prev, tasks: [{ ...t, id: createId('task') }, ...prev.tasks] }));
    pushToast(lang === 'bn' ? 'নতুন টাস্ক যোগ হয়েছে।' : 'New task added.', 'success');
  }, [lang, pushToast]);
  const updateTask = useCallback((id: string, patch: Partial<Task>) => {
    setState((prev) => ({ ...prev, tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
  }, []);
  const toggleTaskComplete = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.tasks.find((t) => t.id === id);
      if (!target) return prev;
      const nowDone = !target.completed;
      if (nowDone) {
        window.setTimeout(() => {
          celebrate();
          pushToast(lang === 'bn' ? 'টাস্ক সম্পন্ন! +25 XP' : 'Task complete! +25 XP', 'success');
        }, 0);
      }
      return {
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === id ? { ...t, completed: nowDone, completedAt: nowDone ? new Date().toISOString() : undefined } : t
        ),
      };
    });
  }, [celebrate, lang, pushToast]);
  const deleteTask = useCallback((id: string) => {
    setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
    removeCloudIfSignedIn('tasks', id);
  }, [removeCloudIfSignedIn]);

  const addRoutineSlot = useCallback((slot: Omit<RoutineSlot, 'id'>) => {
    setState((prev) => ({ ...prev, routine: [...prev.routine, { ...slot, id: createId('rt') }] }));
  }, []);
  const updateRoutineSlot = useCallback((id: string, patch: Partial<RoutineSlot>) => {
    setState((prev) => ({ ...prev, routine: prev.routine.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
  }, []);
  const deleteRoutineSlot = useCallback((id: string) => {
    setState((prev) => ({ ...prev, routine: prev.routine.filter((r) => r.id !== id) }));
    removeCloudIfSignedIn('routine', id);
  }, [removeCloudIfSignedIn]);
  const replaceRoutine = useCallback((slots: RoutineSlot[]) => {
    setState((prev) => ({ ...prev, routine: slots }));
    pushToast(lang === 'bn' ? 'স্মার্ট সাপ্তাহিক রুটিন তৈরি হয়েছে!' : 'Smart weekly routine created!', 'success');
  }, [lang, pushToast]);

  const addExam = useCallback((exam: Omit<ExamRecord, 'id'>) => {
    setState((prev) => ({ ...prev, exams: [...prev.exams, { ...exam, id: createId('ex') }] }));
  }, []);
  const updateExam = useCallback((id: string, patch: Partial<ExamRecord>) => {
    setState((prev) => ({ ...prev, exams: prev.exams.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));
  }, []);
  const deleteExam = useCallback((id: string) => {
    setState((prev) => ({ ...prev, exams: prev.exams.filter((e) => e.id !== id) }));
    removeCloudIfSignedIn('exams', id);
  }, [removeCloudIfSignedIn]);

  const addNote = useCallback((note: Omit<StudyNote, 'id' | 'updatedAt'>) => {
    setState((prev) => ({
      ...prev,
      notes: [{ ...note, id: createId('nt'), updatedAt: new Date().toISOString() }, ...prev.notes],
    }));
  }, []);
  const updateNote = useCallback((id: string, patch: Partial<StudyNote>) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n)),
    }));
  }, []);
  const deleteNote = useCallback((id: string) => {
    setState((prev) => ({ ...prev, notes: prev.notes.filter((n) => n.id !== id) }));
    removeCloudIfSignedIn('notes', id);
  }, [removeCloudIfSignedIn]);

  return (
    <StudyContext.Provider
      value={{
        state,
        lang,
        theme,
        activeSection,
        setActiveSection,
        totalXp,
        levelInfo,
        streakInfo,
        weeklyMinutes,
        todayMinutes,
        todaySessionsCount,
        user,
        authReady,
        syncStatus,
        lastSyncedAt,
        signInWithGoogle,
        signOutAccount,
        syncNow,
        updateProfile,
        toggleLanguage,
        toggleTheme,
        updateWidgets,
        switchGroupSubjects,
        resetAllData,
        importFullState,
        addSubject,
        updateSubject,
        deleteSubject,
        addChapter,
        updateChapter,
        deleteChapter,
        addTask,
        updateTask,
        toggleTaskComplete,
        deleteTask,
        addRoutineSlot,
        updateRoutineSlot,
        deleteRoutineSlot,
        replaceRoutine,
        addExam,
        updateExam,
        deleteExam,
        addNote,
        updateNote,
        deleteNote,
        logSession,
        timer,
        setTimerMode,
        setTimerPhase,
        setTimerSubject,
        startTimer,
        pauseTimer,
        resetTimer,
        skipTimerPhase,
        saveStopwatchSession,
        setTimerFullscreen,
        ambientVolumes,
        setAmbientVolume,
        stopAllAmbient,
        toasts,
        pushToast,
        confettiKey,
        celebrate,
      }}
    >
      {children}
    </StudyContext.Provider>
  );
};

export function useStudy(): StudyContextValue {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('useStudy must be used within StudyProvider');
  return ctx;
}
