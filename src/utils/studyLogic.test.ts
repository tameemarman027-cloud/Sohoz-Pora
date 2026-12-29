import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getCountdown,
  formatDuration,
  getRemainingSeconds,
  calculateLevel,
  calculateStreak,
  calculateSSCGradePoint,
  calculateOverallGPA,
  calculateSubjectCompletion,
  generateSmartRoutine,
  validateImportPayload,
  isValidTaskInput,
  addDays,
} from './studyLogic';
import type { Chapter, ExamRecord, StudySession, Subject } from '../types';

test('getCountdown computes days, hours, minutes, seconds accurately', () => {
  const now = new Date('2026-12-29T00:00:00Z').getTime();
  const target = '2027-01-01T02:03:04Z';
  const result = getCountdown(target, now);
  assert.equal(result.isPast, false);
  assert.equal(result.days, 3);
  assert.equal(result.hours, 2);
  assert.equal(result.minutes, 3);
  assert.equal(result.seconds, 4);
});

test('getCountdown handles past dates cleanly', () => {
  const now = new Date('2027-05-01T00:00:00Z').getTime();
  const result = getCountdown('2027-03-01T00:00:00Z', now);
  assert.equal(result.isPast, true);
  assert.equal(result.days, 0);
});

test('getRemainingSeconds stays drift-free when tab is inactive', () => {
  const start = 1_000_000;
  const end = start + 25 * 60 * 1000;
  assert.equal(getRemainingSeconds(end, start + 10 * 60 * 1000), 900);
  assert.equal(getRemainingSeconds(end, start + 30 * 60 * 1000), 0);
});

test('formatDuration outputs MM:SS and HH:MM:SS cleanly', () => {
  assert.equal(formatDuration(1500), '25:00');
  assert.equal(formatDuration(3665), '01:01:05');
  assert.equal(formatDuration(-5), '00:00');
});

test('calculateLevel advances smoothly with XP', () => {
  const lv1 = calculateLevel(0);
  assert.equal(lv1.level, 1);
  assert.equal(lv1.progressPercent, 0);

  const lv2 = calculateLevel(250);
  assert.ok(lv2.level >= 2);
  assert.ok(lv2.progressPercent >= 0 && lv2.progressPercent <= 100);
});

test('calculateStreak tracks current and longest consecutive study days', () => {
  const today = '2026-12-29';
  const sessions: StudySession[] = [
    { id: '1', subjectId: 'math', durationMinutes: 25, mode: 'pomodoro', dateStr: addDays(today, -10), completedAt: '' },
    { id: '2', subjectId: 'math', durationMinutes: 25, mode: 'pomodoro', dateStr: addDays(today, -9), completedAt: '' },
    { id: '3', subjectId: 'math', durationMinutes: 25, mode: 'pomodoro', dateStr: addDays(today, -8), completedAt: '' },
    { id: '4', subjectId: 'math', durationMinutes: 25, mode: 'pomodoro', dateStr: addDays(today, -7), completedAt: '' },
    { id: '5', subjectId: 'phy', durationMinutes: 30, mode: 'pomodoro', dateStr: addDays(today, -1), completedAt: '' },
    { id: '6', subjectId: 'phy', durationMinutes: 45, mode: 'pomodoro', dateStr: today, completedAt: '' },
  ];
  const streak = calculateStreak(sessions, today);
  assert.equal(streak.current, 2);
  assert.equal(streak.longest, 4);
  assert.equal(streak.studiedToday, true);
});

test('calculateSSCGradePoint follows Bangladesh SSC 5.00 scale', () => {
  assert.deepEqual(calculateSSCGradePoint(85, 100), { percentage: 85, gpa: 5.0, letter: 'A+' });
  assert.deepEqual(calculateSSCGradePoint(72, 100), { percentage: 72, gpa: 4.0, letter: 'A' });
  assert.deepEqual(calculateSSCGradePoint(60, 100), { percentage: 60, gpa: 3.5, letter: 'A-' });
  assert.deepEqual(calculateSSCGradePoint(33, 100), { percentage: 33, gpa: 1.0, letter: 'D' });
  assert.deepEqual(calculateSSCGradePoint(28, 100), { percentage: 28, gpa: 0.0, letter: 'F' });
});

test('calculateOverallGPA averages graded exams and ignores upcoming', () => {
  const exams: ExamRecord[] = [
    { id: '1', title: 'T1', subjectId: 'math', dateStr: '2026-12-01', type: 'model_test', obtainedMarks: 80, totalMarks: 100, isUpcoming: false, notes: '' },
    { id: '2', title: 'T2', subjectId: 'phy', dateStr: '2026-12-05', type: 'model_test', obtainedMarks: 70, totalMarks: 100, isUpcoming: false, notes: '' },
    { id: '3', title: 'T3', subjectId: 'chem', dateStr: '2027-01-10', type: 'pre_test', totalMarks: 100, isUpcoming: true, notes: '' },
  ];
  const res = calculateOverallGPA(exams);
  assert.equal(res.completedCount, 2);
  assert.equal(res.gpa, 4.5);
  assert.equal(res.avgPercent, 75);
});

test('calculateSubjectCompletion blends topic completion', () => {
  const chapters: Chapter[] = [
    {
      id: 'c1',
      subjectId: 'math',
      title: 'Algebra',
      difficulty: 'medium',
      status: 'in_progress',
      studyMinutes: 60,
      notes: '',
      topics: [
        { id: 't1', title: 'A', done: true },
        { id: 't2', title: 'B', done: false },
      ],
    },
    {
      id: 'c2',
      subjectId: 'math',
      title: 'Geometry',
      difficulty: 'hard',
      status: 'mastered',
      studyMinutes: 120,
      notes: '',
      topics: [],
    },
  ];
  assert.equal(calculateSubjectCompletion(chapters, 'math'), 75);
});

test('generateSmartRoutine builds balanced 7-day schedule prioritizing weak subjects', () => {
  const subjects: Subject[] = [
    { id: 'math', nameEn: 'Mathematics', nameBn: 'গণিত', code: '109', color: '#2563EB', group: 'compulsory', targetMinutesPerWeek: 300, notes: '', isWeak: true, isActive: true },
    { id: 'phy', nameEn: 'Physics', nameBn: 'পদার্থবিজ্ঞান', code: '136', color: '#4F46E5', group: 'science', targetMinutesPerWeek: 240, notes: '', isWeak: false, isActive: true },
  ];
  const slots = generateSmartRoutine(subjects, ['math'], {
    schoolStart: '08:30',
    schoolEnd: '13:00',
    tuitionHoursPerDay: 2,
    language: 'bn',
  });
  assert.ok(slots.length >= 28);
  const mathSlots = slots.filter((s) => s.subjectId === 'math').length;
  const phySlots = slots.filter((s) => s.subjectId === 'phy').length;
  assert.ok(mathSlots >= phySlots);
});

test('validateImportPayload and isValidTaskInput enforce strict constraints', () => {
  assert.equal(validateImportPayload(null).ok, false);
  assert.equal(validateImportPayload({ random: true }).ok, false);
  assert.equal(validateImportPayload({ tasks: [] }).ok, true);
  assert.equal(isValidTaskInput('', '2026-12-29').valid, false);
  assert.equal(isValidTaskInput('Read Physics', 'invalid').valid, false);
  assert.equal(isValidTaskInput('Read Physics', '2026-12-29').valid, true);
});
