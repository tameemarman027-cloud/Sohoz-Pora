import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Chapter,
  ExamRecord,
  LeaderboardEntry,
  RoutineSlot,
  StudyNote,
  StudyOSState,
  StudySession,
  Subject,
  Task,
  UserProfile,
} from '../types';
import { sanitizeId } from '../utils/studyLogic';
import { db, handleFirestoreError, OperationType } from './client';

function clampString(val: unknown, maxLen: number): string {
  return String(val ?? '').slice(0, maxLen);
}

export function buildProfilePayload(uid: string, email: string | null, profile: UserProfile) {
  const now = new Date().toISOString();
  return {
    ownerId: uid,
    email: email ? clampString(email, 200) : '',
    displayName: clampString(profile.displayName || 'Student', 80) || 'Student',
    group: profile.group,
    religionSubject: clampString(profile.religionSubject, 80),
    examDate: clampString(profile.examDate, 40),
    dailyGoalMinutes: Math.max(15, Math.min(960, Math.round(profile.dailyGoalMinutes || 240))),
    schoolStart: clampString(profile.schoolStart, 10),
    schoolEnd: clampString(profile.schoolEnd, 10),
    sleepStart: clampString(profile.sleepStart, 10),
    sleepEnd: clampString(profile.sleepEnd, 10),
    tuitionHoursPerDay: Math.max(0, Math.min(12, Number(profile.tuitionHoursPerDay || 0))),
    weakSubjects: (profile.weakSubjects || []).slice(0, 6).map((s) => clampString(s, 80)),
    language: profile.language,
    theme: profile.theme,
    examPrepMode: Boolean(profile.examPrepMode),
    showOnLeaderboard: Boolean(profile.showOnLeaderboard),
    bonusXp: Math.max(0, Math.min(1000000, Math.round(profile.bonusXp || 0))),
    focusMinutes: Math.max(5, Math.min(180, Math.round(profile.focusMinutes || 25))),
    shortBreakMinutes: Math.max(1, Math.min(60, Math.round(profile.shortBreakMinutes || 5))),
    longBreakMinutes: Math.max(5, Math.min(90, Math.round(profile.longBreakMinutes || 15))),
    createdAt: clampString(profile.createdAt || now, 40),
    updatedAt: now,
  };
}

export async function pushAllStateToCloud(
  uid: string,
  email: string | null,
  state: StudyOSState
): Promise<void> {
  const userPath = `users/${uid}`;
  try {
    await setDoc(doc(db, 'users', uid), buildProfilePayload(uid, email, state.profile));
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }

  // Batch subcollections in chunks <= 400 writes (Firestore limit is 500)
  const ops: Array<{ col: string; id: string; data: Record<string, unknown> }> = [];

  for (const s of state.subjects.slice(0, 40)) {
    ops.push({
      col: 'subjects',
      id: sanitizeId(s.id),
      data: {
        ownerId: uid,
        nameEn: clampString(s.nameEn, 100),
        nameBn: clampString(s.nameBn, 100),
        color: clampString(s.color, 30),
        group: s.group,
        code: clampString(s.code, 20),
        targetMinutesPerWeek: Math.max(0, Math.min(6000, Math.round(s.targetMinutesPerWeek || 120))),
        notes: clampString(s.notes, 2000),
        isWeak: Boolean(s.isWeak),
        isActive: Boolean(s.isActive),
      },
    });
  }

  for (const c of state.chapters.slice(0, 120)) {
    ops.push({
      col: 'chapters',
      id: sanitizeId(c.id),
      data: {
        ownerId: uid,
        subjectId: sanitizeId(c.subjectId),
        title: clampString(c.title, 160),
        difficulty: c.difficulty,
        status: c.status,
        studyMinutes: Math.max(0, Math.min(50000, Math.round(c.studyMinutes || 0))),
        notes: clampString(c.notes, 3000),
        topics: (c.topics || []).slice(0, 50).map((t) => ({
          id: sanitizeId(t.id),
          title: clampString(t.title, 140),
          done: Boolean(t.done),
        })),
        lastReviewed: clampString(c.lastReviewed || '', 30),
      },
    });
  }

  for (const t of state.tasks.slice(0, 150)) {
    ops.push({
      col: 'tasks',
      id: sanitizeId(t.id),
      data: {
        ownerId: uid,
        title: clampString(t.title, 200),
        subjectId: clampString(t.subjectId, 128),
        deadline: clampString(t.deadline, 30),
        priority: t.priority,
        recurrence: t.recurrence,
        completed: Boolean(t.completed),
        completedAt: clampString(t.completedAt || '', 40),
        notes: clampString(t.notes, 1000),
      },
    });
  }

  for (const r of state.routine.slice(0, 80)) {
    ops.push({
      col: 'routine',
      id: sanitizeId(r.id),
      data: {
        ownerId: uid,
        dayIndex: Math.max(0, Math.min(6, Math.round(r.dayIndex))),
        startTime: clampString(r.startTime, 10),
        durationMinutes: Math.max(10, Math.min(600, Math.round(r.durationMinutes))),
        title: clampString(r.title, 120),
        subjectId: clampString(r.subjectId, 128),
        category: r.category,
      },
    });
  }

  for (const ss of state.sessions.slice(-150)) {
    ops.push({
      col: 'sessions',
      id: sanitizeId(ss.id),
      data: {
        ownerId: uid,
        subjectId: clampString(ss.subjectId, 128),
        durationMinutes: Math.max(1, Math.min(600, Math.round(ss.durationMinutes))),
        mode: ss.mode,
        dateStr: clampString(ss.dateStr, 20),
        completedAt: clampString(ss.completedAt, 40),
      },
    });
  }

  for (const e of state.exams.slice(0, 100)) {
    const payload: Record<string, unknown> = {
      ownerId: uid,
      title: clampString(e.title, 140),
      subjectId: clampString(e.subjectId, 128),
      dateStr: clampString(e.dateStr, 20),
      type: e.type,
      totalMarks: Math.max(1, Math.min(1000, Math.round(e.totalMarks))),
      isUpcoming: Boolean(e.isUpcoming),
      notes: clampString(e.notes, 1000),
    };
    if (typeof e.obtainedMarks === 'number') {
      payload.obtainedMarks = Math.max(0, Math.min(1000, e.obtainedMarks));
    }
    ops.push({ col: 'exams', id: sanitizeId(e.id), data: payload });
  }

  for (const n of state.notes.slice(0, 120)) {
    ops.push({
      col: 'notes',
      id: sanitizeId(n.id),
      data: {
        ownerId: uid,
        kind: n.kind,
        subjectId: clampString(n.subjectId, 128),
        title: clampString(n.title, 160),
        content: clampString(n.content, 5000),
        bookmarked: Boolean(n.bookmarked),
        updatedAt: clampString(n.updatedAt || new Date().toISOString(), 40),
      },
    });
  }

  try {
    for (let i = 0; i < ops.length; i += 350) {
      const batch = writeBatch(db);
      for (const item of ops.slice(i, i + 350)) {
        batch.set(doc(db, 'users', uid, item.col, item.id), item.data);
      }
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${userPath}/subcollections`);
  }
}

export async function pullStateFromCloud(
  uid: string,
  fallbackProfile: UserProfile
): Promise<Partial<StudyOSState> | null> {
  const userPath = `users/${uid}`;
  try {
    const profileSnap = await getDoc(doc(db, 'users', uid));
    if (!profileSnap.exists()) return null;

    const pData = profileSnap.data() as Record<string, unknown>;
    const mergedProfile: UserProfile = {
      ...fallbackProfile,
      displayName: String(pData.displayName || fallbackProfile.displayName),
      group: (pData.group as UserProfile['group']) || fallbackProfile.group,
      religionSubject: String(pData.religionSubject || fallbackProfile.religionSubject),
      examDate: String(pData.examDate || fallbackProfile.examDate),
      dailyGoalMinutes: Number(pData.dailyGoalMinutes || fallbackProfile.dailyGoalMinutes),
      schoolStart: String(pData.schoolStart || fallbackProfile.schoolStart),
      schoolEnd: String(pData.schoolEnd || fallbackProfile.schoolEnd),
      sleepStart: String(pData.sleepStart || fallbackProfile.sleepStart),
      sleepEnd: String(pData.sleepEnd || fallbackProfile.sleepEnd),
      tuitionHoursPerDay: Number(pData.tuitionHoursPerDay ?? fallbackProfile.tuitionHoursPerDay),
      weakSubjects: Array.isArray(pData.weakSubjects) ? (pData.weakSubjects as string[]) : fallbackProfile.weakSubjects,
      language: (pData.language as UserProfile['language']) || fallbackProfile.language,
      theme: (pData.theme as UserProfile['theme']) || fallbackProfile.theme,
      examPrepMode: Boolean(pData.examPrepMode),
      showOnLeaderboard: Boolean(pData.showOnLeaderboard),
      bonusXp: Number(pData.bonusXp ?? 0),
      focusMinutes: Number(pData.focusMinutes ?? fallbackProfile.focusMinutes),
      shortBreakMinutes: Number(pData.shortBreakMinutes ?? fallbackProfile.shortBreakMinutes),
      longBreakMinutes: Number(pData.longBreakMinutes ?? fallbackProfile.longBreakMinutes),
      updatedAt: String(pData.updatedAt || new Date().toISOString()),
    };

    const loadCol = async <T>(name: string, maxDocs: number): Promise<T[]> => {
      const q = query(
        collection(db, 'users', uid, name),
        where('ownerId', '==', uid),
        limit(maxDocs)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as T);
    };

    const [subjects, chapters, tasks, routine, sessions, exams, notes] = await Promise.all([
      loadCol<Subject>('subjects', 40),
      loadCol<Chapter>('chapters', 150),
      loadCol<Task>('tasks', 200),
      loadCol<RoutineSlot>('routine', 100),
      loadCol<StudySession>('sessions', 200),
      loadCol<ExamRecord>('exams', 100),
      loadCol<StudyNote>('notes', 150),
    ]);

    return {
      profile: mergedProfile,
      subjects: subjects.length > 0 ? subjects : undefined,
      chapters: chapters.length > 0 ? chapters : undefined,
      tasks: tasks.length > 0 ? tasks : undefined,
      routine: routine.length > 0 ? routine : undefined,
      sessions: sessions.length > 0 ? sessions : undefined,
      exams: exams.length > 0 ? exams : undefined,
      notes: notes.length > 0 ? notes : undefined,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }
}

export async function syncLeaderboardEntry(
  uid: string,
  entry: Omit<LeaderboardEntry, 'uid' | 'updatedAt'>
): Promise<void> {
  const path = `leaderboard/${uid}`;
  try {
    if (!entry.isPublic) {
      await deleteDoc(doc(db, 'leaderboard', uid));
      return;
    }
    await setDoc(doc(db, 'leaderboard', uid), {
      ownerId: uid,
      displayName: clampString(entry.displayName || 'SSC Student', 60),
      group: entry.group,
      xp: Math.max(0, Math.min(5000000, Math.round(entry.xp))),
      level: Math.max(1, Math.min(500, Math.round(entry.level))),
      streak: Math.max(0, Math.min(5000, Math.round(entry.streak))),
      weeklyMinutes: Math.max(0, Math.min(10080, Math.round(entry.weeklyMinutes))),
      isPublic: true,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  const path = 'leaderboard';
  try {
    const q = query(
      collection(db, 'leaderboard'),
      where('isPublic', '==', true),
      orderBy('xp', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        uid: d.id,
        displayName: String(data.displayName || 'Student'),
        group: (data.group as LeaderboardEntry['group']) || 'science',
        xp: Number(data.xp || 0),
        level: Number(data.level || 1),
        streak: Number(data.streak || 0),
        weeklyMinutes: Number(data.weeklyMinutes || 0),
        isPublic: Boolean(data.isPublic),
        updatedAt: String(data.updatedAt || ''),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function deleteCloudSubdoc(uid: string, col: string, docId: string): Promise<void> {
  const path = `users/${uid}/${col}/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, col, sanitizeId(docId)));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
