import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Bug,
  Code2,
  Database,
  FolderGit2,
  HelpCircle,
  Megaphone,
  MessageSquare,
  RotateCcw,
  Save,
  Settings,
  Shield,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { AdminBetaPanel } from '../components/AdminBetaPanel';
import { AdminOperationsPanel } from '../components/AdminOperationsPanel';
import { AdminQuizBuilder } from '../components/AdminQuizBuilder';
import { AdminTelemetryCard } from '../components/AdminTelemetryCard';
import { useApp } from '../context/AppContext';
import { BRAND_LOGO_URL, SOURCE_REPOSITORY_URL } from '../data/curriculum';
import { PROJECT_LAB_SOURCE_URL } from '../data/projectLab';
import { LEARN_PYTHON_SOURCE_URL } from '../data/pythonMastery';
import type {
  Announcement,
  DifficultyLevel,
  ExerciseTierKey,
  ProjectCategory,
  UserRole,
} from '../types';

type AdminTab =
  | 'overview'
  | 'curriculum'
  | 'exercises'
  | 'quizzes'
  | 'projects'
  | 'submissions'
  | 'students'
  | 'community'
  | 'certificates'
  | 'announcements'
  | 'beta'
  | 'operations';

export const AdminView: React.FC = () => {
  const {
    isAdmin,
    isInstructorOrAdmin,
    setActiveView,
    courseConfig,
    updateCourseSettings,
    curriculum,
    lessonOverrides,
    saveLessonOverride,
    resetLessonOverride,
    customExercises,
    saveCustomExercise,
    deleteCustomExercise,
    projectLabItems,
    saveCustomProject,
    deleteCustomProject,
    leaderboard,
    adminUsers,
    updateUserRole,
    adminFinalProjects,
    reviewFinalProject,
    adminProjectProgress,
    reviewLabProject,
    adminPublicCertificates,
    updatePublicCertificateStatus,
    discussions,
    deleteDiscussionPost,
    announcements,
    publishAnnouncement,
    deleteAnnouncement,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [editDayNum, setEditDayNum] = useState(1);

  const selectedLesson = useMemo(
    () => curriculum.find((d) => d.dayNumber === editDayNum) || curriculum[0],
    [curriculum, editDayNum]
  );

  // Lesson editor state
  const [lessonTitle, setLessonTitle] = useState(selectedLesson.title);
  const [lessonModule, setLessonModule] = useState(selectedLesson.moduleName);
  const [lessonDesc, setLessonDesc] = useState(selectedLesson.description);
  const [lessonDiff, setLessonDiff] = useState<DifficultyLevel>(selectedLesson.difficulty);
  const [lessonXp, setLessonXp] = useState(selectedLesson.xpReward);
  const [lessonExpl, setLessonExpl] = useState(selectedLesson.explanation);
  const [lessonStarter, setLessonStarter] = useState(selectedLesson.challenge.starterCode);
  const [lessonExpected, setLessonExpected] = useState(selectedLesson.challenge.expectedOutput);
  const [lessonHint, setLessonHint] = useState(selectedLesson.challenge.hint);

  // Multi-Tier Exercise Editor state
  const [exDay, setExDay] = useState(1);
  const [exTier, setExTier] = useState<ExerciseTierKey>('tier2');
  const [exTitle, setExTitle] = useState('');
  const [exInstructions, setExInstructions] = useState('');
  const [exStarter, setExStarter] = useState('def solve(x):\n    return x\n');
  const [exHint, setExHint] = useState('');
  const [exXp, setExXp] = useState(90);
  const [exVisibleAssert, setExVisibleAssert] = useState('assert solve(5) == 5');
  const [exHiddenAssert, setExHiddenAssert] = useState('assert solve(0) == 0');

  // New Custom Project Lab form state
  const [projTitle, setProjTitle] = useState('');
  const [projSummary, setProjSummary] = useState('');
  const [projCategory, setProjCategory] = useState<ProjectCategory>('web');
  const [projDiff, setProjDiff] = useState<DifficultyLevel>('intermediate');
  const [projXp, setProjXp] = useState(200);
  const [projStarter, setProjStarter] = useState('def build_feature(x):\n    return x\n');
  const [projTestAssert, setProjTestAssert] = useState('assert build_feature("ok") == "ok"');
  const [projRefTitle, setProjRefTitle] = useState('Original Code Quest Project');
  const [projRefUrl, setProjRefUrl] = useState(PROJECT_LAB_SOURCE_URL);

  // Announcement form state
  const [annTitle, setAnnTitle] = useState('');
  const [annMsg, setAnnMsg] = useState('');
  const [annCategory, setAnnCategory] = useState<Announcement['category']>('general');

  // Review drafts
  const [gradeDrafts, setGradeDrafts] = useState<Record<string, { score: number; feedback: string }>>({});

  const loadDayIntoForm = (dayNumber: number) => {
    setEditDayNum(dayNumber);
    const target = curriculum.find((d) => d.dayNumber === dayNumber);
    if (!target) return;
    setLessonTitle(target.title);
    setLessonModule(target.moduleName);
    setLessonDesc(target.description);
    setLessonDiff(target.difficulty);
    setLessonXp(target.xpReward);
    setLessonExpl(target.explanation);
    setLessonStarter(target.challenge.starterCode);
    setLessonExpected(target.challenge.expectedOutput);
    setLessonHint(target.challenge.hint);
  };

  if (!isInstructorOrAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <Shield className="w-12 h-12 text-rose-500 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-[#0A1931] dark:text-white">
          Administrator or Instructor Access Required
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Only verified administrators and instructors can manage curriculum overrides, quizzes, projects, and student reviews.
        </p>
        <button
          type="button"
          onClick={() => setActiveView('dashboard')}
          className="px-5 py-2.5 rounded-lg bg-[#D4A84B] text-[#060E1F] text-sm font-semibold cursor-pointer"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  const totalPlatformXp = leaderboard.reduce((sum, l) => sum + (l.totalXp || 0), 0);
  const avgDaysDone =
    leaderboard.length > 0
      ? (
          leaderboard.reduce((sum, l) => sum + (l.completedDaysCount || 0), 0) /
          leaderboard.length
        ).toFixed(1)
      : '0.0';
  const pendingReviews =
    adminFinalProjects.filter((p) => p.status === 'submitted').length +
    adminProjectProgress.filter((p) => p.status === 'submitted').length;
  const reportedCount = discussions.filter((d) => d.reported).length;

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveLessonOverride({
      dayNumber: editDayNum,
      moduleName: lessonModule.trim(),
      title: lessonTitle.trim(),
      description: lessonDesc.trim(),
      difficulty: lessonDiff,
      xpReward: Number(lessonXp),
      explanation: lessonExpl.trim(),
      starterCode: lessonStarter,
      expectedOutput: lessonExpected,
      solutionHint: lessonHint,
    });
  };

  const handleSaveCustomExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exTitle.trim() || !exInstructions.trim()) return;
    await saveCustomExercise({
      id: `day_${exDay}_${exTier}`,
      dayNumber: exDay,
      tier: exTier,
      title: exTitle.trim(),
      instructions: exInstructions.trim(),
      starterCode: exStarter,
      hint: exHint.trim(),
      xpReward: Math.max(10, Math.min(500, Number(exXp) || 80)),
      testCases: [
        { id: `ce_${exDay}_${exTier}_v`, name: 'Visible Unit Test', testCode: exVisibleAssert },
        { id: `ce_${exDay}_${exTier}_h`, name: 'Hidden Grading Assertion', hidden: true, testCode: exHiddenAssert },
      ],
    });
    setExTitle('');
    setExInstructions('');
  };

  const handlePublishProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projTitle.trim() || !projSummary.trim()) return;
    const slug = projTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    await saveCustomProject({
      id: `custom_proj_${Date.now()}`,
      slug: slug || `project-${Date.now()}`,
      title: projTitle.trim(),
      summary: projSummary.trim(),
      category: projCategory,
      difficulty: projDiff,
      estimatedHours: 3,
      xpReward: Math.max(50, Math.min(500, Number(projXp) || 200)),
      objectives: ['Complete all milestones and pass the automated unit tests'],
      milestones: [
        { id: 'm1', title: 'Core Implementation', description: 'Write clean modular Python code.' },
        { id: 'm2', title: 'Unit Verification', description: 'Pass automated verification tests.' },
      ],
      starterCode: projStarter,
      hint: 'Verify edge cases and return expected Python types.',
      testCases: [{ id: 'pt1', name: 'Primary Project Assertion', testCode: projTestAssert }],
      sourceAttribution: {
        repoName: 'Code Quest Curriculum Team',
        repoUrl: /^https?:\/\//i.test(projRefUrl) ? projRefUrl : PROJECT_LAB_SOURCE_URL,
        license: 'MIT License',
        referenceTitle: projRefTitle.trim() || 'Custom Project Lab',
        contentNote: 'Published via Code Quest Admin Project Manager.',
      },
      isCustom: true,
      published: true,
    });
    setProjTitle('');
    setProjSummary('');
  };

  const handlePublishAnn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annMsg.trim()) return;
    await publishAnnouncement(annTitle, annMsg, annCategory);
    setAnnTitle('');
    setAnnMsg('');
  };

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; adminOnly?: boolean }[] = [
    { id: 'overview', label: 'Overview & Policy', icon: Settings },
    { id: 'curriculum', label: '30-Day Lessons', icon: BookOpen },
    { id: 'exercises', label: `Multi-Tier Tests (${customExercises.length})`, icon: Code2 },
    { id: 'quizzes', label: 'Quiz Builder', icon: HelpCircle },
    { id: 'projects', label: `Project Lab (${projectLabItems.length})`, icon: FolderGit2 },
    { id: 'submissions', label: `Reviews (${pendingReviews})`, icon: Award },
    { id: 'students', label: `Students (${adminUsers.length})`, icon: Users, adminOnly: true },
    { id: 'community', label: `Moderation (${reportedCount})`, icon: MessageSquare },
    { id: 'certificates', label: `Certificates (${adminPublicCertificates.length})`, icon: ShieldCheck, adminOnly: true },
    { id: 'announcements', label: `Announcements (${announcements.length})`, icon: Megaphone },
    { id: 'beta', label: 'Beta & Anti-Cheat', icon: Bug, adminOnly: true },
    { id: 'operations', label: 'Backups, Audit & Launch', icon: Database, adminOnly: true },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Branded Admin Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-4">
          <img
            src={BRAND_LOGO_URL}
            alt="Code Quest Admin Emblem"
            className="w-12 h-12 rounded-full object-cover ring-2 ring-[#D4A84B]/60 shrink-0"
            referrerPolicy="no-referrer"
          />
          <div>
            <p className="text-xs font-mono text-[#B48425] dark:text-[#E4BA5E]">
              Role-Protected Management Console · {isAdmin ? 'Administrator' : 'Instructor'}
            </p>
            <h1 className="font-display text-3xl font-bold text-[#0A1931] dark:text-white">
              Admin & Quiz Studio
            </h1>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200 dark:border-slate-800">
        {navItems
          .filter((item) => !item.adminOnly || isAdmin)
          .map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-2.5 text-xs sm:text-sm font-medium flex items-center gap-2 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === t.id
                    ? 'border-[#D4A84B] text-[#B48425] dark:text-[#E4BA5E]'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-[#0A1931] dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
      </div>

      {/* TAB 1: OVERVIEW & POLICY */}
      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730]">
              <p className="text-xs text-slate-500">Registered Accounts</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-[#0A1931] dark:text-white mt-1">
                {adminUsers.length || leaderboard.length}
              </p>
            </div>
            <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730]">
              <p className="text-xs text-slate-500">Total Platform XP</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-[#059669] dark:text-[#5FFFA8] mt-1">
                {totalPlatformXp}
              </p>
            </div>
            <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730]">
              <p className="text-xs text-slate-500">Avg. Days Completed</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-[#B48425] dark:text-[#E4BA5E] mt-1">
                {avgDaysDone} / 30
              </p>
            </div>
            <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730]">
              <p className="text-xs text-slate-500">Pending Reviews</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-[#0A1931] dark:text-white mt-1">
                {pendingReviews}
              </p>
            </div>
          </div>

          {isAdmin && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-6">
              <h2 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
                Global Progression & XP Rules
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <p className="text-sm font-semibold text-[#0A1931] dark:text-white">
                    Mission Unlocking Rule
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    {(['progressive', 'open'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => void updateCourseSettings({ unlockMode: mode })}
                        className={`px-4 py-2 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                          courseConfig.unlockMode === mode
                            ? 'bg-[#D4A84B] text-[#060E1F]'
                            : 'border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <p className="text-sm font-semibold text-[#0A1931] dark:text-white">
                    Replay Activity XP Policy
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void updateCourseSettings({ allowReplayXp: false })}
                      className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                        !courseConfig.allowReplayXp
                          ? 'bg-[#10B981] text-white'
                          : 'border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Strict One-Time XP
                    </button>
                    <button
                      type="button"
                      onClick={() => void updateCourseSettings({ allowReplayXp: true })}
                      className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                        courseConfig.allowReplayXp
                          ? 'bg-[#D4A84B] text-[#060E1F]'
                          : 'border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Allow Replay XP
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {isAdmin && <AdminTelemetryCard />}

          {/* Content Source Attribution Registry */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
              Verified Open-Source Content Sources (MIT License)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {[
                { name: 'Asabeneh / 30-Days-Of-Python', role: 'Primary 30-Day Learning Path', url: SOURCE_REPOSITORY_URL },
                { name: 'practical-tutorials / project-based-learning', role: 'Python Project Lab Index', url: PROJECT_LAB_SOURCE_URL },
                { name: 'trekhleb / learn-python', role: 'Python Mastery Deep Dives', url: LEARN_PYTHON_SOURCE_URL },
              ].map((src) => (
                <a
                  key={src.name}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-[#D4A84B] space-y-1 transition-colors"
                >
                  <p className="font-semibold text-[#0A1931] dark:text-white">{src.name}</p>
                  <p className="text-slate-500">{src.role}</p>
                  <p className="font-mono text-[#059669] dark:text-[#5FFFA8]">MIT License · Verified</p>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 30-DAY CURRICULUM MANAGER */}
      {tab === 'curriculum' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-4 max-h-[680px] overflow-y-auto space-y-1.5">
            {curriculum.map((d) => (
              <button
                key={d.dayNumber}
                type="button"
                onClick={() => loadDayIntoForm(d.dayNumber)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  editDayNum === d.dayNumber
                    ? 'bg-[#D4A84B]/15 text-[#B48425] dark:text-[#E4BA5E] font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#102040]'
                }`}
              >
                <span className="truncate">
                  Day {String(d.dayNumber).padStart(2, '0')} · {d.title}
                </span>
                {lessonOverrides[d.dayNumber] && (
                  <span className="text-[10px] font-mono text-[#10B981]">Edited</span>
                )}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => void handleSaveLesson(e)}
            className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-bold text-[#0A1931] dark:text-white">
                Editing Day {editDayNum}
              </h2>
              {lessonOverrides[editDayNum] && (
                <button
                  type="button"
                  onClick={() => void resetLessonOverride(editDayNum)}
                  className="px-3 py-1.5 rounded-lg border border-rose-500/40 text-xs font-medium text-rose-500 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Restore Default
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                required
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
                placeholder="Title"
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm"
              />
              <input
                type="text"
                required
                value={lessonModule}
                onChange={(e) => setLessonModule(e.target.value)}
                placeholder="Module"
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm"
              />
              <select
                value={lessonDiff}
                onChange={(e) => setLessonDiff(e.target.value as DifficultyLevel)}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
              <input
                type="number"
                min={10}
                max={1000}
                value={lessonXp}
                onChange={(e) => setLessonXp(Number(e.target.value))}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm font-mono"
              />
            </div>

            <input
              type="text"
              value={lessonDesc}
              onChange={(e) => setLessonDesc(e.target.value)}
              placeholder="Summary description"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm"
            />

            <textarea
              rows={4}
              value={lessonExpl}
              onChange={(e) => setLessonExpl(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <textarea
                rows={4}
                value={lessonStarter}
                onChange={(e) => setLessonStarter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] font-mono text-xs"
              />
              <div className="space-y-3">
                <textarea
                  rows={2}
                  value={lessonExpected}
                  onChange={(e) => setLessonExpected(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] font-mono text-xs"
                />
                <input
                  type="text"
                  value={lessonHint}
                  onChange={(e) => setLessonHint(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" /> Save Day {editDayNum} Changes
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: MULTI-TIER EXERCISES & UNIT TEST OVERRIDES */}
      {tab === 'exercises' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={(e) => void handleSaveCustomExercise(e)}
            className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
              Create / Override Multi-Tier Unit-Tested Exercise
            </h2>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs text-slate-500">Day (1–30)</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={exDay}
                  onChange={(e) => setExDay(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500">Tier</label>
                <select
                  value={exTier}
                  onChange={(e) => setExTier(e.target.value as ExerciseTierKey)}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs"
                >
                  <option value="tier1">Level 1 · Beginner</option>
                  <option value="tier2">Level 2 · Intermediate</option>
                  <option value="tier3">Level 3 · Advanced</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-500">XP Reward</label>
                <input
                  type="number"
                  min={10}
                  max={500}
                  value={exXp}
                  onChange={(e) => setExXp(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs font-mono"
                />
              </div>
            </div>
            <input
              type="text"
              required
              value={exTitle}
              onChange={(e) => setExTitle(e.target.value)}
              placeholder="Exercise title..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm"
            />
            <textarea
              rows={2}
              required
              value={exInstructions}
              onChange={(e) => setExInstructions(e.target.value)}
              placeholder="Clear student instructions..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm"
            />
            <textarea
              rows={3}
              value={exStarter}
              onChange={(e) => setExStarter(e.target.value)}
              placeholder="Python starter code..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#050B18] font-mono text-xs text-[#5FFFA8]"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-500">Visible Unit Test Assertion</label>
                <input
                  type="text"
                  value={exVisibleAssert}
                  onChange={(e) => setExVisibleAssert(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] font-mono text-xs"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500">Hidden Anti-Hardcoding Assertion</label>
                <input
                  type="text"
                  value={exHiddenAssert}
                  onChange={(e) => setExHiddenAssert(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] font-mono text-xs"
                />
              </div>
            </div>
            <input
              type="text"
              value={exHint}
              onChange={(e) => setExHint(e.target.value)}
              placeholder="Optional hint..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#D4A84B] text-[#060E1F] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" /> Save Exercise Tier
            </button>
          </form>

          <div className="lg:col-span-5 space-y-3">
            <h3 className="font-display font-bold text-sm text-[#0A1931] dark:text-white">
              Active Custom Exercise Overrides ({customExercises.length})
            </h3>
            {customExercises.length === 0 ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 text-xs text-slate-500">
                All 30 days currently use the built-in 3-tier unit test suites. Save any override on the left to customize.
              </div>
            ) : (
              customExercises.map((ce) => (
                <div
                  key={ce.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-mono text-[#B48425] dark:text-[#E4BA5E]">
                      Day {ce.dayNumber} · {ce.tier} · +{ce.xpReward} XP
                    </p>
                    <p className="text-sm font-semibold text-[#0A1931] dark:text-white">{ce.title}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteCustomExercise(ce.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 4: QUIZ BUILDER */}
      {tab === 'quizzes' && <AdminQuizBuilder />}

      {/* TAB 5: PROJECT LAB MANAGER */}
      {tab === 'projects' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={(e) => void handlePublishProject(e)}
            className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-3.5"
          >
            <h2 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
              Publish New Project Lab Challenge
            </h2>
            <input
              type="text"
              required
              value={projTitle}
              onChange={(e) => setProjTitle(e.target.value)}
              placeholder="Project title (e.g. Async Weather Aggregator)"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm"
            />
            <textarea
              rows={2}
              required
              value={projSummary}
              onChange={(e) => setProjSummary(e.target.value)}
              placeholder="Short project summary..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm"
            />
            <div className="grid grid-cols-3 gap-3">
              <select
                value={projCategory}
                onChange={(e) => setProjCategory(e.target.value as ProjectCategory)}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
                <option value="automation">Automation</option>
                <option value="web">Web Dev</option>
                <option value="data_science">Data Science</option>
                <option value="api">API</option>
                <option value="database">Database</option>
                <option value="portfolio">Portfolio</option>
              </select>
              <select
                value={projDiff}
                onChange={(e) => setProjDiff(e.target.value as DifficultyLevel)}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
              <input
                type="number"
                min={50}
                max={500}
                value={projXp}
                onChange={(e) => setProjXp(Number(e.target.value))}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs font-mono"
              />
            </div>
            <textarea
              rows={3}
              value={projStarter}
              onChange={(e) => setProjStarter(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#050B18] font-mono text-xs text-[#5FFFA8]"
            />
            <input
              type="text"
              value={projTestAssert}
              onChange={(e) => setProjTestAssert(e.target.value)}
              placeholder="Primary unit test assertion..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] font-mono text-xs"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={projRefTitle}
                onChange={(e) => setProjRefTitle(e.target.value)}
                placeholder="Attribution reference title"
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs"
              />
              <input
                type="url"
                value={projRefUrl}
                onChange={(e) => setProjRefUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#D4A84B] text-[#060E1F] text-sm font-semibold cursor-pointer"
            >
              Publish to Project Lab
            </button>
          </form>

          <div className="lg:col-span-6 space-y-2.5">
            <h3 className="font-display font-bold text-sm text-[#0A1931] dark:text-white">
              Published Project Lab Catalog ({projectLabItems.length})
            </h3>
            <div className="space-y-2 max-h-[520px] overflow-y-auto">
              {projectLabItems.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-mono text-[#B48425] dark:text-[#E4BA5E] uppercase">
                      {p.category.replace('_', ' ')} · +{p.xpReward} XP {p.isCustom ? '· Custom' : '· Core'}
                    </p>
                    <p className="text-sm font-semibold text-[#0A1931] dark:text-white">{p.title}</p>
                  </div>
                  {p.isCustom && (
                    <button
                      type="button"
                      onClick={() => void deleteCustomProject(p.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: PROJECT LAB & CAPSTONE REVIEWS */}
      {tab === 'submissions' && (
        <div className="space-y-6">
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
              Capstone Project Submissions ({adminFinalProjects.length})
            </h2>
            {adminFinalProjects.length === 0 ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 text-sm text-slate-500">
                No capstone submissions yet.
              </div>
            ) : (
              adminFinalProjects.map((proj) => {
                const key = `cap_${proj.userId}`;
                const draft = gradeDrafts[key] || {
                  score: proj.score || 95,
                  feedback: proj.feedback || 'Great modular Python design!',
                };
                return (
                  <div
                    key={proj.userId}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-mono text-[#B48425] dark:text-[#E4BA5E] capitalize">
                          {proj.status} · {proj.studentName}
                        </p>
                        <h3 className="font-display text-base font-bold text-[#0A1931] dark:text-white">
                          {proj.projectTitle}
                        </h3>
                      </div>
                      {proj.repoUrl && /^https?:\/\//i.test(proj.repoUrl) && (
                        <a
                          href={proj.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-[#B48425] dark:text-[#E4BA5E] hover:underline"
                        >
                          View Repo →
                        </a>
                      )}
                    </div>
                    <pre className="p-3 rounded-lg bg-[#071022] text-slate-200 font-mono text-xs overflow-x-auto max-h-48">
                      {proj.submittedCode}
                    </pre>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={draft.score}
                        onChange={(e) =>
                          setGradeDrafts((prev) => ({
                            ...prev,
                            [key]: { ...draft, score: Number(e.target.value) },
                          }))
                        }
                        className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm font-mono"
                      />
                      <input
                        type="text"
                        value={draft.feedback}
                        onChange={(e) =>
                          setGradeDrafts((prev) => ({
                            ...prev,
                            [key]: { ...draft, feedback: e.target.value },
                          }))
                        }
                        className="md:col-span-7 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          void reviewFinalProject(proj.userId, 'approved', draft.score, draft.feedback)
                        }
                        className="md:col-span-3 py-2.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-semibold cursor-pointer"
                      >
                        Approve Capstone
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
              Project Lab Submissions ({adminProjectProgress.length})
            </h2>
            {adminProjectProgress.length === 0 ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 text-sm text-slate-500">
                No Project Lab submissions yet.
              </div>
            ) : (
              adminProjectProgress.map((item) => {
                const docId = item.id || `${item.userId}_${item.projectId}`;
                const draft = gradeDrafts[docId] || {
                  score: item.score || 95,
                  feedback: item.feedback || 'Clean Python architecture and verified tests!',
                };
                return (
                  <div
                    key={docId}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-mono text-[#059669] dark:text-[#5FFFA8] uppercase">
                          {item.status.replace('_', ' ')} · {item.studentName}
                        </p>
                        <h3 className="font-display font-bold text-base text-[#0A1931] dark:text-white">
                          {item.projectTitle}
                        </h3>
                      </div>
                      {item.repoUrl && /^https?:\/\//i.test(item.repoUrl) && (
                        <a
                          href={item.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-[#B48425] dark:text-[#E4BA5E] hover:underline"
                        >
                          View Repo →
                        </a>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={draft.score}
                        onChange={(e) =>
                          setGradeDrafts((prev) => ({
                            ...prev,
                            [docId]: { ...draft, score: Number(e.target.value) },
                          }))
                        }
                        className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm font-mono"
                      />
                      <input
                        type="text"
                        value={draft.feedback}
                        onChange={(e) =>
                          setGradeDrafts((prev) => ({
                            ...prev,
                            [docId]: { ...draft, feedback: e.target.value },
                          }))
                        }
                        className="md:col-span-7 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          void reviewLabProject(docId, 'approved', draft.score, draft.feedback)
                        }
                        className="md:col-span-3 py-2 rounded-lg bg-[#D4A84B] text-[#060E1F] text-xs font-semibold cursor-pointer"
                      >
                        Approve Project
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 7: STUDENTS & ROLES */}
      {tab === 'students' && isAdmin && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#081226] text-xs text-slate-500">
                  <th className="py-3 px-4 font-semibold">User</th>
                  <th className="py-3 px-4 font-semibold">Email</th>
                  <th className="py-3 px-4 font-semibold text-right">XP</th>
                  <th className="py-3 px-4 font-semibold text-right">Days Done</th>
                  <th className="py-3 px-4 font-semibold text-right">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {adminUsers.map((u) => {
                  const lb = leaderboard.find((l) => l.uid === u.uid);
                  return (
                    <tr key={u.uid}>
                      <td className="py-3 px-4 font-semibold text-[#0A1931] dark:text-white">
                        {u.fullName}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500">{u.email}</td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-right text-[#059669] dark:text-[#5FFFA8]">
                        {lb?.totalXp ?? 0} XP
                      </td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-right text-slate-600 dark:text-slate-300">
                        {lb?.completedDaysCount ?? 0} / 30
                      </td>
                      <td className="py-3 px-4 text-right">
                        <select
                          aria-label={`Role for ${u.fullName}`}
                          value={u.role}
                          onChange={(e) => void updateUserRole(u.uid, e.target.value as UserRole)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs"
                        >
                          <option value="student">Student</option>
                          <option value="instructor">Instructor</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 8: COMMUNITY MODERATION */}
      {tab === 'community' && (
        <div className="space-y-3">
          {discussions.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-8 text-center text-sm text-slate-500">
              No community discussions posted yet.
            </div>
          ) : (
            [...discussions]
              .sort((a, b) => Number(Boolean(b.reported)) - Number(Boolean(a.reported)))
              .map((post) => (
                <div
                  key={post.id}
                  className={`rounded-xl border p-4 flex items-start justify-between gap-4 ${
                    post.reported
                      ? 'border-amber-500/70 bg-amber-50/40 dark:bg-amber-950/20'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730]'
                  }`}
                >
                  <div className="space-y-1">
                    <p className="text-xs font-mono text-slate-500">
                      Day {post.dayNumber} · {post.authorName} · {post.category || 'question'}
                      {post.reported && (
                        <span className="text-amber-600 dark:text-amber-400 font-bold"> · REPORTED</span>
                      )}
                    </p>
                    <h4 className="font-display font-bold text-sm text-[#0A1931] dark:text-white">
                      {post.title}
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{post.body}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteDiscussionPost(post.id)}
                    className="p-2 text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
                    title="Remove thread"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
          )}
        </div>
      )}

      {/* TAB 9: PUBLIC CERTIFICATES REGISTRY */}
      {tab === 'certificates' && isAdmin && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] overflow-hidden">
          {adminPublicCertificates.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No public certificates have been issued yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#081226] text-xs text-slate-500">
                    <th className="py-3 px-4 font-semibold">Certificate ID</th>
                    <th className="py-3 px-4 font-semibold">Student</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {adminPublicCertificates.map((c) => (
                    <tr key={c.certificateNumber}>
                      <td className="py-3 px-4 font-mono text-xs text-[#B48425] dark:text-[#E4BA5E]">
                        {c.certificateNumber}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#0A1931] dark:text-white">
                        {c.studentName}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs uppercase">
                        <span
                          className={
                            c.status === 'valid' ? 'text-[#059669] dark:text-[#5FFFA8]' : 'text-rose-500'
                          }
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            void updatePublicCertificateStatus(
                              c.certificateNumber,
                              c.status === 'valid' ? 'revoked' : 'valid'
                            )
                          }
                          className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
                        >
                          {c.status === 'valid' ? 'Revoke' : 'Restore'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 10: ANNOUNCEMENTS */}
      {tab === 'announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={(e) => void handlePublishAnn(e)}
            className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
              Publish Announcement
            </h2>
            <select
              value={annCategory}
              onChange={(e) => setAnnCategory(e.target.value as Announcement['category'])}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm"
            >
              <option value="general">General</option>
              <option value="curriculum">Curriculum</option>
              <option value="challenge">Challenge</option>
              <option value="maintenance">Maintenance</option>
            </select>
            <input
              type="text"
              required
              maxLength={180}
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Headline..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm"
            />
            <textarea
              rows={4}
              required
              maxLength={3000}
              value={annMsg}
              onChange={(e) => setAnnMsg(e.target.value)}
              placeholder="Write announcement details..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-sm font-semibold cursor-pointer"
            >
              Publish Now
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {announcements.length === 0 ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-8 text-center text-sm text-slate-500">
                No published announcements yet.
              </div>
            ) : (
              announcements.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-5 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-mono text-[#B48425] dark:text-[#E4BA5E] capitalize">
                      {a.category} · {a.authorName}
                    </p>
                    <h3 className="font-display text-base font-bold text-[#0A1931] dark:text-white">
                      {a.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{a.message}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteAnnouncement(a.id)}
                    className="p-2 text-slate-400 hover:text-rose-500 cursor-pointer"
                    aria-label="Delete announcement"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
      {/* TAB 11: CONTROLLED BETA & XP INTEGRITY */}
      {tab === 'beta' && isAdmin && <AdminBetaPanel />}
      {/* TAB 12: BACKUPS, AUDIT LOGS & LAUNCH READINESS */}
      {tab === 'operations' && isAdmin && <AdminOperationsPanel />}
    </div>
  );
};
