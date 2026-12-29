import React from 'react';
import { MotionConfig } from 'framer-motion';
import { AchievementsView } from './components/AchievementsView';
import { AnalyticsView } from './components/AnalyticsView';
import { CalendarExamsView } from './components/CalendarExamsView';
import { ChaptersView } from './components/ChaptersView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LayoutShell } from './components/LayoutShell';
import { NotesView } from './components/NotesView';
import { RoutineView } from './components/RoutineView';
import { SettingsView } from './components/SettingsView';
import { StudyTimerView } from './components/StudyTimerView';
import { SubjectsView } from './components/SubjectsView';
import { TasksView } from './components/TasksView';
import { StudyProvider, useStudy } from './context/StudyContext';

const ActiveScreen: React.FC = () => {
  const { activeSection } = useStudy();
  switch (activeSection) {
    case 'dashboard':
      return <DashboardView />;
    case 'timer':
      return <StudyTimerView />;
    case 'subjects':
      return <SubjectsView />;
    case 'chapters':
      return <ChaptersView />;
    case 'notes':
      return <NotesView />;
    case 'routine':
      return <RoutineView />;
    case 'tasks':
      return <TasksView />;
    case 'calendar':
      return <CalendarExamsView />;
    case 'analytics':
      return <AnalyticsView />;
    case 'achievements':
      return <AchievementsView />;
    case 'settings':
      return <SettingsView />;
    default:
      return <DashboardView />;
  }
};

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <StudyProvider>
          <LayoutShell>
            <ActiveScreen />
          </LayoutShell>
        </StudyProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
