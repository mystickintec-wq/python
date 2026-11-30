import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  Bookmark,
  CheckCircle2,
  Compass,
  Crown,
  Download,
  Flag,
  Flame,
  RefreshCw,
  Settings,
  Sparkles,
  Terminal,
  Trash2,
  Trophy,
} from 'lucide-react';
import { ACHIEVEMENTS_CATALOG, BRAND_LOGO_URL } from '../data/curriculum';
import { ActivityHeatmap } from '../components/ActivityHeatmap';
import { AiLearningCoachCard } from '../components/AiLearningCoachCard';
import { DailyStreakTracker } from '../components/DailyStreakTracker';
import { WeeklyChallengesCard } from '../components/WeeklyChallengesCard';
import { useApp } from '../context/AppContext';
import { useDashboardData } from '../hooks/useDashboardData';

const BADGE_ICONS = {
  flag: Flag,
  terminal: Terminal,
  compass: Compass,
  flame: Flame,
  trophy: Trophy,
  crown: Crown,
  sparkles: Sparkles,
  award: Award,
};

export const DashboardView: React.FC = () => {
  const {
    firebaseUser,
    signIn,
    account,
    myLeaderboard,
    openDay,
    setActiveView,
    achievements,
    quizAttempts,
    codingSubmissions,
    dailyActivities,
    projectProgressMap,
    todayXp,
    announcements,
    updateProfileSettings,
    exportPersonalData,
    deleteStudentAccount,
    studentSyncing,
    isOnline,
  } = useApp();

  const {
    totalXp,
    levelInfo,
    levelProgressPct,
    dailyGoal,
    dailyGoalPct,
    completedDays,
    bookmarkedDays,
    recommendedDay,
    unlockedKeySet,
    recentXpTransactions,
    recentQuizAttempts,
    recentCodingSubmissions,
    isHydratingHistory,
    lastSyncedLabel,
    streakSummary,
    claimStreakBonus,
    refreshDashboard,
  } = useDashboardData();

  const [editingProfile, setEditingProfile] = useState(false);
  const [nameInput, setNameInput] = useState(account?.fullName || '');
  const [goalInput, setGoalInput] = useState(account?.dailyGoalXp || 150);
  const [showDeleteZone, setShowDeleteZone] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteFeedback, setDeleteFeedback] = useState<string | null>(null);

  if (!firebaseUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-10 text-center space-y-5">
          <img
            src={BRAND_LOGO_URL}
            alt="30 Days of Python Code Quest"
            className="w-20 h-20 mx-auto rounded-full object-cover ring-2 ring-[#D4A84B]/50"
            referrerPolicy="no-referrer"
          />
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-[#0A1931] dark:text-white">
              Sign In to Your Student Dashboard
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Track your XP balance, daily coding streak, unlocked achievements, quiz history,
              coding submissions, and course completion certificate.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void signIn()}
            className="w-full py-3 px-6 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] font-semibold text-sm transition-colors cursor-pointer"
          >
            Sign In / Create Free Account
          </button>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfileSettings(nameInput, Number(goalInput));
    setEditingProfile(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Student Profile Header */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <img
              src={BRAND_LOGO_URL}
              alt="Code Quest Emblem"
              className="w-16 h-16 rounded-full object-cover ring-2 ring-[#D4A84B]/60 shrink-0"
              referrerPolicy="no-referrer"
            />
            <div>
              <p className="text-xs font-mono text-[#B48425] dark:text-[#E4BA5E]">
                Rank {levelInfo.rank} · {levelInfo.name} · {account?.role || 'student'}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A1931] dark:text-white">
                {account?.fullName || 'Python Explorer'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {account?.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={studentSyncing || !isOnline}
              onClick={() => void refreshDashboard()}
              title={
                isOnline
                  ? lastSyncedLabel
                    ? `Last synced at ${lastSyncedLabel} · Click for a fresh one-shot fetch`
                    : 'Refresh latest progress and activity from Firestore (one-shot fetch)'
                  : 'Offline — showing saved local progress'
              }
              className="px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#D4A84B] flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${studentSyncing ? 'animate-spin' : ''}`} />
              {studentSyncing ? 'Syncing...' : isOnline ? 'Refresh' : 'Cached Offline'}
            </button>

            <button
              type="button"
              onClick={() => {
                setNameInput(account?.fullName || '');
                setGoalInput(account?.dailyGoalXp || 150);
                setEditingProfile((v) => !v);
              }}
              className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#D4A84B] flex items-center gap-2 cursor-pointer"
            >
              <Settings className="w-4 h-4" />
              Customize Profile
            </button>

            <button
              type="button"
              onClick={() => setActiveView('capstone')}
              className="px-4 py-2.5 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-xs font-semibold flex items-center gap-2 cursor-pointer"
            >
              <Award className="w-4 h-4" />
              Capstone & Certificate
            </button>
          </div>
        </div>

        {/* Inline Profile Customizer */}
        {editingProfile && (
          <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800 space-y-5">
            <form
              onSubmit={(e) => void handleSaveProfile(e)}
              className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
            >
              <div className="space-y-1.5">
                <label htmlFor="profile-name" className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Display Name (shown on Leaderboard & Certificate)
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  maxLength={120}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm text-[#0A1931] dark:text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="daily-goal" className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Daily Learning Goal (XP)
                </label>
                <input
                  id="daily-goal"
                  type="number"
                  min={20}
                  max={2000}
                  step={10}
                  value={goalInput}
                  onChange={(e) => setGoalInput(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm font-mono tabular-nums text-[#0A1931] dark:text-white"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-sm font-semibold cursor-pointer"
                >
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProfile(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>

            {/* Privacy, Data Export & Self-Service Account Deletion */}
            <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-slate-700 dark:text-slate-200">Data Privacy & Retention:</span>{' '}
                Export a copy of your learning archive or permanently remove your profile, leaderboard entry, and sign-in account.
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={exportPersonalData}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:border-[#D4A84B] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export My Data (JSON)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteZone((v) => !v);
                    setDeleteConfirmText('');
                    setDeleteFeedback(null);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-rose-500/40 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Account
                </button>
              </div>
            </div>

            {showDeleteZone && (
              <div className="p-4 rounded-xl border border-rose-500/40 bg-rose-50/70 dark:bg-rose-950/20 space-y-3">
                <p className="text-xs text-rose-800 dark:text-rose-200 leading-relaxed">
                  Type <strong className="font-mono">DELETE</strong> below to permanently delete your profile, public leaderboard name, saved code drafts, and Firebase Authentication login. This action cannot be undone.
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    type="text"
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    placeholder="Type DELETE to confirm"
                    className="px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-[#071022] text-xs font-mono text-[#0A1931] dark:text-white"
                  />
                  <button
                    type="button"
                    disabled={deletingAccount || deleteConfirmText.trim() !== 'DELETE'}
                    onClick={async () => {
                      setDeletingAccount(true);
                      setDeleteFeedback(null);
                      const res = await deleteStudentAccount();
                      if (!res.ok) setDeleteFeedback(res.message);
                      setDeletingAccount(false);
                    }}
                    className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                  >
                    {deletingAccount ? 'Deleting...' : 'Confirm Permanent Deletion'}
                  </button>
                </div>
                {deleteFeedback && (
                  <p className="text-xs text-rose-700 dark:text-rose-300">{deleteFeedback}</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* 4 Core Gamification Metrics */}
        <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#081226] border border-slate-200/80 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">XP Balance</p>
            <p className="font-mono text-2xl font-bold tabular-nums text-[#B48425] dark:text-[#E4BA5E] mt-1">
              {totalXp} XP
            </p>
            <div className="mt-2 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-[#D4A84B]" style={{ width: `${levelProgressPct}%` }} />
            </div>
            <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
              {levelInfo.nextXp ? `${levelInfo.nextXp - totalXp} XP to next rank` : 'Max rank reached'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#081226] border border-slate-200/80 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">Learning Streak</p>
            <p className="font-mono text-2xl font-bold tabular-nums text-[#059669] dark:text-[#5FFFA8] mt-1">
              {streakSummary.currentStreak} {streakSummary.currentStreak === 1 ? 'Day' : 'Days'}
            </p>
            <p className="text-[11px] text-slate-500 mt-2 tabular-nums">
              Longest streak: {streakSummary.longestStreak} days
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#081226] border border-slate-200/80 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">Completed Missions</p>
            <p className="font-mono text-2xl font-bold tabular-nums text-[#0A1931] dark:text-white mt-1">
              {completedDays} / 30
            </p>
            <p className="text-[11px] text-slate-500 mt-2 tabular-nums">
              {Math.round((completedDays / 30) * 100)}% curriculum mastery
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#081226] border border-slate-200/80 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">Daily XP Goal</p>
            <p className="font-mono text-2xl font-bold tabular-nums text-[#0A1931] dark:text-white mt-1">
              {todayXp} / {dailyGoal}
            </p>
            <div className="mt-2 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-[#10B981]" style={{ width: `${dailyGoalPct}%` }} />
            </div>
            <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
              {dailyGoalPct >= 100 ? 'Daily goal achieved!' : `${dailyGoalPct}% of today’s target`}
            </p>
          </div>
        </div>
      </div>

      {/* Recommended Next Mission + Announcements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-[#D4A84B]/50 bg-white dark:bg-[#0B1730] p-6 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <p className="text-xs font-mono text-[#B48425] dark:text-[#E4BA5E]">
              Recommended Next Mission · Day {String(recommendedDay.dayNumber).padStart(2, '0')} · {recommendedDay.xpReward} XP
            </p>
            <h2 className="font-display text-2xl font-bold text-[#0A1931] dark:text-white">
              {recommendedDay.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {recommendedDay.description}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => openDay(recommendedDay.dayNumber)}
              className="px-5 py-2.5 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              Resume Day {recommendedDay.dayNumber}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveView('map')}
              className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:border-[#D4A84B] cursor-pointer"
            >
              Open Mission Map
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
            Platform Announcements
          </h2>
          {announcements.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No active announcements right now. Keep building your Python streak!
            </p>
          ) : (
            <div className="space-y-3">
              {announcements.slice(0, 3).map((ann) => (
                <div
                  key={ann.id}
                  className="pb-3 border-b last:border-b-0 border-slate-100 dark:border-slate-800 space-y-1"
                >
                  <p className="text-xs font-mono text-[#B48425] dark:text-[#E4BA5E] capitalize">
                    {ann.category} · {ann.authorName}
                  </p>
                  <p className="text-sm font-semibold text-[#0A1931] dark:text-white">{ann.title}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{ann.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* AI Personalized Learning Coach & Weekly Performance Analytics */}
      <AiLearningCoachCard />

      {/* Daily & Weekly Coding Challenges */}
      <WeeklyChallengesCard />

      {/* Daily Streak Tracker & Bonus XP Rewards */}
      <DailyStreakTracker
        streak={streakSummary}
        isOnline={isOnline}
        isLoading={isHydratingHistory}
        recommendedDayNumber={recommendedDay.dayNumber}
        onStartLesson={() => openDay(recommendedDay.dayNumber)}
        onClaimBonus={claimStreakBonus}
      />

      {/* GitHub-Style Learning Activity Heatmap + Project Lab Portfolio Summary */}
      <ActivityHeatmap
        dailyActivities={dailyActivities}
        currentStreak={streakSummary.currentStreak}
        longestStreak={streakSummary.longestStreak}
      />

      {/* Quick Launch Strip Across Upgraded Pillars */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setActiveView('practice')}
          className="text-left p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] hover:border-[#D4A84B] transition-colors cursor-pointer"
        >
          <p className="text-xs font-mono text-[#B48425] dark:text-[#E4BA5E]">Practice Arena</p>
          <p className="font-display font-bold text-base text-[#0A1931] dark:text-white mt-1">
            Algorithms, Debugging & Speed Quizzes
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Earn extra XP with unit-tested challenges →
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('projects')}
          className="text-left p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] hover:border-[#D4A84B] transition-colors cursor-pointer"
        >
          <p className="text-xs font-mono text-[#059669] dark:text-[#5FFFA8]">
            Project Lab · {Object.keys(projectProgressMap).length} Active/Submitted
          </p>
          <p className="font-display font-bold text-base text-[#0A1931] dark:text-white mt-1">
            Build Your Python Portfolio
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Web, API, SQLite, Data Science & ML projects →
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('mastery')}
          className="text-left p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] hover:border-[#D4A84B] transition-colors cursor-pointer"
        >
          <p className="text-xs font-mono text-[#B48425] dark:text-[#E4BA5E]">Python Mastery</p>
          <p className="font-display font-bold text-base text-[#0A1931] dark:text-white mt-1">
            Assertion-Driven Deep Dives
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Closures, dunder OOP, bitwise ops, & stdlib →
          </p>
        </button>
      </div>

      {/* Achievements Shelf */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-[#0A1931] dark:text-white">
            Achievements & Badges
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {achievements.length} / {ACHIEVEMENTS_CATALOG.length} Unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ACHIEVEMENTS_CATALOG.map((ach) => {
            const unlocked = unlockedKeySet.has(ach.key);
            const Icon = BADGE_ICONS[ach.iconName];
            return (
              <div
                key={ach.key}
                className={`p-4 rounded-xl border transition-colors ${
                  unlocked
                    ? 'border-[#10B981]/50 bg-emerald-50/40 dark:bg-[#092128]/60'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] opacity-65'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div
                    className={`p-2 rounded-lg ${
                      unlocked
                        ? 'bg-[#10B981]/20 text-[#059669] dark:text-[#5FFFA8]'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="font-mono text-xs tabular-nums text-[#B48425] dark:text-[#E4BA5E]">
                    +{ach.xpReward} XP
                  </span>
                </div>
                <p className="text-sm font-bold text-[#0A1931] dark:text-white">{ach.name}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  {ach.description}
                </p>
                {unlocked && (
                  <p className="text-[11px] font-semibold text-[#059669] dark:text-[#5FFFA8] mt-2 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Unlocked
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Bookmarks + Learning History Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Bookmarked Lessons */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#0A1931] dark:text-white flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-[#D4A84B]" />
            Bookmarked Lessons
          </h3>
          {bookmarkedDays.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Bookmark any lesson from the Map or Workspace to pin it here for quick revision.
            </p>
          ) : (
            <div className="space-y-2.5">
              {bookmarkedDays.map((d) => (
                <button
                  key={d.dayNumber}
                  type="button"
                  onClick={() => openDay(d.dayNumber)}
                  className="w-full text-left p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-[#D4A84B] transition-colors cursor-pointer"
                >
                  <p className="text-xs font-mono text-[#B48425] dark:text-[#E4BA5E]">
                    Day {String(d.dayNumber).padStart(2, '0')} · {d.moduleName}
                  </p>
                  <p className="text-sm font-semibold text-[#0A1931] dark:text-white mt-0.5">
                    {d.title}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Recent XP Ledger, Quiz & Coding Results */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
              Recent XP & Learning History
            </h3>
            {isHydratingHistory ? (
              <div className="space-y-2.5 py-1" aria-busy="true" aria-label="Loading XP history">
                <div className="h-5 rounded bg-slate-100 dark:bg-slate-800/80 animate-pulse" />
                <div className="h-5 rounded bg-slate-100 dark:bg-slate-800/80 animate-pulse w-5/6" />
                <div className="h-5 rounded bg-slate-100 dark:bg-slate-800/80 animate-pulse w-4/6" />
              </div>
            ) : recentXpTransactions.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Complete your first lesson briefing, coding challenge, or quiz to record XP transactions.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                {recentXpTransactions.map((tx) => (
                  <div key={tx.id || tx.sourceKey} className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-slate-700 dark:text-slate-200">{tx.reason}</span>
                    <span className="font-mono text-xs font-bold tabular-nums text-[#059669] dark:text-[#5FFFA8] shrink-0">
                      +{tx.amount} XP
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-3">
              <h3 className="font-display text-base font-bold text-[#0A1931] dark:text-white">
                Quiz Scores ({quizAttempts.length})
              </h3>
              {isHydratingHistory ? (
                <div className="space-y-2 py-1" aria-busy="true" aria-label="Loading quiz scores">
                  <div className="h-4 rounded bg-slate-100 dark:bg-slate-800/80 animate-pulse" />
                  <div className="h-4 rounded bg-slate-100 dark:bg-slate-800/80 animate-pulse w-3/4" />
                </div>
              ) : recentQuizAttempts.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">No quiz attempts yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {recentQuizAttempts.map((q) => (
                    <div key={q.id} className="py-2 flex items-center justify-between">
                      <span className="text-slate-700 dark:text-slate-300">Day {q.dayNumber} Quiz</span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          q.passed ? 'text-[#059669] dark:text-[#5FFFA8]' : 'text-rose-500'
                        }`}
                      >
                        {q.score}% · {q.passed ? 'Passed' : 'Retry'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-3">
              <h3 className="font-display text-base font-bold text-[#0A1931] dark:text-white">
                Coding Submissions ({codingSubmissions.length})
              </h3>
              {isHydratingHistory ? (
                <div className="space-y-2 py-1" aria-busy="true" aria-label="Loading coding submissions">
                  <div className="h-4 rounded bg-slate-100 dark:bg-slate-800/80 animate-pulse" />
                  <div className="h-4 rounded bg-slate-100 dark:bg-slate-800/80 animate-pulse w-3/4" />
                </div>
              ) : recentCodingSubmissions.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">No coding submissions yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {recentCodingSubmissions.map((sub) => (
                    <div key={sub.id} className="py-2 flex items-center justify-between gap-2">
                      <span className="text-slate-700 dark:text-slate-300 truncate">
                        Day {sub.dayNumber}: {sub.exerciseTitle}
                      </span>
                      <span
                        className={`font-mono font-semibold capitalize shrink-0 ${
                          sub.executionStatus === 'passed'
                            ? 'text-[#059669] dark:text-[#5FFFA8]'
                            : 'text-rose-500'
                        }`}
                      >
                        {sub.executionStatus}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
