import React, { useState } from 'react';
import {
  Award,
  Bug,
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  Shield,
  ShieldCheck,
  Sun,
  Terminal,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { BRAND_LOGO_URL } from '../data/curriculum';
import { useApp } from '../context/AppContext';
import { HeaderSearch } from './HeaderSearch';
import type { AppView } from '../types';

const NAV_ITEMS: { view: AppView; label: string }[] = [
  { view: 'academy', label: 'Academy' },
  { view: 'map', label: '30-Day Max' },
  { view: 'projects', label: 'Project Lab' },
  { view: 'resources', label: 'Resources' },
  { view: 'dashboard', label: 'Dashboard' },
];

export const Navbar: React.FC = () => {
  const {
    activeView,
    setActiveView,
    firebaseUser,
    account,
    myLeaderboard,
    isInstructorOrAdmin,
    openAuthModal,
    openBetaFeedback,
    signOut,
    theme,
    toggleTheme,
  } = useApp();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const navigate = (view: AppView) => {
    setActiveView(view);
    setMobileOpen(false);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-[#060E1F]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Official Uploaded Logo & Single-Line Wordmark */}
        <button
          type="button"
          onClick={() => navigate('home')}
          className="flex items-center gap-3 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4A84B] rounded-lg cursor-pointer"
        >
          <img
            src={BRAND_LOGO_URL}
            alt="30 Days of Python Code Quest logo"
            className="w-9 h-9 rounded-full object-cover ring-1 ring-[#D4A84B]/60"
            referrerPolicy="no-referrer"
          />
          <span className="font-display text-lg font-bold tracking-tight text-[#0A1931] dark:text-slate-100 whitespace-nowrap">
            Code Quest
          </span>
        </button>

        {/* Zone 2: 5 Clean Single-Line Nav Links */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeView === item.view ||
              (item.view === 'academy' &&
                (activeView === 'zero' || activeView === 'practice' || activeView === 'mastery')) ||
              (item.view === 'map' && (activeView === 'curriculum' || activeView === 'lesson'));
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => navigate(item.view)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4A84B] cursor-pointer ${
                  isActive
                    ? 'text-[#B48425] dark:text-[#E4BA5E]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#0A1931] dark:hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[21px] h-0.5 bg-[#D4A84B]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Search + Account Menu / Mobile Toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          <HeaderSearch
            onBeforeNavigate={() => {
              setMobileOpen(false);
              setMenuOpen(false);
            }}
          />

          <div className="hidden lg:flex items-center shrink-0 relative">
            {firebaseUser ? (
            <div>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#0D1C38] hover:border-[#D4A84B]/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
              >
                {account?.avatarUrl ? (
                  <img
                    src={account.avatarUrl}
                    alt={account.fullName}
                    className="w-6 h-6 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <User className="w-4 h-4 text-[#B48425] dark:text-[#E4BA5E]" />
                )}
                <span className="text-sm font-medium text-[#0A1931] dark:text-slate-100 max-w-[125px] truncate">
                  {account?.fullName || 'Explorer'}
                </span>
                <span className="text-xs font-mono tabular-nums text-[#059669] dark:text-[#5FFFA8]">
                  {myLeaderboard?.totalXp ?? 0} XP
                </span>
                <ChevronDown className="w-4 h-4 text-slate-400" />
              </button>

              {menuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] shadow-xl py-2 z-50"
                  >
                    <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
                      <p className="text-sm font-semibold text-[#0A1931] dark:text-white truncate">
                        {account?.fullName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {myLeaderboard?.currentLevel || 'Beginner'} · {account?.role || 'student'}
                      </p>
                    </div>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => navigate('dashboard')}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#112447] flex items-center gap-2.5"
                    >
                      <User className="w-4 h-4 text-slate-400" />
                      Student Dashboard
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => navigate('zero')}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#112447] flex items-center gap-2.5"
                    >
                      <Terminal className="w-4 h-4 text-[#059669] dark:text-[#5FFFA8]" />
                      Python From Zero
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => navigate('practice')}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#112447] flex items-center gap-2.5"
                    >
                      <Trophy className="w-4 h-4 text-slate-400" />
                      Practice Arena
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => navigate('mastery')}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#112447] flex items-center gap-2.5"
                    >
                      <Award className="w-4 h-4 text-slate-400" />
                      Python Mastery Library
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => navigate('sandbox')}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#112447] flex items-center gap-2.5"
                    >
                      <Terminal className="w-4 h-4 text-[#5FFFA8]" />
                      Python Sandbox IDE
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => navigate('leaderboard')}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#112447] flex items-center gap-2.5"
                    >
                      <Trophy className="w-4 h-4 text-[#D4A84B]" />
                      Global Leaderboard
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => navigate('capstone')}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#112447] flex items-center gap-2.5"
                    >
                      <Award className="w-4 h-4 text-[#D4A84B]" />
                      Capstone & Certificate
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => navigate('verify')}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#112447] flex items-center gap-2.5"
                    >
                      <ShieldCheck className="w-4 h-4 text-emerald-500" />
                      Verify Certificate
                    </button>

                    {isInstructorOrAdmin && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => navigate('admin')}
                        className="w-full px-4 py-2 text-left text-sm text-[#B48425] dark:text-[#E4BA5E] font-medium hover:bg-slate-50 dark:hover:bg-[#112447] flex items-center gap-2.5"
                      >
                        <Shield className="w-4 h-4" />
                        Admin & Quiz Studio
                      </button>
                    )}

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        openBetaFeedback();
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#112447] flex items-center gap-2.5"
                    >
                      <Bug className="w-4 h-4 text-[#D4A84B]" />
                      Beta Guide &amp; Bug Report
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={toggleTheme}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#112447] flex items-center gap-2.5"
                    >
                      {theme === 'dark' ? (
                        <Sun className="w-4 h-4 text-[#E4BA5E]" />
                      ) : (
                        <Moon className="w-4 h-4 text-slate-500" />
                      )}
                      {theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                    </button>

                    <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        void signOut();
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-rose-600 dark:text-rose-400 hover:bg-slate-50 dark:hover:bg-[#112447] flex items-center gap-2.5"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openBetaFeedback}
                className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-[#D4A84B] transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
                title="Beta Testing Guide & Bug Report"
              >
                <Bug className="w-3.5 h-3.5 text-[#D4A84B]" />
                Beta
              </button>
              <button
                type="button"
                onClick={openAuthModal}
                className="px-4 py-2 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            </div>
          )}
          </div>

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0D1C38]"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#060E1F] px-4 py-4 space-y-1.5">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.view}
              type="button"
              onClick={() => navigate(item.view)}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                activeView === item.view
                  ? 'bg-[#D4A84B]/15 text-[#B48425] dark:text-[#E4BA5E]'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}

          <div className="pt-1 border-t border-slate-100 dark:border-slate-800 space-y-1">
            {(
              [
                { view: 'zero', label: 'Python From Zero (Beginners)' },
                { view: 'practice', label: 'Practice Arena' },
                { view: 'mastery', label: 'Python Mastery Library' },
                { view: 'sandbox', label: 'Python Sandbox IDE' },
                { view: 'leaderboard', label: 'Global Leaderboard' },
                { view: 'capstone', label: 'Capstone & Certificate' },
                { view: 'verify', label: 'Verify Certificate' },
              ] as const
            ).map((extra) => (
              <button
                key={extra.view}
                type="button"
                onClick={() => navigate(extra.view)}
                className="block w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                {extra.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                openBetaFeedback();
              }}
              className="block w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Beta Guide &amp; Bug Report
            </button>

            {isInstructorOrAdmin && (
              <button
                type="button"
                onClick={() => navigate('admin')}
                className="block w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-[#B48425] dark:text-[#E4BA5E]"
              >
                Admin & Quiz Studio
              </button>
            )}
          </div>

          <div className="pt-2 mt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </button>

            {firebaseUser ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  void signOut();
                }}
                className="px-3 py-2 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openAuthModal();
                }}
                className="px-4 py-2 rounded-lg bg-[#D4A84B] text-[#060E1F] font-semibold text-xs"
              >
                Sign In / Register
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
