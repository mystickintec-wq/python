import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  FolderGit2,
  Globe,
  GraduationCap,
  Layers,
  RefreshCw,
  Sparkles,
  Swords,
  Terminal,
  Wrench,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BRAND_LOGO_URL } from '../data/curriculum';
import { PRACTICE_CHALLENGES } from '../data/practiceArena';
import { PYTHON_MASTERY_TOPICS } from '../data/pythonMastery';
import { usePathwayProgress } from '../hooks/usePathwayProgress';
import type { AcademyPathwayId, PathwayProgressMetrics } from '../lib/pathwayProgress';
import type { AppView } from '../types';

type DifficultyFilterKey = 'all' | 'absolute_beginner' | 'beginner' | 'intermediate' | 'advanced' | 'all_levels';

interface AcademyPathwayDescriptor {
  id: AcademyPathwayId;
  step: string;
  title: string;
  audience: string;
  difficultyKey: Exclude<DifficultyFilterKey, 'all'>;
  difficultyLabel: string;
  difficultyTierLevel: 1 | 2 | 3 | 4 | 5;
  duration: string;
  xpLabel: string;
  certificateNote: string;
  description: string;
  objectives: string[];
  primaryLabel: string;
  onPrimary: () => void;
  secondaryLabel: string;
  onSecondary: () => void;
}

const PLACEMENT_QUESTIONS = [
  {
    q: 'Have you ever written a program using variables, loops, and functions before?',
    options: [
      { label: 'No, I am starting from absolute zero', points: 0 },
      { label: 'A little — I know variables and if-statements', points: 1 },
      { label: 'Yes — I can write loops, lists, and functions', points: 2 },
      { label: 'Yes — I already build classes, APIs, or data scripts', points: 3 },
    ],
  },
  {
    q: 'What does `len(set([1, 2, 2, 3]))` return in Python?',
    options: [
      { label: 'Not sure yet', points: 0 },
      { label: '4', points: 0 },
      { label: '3 (sets remove duplicates)', points: 2 },
      { label: 'It raises an error', points: 0 },
    ],
  },
  {
    q: 'What is your primary goal right now?',
    options: [
      { label: 'Learn programming fundamentals step by step from zero', points: 0 },
      { label: 'Complete a structured 30-day Python challenge & earn a certificate', points: 1 },
      { label: 'Sharpen algorithms, idioms, and build portfolio projects', points: 2 },
    ],
  },
];

const DIFFICULTY_FILTERS: { key: DifficultyFilterKey; label: string }[] = [
  { key: 'all', label: 'All Pathways (5)' },
  { key: 'absolute_beginner', label: 'Absolute Beginner' },
  { key: 'beginner', label: 'Beginner' },
  { key: 'intermediate', label: 'Intermediate' },
  { key: 'advanced', label: 'Advanced' },
  { key: 'all_levels', label: 'Project Portfolio' },
];

export const PathwayDifficultyBadge: React.FC<{ level: 1 | 2 | 3 | 4 | 5; label: string }> = ({
  level,
  label,
}) => {
  const filledBars = level === 5 ? 4 : level;
  const barTone =
    level === 1
      ? 'bg-[#10B981]'
      : level === 2
      ? 'bg-[#059669] dark:bg-[#5FFFA8]'
      : level === 3
      ? 'bg-[#D4A84B]'
      : level === 4
      ? 'bg-[#B48425] dark:bg-[#E4BA5E]'
      : 'bg-[#10B981]';

  const surfaceTone =
    level === 1 || level === 2
      ? 'bg-[#10B981]/10 border-[#10B981]/35 text-[#047857] dark:text-[#5FFFA8]'
      : level === 3 || level === 4
      ? 'bg-[#D4A84B]/12 border-[#D4A84B]/40 text-[#9A6F1C] dark:text-[#E4BA5E]'
      : 'bg-[#D4A84B]/10 dark:bg-[#112447] border-[#D4A84B]/40 dark:border-[#D4A84B]/45 text-[#9A6F1C] dark:text-[#E4BA5E]';

  return (
    <span
      className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-md border text-xs font-semibold whitespace-nowrap shrink-0 ${surfaceTone}`}
      aria-label={`Difficulty level: ${label}`}
      title={`Difficulty: ${label}`}
    >
      <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
        {[1, 2, 3, 4].map((bar) => {
          const active = level === 5 ? true : bar <= filledBars;
          const heightClass =
            bar === 1 ? 'h-1.5' : bar === 2 ? 'h-2' : bar === 3 ? 'h-2.5' : 'h-3';
          return (
            <span
              key={bar}
              className={`w-1 rounded-xs ${heightClass} ${
                active
                  ? level === 5 && bar >= 3
                    ? 'bg-[#D4A84B]'
                    : barTone
                  : 'bg-[#0A1931]/15 dark:bg-[#1A335E]'
              }`}
            />
          );
        })}
      </span>
      <span>{label}</span>
    </span>
  );
};

export interface PathwayProgressBarProps {
  pathwayTitle: string;
  percentage?: number;
  metrics?: PathwayProgressMetrics;
}

export const PathwayProgressBar: React.FC<PathwayProgressBarProps> = ({
  pathwayTitle,
  percentage: explicitPercentage,
  metrics,
}) => {
  const percentage = Math.max(0, Math.min(100, explicitPercentage ?? metrics?.percentage ?? 0));
  const status = metrics?.status ?? 'not_started';
  const progressLabel = metrics?.progressLabel ?? '0% completed · Ready to begin';
  const breakdown = metrics?.breakdown ?? [];

  const statusText =
    status === 'completed'
      ? 'Completed'
      : status === 'in_progress'
      ? 'In Progress'
      : 'Not Started';

  const statusTone =
    status === 'completed'
      ? 'text-[#059669] dark:text-[#5FFFA8]'
      : status === 'in_progress'
      ? 'text-[#B48425] dark:text-[#E4BA5E]'
      : 'text-slate-500 dark:text-slate-400';

  return (
    <div className="space-y-2.5 pt-4 border-t border-slate-200/80 dark:border-[#1A335E]">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[#0A1931] dark:text-slate-200">
          Progress · <span className={statusTone}>{statusText}</span>
        </span>
        <span className="font-mono font-bold text-[#0A1931] dark:text-white tabular-nums">
          {percentage}%
        </span>
      </div>

      <div
        className="h-2 w-full rounded-full bg-slate-100 dark:bg-[#112447] overflow-hidden"
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${pathwayTitle} completion progress`}
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            status === 'completed'
              ? 'bg-[#10B981]'
              : percentage > 0
              ? 'bg-gradient-to-r from-[#10B981] to-[#D4A84B]'
              : 'bg-[#0A1931]/15 dark:bg-[#1A335E]'
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">{progressLabel}</p>

      {breakdown.length > 0 && (
        <dl className="pt-2 border-t border-slate-100 dark:border-[#1A335E]/70 space-y-1 text-xs">
          {breakdown.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400 truncate">{row.label}</dt>
              <dd className="font-mono font-semibold text-[#0A1931] dark:text-slate-200 tabular-nums shrink-0">
                {row.completed}/{row.total} ({row.percentage}%)
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
};

interface PathwayCardProps {
  pathway: AcademyPathwayDescriptor;
  percentage: number;
  metrics: PathwayProgressMetrics;
  isRecommended: boolean;
  gridSpanClass?: string;
}

const PathwayCard: React.FC<PathwayCardProps> = ({
  pathway,
  percentage,
  metrics,
  isRecommended,
  gridSpanClass = '',
}) => {
  return (
    <article
      className={`flex flex-col justify-between rounded-2xl border p-6 bg-white dark:bg-[#0A1931] transition-colors ${
        isRecommended
          ? 'border-[#D4A84B] ring-1 ring-[#D4A84B]/30'
          : 'border-slate-200 dark:border-[#1A335E] hover:border-[#D4A84B]/70'
      } ${gridSpanClass}`}
    >
      {/* Top: Step, Difficulty Badge, Title, Description & Learning Objectives */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono font-bold text-[#B48425] dark:text-[#E4BA5E]">
              {pathway.step}
            </span>
            {isRecommended && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#B48425] dark:text-[#E4BA5E]">
                  Recommended
                </span>
              </>
            )}
          </div>
          <PathwayDifficultyBadge
            level={pathway.difficultyTierLevel}
            label={pathway.difficultyLabel}
          />
        </div>

        <div className="space-y-1">
          <h3 className="font-display text-xl font-bold text-[#0A1931] dark:text-white leading-snug">
            {pathway.title}
          </h3>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {pathway.audience}
          </p>
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {pathway.description}
        </p>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span>{pathway.duration}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono font-semibold text-[#059669] dark:text-[#5FFFA8]">
            {pathway.xpLabel}
          </span>
        </div>

        <ul className="space-y-2 pt-1">
          {pathway.objectives.map((obj) => (
            <li
              key={obj}
              className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] dark:text-[#5FFFA8] shrink-0 mt-0.5" />
              <span>{obj}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Bottom: Dynamic Progress Bar Component, Credential Note & Action Controls */}
      <div className="mt-6 space-y-4">
        <PathwayProgressBar
          pathwayTitle={pathway.title}
          percentage={percentage}
          metrics={metrics}
        />

        <p className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
          <Award className="w-3.5 h-3.5 text-[#D4A84B] shrink-0" />
          <span>
            {metrics.certificateEarned
              ? 'Verified Code Quest Certificate Issued'
              : pathway.certificateNote}
          </span>
        </p>

        <div className="flex flex-col gap-2 pt-1">
          <button
            type="button"
            onClick={pathway.onPrimary}
            className="w-full px-4 py-2.5 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] font-bold text-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            {pathway.primaryLabel}
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
          <button
            type="button"
            onClick={pathway.onSecondary}
            className="w-full px-4 py-2 rounded-lg border border-slate-200 dark:border-[#1A335E] hover:border-[#D4A84B] dark:hover:border-[#D4A84B] text-xs font-semibold text-[#0A1931] dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            {pathway.secondaryLabel}
          </button>
        </div>
      </div>
    </article>
  );
};

export const AcademyHubView: React.FC = () => {
  const { setActiveView, openDay } = useApp();
  const {
    byPathway,
    percentages,
    summary,
    loading: progressSyncing,
    error: progressError,
    isAuthenticated,
    refresh: refreshPathwayProgress,
  } = usePathwayProgress();

  const [placementOpen, setPlacementOpen] = useState(false);
  const [placementAnswers, setPlacementAnswers] = useState<Record<number, number>>({});
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilterKey>('all');

  const navigate = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openZeroTab = (tab: 'course' | 'roadmap') => {
    try {
      window.sessionStorage.setItem('cq_zero_initial_tab', tab);
    } catch {
      // Ignore storage access errors
    }
    navigate('zero');
  };

  const openResourcesTab = (tab: 'resources' | 'careers') => {
    try {
      window.sessionStorage.setItem('cq_resources_initial_tab', tab);
    } catch {
      // Ignore storage access errors
    }
    navigate('resources');
  };

  const openProjectCollection = (collection: 'all' | 'pbl' | 'mini') => {
    try {
      window.sessionStorage.setItem('cq_projects_initial_collection', collection);
    } catch {
      // Ignore storage access errors
    }
    navigate('projects');
  };

  // Knowledge-based recommendation (placement quiz overrides heuristic when answered)
  const placementComplete = Object.keys(placementAnswers).length === PLACEMENT_QUESTIONS.length;
  const recommendation = useMemo<{
    pathwayId: AcademyPathwayId;
    title: string;
    reason: string;
    actionLabel: string;
    onAction: () => void;
  }>(() => {
    if (placementComplete) {
      const score = PLACEMENT_QUESTIONS.reduce(
        (sum, q, idx) => sum + (q.options[placementAnswers[idx]]?.points ?? 0),
        0
      );
      if (score <= 1) {
        return {
          pathwayId: 'zero',
          title: 'Python From Zero — Complete Beginner’s Journey',
          reason:
            'Start comfortably with plain-English programming concepts, runnable examples, and the 30-Day Beginner Roadmap—zero prior experience assumed.',
          actionLabel: 'Start Python From Zero',
          onAction: () => openZeroTab('course'),
        };
      }
      if (score <= 3) {
        const nextFoundationDay = byPathway.foundations.nextRecommendedDay ?? 1;
        return {
          pathwayId: 'foundations',
          title: 'Python Foundations — Core Syntax & Mini Projects',
          reason:
            'You already recognize core syntax. Jump straight into Days 1–12 multi-tier exercises and beginner mini projects without repeating Day 0 basics.',
          actionLabel: `Launch Day ${nextFoundationDay}`,
          onAction: () => openDay(nextFoundationDay),
        };
      }
      if (score <= 5) {
        return {
          pathwayId: 'max',
          title: 'Python 30-Day Max — Intermediate Learning',
          reason:
            'You have solid fundamentals—tackle intermediate modules (OOP, APIs, Data), earn your Capstone certificate, and ship portfolio builds.',
          actionLabel: 'Continue 30-Day Max',
          onAction: () => navigate('map'),
        };
      }
      return {
        pathwayId: 'advanced',
        title: 'Python Advanced — Mastery Library & Practice Arena',
        reason:
          'You demonstrated strong Python fluency. Skip introductory syntax and dive directly into idiomatic deep dives, algorithms, and advanced projects.',
        actionLabel: 'Enter Python Mastery',
        onAction: () => navigate('mastery'),
      };
    }

    // Automatic recommendation from demonstrated Firestore progress
    if (summary.maxCompletedDays >= 20 || summary.totalXp >= 1800) {
      return {
        pathwayId: 'advanced',
        title: 'Python Advanced & Project Lab',
        reason: `You have completed ${summary.maxCompletedDays}/30 Max days (${summary.totalXp.toLocaleString()} XP). Expand your skills with Python Mastery, Practice Arena algorithms, and advanced Project Lab builds.`,
        actionLabel: 'Explore Advanced Track',
        onAction: () => navigate('mastery'),
      };
    }
    if (
      summary.maxCompletedDays >= 1 ||
      summary.zeroLessonsDone >= 8 ||
      summary.beginnerRoadmapDone >= 15
    ) {
      const nextDay = byPathway.max.nextRecommendedDay ?? 1;
      return {
        pathwayId: 'max',
        title: 'Python 30-Day Max — Intermediate Learning',
        reason:
          'You have already built momentum. Continue directly where you left off without repeating introductory lessons.',
        actionLabel: `Resume Day ${nextDay}`,
        onAction: () => openDay(nextDay),
      };
    }
    return {
      pathwayId: 'zero',
      title: 'Python From Zero — Complete Beginner’s Journey',
      reason:
        'New to coding or want a crystal-clear foundation? Start with Level 1 (What Is Programming?) and the 30-Day Beginner Roadmap—or take the 30-second placement check to skip ahead.',
      actionLabel: 'Begin Level 1 Free',
      onAction: () => openZeroTab('course'),
    };
  }, [placementComplete, placementAnswers, summary, byPathway]);

  const pathways: AcademyPathwayDescriptor[] = [
    {
      id: 'zero',
      step: 'Pathway 01',
      title: 'Python From Zero',
      audience: 'Absolute Beginners · No Coding Background Needed',
      difficultyKey: 'absolute_beginner',
      difficultyLabel: 'Tier 1 · Absolute Beginner',
      difficultyTierLevel: 1,
      duration: '8 Levels · 16 Lessons + 30-Day Beginner Roadmap',
      xpLabel: '2,400+ XP Available',
      certificateNote: 'Beginner Readiness Graduation Check',
      description:
        'Designed for students who have never written a line of code. Starts from what programming is, how the Python interpreter works, and guides you step by step through Level 8.',
      objectives: [
        'Understand programming, the interpreter, and reading errors calmly',
        'Master variables, decisions, loops, collections, functions, files, JSON, and OOP',
        'Complete 4 starter mini-projects and 5 revision checkpoints on the 30-Day Beginner Roadmap',
      ],
      primaryLabel:
        byPathway.zero.status !== 'not_started' ? 'Continue From Zero' : 'Start From Zero',
      onPrimary: () => openZeroTab('course'),
      secondaryLabel: 'Open 30-Day Beginner Roadmap',
      onSecondary: () => openZeroTab('roadmap'),
    },
    {
      id: 'foundations',
      step: 'Pathway 02',
      title: 'Python Foundations',
      audience: 'Beginner Development · Syntax to Modular Scripts',
      difficultyKey: 'beginner',
      difficultyLabel: 'Tier 2 · Beginner',
      difficultyTierLevel: 2,
      duration: `12 Core Days + ${summary.beginnerMiniProjectsCount} Beginner Mini Projects`,
      xpLabel: '1,600+ XP Available',
      certificateNote: 'Feeds directly into 30-Day Max progress (zero repeat work)',
      description:
        'Bridge smoothly from absolute-zero concepts into fluent everyday Python—strings, collections, control flow, functions, modules, and beginner real-world mini projects.',
      objectives: [
        'Build fluency across Days 1–12 multi-tier coding challenges and quizzes',
        'Solve Number Guessing, Leap Year Calendar, Rock-Paper-Scissors, and Secure Password mini projects',
        'Carry every completed day directly into 30-Day Python Max without repeating work',
      ],
      primaryLabel:
        byPathway.foundations.status !== 'not_started'
          ? `Continue Day ${byPathway.foundations.nextRecommendedDay ?? 1}`
          : 'Launch Foundations',
      onPrimary: () => openDay(byPathway.foundations.nextRecommendedDay ?? 1),
      secondaryLabel: 'Browse Mini Projects',
      onSecondary: () => openProjectCollection('mini'),
    },
    {
      id: 'max',
      step: 'Pathway 03',
      title: 'Python 30-Day Max',
      audience: 'Intermediate Learning · Flagship Core Challenge',
      difficultyKey: 'intermediate',
      difficultyLabel: 'Tier 3 · Intermediate',
      difficultyTierLevel: 3,
      duration: '30 Days · 90 Multi-Tier Exercises · 30 Quizzes',
      xpLabel: '4,500+ XP Available',
      certificateNote: 'Includes Day 30 Capstone & Verifiable Certificate',
      description:
        'The complete flagship 30-Day Python Max curriculum preserved intact—progressing from core types to regex, Pandas, Flask routing, databases, REST APIs, and the verified Capstone.',
      objectives: [
        'Complete 90 unit-tested exercises (Level 1, 2, and 3 tiers per day)',
        'Pass daily knowledge checks, track streaks, and compete on the global leaderboard',
        'Submit the server-verified Day 30 Capstone to earn your verifiable certificate',
      ],
      primaryLabel:
        byPathway.max.status !== 'not_started' ? 'Continue 30-Day Max' : 'Open 30-Day Max Map',
      onPrimary: () => navigate('map'),
      secondaryLabel: 'Capstone & Certificate',
      onSecondary: () => navigate('capstone'),
    },
    {
      id: 'advanced',
      step: 'Pathway 04',
      title: 'Python Advanced',
      audience: 'Advanced Concepts · Idioms, Algorithms & Debugging',
      difficultyKey: 'advanced',
      difficultyLabel: 'Tier 4 · Advanced',
      difficultyTierLevel: 4,
      duration: `${PYTHON_MASTERY_TOPICS.length} Mastery Guides + ${PRACTICE_CHALLENGES.length} Arena Drills`,
      xpLabel: '1,400+ XP Available',
      certificateNote: 'Server-verified assessment drills & Mastery completions',
      description:
        'Master idiomatic Python internals—LEGB closures, dunder methods, context managers, itertools, algorithmic problem solving, debugging sprints, and Minimax/Blockchain engineering.',
      objectives: [
        'Complete assertion-driven deep dives in the Python Mastery Library',
        'Solve algorithm, debugging, and code-completion drills in Practice Arena',
        'Master clean architecture, performance habits, and automated testing',
      ],
      primaryLabel: 'Open Python Mastery',
      onPrimary: () => navigate('mastery'),
      secondaryLabel: 'Enter Practice Arena',
      onSecondary: () => navigate('practice'),
    },
    {
      id: 'projects',
      step: 'Pathway 05',
      title: 'Python Project Lab',
      audience: 'Practical Project Development · Portfolio Builds',
      difficultyKey: 'all_levels',
      difficultyLabel: 'All Tiers · Beginner to Advanced',
      difficultyTierLevel: 5,
      duration: `${summary.totalProjects} Interactive Builds (${summary.miniProjectsCount} Mini + ${summary.pblProjectsCount} PBL)`,
      xpLabel: '3,500+ XP Available',
      certificateNote: 'Builds your shareable Code Quest Developer Portfolio',
      description:
        'Apply everything by shipping real software: 11 Project-Based Learning systems and 6 Python Mini Projects with step-by-step instructions and automated server-verified unit tests.',
      objectives: [
        'Build beginner-to-advanced utilities, games, ETL converters, APIs, SQLite stores, and ML models',
        'Follow step-by-step instructions, verify unit tests in-browser, and tackle extension challenges',
        'Attach GitHub repositories and architecture notes to your student portfolio',
      ],
      primaryLabel: 'Open Project Lab',
      onPrimary: () => openProjectCollection('all'),
      secondaryLabel: 'Open Sandbox IDE',
      onSecondary: () => navigate('sandbox'),
    },
  ];

  const visiblePathways =
    difficultyFilter === 'all'
      ? pathways
      : pathways.filter((p) => p.difficultyKey === difficultyFilter);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Academy Header */}
      <div className="flex flex-wrap items-center justify-between gap-6 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="flex items-center gap-4">
          <img
            src={BRAND_LOGO_URL}
            alt="Code Quest Python Academy logo"
            className="w-12 h-12 rounded-full object-cover ring-2 ring-[#D4A84B]/60 shrink-0"
            referrerPolicy="no-referrer"
          />
          <div>
            <p className="text-xs font-mono font-semibold text-[#059669] dark:text-[#5FFFA8]">
              Code Quest Python Academy · 100% Free Learning Pathways
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0A1931] dark:text-white mt-0.5 [text-wrap:balance]">
              Choose Your Python Learning Pathway
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
              Start from absolute zero or jump straight into intermediate challenges, advanced deep dives, and real-world projects—your progress connects smoothly across every track without forcing repeats.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => void refreshPathwayProgress()}
              disabled={progressSyncing}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1A335E] hover:border-[#D4A84B] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${progressSyncing ? 'animate-spin' : ''}`} />
              {progressSyncing ? 'Syncing…' : 'Sync Progress'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setPlacementOpen((v) => !v)}
            className="px-4 py-2.5 rounded-xl border border-[#D4A84B]/60 bg-[#D4A84B]/10 hover:bg-[#D4A84B]/20 text-[#B48425] dark:text-[#E4BA5E] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Compass className="w-4 h-4" />
            {placementOpen ? 'Hide Placement Check' : 'Find My Starting Track'}
          </button>
        </div>
      </div>

      {progressError && (
        <div
          role="alert"
          className="rounded-xl border border-[#D4A84B]/50 bg-[#D4A84B]/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#0A1931] dark:text-[#E4BA5E]"
        >
          <span>Could not refresh live progress from Firestore. Showing latest cached metrics.</span>
          <button
            type="button"
            onClick={() => void refreshPathwayProgress()}
            className="font-semibold underline underline-offset-2 cursor-pointer whitespace-nowrap"
          >
            Retry Sync
          </button>
        </div>
      )}

      {/* Overall Academy Progress Tracking Summary Strip */}
      <section
        aria-label="Academy progress summary"
        className="rounded-2xl border border-slate-200 dark:border-[#1A335E] bg-white dark:bg-[#0A1931] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-[#1A335E]"
      >
        <div className="p-5 space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Overall Academy Completion
          </p>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display text-2xl font-bold text-[#0A1931] dark:text-white tabular-nums">
              {summary.overallPercentage}%
            </span>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {summary.overallCompletedUnits} / {summary.overallTotalUnits} modules
            </span>
          </div>
          <div
            className="h-1.5 rounded-full bg-slate-100 dark:bg-[#112447] overflow-hidden"
            role="progressbar"
            aria-valuenow={summary.overallPercentage}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Overall academy completion percentage"
          >
            <div
              className="h-full bg-[#10B981] rounded-full transition-all"
              style={{ width: `${summary.overallPercentage}%` }}
            />
          </div>
        </div>

        <div className="p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Pathways Active & Completed
          </p>
          <p className="font-display text-2xl font-bold text-[#0A1931] dark:text-white tabular-nums">
            {summary.pathwaysStarted} / {summary.totalPathways}
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-2">
              started
            </span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {summary.pathwaysCompleted} fully completed · 5 tracks open
          </p>
        </div>

        <div className="p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Account XP & Study Streak
          </p>
          <p className="font-display text-2xl font-bold text-[#059669] dark:text-[#5FFFA8] tabular-nums">
            {summary.totalXp.toLocaleString()} XP
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {summary.currentStreak} day active streak · 100% free access
          </p>
        </div>

        <div className="p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Certificate & Portfolio Status
          </p>
          <p className="font-display text-2xl font-bold text-[#B48425] dark:text-[#E4BA5E] tabular-nums">
            {summary.hasCertificate ? 'Verified' : `${summary.maxCompletedDays}/30`}
            {!summary.hasCertificate && (
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-1.5">
                Max days
              </span>
            )}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {summary.projectsCompleted}/{summary.totalProjects} portfolio projects submitted
          </p>
        </div>
      </section>

      {/* Knowledge-Based Recommendation Banner */}
      <section className="rounded-2xl border border-[#D4A84B]/40 bg-[#0A1931] text-white p-6 sm:p-8 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs font-mono text-[#5FFFA8]">
              {placementComplete ? 'Personalized Placement Result' : 'Recommended Next Step Based on Your Progress'}
            </p>
            <h2 className="font-display text-2xl font-bold text-white">
              {recommendation.title}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              {recommendation.reason}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={recommendation.onAction}
              className="px-5 py-3 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              {recommendation.actionLabel}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Optional 3-Question Knowledge Placement Check */}
        {placementOpen && (
          <div className="pt-5 border-t border-slate-700/80 grid grid-cols-1 md:grid-cols-3 gap-6">
            {PLACEMENT_QUESTIONS.map((item, qIdx) => (
              <div key={item.q} className="space-y-2.5">
                <p className="text-xs font-semibold text-[#E4BA5E]">
                  Question {qIdx + 1} of {PLACEMENT_QUESTIONS.length}
                </p>
                <p className="text-sm font-medium text-white leading-snug">{item.q}</p>
                <div className="space-y-1.5 pt-1">
                  {item.options.map((opt, oIdx) => {
                    const selected = placementAnswers[qIdx] === oIdx;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() =>
                          setPlacementAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                        }
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#D4A84B] text-[#060E1F] font-semibold'
                            : 'bg-[#112447] text-slate-200 hover:bg-[#1A335E]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Five Connected Learning Pathways */}
      <section className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0A1931] dark:text-white">
              Five Connected Learning Pathways
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Progress sequentially from Pathway 01 to Pathway 05, or filter by difficulty tier and jump straight in.
            </p>
          </div>

          {/* Interactive Difficulty Filter Control */}
          <div
            role="group"
            aria-label="Filter pathways by difficulty"
            className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0A1931] border border-slate-200 dark:border-[#1A335E]"
          >
            {DIFFICULTY_FILTERS.map((f) => {
              const active = difficultyFilter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setDifficultyFilter(f.key)}
                  aria-pressed={active}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#0A1931] text-white dark:bg-[#D4A84B] dark:text-[#060E1F]'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0A1931] dark:hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-6 gap-6 items-stretch">
          {visiblePathways.map((pathway, index) => {
            const isSingle = visiblePathways.length === 1;
            const gridSpanClass = isSingle
              ? 'md:col-span-2 xl:col-span-6'
              : visiblePathways.length === 5
              ? index < 3
                ? 'xl:col-span-2'
                : index === 4
                ? 'md:col-span-2 xl:col-span-3'
                : 'xl:col-span-3'
              : 'xl:col-span-3';
            return (
              <PathwayCard
                key={pathway.id}
                pathway={pathway}
                percentage={percentages[pathway.id]}
                metrics={byPathway[pathway.id]}
                isRecommended={recommendation.pathwayId === pathway.id}
                gridSpanClass={gridSpanClass}
              />
            );
          })}
        </div>
      </section>

      {/* Supporting Learning Hubs */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
        <button
          type="button"
          onClick={() => openResourcesTab('resources')}
          className="text-left p-6 rounded-2xl border border-slate-200 dark:border-[#1A335E] bg-white dark:bg-[#0A1931] hover:border-[#D4A84B] transition-colors cursor-pointer space-y-2.5 group"
        >
          <Globe className="w-5 h-5 text-[#D4A84B]" />
          <h3 className="font-display text-lg font-bold text-[#0A1931] dark:text-white group-hover:text-[#B48425] dark:group-hover:text-[#E4BA5E]">
            Python Resources & Playgrounds
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Official Python documentation, roadmap.sh, step-by-step code visualizers, and verified browser compilers organized by level.
          </p>
          <span className="text-xs font-semibold text-[#B48425] dark:text-[#E4BA5E] inline-flex items-center gap-1 pt-1">
            Open Resource Directory <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => openResourcesTab('careers')}
          className="text-left p-6 rounded-2xl border border-slate-200 dark:border-[#1A335E] bg-white dark:bg-[#0A1931] hover:border-[#D4A84B] transition-colors cursor-pointer space-y-2.5 group"
        >
          <GraduationCap className="w-5 h-5 text-[#10B981] dark:text-[#5FFFA8]" />
          <h3 className="font-display text-lg font-bold text-[#0A1931] dark:text-white group-hover:text-[#B48425] dark:group-hover:text-[#E4BA5E]">
            Why Learn Python? (10 Fields)
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Explore AI, Web Development, Data Science, Automation, Cybersecurity, Robotics, Game Dev, Finance, and portfolio examples.
          </p>
          <span className="text-xs font-semibold text-[#B48425] dark:text-[#E4BA5E] inline-flex items-center gap-1 pt-1">
            Explore Python Careers <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate('sandbox')}
          className="text-left p-6 rounded-2xl border border-slate-200 dark:border-[#1A335E] bg-white dark:bg-[#0A1931] hover:border-[#D4A84B] transition-colors cursor-pointer space-y-2.5 group"
        >
          <Terminal className="w-5 h-5 text-[#D4A84B]" />
          <h3 className="font-display text-lg font-bold text-[#0A1931] dark:text-white group-hover:text-[#B48425] dark:group-hover:text-[#E4BA5E]">
            Built-In Python Browser IDE
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Write and run Python 3 code directly inside Code Quest with zero installation, instant output, and autosaved scratchpad templates.
          </p>
          <span className="text-xs font-semibold text-[#B48425] dark:text-[#E4BA5E] inline-flex items-center gap-1 pt-1">
            Launch Sandbox IDE <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>
      </section>

      {/* Quick Access Strip to Existing Core Tools */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
        <span>Quick jump to specialized workspaces:</span>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => navigate('practice')}
            className="hover:text-[#B48425] dark:hover:text-[#E4BA5E] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Swords className="w-3.5 h-3.5" /> Practice Arena
          </button>
          <button
            type="button"
            onClick={() => navigate('mastery')}
            className="hover:text-[#B48425] dark:hover:text-[#E4BA5E] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" /> Python Mastery
          </button>
          <button
            type="button"
            onClick={() => openProjectCollection('all')}
            className="hover:text-[#B48425] dark:hover:text-[#E4BA5E] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <FolderGit2 className="w-3.5 h-3.5" /> Project Lab
          </button>
          <button
            type="button"
            onClick={() => navigate('curriculum')}
            className="hover:text-[#B48425] dark:hover:text-[#E4BA5E] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" /> 30-Day Grid
          </button>
          <button
            type="button"
            onClick={() => navigate('capstone')}
            className="hover:text-[#B48425] dark:hover:text-[#E4BA5E] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5" /> Capstone & Certificate
          </button>
          <button
            type="button"
            onClick={() => openProjectCollection('mini')}
            className="hover:text-[#B48425] dark:hover:text-[#E4BA5E] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Wrench className="w-3.5 h-3.5" /> Mini Projects
          </button>
        </div>
      </div>
    </div>
  );
};
