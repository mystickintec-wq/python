import React, { Suspense, lazy } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ToastContainer } from './components/ToastContainer';
import { LoadingScreen } from './components/LoadingScreen';
import { AuthModal } from './components/AuthModal';
import { BetaFeedbackModal } from './components/BetaFeedbackModal';
import { AiTutorWidget } from './components/AiTutorWidget';
import { HomeView } from './views/HomeView';

const AcademyHubView = lazy(() => import('./views/AcademyHubView').then((m) => ({ default: m.AcademyHubView })));
const PythonFromZeroView = lazy(() =>
  import('./views/PythonFromZeroView').then((m) => ({ default: m.PythonFromZeroView }))
);
const MissionMapView = lazy(() => import('./views/MissionMapView').then((m) => ({ default: m.MissionMapView })));
const LessonWorkspaceView = lazy(() =>
  import('./views/LessonWorkspaceView').then((m) => ({ default: m.LessonWorkspaceView }))
);
const PracticeArenaView = lazy(() =>
  import('./views/PracticeArenaView').then((m) => ({ default: m.PracticeArenaView }))
);
const ProjectLabView = lazy(() => import('./views/ProjectLabView').then((m) => ({ default: m.ProjectLabView })));
const PythonMasteryView = lazy(() =>
  import('./views/PythonMasteryView').then((m) => ({ default: m.PythonMasteryView }))
);
const ResourcesCareersView = lazy(() =>
  import('./views/ResourcesCareersView').then((m) => ({ default: m.ResourcesCareersView }))
);
const SandboxView = lazy(() => import('./views/SandboxView').then((m) => ({ default: m.SandboxView })));
const LeaderboardView = lazy(() =>
  import('./views/LeaderboardView').then((m) => ({ default: m.LeaderboardView }))
);
const DashboardView = lazy(() => import('./views/DashboardView').then((m) => ({ default: m.DashboardView })));
const CapstoneView = lazy(() => import('./views/CapstoneView').then((m) => ({ default: m.CapstoneView })));
const VerifyCertificateView = lazy(() =>
  import('./views/VerifyCertificateView').then((m) => ({ default: m.VerifyCertificateView }))
);
const AdminView = lazy(() => import('./views/AdminView').then((m) => ({ default: m.AdminView })));

const AppShell: React.FC = () => {
  const { activeView, authLoading } = useApp();

  if (authLoading) {
    return <LoadingScreen />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#060E1F] text-[#0A1931] dark:text-slate-100 transition-colors">
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<LoadingScreen />}>
          {activeView === 'home' && <HomeView />}
          {activeView === 'academy' && <AcademyHubView />}
          {activeView === 'zero' && <PythonFromZeroView />}
          {activeView === 'map' && <MissionMapView key="map" defaultMode="map" />}
          {activeView === 'curriculum' && <MissionMapView key="grid" defaultMode="grid" />}
          {activeView === 'lesson' && <LessonWorkspaceView />}
          {activeView === 'practice' && <PracticeArenaView />}
          {activeView === 'projects' && <ProjectLabView />}
          {activeView === 'mastery' && <PythonMasteryView />}
          {activeView === 'resources' && <ResourcesCareersView />}
          {activeView === 'sandbox' && <SandboxView />}
          {activeView === 'leaderboard' && <LeaderboardView />}
          {activeView === 'dashboard' && <DashboardView />}
          {activeView === 'capstone' && <CapstoneView />}
          {activeView === 'verify' && <VerifyCertificateView />}
          {activeView === 'admin' && <AdminView />}
        </Suspense>
      </main>
      <Footer />
      <AiTutorWidget />
      <AuthModal />
      <BetaFeedbackModal />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
