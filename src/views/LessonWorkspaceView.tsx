import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  Code2,
  ExternalLink,
  HelpCircle,
  MessageSquare,
  NotebookPen,
  Play,
} from 'lucide-react';
import { SOURCE_REPOSITORY_URL } from '../data/curriculum';
import { getExerciseTiersForDay } from '../data/multiTierExercises';
import { useApp } from '../context/AppContext';
import { PythonEditor } from '../components/PythonEditor';
import { CommunityQA } from '../components/CommunityQA';
import { computeQuizScore } from '../lib/gamification';
import { ACADEMY_DEEP_LINK_EVENT, DEEP_LINK_STORAGE_KEYS } from '../lib/academySearch';
import type { UnitTestSuiteResult } from '../lib/pythonSandbox';
import type { ExerciseTierKey } from '../types';

type LessonTab = 'lesson' | 'challenge' | 'quiz' | 'notes' | 'discussion';

export const LessonWorkspaceView: React.FC = () => {
  const {
    curriculum,
    customQuizzes,
    customExercises,
    selectedDay,
    openDay,
    setActiveView,
    progressMap,
    isDayUnlocked,
    completeActivity,
    logQuizAttempt,
    logCodingSubmission,
    toggleBookmark,
    saveNotes,
    firebaseUser,
    openAuthModal,
    discussions,
  } = useApp();

  const day = useMemo(
    () => curriculum.find((d) => d.dayNumber === selectedDay) || curriculum[0],
    [curriculum, selectedDay]
  );

  const progress = progressMap[day.dayNumber];
  const [activeTab, setActiveTab] = useState<LessonTab>('lesson');
  const [activeTier, setActiveTier] = useState<ExerciseTierKey>('tier1');
  const [externalCodeTrigger, setExternalCodeTrigger] = useState<{ code: string; nonce: number } | null>(null);

  // Quiz State
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  // Notes State
  const [notesDraft, setNotesDraft] = useState(progress?.notes || '');
  const [savingNotes, setSavingNotes] = useState(false);

  const exerciseTiers = useMemo(
    () => getExerciseTiersForDay(day, customExercises),
    [day, customExercises]
  );
  const currentTierSpec =
    exerciseTiers.find((t) => t.tier === activeTier) || exerciseTiers[0];

  // Check if an admin published a custom quiz for this day
  const activeDayQuiz = useMemo(() => {
    const custom = customQuizzes.find(
      (q) => q.scopeType === 'day' && q.dayNumber === day.dayNumber && q.questions.length > 0
    );
    if (custom) {
      return {
        title: custom.title,
        description: custom.description,
        passingScore: custom.passingScore || 70,
        xpReward: custom.xpReward || Math.max(25, Math.round(day.xpReward * 0.4)),
        timeLimitMinutes: custom.timeLimitMinutes || 0,
        questions: custom.questions,
        isCustom: true,
      };
    }
    const lessonXp = Math.round(day.xpReward * 0.3);
    return {
      title: `Day ${day.dayNumber} Knowledge Check`,
      description: 'Verify your understanding of today’s Python concepts.',
      passingScore: 70,
      xpReward: Math.max(20, day.xpReward - lessonXp),
      timeLimitMinutes: 0,
      questions: day.quiz,
      isCustom: false,
    };
  }, [customQuizzes, day]);

  useEffect(() => {
    let targetTab: LessonTab = 'lesson';
    try {
      const requested = window.sessionStorage.getItem(DEEP_LINK_STORAGE_KEYS.lessonTab);
      if (requested === 'challenge' || requested === 'lesson') {
        window.sessionStorage.removeItem(DEEP_LINK_STORAGE_KEYS.lessonTab);
        targetTab = requested;
      }
    } catch {
      // Ignore storage errors
    }
    setActiveTab(targetTab);
    setActiveTier('tier1');
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setExternalCodeTrigger(null);
    setNotesDraft(progressMap[selectedDay]?.notes || '');
    setSecondsLeft(null);
  }, [selectedDay]);

  useEffect(() => {
    const consumeDeepLink = () => {
      try {
        const requested = window.sessionStorage.getItem(DEEP_LINK_STORAGE_KEYS.lessonTab);
        if (requested === 'challenge' || requested === 'lesson') {
          window.sessionStorage.removeItem(DEEP_LINK_STORAGE_KEYS.lessonTab);
          setActiveTab(requested);
        }
      } catch {
        // Ignore storage errors
      }
    };
    window.addEventListener(ACADEMY_DEEP_LINK_EVENT, consumeDeepLink);
    return () => window.removeEventListener(ACADEMY_DEEP_LINK_EVENT, consumeDeepLink);
  }, []);

  useEffect(() => {
    setNotesDraft(progress?.notes || '');
  }, [progress?.notes]);

  // Optional countdown timer for timed custom quizzes
  useEffect(() => {
    if (activeTab !== 'quiz' || quizSubmitted || !activeDayQuiz.timeLimitMinutes) {
      return;
    }
    if (secondsLeft === null) {
      setSecondsLeft(activeDayQuiz.timeLimitMinutes * 60);
      return;
    }
    if (secondsLeft <= 0) {
      void finalizeQuizSubmission();
      return;
    }
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTab, quizSubmitted, activeDayQuiz.timeLimitMinutes, secondsLeft]);

  const dayDiscussionsCount = useMemo(
    () => discussions.filter((d) => d.dayNumber === day.dayNumber).length,
    [discussions, day.dayNumber]
  );

  const lessonXp = Math.round(day.xpReward * 0.3);

  const handleLoadExampleInEditor = (code: string) => {
    setActiveTab('challenge');
    setExternalCodeTrigger({ code, nonce: Date.now() });
  };

  const handleMarkLessonRead = async () => {
    await completeActivity(day.dayNumber, 'lesson', lessonXp);
  };

  const handleUnitTestsCompleted = async (result: UnitTestSuiteResult, code: string) => {
    const status = result.error ? 'error' : result.passed ? 'passed' : 'failed';
    await logCodingSubmission(
      day.dayNumber,
      `${currentTierSpec.label}: ${currentTierSpec.title}`,
      code,
      status,
      result.stdout || result.error || `${result.passedCount}/${result.totalCount} tests passed`
    );
    if (result.passed) {
      await completeActivity(day.dayNumber, currentTierSpec.tier, currentTierSpec.xpReward);
    }
  };

  const finalizeQuizSubmission = async () => {
    if (quizSubmitted) return;
    const total = activeDayQuiz.questions.length;
    let correct = 0;
    activeDayQuiz.questions.forEach((q) => {
      if (selectedAnswers[q.id] === q.correctIndex) correct += 1;
    });
    const { percentage, passed } = computeQuizScore(correct, total, activeDayQuiz.passingScore);
    setQuizSubmitted(true);
    await logQuizAttempt(day.dayNumber, percentage, total, passed);
    if (passed) {
      await completeActivity(day.dayNumber, 'quiz', activeDayQuiz.xpReward, percentage);
    }
  };

  const handleQuizSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await finalizeQuizSubmission();
  };

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      await saveNotes(day.dayNumber, notesDraft);
    } finally {
      setSavingNotes(false);
    }
  };

  const pct = progress?.completionPercentage ?? 0;
  const canOpenNext = day.dayNumber < 30 && isDayUnlocked(day.dayNumber + 1);
  const tiersCompletedCount = [
    Boolean(progress?.tier1Passed || progress?.challengePassed),
    Boolean(progress?.tier2Passed),
    Boolean(progress?.tier3Passed),
  ].filter(Boolean).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Breadcrumb & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setActiveView('map')}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#B48425] dark:hover:text-[#E4BA5E] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Mission Map
        </button>

        <div className="flex items-center gap-3">
          <a
            href={`${SOURCE_REPOSITORY_URL}/tree/master/${day.githubPath}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-[#B48425] dark:hover:text-[#E4BA5E] inline-flex items-center gap-1"
          >
            Original GitHub Day {day.dayNumber}
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <button
            type="button"
            onClick={() => void toggleBookmark(day.dayNumber)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
              progress?.bookmarked
                ? 'border-[#D4A84B] bg-[#D4A84B]/15 text-[#B48425] dark:text-[#E4BA5E]'
                : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${progress?.bookmarked ? 'fill-current' : ''}`} />
            {progress?.bookmarked ? 'Bookmarked' : 'Bookmark'}
          </button>
        </div>
      </div>

      {/* Mission Header */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs font-mono text-[#B48425] dark:text-[#E4BA5E]">
              Day {String(day.dayNumber).padStart(2, '0')} · Module {day.moduleIndex}: {day.moduleName} ·{' '}
              <span className="capitalize">{day.difficulty}</span> · {day.xpReward}+ XP
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A1931] dark:text-white">
              {day.title}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-3xl">
              {day.description}
            </p>
          </div>

          <div className="lg:w-72 shrink-0 space-y-2.5 p-4 rounded-lg bg-slate-50 dark:bg-[#081226] border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#0A1931] dark:text-white">Mission Progress</span>
              <span className="font-mono font-bold tabular-nums text-[#059669] dark:text-[#5FFFA8]">
                {pct}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#D4A84B] to-[#5FFFA8] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-1 pt-1 text-[11px]">
              <span className={progress?.lessonRead ? 'text-[#059669] dark:text-[#5FFFA8] font-medium' : 'text-slate-500'}>
                {progress?.lessonRead ? '✓' : '○'} Lesson
              </span>
              <span className={progress?.challengePassed ? 'text-[#059669] dark:text-[#5FFFA8] font-medium' : 'text-slate-500'}>
                {progress?.challengePassed ? '✓' : '○'} Code ({tiersCompletedCount}/3)
              </span>
              <span className={progress?.quizPassed ? 'text-[#059669] dark:text-[#5FFFA8] font-medium' : 'text-slate-500'}>
                {progress?.quizPassed ? '✓' : '○'} Quiz
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Sign-in Prompt Banner if Guest */}
      {!firebaseUser && (
        <div className="rounded-xl border border-[#D4A84B]/40 bg-[#D4A84B]/10 p-4 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[#0A1931] dark:text-slate-100">
            You can study lessons and run Python unit tests right now. Sign in to save XP, cloud code drafts, streaks, and badges.
          </p>
          <button
            type="button"
            onClick={openAuthModal}
            className="px-4 py-2 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Sign In / Register
          </button>
        </div>
      )}

      {/* Workspace Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200 dark:border-slate-800">
        {(
          [
            { id: 'lesson', label: 'Lesson & Examples', icon: BookOpen },
            { id: 'challenge', label: `3-Tier Coding (${tiersCompletedCount}/3)`, icon: Code2 },
            { id: 'quiz', label: 'Knowledge Quiz', icon: HelpCircle },
            { id: 'notes', label: 'Study Notes', icon: NotebookPen },
            { id: 'discussion', label: `Community Q&A (${dayDiscussionsCount})`, icon: MessageSquare },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 text-sm font-medium flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'border-[#D4A84B] text-[#B48425] dark:text-[#E4BA5E]'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-[#0A1931] dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Lesson & Examples */}
      {activeTab === 'lesson' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-8">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-3">
              <h2 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
                Learning Objectives
              </h2>
              <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                {day.objectives.map((obj) => (
                  <li key={obj} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
                Lesson Briefing
              </h2>
              <div className="space-y-4 text-sm sm:text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {day.explanation}
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
                Python Code Examples
              </h2>
              {day.examples.map((ex) => (
                <div
                  key={ex.title}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#0A1428] text-slate-100 overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-slate-800 bg-[#071022] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-white">{ex.title}</p>
                      <p className="text-xs text-slate-400">{ex.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLoadExampleInEditor(ex.code)}
                      className="px-3 py-1.5 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Try in Editor
                    </button>
                  </div>
                  <pre className="p-4 text-xs sm:text-sm font-mono text-slate-200 overflow-x-auto leading-relaxed">
                    {ex.code}
                  </pre>
                </div>
              ))}
            </div>
          </div>

          <aside className="lg:col-span-4 space-y-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-4">
              <h3 className="font-display text-base font-bold text-[#0A1931] dark:text-white">
                Practical Exercises
              </h3>
              <ol className="space-y-3 text-sm text-slate-600 dark:text-slate-300 list-decimal list-inside">
                {day.practicalExercises.map((ex) => (
                  <li key={ex} className="leading-relaxed">
                    {ex}
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-4">
              <h3 className="font-display text-base font-bold text-[#0A1931] dark:text-white">
                Final Daily Mission
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {day.finalMission}
              </p>

              <div className="pt-2 space-y-2.5">
                <button
                  type="button"
                  onClick={() => void handleMarkLessonRead()}
                  className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    progress?.lessonRead
                      ? 'bg-[#10B981]/15 text-[#059669] dark:text-[#5FFFA8]'
                      : 'bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F]'
                  }`}
                >
                  {progress?.lessonRead
                    ? '✓ Lesson Briefing Completed'
                    : `Complete Briefing (+${lessonXp} XP)`}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('challenge')}
                  className="w-full py-2.5 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-[#0A1931] dark:text-slate-100 hover:border-[#D4A84B] transition-colors cursor-pointer"
                >
                  Proceed to 3-Tier Challenges →
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Tab 2: 3-Tier Unit-Tested Coding Challenges */}
      {activeTab === 'challenge' && (
        <div className="space-y-6">
          {/* Tier Switcher */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {exerciseTiers.map((tier) => {
              const isSelected = activeTier === tier.tier;
              const isSolved =
                (tier.tier === 'tier1' && Boolean(progress?.tier1Passed || progress?.challengePassed)) ||
                (tier.tier === 'tier2' && Boolean(progress?.tier2Passed)) ||
                (tier.tier === 'tier3' && Boolean(progress?.tier3Passed));
              return (
                <button
                  key={tier.tier}
                  type="button"
                  onClick={() => setActiveTier(tier.tier)}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#D4A84B] bg-[#D4A84B]/10 dark:bg-[#112447]'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-[#B48425] dark:text-[#E4BA5E]">
                      {tier.label}
                    </span>
                    {isSolved ? (
                      <span className="text-[#059669] dark:text-[#5FFFA8] font-semibold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Solved
                      </span>
                    ) : (
                      <span className="font-mono text-slate-500 tabular-nums">+{tier.xpReward} XP</span>
                    )}
                  </div>
                  <p className="font-display font-bold text-sm text-[#0A1931] dark:text-white mt-1.5 truncate">
                    {tier.title}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {tier.testCases.length} automated unit tests (incl. hidden checks)
                  </p>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-mono text-[#B48425] dark:text-[#E4BA5E]">
                  {currentTierSpec.label} · +{currentTierSpec.xpReward} XP · Real Unit-Test Grading
                </p>
                <h2 className="font-display text-xl font-bold text-[#0A1931] dark:text-white mt-0.5">
                  {currentTierSpec.title}
                </h2>
              </div>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {currentTierSpec.instructions}
            </p>
            {currentTierSpec.expectedOutput && (
              <div className="pt-1">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Reference Output:
                </p>
                <pre className="p-3 rounded-lg bg-slate-100 dark:bg-[#071022] border border-slate-200 dark:border-slate-800 font-mono text-xs text-[#0A1931] dark:text-[#E4BA5E]">
                  {currentTierSpec.expectedOutput}
                </pre>
              </div>
            )}
          </div>

          <PythonEditor
            key={`day_${day.dayNumber}_${currentTierSpec.tier}`}
            initialCode={currentTierSpec.starterCode}
            title={`Day ${day.dayNumber} · ${currentTierSpec.tier}.py`}
            testCases={currentTierSpec.testCases}
            serverAssessment={{
              assessmentType: 'day-tier',
              targetId: String(day.dayNumber),
              tier: currentTierSpec.tier,
            }}
            draftScopeKey={`day_${day.dayNumber}_${currentTierSpec.tier}`}
            hint={currentTierSpec.hint}
            heightClass="h-80"
            externalCodeTrigger={externalCodeTrigger}
            onUnitTestsCompleted={(res, code) => void handleUnitTestsCompleted(res, code)}
          />
        </div>
      )}

      {/* Tab 3: Knowledge-Check Quiz (supports Custom Admin Quizzes & Optional Timer) */}
      {activeTab === 'quiz' && (
        <form onSubmit={(e) => void handleQuizSubmit(e)} className="max-w-3xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[#0A1931] dark:text-white">
                {activeDayQuiz.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Score {activeDayQuiz.passingScore}% or higher to pass and claim +{activeDayQuiz.xpReward} XP.
                {progress?.quizBestScore ? ` Best score: ${progress.quizBestScore}%` : ''}
              </p>
            </div>

            <div className="flex items-center gap-3">
              {secondsLeft !== null && !quizSubmitted && (
                <span className="px-3 py-1.5 rounded-lg border border-[#D4A84B]/60 font-mono text-xs font-semibold text-[#B48425] dark:text-[#E4BA5E] inline-flex items-center gap-1.5 tabular-nums">
                  <Clock className="w-3.5 h-3.5" />
                  {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
                </span>
              )}

              {quizSubmitted && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAnswers({});
                    setQuizSubmitted(false);
                    setSecondsLeft(
                      activeDayQuiz.timeLimitMinutes ? activeDayQuiz.timeLimitMinutes * 60 : null
                    );
                  }}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Retake Quiz
                </button>
              )}
            </div>
          </div>

          {activeDayQuiz.questions.map((q, qIdx) => {
            const chosen = selectedAnswers[q.id];
            const isCorrect = chosen === q.correctIndex;
            return (
              <div
                key={q.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-4"
              >
                <p className="font-display text-base font-semibold text-[#0A1931] dark:text-white">
                  {qIdx + 1}. {q.question}
                </p>

                {q.codeSnippet && (
                  <pre className="p-3.5 rounded-lg bg-[#050B18] border border-slate-800 font-mono text-xs text-[#5FFFA8] overflow-x-auto">
                    {q.codeSnippet}
                  </pre>
                )}

                <div className="space-y-2.5">
                  {q.options.map((opt, optIdx) => {
                    const checked = chosen === optIdx;
                    let stateClasses =
                      'border-slate-200 dark:border-slate-800 hover:border-[#D4A84B]/60';
                    if (quizSubmitted) {
                      if (optIdx === q.correctIndex) {
                        stateClasses =
                          'border-[#10B981] bg-emerald-50/70 dark:bg-emerald-950/30 text-[#065F46] dark:text-[#5FFFA8]';
                      } else if (checked && !isCorrect) {
                        stateClasses =
                          'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300';
                      }
                    } else if (checked) {
                      stateClasses = 'border-[#D4A84B] bg-[#D4A84B]/10';
                    }

                    return (
                      <label
                        key={`${q.id}_${optIdx}`}
                        className={`flex items-center gap-3 p-3.5 rounded-lg border text-sm transition-colors cursor-pointer ${stateClasses}`}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          checked={checked}
                          disabled={quizSubmitted}
                          onChange={() =>
                            setSelectedAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                          }
                          className="accent-[#D4A84B]"
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>

                {quizSubmitted && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span className="font-semibold">Explanation:</span> {q.explanation}
                  </p>
                )}
              </div>
            );
          })}

          {!quizSubmitted && (
            <button
              type="submit"
              disabled={Object.keys(selectedAnswers).length < activeDayQuiz.questions.length}
              className="px-6 py-3 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] font-semibold text-sm disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            >
              Submit Answers
            </button>
          )}
        </form>
      )}

      {/* Tab 4: Study Notes */}
      {activeTab === 'notes' && (
        <div className="max-w-3xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
              Personal Study Notes · Day {day.dayNumber}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Jot down key syntax takeaways, edge cases, or questions. Synced privately to your account.
            </p>
          </div>
          <textarea
            rows={8}
            value={notesDraft}
            onChange={(e) => setNotesDraft(e.target.value)}
            placeholder="Write your Python notes for this lesson..."
            className="w-full p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#071022] text-sm text-[#0A1931] dark:text-slate-100 focus:outline-none focus:border-[#D4A84B]"
          />
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {notesDraft.length} / 5000 chars
            </span>
            <button
              type="button"
              disabled={savingNotes}
              onClick={() => void handleSaveNotes()}
              className="px-5 py-2.5 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {savingNotes ? 'Saving...' : 'Save Notes'}
            </button>
          </div>
        </div>
      )}

      {/* Tab 5: Upgraded Threaded Community Q&A */}
      {activeTab === 'discussion' && <CommunityQA dayNumber={day.dayNumber} />}

      {/* Bottom Day-to-Day Navigation */}
      <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
        <button
          type="button"
          disabled={day.dayNumber <= 1}
          onClick={() => openDay(day.dayNumber - 1)}
          className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:border-[#D4A84B] disabled:opacity-40 inline-flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed"
        >
          <ArrowLeft className="w-4 h-4" />
          Previous Day
        </button>

        {day.dayNumber < 30 ? (
          <button
            type="button"
            disabled={!canOpenNext}
            onClick={() => openDay(day.dayNumber + 1)}
            className="px-5 py-2.5 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-sm font-semibold disabled:opacity-40 inline-flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed"
          >
            {canOpenNext
              ? `Next: Day ${day.dayNumber + 1}`
              : `Complete Day ${day.dayNumber} to Unlock Day ${day.dayNumber + 1}`}
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setActiveView('capstone')}
            className="px-5 py-2.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            Launch Final Capstone & Certificate
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
