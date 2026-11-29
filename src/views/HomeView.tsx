import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Code2,
  Compass,
  Crown,
  ExternalLink,
  Flag,
  Flame,
  Globe,
  GraduationCap,
  Layers,
  ShieldCheck,
  Sparkles,
  Swords,
  Terminal,
  Trophy,
  Wrench,
} from 'lucide-react';
import {
  ACHIEVEMENTS_CATALOG,
  BRAND_LOGO_URL,
  COURSE_MODULES,
  HOMEPAGE_FAQS,
  LEVELS,
  SOURCE_REPOSITORY_URL,
} from '../data/curriculum';
import { useApp } from '../context/AppContext';
import { PythonEditor } from '../components/PythonEditor';
import type { AppView } from '../types';

const HERO_PREVIEW_CODE = `# Try real Python right here — click "Run Code"!
academy = "30 Days of Python — Code Quest"
levels = [
    "Python Foundations",
    "Core Python",
    "Intermediate Python",
    "Advanced Python",
    "Professional Development",
    "Python Specializations",
]

def calculate_rank(xp):
    if xp >= 4500:
        return "Python Master"
    elif xp >= 1800:
        return "Python Developer"
    return "Python Explorer"

print(f"Welcome to {academy} (Open Beta · 100% Free)")
print(f"Academy tracks ({len(levels)} levels):", " -> ".join(levels[:3]), "...")
print("Rank at 2100 XP:", calculate_rank(2100))`;

const ACHIEVEMENT_ICONS = {
  flag: Flag,
  terminal: Terminal,
  compass: Compass,
  flame: Flame,
  trophy: Trophy,
  crown: Crown,
  sparkles: Sparkles,
  award: Award,
};

interface LearningLevelItem {
  number: string;
  title: string;
  description: string;
  accent: 'gold' | 'emerald';
  actionType: 'day' | 'view';
  targetDay?: number;
  targetView?: AppView;
  actionLabel: string;
}

const SIX_LEARNING_LEVELS: LearningLevelItem[] = [
  {
    number: 'LEVEL 01',
    title: 'Python Foundations (From Zero)',
    description:
      'Start from absolute zero. Learn what programming is, variables, data types, operators, conditions, loops, and functions.',
    accent: 'gold',
    actionType: 'view',
    targetView: 'zero',
    actionLabel: 'Start Python From Zero',
  },
  {
    number: 'LEVEL 02',
    title: 'Core Python',
    description:
      'Master lists, dictionaries, tuples, file handling, modules, and error handling.',
    accent: 'emerald',
    actionType: 'day',
    targetDay: 5,
    actionLabel: 'Explore Core Days',
  },
  {
    number: 'LEVEL 03',
    title: 'Intermediate Python',
    description:
      'Explore object-oriented programming, classes, inheritance, decorators, and generators.',
    accent: 'gold',
    actionType: 'view',
    targetView: 'mastery',
    actionLabel: 'Open Mastery Library',
  },
  {
    number: 'LEVEL 04',
    title: 'Advanced Python',
    description:
      'Learn algorithms, data structures, testing, asynchronous programming, and performance.',
    accent: 'emerald',
    actionType: 'view',
    targetView: 'practice',
    actionLabel: 'Enter Practice Arena',
  },
  {
    number: 'LEVEL 05',
    title: 'Professional Development',
    description:
      'Explore Git, GitHub, APIs, databases, Flask, FastAPI, and Django.',
    accent: 'gold',
    actionType: 'view',
    targetView: 'projects',
    actionLabel: 'Build in Project Lab',
  },
  {
    number: 'LEVEL 06',
    title: 'Python Specializations',
    description:
      'Discover NumPy, Pandas, data science, machine learning, AI, and automation.',
    accent: 'emerald',
    actionType: 'day',
    targetDay: 24,
    actionLabel: 'Explore Data & ML Track',
  },
];

const REAL_PROJECT_BUILDS = [
  { title: 'Calculators & Quiz Apps', track: 'Foundations' },
  { title: 'Number Guessing Games', track: 'Control Flow' },
  { title: 'To-Do Applications', track: 'CLI & Storage' },
  { title: 'Expense Trackers', track: 'Analytics & OOP' },
  { title: 'Weather Applications', track: 'External APIs' },
  { title: 'Student Management Systems', track: 'Databases & SQLite' },
  { title: 'REST APIs', track: 'Web Backends' },
  { title: 'Chat Applications', track: 'Interactive Bots' },
  { title: 'Data Analysis Dashboards', track: 'NumPy & Pandas' },
  { title: 'Machine Learning Projects', track: 'Perceptrons & Models' },
];

interface ExperienceItem {
  label: string;
  detail: string;
  targetView?: AppView;
  icon: React.ComponentType<{ className?: string }>;
}

const CODING_EXPERIENCE_ITEMS: ExperienceItem[] = [
  {
    label: '30-Day Structured Challenge',
    detail: 'Daily guided lessons taking you step-by-step from Day 1 to Day 30.',
    targetView: 'map',
    icon: BookOpen,
  },
  {
    label: '120 Planned Lessons (6 Levels)',
    detail: 'Expanding from foundations into advanced engineering and specializations.',
    targetView: 'curriculum',
    icon: Layers,
  },
  {
    label: '90 Multi-Tier Exercises',
    detail: 'Beginner, Intermediate, and Advanced coding challenges with automated tests.',
    targetView: 'map',
    icon: Code2,
  },
  {
    label: 'Interactive Browser Python IDE',
    detail: 'Write, run, and test real Python directly in your browser with zero setup.',
    icon: Terminal,
  },
  {
    label: 'Practice Arena & Drills',
    detail: 'Debugging challenges, algorithm sprints, and code completions.',
    targetView: 'practice',
    icon: Swords,
  },
  {
    label: 'Project Lab Portfolio',
    detail: 'Practical real-world projects with milestones and unit test suites.',
    targetView: 'projects',
    icon: Wrench,
  },
  {
    label: 'Python Mastery Library',
    detail: 'Focused reference guides covering idiomatic Python and standard library tools.',
    targetView: 'mastery',
    icon: Sparkles,
  },
  {
    label: 'Quizzes & Assessments',
    detail: 'Topic checks with instant answer explanations and server-verified assessments.',
    targetView: 'curriculum',
    icon: CheckCircle2,
  },
  {
    label: 'XP, Badges & Study Streaks',
    detail: 'Earn XP, unlock achievements, and build consistent daily coding momentum.',
    targetView: 'dashboard',
    icon: Flame,
  },
  {
    label: 'Global Leaderboards',
    detail: 'Track your rank alongside fellow Python learners around the world.',
    targetView: 'leaderboard',
    icon: Trophy,
  },
  {
    label: 'Milestone-Based Certificates',
    detail: 'Work toward verifiable, cryptographically sealed completion credentials.',
    targetView: 'capstone',
    icon: GraduationCap,
  },
];

const WHY_CODE_QUEST = [
  {
    title: '100% Free Learning Access',
    description:
      'Every lesson, coding challenge, quiz, and project is completely free—no subscriptions or locked paywalls.',
  },
  {
    title: 'Beginner-Friendly Education',
    description:
      'Start from absolute zero with clear step-by-step explanations, runnable examples, and supportive hints.',
  },
  {
    title: 'Learn by Doing, Not Just Watching',
    description:
      'Write real Python on every page through unit-tested exercises, debugging sprints, and hands-on builds.',
  },
  {
    title: 'Practice Directly in Your Browser',
    description:
      'Run Python immediately inside our built-in browser IDE—no installations or local configuration needed.',
  },
  {
    title: 'Build Real-World Skills',
    description:
      'Progress from core syntax to APIs, databases, data analysis, and portfolio-ready software projects.',
  },
  {
    title: 'Learn at Your Own Pace',
    description:
      'Sync progress across mobile and desktop, save notes, bookmark lessons, and advance on your own schedule.',
  },
];

const OPEN_SOURCE_INSPIRATIONS = [
  {
    author: 'Asabeneh Yetayeh',
    project: '30 Days of Python',
    focus: 'Core 30-day structured Python curriculum foundation',
    url: 'https://github.com/Asabeneh/30-Days-Of-Python',
  },
  {
    author: 'Oleksii Trekhleb',
    project: 'Learn Python',
    focus: 'Assertion-driven Python Mastery concepts & patterns',
    url: 'https://github.com/trekhleb/learn-python',
  },
  {
    author: 'TheAlgorithms',
    project: 'Python',
    focus: 'Algorithms, data structures & problem-solving inspiration',
    url: 'https://github.com/TheAlgorithms/Python',
  },
  {
    author: 'Practical Tutorials',
    project: 'Project Based Learning',
    focus: 'Real-world project architecture & hands-on engineering guides',
    url: 'https://github.com/practical-tutorials/project-based-learning',
  },
  {
    author: 'Dr. Charles Severance',
    project: 'Python for Everybody (PY4E)',
    focus: 'Accessible beginner pedagogy for data, web & databases',
    url: 'https://www.py4e.com/',
  },
  {
    author: 'Python-World',
    project: 'Python Mini Projects',
    focus: 'Practical mini-project ideas for everyday Python coding',
    url: 'https://github.com/Python-World/python-mini-projects',
  },
];

export const HomeView: React.FC = () => {
  const { setActiveView, openDay, firebaseUser, signIn, leaderboard, announcements } = useApp();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleStartFree = () => {
    setActiveView('academy');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (view?: AppView) => {
    if (view) {
      setActiveView(view);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById('live-python-preview');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      openDay(1);
    }
  };

  return (
    <div className="circuit-bg-light dark:circuit-bg-dark">
      {/* OPEN BETA | 100% FREE LEARNING Announcement Banner */}
      <div className="border-b border-[#D4A84B]/35 bg-[#0A1931] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-mono text-[11px] font-bold tracking-wider uppercase px-2 py-0.5 rounded bg-[#D4A84B] text-[#060E1F]">
              OPEN BETA
            </span>
            <span className="font-semibold text-[#5FFFA8]">100% Free Learning</span>
            <span className="text-slate-300">
              Expanding beyond the 30-day challenge into a complete 6-level Python learning academy.
            </span>
          </div>
          <button
            type="button"
            onClick={handleStartFree}
            className="text-xs font-semibold text-[#E4BA5E] hover:text-white inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            Start Learning For Free
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Latest Admin Announcement Strip (if published in Admin Console) */}
      {announcements.length > 0 && (
        <div className="border-b border-slate-200 dark:border-slate-800 bg-[#D4A84B]/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <div className="flex items-center gap-2 text-[#0A1931] dark:text-slate-100">
              <span className="font-semibold text-[#B48425] dark:text-[#E4BA5E]">Update</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium">{announcements[0].title}:</span>
              <span className="text-slate-600 dark:text-slate-300">{announcements[0].message}</span>
            </div>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-18 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs sm:text-sm font-mono font-semibold tracking-wider uppercase text-[#059669] dark:text-[#5FFFA8]">
              Open Beta · 100% Free Python Learning Academy
            </p>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-bold tracking-tight leading-[1.06] text-[#0A1931] dark:text-white [text-wrap:balance]">
              Code Quest — The Ultimate Python Learning Journey
            </h1>

            <p className="font-display text-xl sm:text-2xl font-semibold text-[#B48425] dark:text-[#E4BA5E] leading-snug">
              Don’t just learn Python. Build with it. Master it. Create with it.
            </p>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              Are you ready to become a Python programmer, starting from absolute zero? Welcome to{' '}
              <strong className="font-semibold text-[#0A1931] dark:text-white">30 Days of Python — Code Quest</strong>
              —an interactive, gamified platform expanding beyond the original 30-day challenge into a complete six-level Python academy built right in your browser.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={handleStartFree}
                className="px-6 py-3.5 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] font-bold text-sm flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-sm"
              >
                Explore Python Academy Free
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => handleNavigate('zero')}
                className="px-6 py-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1C38] hover:border-[#D4A84B] text-[#0A1931] dark:text-slate-100 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                Start Python From Zero
              </button>

              <button
                type="button"
                onClick={() => handleNavigate('map')}
                className="px-3 py-3 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#B48425] dark:hover:text-[#E4BA5E] transition-colors cursor-pointer whitespace-nowrap"
              >
                30-Day Python Max
              </button>

              {!firebaseUser && (
                <button
                  type="button"
                  onClick={() => void signIn()}
                  className="px-3 py-3 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#B48425] dark:hover:text-[#E4BA5E] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Sign in to sync progress
                </button>
              )}
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
                100% Free Learning Access
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
                Starts from absolute zero
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
                Browser Python IDE included
              </span>
            </div>
          </div>

          {/* Right Brand Emblem Centerpiece */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-7 sm:p-8 text-center shadow-lg">
              <div className="relative mx-auto w-44 h-44 sm:w-52 sm:h-52 rounded-full p-1.5 bg-gradient-to-b from-[#E4BA5E]/70 via-[#D4A84B]/25 to-[#5FFFA8]/45">
                <img
                  src={BRAND_LOGO_URL}
                  alt="30 Days of Python Code Quest Official Emblem"
                  className="w-full h-full rounded-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="mt-6 space-y-1.5">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#059669] dark:text-[#5FFFA8]">
                  Open Beta · 100% Free
                </p>
                <p className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
                  30 Days of Python — Code Quest
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  From Zero to Advanced Python Developer
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="font-mono text-lg font-bold tabular-nums text-[#B48425] dark:text-[#E4BA5E]">30</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Days Live</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-bold tabular-nums text-[#059669] dark:text-[#5FFFA8]">120</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Planned Lessons</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-bold tabular-nums text-[#0A1931] dark:text-slate-100">90</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Exercises</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* WHAT YOU WILL LEARN — 6 Learning Levels */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-slate-200 dark:border-slate-800/80">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-wider text-[#B48425] dark:text-[#E4BA5E]">
              Complete 6-Level Academy Curriculum
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A1931] dark:text-white mt-1">
              What You Will Learn
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
              Six progressive learning levels expanding from the core 30-day challenge to 120 planned lessons covering every stage of Python engineering.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleNavigate('curriculum')}
            className="text-sm font-semibold text-[#B48425] dark:text-[#E4BA5E] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
          >
            Browse Curriculum
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {SIX_LEARNING_LEVELS.map((lvl) => (
            <button
              key={lvl.number}
              type="button"
              onClick={() => {
                if (lvl.actionType === 'day' && lvl.targetDay) {
                  openDay(lvl.targetDay);
                } else {
                  handleNavigate(lvl.targetView);
                }
              }}
              className="text-left p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0A152C] hover:border-[#D4A84B] transition-colors cursor-pointer group flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <p
                  className={`font-mono text-xs font-semibold ${
                    lvl.accent === 'gold'
                      ? 'text-[#B48425] dark:text-[#E4BA5E]'
                      : 'text-[#059669] dark:text-[#5FFFA8]'
                  }`}
                >
                  {lvl.number}
                </p>
                <h3 className="font-display text-lg font-bold text-[#0A1931] dark:text-white group-hover:text-[#B48425] dark:group-hover:text-[#E4BA5E] transition-colors">
                  {lvl.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {lvl.description}
                </p>
              </div>
              <span className="text-xs font-semibold text-[#B48425] dark:text-[#E4BA5E] inline-flex items-center gap-1.5">
                {lvl.actionLabel}
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* LEARN BY BUILDING REAL PROJECTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-slate-200 dark:border-slate-800/80">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-mono uppercase tracking-wider text-[#059669] dark:text-[#5FFFA8]">
              Project-Based Learning
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A1931] dark:text-white [text-wrap:balance]">
              Learn by Building Real Projects
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Go beyond tutorials and put your knowledge into practice. Build real Python programs from starter utilities to full data pipelines, APIs, and machine learning models—plus explore mini-project ideas inspired by the Python Mini Projects community.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleNavigate('projects')}
                className="px-5 py-2.5 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Wrench className="w-4 h-4" />
                Open Project Lab
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('capstone')}
                className="px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1C38] hover:border-[#D4A84B] text-[#0A1931] dark:text-slate-100 text-sm font-semibold transition-colors cursor-pointer"
              >
                View Day 30 Capstone
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {REAL_PROJECT_BUILDS.map((proj) => (
              <button
                key={proj.title}
                type="button"
                onClick={() => handleNavigate('projects')}
                className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] hover:border-[#D4A84B]/70 transition-colors cursor-pointer flex items-center justify-between gap-3 group"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0A1931] dark:text-white group-hover:text-[#B48425] dark:group-hover:text-[#E4BA5E] truncate">
                    {proj.title}
                  </p>
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                    {proj.track}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#D4A84B] shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* YOUR CODING EXPERIENCE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-slate-200 dark:border-slate-800/80">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-mono uppercase tracking-wider text-[#B48425] dark:text-[#E4BA5E]">
            Everything In One Workspace
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A1931] dark:text-white mt-1">
            Your Coding Experience
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
            Every tool you need to study, code, test, compete, and graduate—all free inside one unified platform.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CODING_EXPERIENCE_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavigate(item.targetView)}
                className="text-left p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] hover:border-[#D4A84B] transition-colors cursor-pointer group flex items-start gap-3.5"
              >
                <div className="p-2 rounded-lg bg-[#D4A84B]/15 text-[#B48425] dark:text-[#E4BA5E] shrink-0 mt-0.5">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 space-y-1">
                  <h3 className="font-display text-sm font-bold text-[#0A1931] dark:text-white group-hover:text-[#B48425] dark:group-hover:text-[#E4BA5E]">
                    {item.label}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Interactive Coding Preview */}
      <section
        id="live-python-preview"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-slate-200 dark:border-slate-800/80"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-4 space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A1931] dark:text-white [text-wrap:balance]">
              Interactive Python IDE Built Right In
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              No local setup or terminal friction. Edit the Python snippet on the right and click
              Run Code to execute real Python securely inside your browser.
            </p>
            <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300 pt-2">
              <li className="flex items-start gap-2.5">
                <Code2 className="w-4 h-4 text-[#D4A84B] shrink-0 mt-1" />
                <span>Python syntax highlighting with Tab indentation and autosave</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Terminal className="w-4 h-4 text-[#10B981] shrink-0 mt-1" />
                <span>Automated unit tests and server-verified Capstone checks</span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#D4A84B] shrink-0 mt-1" />
                <span>Isolated sandbox execution with strict timeouts for safe practice</span>
              </li>
            </ul>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => openDay(1)}
                className="text-sm font-semibold text-[#B48425] dark:text-[#E4BA5E] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
              >
                Launch Day 1 Mission Free
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-8">
            <PythonEditor
              initialCode={HERO_PREVIEW_CODE}
              title="Live Preview · code_quest_academy.py"
              heightClass="h-72"
            />
          </div>
        </div>
      </section>

      {/* WHY CODE QUEST? */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-slate-200 dark:border-slate-800/80">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-mono uppercase tracking-wider text-[#059669] dark:text-[#5FFFA8]">
            Built For Every Learner
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A1931] dark:text-white mt-1">
            Why Code Quest?
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
            Designed to keep practical Python education open, engaging, and accessible to everyone.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {WHY_CODE_QUEST.map((reason) => (
            <div
              key={reason.title}
              className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] space-y-2.5"
            >
              <CheckCircle2 className="w-5 h-5 text-[#10B981]" />
              <h3 className="font-display text-base font-bold text-[#0A1931] dark:text-white">
                {reason.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {reason.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 30-Day Learning Roadmap */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-slate-200 dark:border-slate-800/80">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A1931] dark:text-white">
              The 30-Day Python Learning Roadmap
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
              All 9 structured modules live today as the core engine of Code Quest.
            </p>
          </div>
          <a
            href={SOURCE_REPOSITORY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-[#B48425] dark:text-[#E4BA5E] hover:underline inline-flex items-center gap-1.5"
          >
            View Source Repository
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {COURSE_MODULES.map((mod) => {
            const firstDayOfMod = Number(mod.days.match(/\d+/)?.[0] || 1);
            return (
              <button
                key={mod.index}
                type="button"
                onClick={() => openDay(firstDayOfMod)}
                className="text-left p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] hover:border-[#D4A84B]/70 transition-colors cursor-pointer group"
              >
                <p className="text-xs font-mono text-[#B48425] dark:text-[#E4BA5E]">
                  Module 0{mod.index} · {mod.days}
                </p>
                <h3 className="font-display text-lg font-bold text-[#0A1931] dark:text-white mt-1.5 group-hover:text-[#B48425] dark:group-hover:text-[#E4BA5E] transition-colors">
                  {mod.name}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                  {mod.focus}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* BUILT ON GREAT OPEN-SOURCE LEARNING RESOURCES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-slate-200 dark:border-slate-800/80">
        <div className="max-w-3xl mb-10">
          <p className="text-xs font-mono uppercase tracking-wider text-[#B48425] dark:text-[#E4BA5E] inline-flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5" />
            Open-Source Community Attribution
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A1931] dark:text-white mt-1">
            Built on Great Open-Source Learning Resources
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
            Our educational foundation draws inspiration from respected open-source Python projects. Original authors and applicable open-source licenses are always credited and respected.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {OPEN_SOURCE_INSPIRATIONS.map((src) => (
            <a
              key={src.project}
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] hover:border-[#D4A84B] transition-colors flex flex-col justify-between gap-3 group"
            >
              <div>
                <p className="text-xs font-mono text-[#059669] dark:text-[#5FFFA8]">{src.author}</p>
                <h3 className="font-display text-base font-bold text-[#0A1931] dark:text-white mt-0.5 group-hover:text-[#B48425] dark:group-hover:text-[#E4BA5E] inline-flex items-center gap-1.5">
                  {src.project}
                  <ExternalLink className="w-3.5 h-3.5 opacity-70" />
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                  {src.focus}
                </p>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Levels, Achievements & Live Student Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-slate-200 dark:border-slate-800/80">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Progression & Badges */}
          <div className="lg:col-span-7 space-y-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A1931] dark:text-white">
                Ranks & Unlockable Achievements
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
                Progress through six Python mastery ranks and collect milestone badges as you code.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {LEVELS.map((lvl) => (
                <div
                  key={lvl.name}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730]"
                >
                  <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    Rank {lvl.rank} · {lvl.minXp}+ XP
                  </p>
                  <p className="font-display text-sm font-bold text-[#0A1931] dark:text-white mt-1">
                    {lvl.name}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {ACHIEVEMENTS_CATALOG.slice(0, 6).map((ach) => {
                const Icon = ACHIEVEMENT_ICONS[ach.iconName];
                return (
                  <div
                    key={ach.key}
                    className="flex items-start gap-3.5 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730]"
                  >
                    <div className="p-2 rounded-lg bg-[#D4A84B]/15 text-[#B48425] dark:text-[#E4BA5E] shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0A1931] dark:text-white">
                        {ach.name}{' '}
                        <span className="font-mono text-xs text-[#059669] dark:text-[#5FFFA8]">
                          +{ach.xpReward} XP
                        </span>
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                        {ach.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Student Progress Showcase */}
          <div className="lg:col-span-5">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6">
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
                    Student Progress Showcase
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Top learners ranked by earned XP
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleNavigate('leaderboard')}
                  className="text-xs font-semibold text-[#B48425] dark:text-[#E4BA5E] hover:underline cursor-pointer"
                >
                  Full Leaderboard
                </button>
              </div>

              {leaderboard.length > 0 ? (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80 mt-2">
                  {leaderboard.slice(0, 6).map((entry, idx) => (
                    <div key={entry.uid} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-xs font-bold w-6 text-slate-500 tabular-nums">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0A1931] dark:text-white truncate">
                            {entry.displayName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {entry.currentLevel} · {entry.completedDaysCount}/30 days · {entry.currentStreak}d streak
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-sm font-semibold tabular-nums text-[#059669] dark:text-[#5FFFA8] shrink-0">
                        {entry.totalXp} XP
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-10 text-center space-y-3">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Be the first explorer on the live leaderboard!
                  </p>
                  <button
                    type="button"
                    onClick={handleStartFree}
                    className="px-4 py-2 rounded-lg bg-[#D4A84B] text-[#060E1F] text-xs font-semibold cursor-pointer"
                  >
                    Start Learning For Free
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-slate-200 dark:border-slate-800/80">
        <div className="mb-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A1931] dark:text-white">
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
            Everything you need to know about the curriculum, sandbox, and certification.
          </p>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
          {HOMEPAGE_FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="font-display text-base font-semibold text-[#0A1931] dark:text-white">
                    {faq.q}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180 text-[#D4A84B]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="pb-5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Final Promotional CTA Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 pt-4">
        <div className="rounded-2xl border border-[#D4A84B]/50 bg-[#0A1931] text-white p-8 sm:p-12 flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
            <img
              src={BRAND_LOGO_URL}
              alt="30 Days of Python Code Quest Emblem"
              className="w-20 h-20 rounded-full object-cover ring-2 ring-[#E4BA5E] shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="space-y-2">
              <p className="font-mono text-xs uppercase tracking-widest text-[#5FFFA8]">
                30 Days · 120 Planned Lessons · Countless Projects · One Coding Journey
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Code Quest — Your Future Starts With Python.
              </h2>
              <p className="text-sm text-slate-300 max-w-xl">
                We’re opening Code Quest for beta testing! Explore, learn, build real projects, and share your feedback as we continue expanding the platform—100% free.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleStartFree}
              className="px-6 py-3.5 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              Start Learning For Free
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('verify')}
              className="px-5 py-3.5 rounded-lg border border-slate-600 hover:border-[#5FFFA8] text-slate-100 font-semibold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4 text-[#5FFFA8]" />
              Verify a Certificate
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
