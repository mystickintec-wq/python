import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ToastContainer } from './components/ToastContainer';
import { LoadingScreen } from './components/LoadingScreen';
import { AuthModal } from './components/AuthModal';
import { HomeView } from './views/HomeView';
import { AcademyHubView } from './views/AcademyHubView';
import { PythonFromZeroView } from './views/PythonFromZeroView';
import { MissionMapView } from './views/MissionMapView';
import { LessonWorkspaceView } from './views/LessonWorkspaceView';
import { PracticeArenaView } from './views/PracticeArenaView';
import { ProjectLabView } from './views/ProjectLabView';
import { PythonMasteryView } from './views/PythonMasteryView';
import { ResourcesCareersView } from './views/ResourcesCareersView';
import { SandboxView } from './views/SandboxView';
import { LeaderboardView } from './views/LeaderboardView';
import { DashboardView } from './views/DashboardView';
import { CapstoneView } from './views/CapstoneView';
import { VerifyCertificateView } from './views/VerifyCertificateView';
import { AdminView } from './views/AdminView';

const AppShell: React.FC = () => {
  const { activeView, authLoading } = useApp();

  if (authLoading) {
    return <LoadingScreen />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#060E1F] text-[#0A1931] dark:text-slate-100 transition-colors">
      <Navbar />
      <main className="flex-1">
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
      </main>
      <Footer />
      <AuthModal />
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
