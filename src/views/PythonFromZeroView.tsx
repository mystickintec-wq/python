import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  HelpCircle,
  Lightbulb,
  Sparkles,
  Trophy,
  Wrench,
} from 'lucide-react';
import { PythonEditor } from '../components/PythonEditor';
import { useApp } from '../context/AppContext';
import {
  BEGINNER_ROADMAP_30,
  BEGINNER_ROADMAP_SOURCE_URL,
} from '../data/beginnerRoadmap30';
import { BRAND_LOGO_URL } from '../data/curriculum';
import {
  PYTHON_FROM_ZERO_LESSONS,
  PYTHON_FROM_ZERO_LEVELS,
} from '../data/pythonFromZero';
import { ACADEMY_DEEP_LINK_EVENT, DEEP_LINK_STORAGE_KEYS } from '../lib/academySearch';
import type { QuizQuestion } from '../types';

const LOCAL_ZERO_PROGRESS_KEY = 'cq_zero_completed_v1';

function readLocalCompletedKeys(): string[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_ZERO_PROGRESS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveLocalCompletedKey(key: string): string[] {
  const current = new Set(readLocalCompletedKeys());
  current.add(key);
  const next = Array.from(current);
  try {
    window.localStorage.setItem(LOCAL_ZERO_PROGRESS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

interface InlineQuizProps {
  quizKey: string;
  questions: QuizQuestion[];
  alreadyPassed: boolean;
  xpReward: number;
  onPass: () => void;
}

const InlineBeginnerQuiz: React.FC<InlineQuizProps> = ({
  quizKey,
  questions,
  alreadyPassed,
  xpReward,
  onPass,
}) => {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const correctCount = questions.reduce(
    (acc, q) => acc + (answers[q.id] === q.correctIndex ? 1 : 0),
    0
  );
  const passed = submitted && correctCount >= Math.ceil(questions.length * 0.65);

  const handleSubmit = () => {
    setSubmitted(true);
    if (correctCount >= Math.ceil(questions.length * 0.65)) {
      onPass();
    }
  };

  return (
    <div
      key={quizKey}
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[#0A1931] dark:text-white inline-flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[#D4A84B]" />
            Knowledge Check Quiz
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Verify your understanding with instant explanations · +{xpReward} XP on pass
          </p>
        </div>
        {alreadyPassed && (
          <span className="text-xs font-semibold text-[#059669] dark:text-[#5FFFA8] inline-flex items-center gap-1">
            <CheckCircle2 className="w-4 h-4" /> Quiz Completed
          </span>
        )}
      </div>

      <div className="space-y-5">
        {questions.map((q, qIdx) => {
          const picked = answers[q.id];
          return (
            <div key={q.id} className="space-y-2.5">
              <p className="text-sm font-semibold text-[#0A1931] dark:text-slate-100">
                {qIdx + 1}. {q.question}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {q.options.map((opt, optIdx) => {
                  const isPicked = picked === optIdx;
                  const isRight = submitted && optIdx === q.correctIndex;
                  const isWrongPick = submitted && isPicked && optIdx !== q.correctIndex;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        setAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                        if (submitted) setSubmitted(false);
                      }}
                      className={`text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                        isRight
                          ? 'border-[#10B981] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-[#5FFFA8] font-semibold'
                          : isWrongPick
                          ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300'
                          : isPicked
                          ? 'border-[#D4A84B] bg-[#D4A84B]/15 text-[#0A1931] dark:text-white font-semibold'
                          : 'border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#071022] text-slate-700 dark:text-slate-300 hover:border-[#D4A84B]/60'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {submitted && (
                <p className="text-xs text-slate-600 dark:text-slate-400 pt-0.5">
                  <strong className="text-[#0A1931] dark:text-slate-200">Explanation:</strong>{' '}
                  {q.explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs">
          {submitted ? (
            passed ? (
              <span className="font-semibold text-[#059669] dark:text-[#5FFFA8]">
                Passed! {correctCount} / {questions.length} correct.
              </span>
            ) : (
              <span className="font-semibold text-amber-600 dark:text-amber-400">
                Score: {correctCount} / {questions.length}. Review the explanations and try again!
              </span>
            )
          ) : (
            <span className="text-slate-500 dark:text-slate-400">
              Answered {Object.keys(answers).length} / {questions.length} questions
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={Object.keys(answers).length < questions.length}
          onClick={handleSubmit}
          className="px-4 py-2 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] font-semibold text-xs disabled:opacity-50 cursor-pointer"
        >
          Check Answers
        </button>
      </div>
    </div>
  );
};

export const PythonFromZeroView: React.FC = () => {
  const { setActiveView, openDay, xpTransactions, awardBonusXp, firebaseUser, notify } = useApp();

  const [tab, setTab] = useState<'course' | 'roadmap'>(() => {
    try {
      const requested = window.sessionStorage.getItem('cq_zero_initial_tab');
      if (requested === 'roadmap' || requested === 'course') {
        window.sessionStorage.removeItem('cq_zero_initial_tab');
        return requested;
      }
    } catch {
      // Ignore storage access errors
    }
    return 'course';
  });
  const [selectedLevel, setSelectedLevel] = useState<number>(1);
  const [selectedLessonId, setSelectedLessonId] = useState<string>(PYTHON_FROM_ZERO_LESSONS[0].id);
  const [selectedRoadmapDay, setSelectedRoadmapDay] = useState<number>(1);
  const [editorOverrideCode, setEditorOverrideCode] = useState<string | null>(null);
  const [localDoneKeys, setLocalDoneKeys] = useState<string[]>(() => readLocalCompletedKeys());

  useEffect(() => {
    const consumeDeepLink = () => {
      try {
        const targetLessonId = window.sessionStorage.getItem(DEEP_LINK_STORAGE_KEYS.zeroLesson);
        if (targetLessonId) {
          window.sessionStorage.removeItem(DEEP_LINK_STORAGE_KEYS.zeroLesson);
          const match = PYTHON_FROM_ZERO_LESSONS.find((l) => l.id === targetLessonId);
          if (match) {
            setTab('course');
            setSelectedLessonId(match.id);
            setSelectedLevel(match.levelNumber);
            setEditorOverrideCode(null);
            return;
          }
        }

        const targetRoadmapRaw = window.sessionStorage.getItem(
          DEEP_LINK_STORAGE_KEYS.zeroRoadmapDay
        );
        if (targetRoadmapRaw) {
          window.sessionStorage.removeItem(DEEP_LINK_STORAGE_KEYS.zeroRoadmapDay);
          const dayNum = Number(targetRoadmapRaw);
          if (Number.isInteger(dayNum) && BEGINNER_ROADMAP_30.some((d) => d.day === dayNum)) {
            setTab('roadmap');
            setSelectedRoadmapDay(dayNum);
            setEditorOverrideCode(null);
          }
        }
      } catch {
        // Ignore storage access errors
      }
    };

    consumeDeepLink();
    window.addEventListener(ACADEMY_DEEP_LINK_EVENT, consumeDeepLink);
    return () => window.removeEventListener(ACADEMY_DEEP_LINK_EVENT, consumeDeepLink);
  }, []);

  const completedKeys = useMemo(() => {
    const set = new Set<string>(localDoneKeys);
    xpTransactions.forEach((t) => set.add(t.sourceKey));
    return set;
  }, [localDoneKeys, xpTransactions]);

  const markCompletedAndAward = async (sourceKey: string, reason: string, xp: number) => {
    const alreadyDone = completedKeys.has(sourceKey);
    const updated = saveLocalCompletedKey(sourceKey);
    setLocalDoneKeys(updated);
    if (firebaseUser) {
      await awardBonusXp(sourceKey, reason, xp);
    } else if (!alreadyDone) {
      notify(
        'Milestone Completed Locally!',
        `Sign in anytime to save +${xp} XP permanently to your account.`,
        'success'
      );
    }
  };

  const activeLesson =
    PYTHON_FROM_ZERO_LESSONS.find((l) => l.id === selectedLessonId) || PYTHON_FROM_ZERO_LESSONS[0];
  const activeLessonIndex = PYTHON_FROM_ZERO_LESSONS.findIndex((l) => l.id === activeLesson.id);

  const activeRoadmapDayObj =
    BEGINNER_ROADMAP_30.find((d) => d.day === selectedRoadmapDay) || BEGINNER_ROADMAP_30[0];

  const completedLessonsCount = useMemo(
    () =>
      PYTHON_FROM_ZERO_LESSONS.filter(
        (l) => completedKeys.has(`zero_ex_${l.id}`) || completedKeys.has(`zero_quiz_${l.id}`)
      ).length,
    [completedKeys]
  );

  const completedRoadmapCount = useMemo(
    () =>
      BEGINNER_ROADMAP_30.filter(
        (d) => completedKeys.has(`bmap_ex_${d.day}`) || completedKeys.has(`bmap_quiz_${d.day}`)
      ).length,
    [completedKeys]
  );

  const selectLesson = (lessonId: string) => {
    const target = PYTHON_FROM_ZERO_LESSONS.find((l) => l.id === lessonId);
    if (!target) return;
    setSelectedLessonId(target.id);
    setSelectedLevel(target.levelNumber);
    setEditorOverrideCode(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectRoadmap = (day: number) => {
    setSelectedRoadmapDay(day);
    setEditorOverrideCode(null);
  };

  const roadmapPhases = useMemo(() => {
    const grouped = new Map<string, typeof BEGINNER_ROADMAP_30>();
    BEGINNER_ROADMAP_30.forEach((d) => {
      const list = grouped.get(d.phase) || [];
      list.push(d);
      grouped.set(d.phase, list);
    });
    return Array.from(grouped.entries());
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-6 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setActiveView('academy')}
            className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-[#B48425] dark:hover:text-[#E4BA5E] inline-flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Python Academy Pathways
          </button>
          <div className="flex items-center gap-3.5">
            <img
              src={BRAND_LOGO_URL}
              alt="Python From Zero logo"
              className="w-11 h-11 rounded-full object-cover ring-2 ring-[#D4A84B]/60 shrink-0"
              referrerPolicy="no-referrer"
            />
            <div>
              <p className="text-xs font-mono font-semibold text-[#059669] dark:text-[#5FFFA8]">
                Pathway 01 · Absolute Beginners · 100% Free
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A1931] dark:text-white">
                Python From Zero — Complete Beginner’s Journey
              </h1>
            </div>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#0D1C38] border border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              setTab('course');
              setEditorOverrideCode(null);
            }}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'course'
                ? 'bg-[#D4A84B] text-[#060E1F]'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#0A1931] dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            8-Level Course ({completedLessonsCount}/{PYTHON_FROM_ZERO_LESSONS.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('roadmap');
              setEditorOverrideCode(null);
            }}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'roadmap'
                ? 'bg-[#D4A84B] text-[#060E1F]'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#0A1931] dark:hover:text-white'
            }`}
          >
            <Calendar className="w-4 h-4" />
            30-Day Beginner Roadmap ({completedRoadmapCount}/30)
          </button>
        </div>
      </div>

      {tab === 'course' ? (
        /* ==================== TAB 1: 8-LEVEL COMPLETE BEGINNER COURSE ==================== */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left Level & Lesson Navigator */}
          <aside className="lg:col-span-4 space-y-3">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#0A1931] dark:text-white">
                  Course Progress
                </span>
                <span className="font-mono font-bold text-[#059669] dark:text-[#5FFFA8] tabular-nums">
                  {completedLessonsCount} / {PYTHON_FROM_ZERO_LESSONS.length}
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-[#10B981] rounded-full transition-all"
                  style={{
                    width: `${Math.round(
                      (completedLessonsCount / PYTHON_FROM_ZERO_LESSONS.length) * 100
                    )}%`,
                  }}
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Complete coding exercises and quizzes across all 8 levels to earn XP and prepare for 30-Day Python Max.
              </p>
            </div>

            <div className="space-y-2">
              {PYTHON_FROM_ZERO_LEVELS.map((lvl) => {
                const levelLessons = PYTHON_FROM_ZERO_LESSONS.filter(
                  (l) => l.levelNumber === lvl.levelNumber
                );
                const isExpanded = selectedLevel === lvl.levelNumber;
                const levelCompletedCount = levelLessons.filter(
                  (l) => completedKeys.has(`zero_ex_${l.id}`) || completedKeys.has(`zero_quiz_${l.id}`)
                ).length;

                return (
                  <div
                    key={lvl.levelNumber}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedLevel(lvl.levelNumber)}
                      className={`w-full text-left px-4 py-3 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        isExpanded
                          ? 'bg-[#D4A84B]/10 dark:bg-[#112447]'
                          : 'hover:bg-slate-50 dark:hover:bg-[#112447]/60'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-mono text-[#B48425] dark:text-[#E4BA5E] tabular-nums">
                          Level {lvl.levelNumber} · {levelCompletedCount}/{levelLessons.length} done
                        </p>
                        <p className="font-display text-sm font-bold text-[#0A1931] dark:text-white truncate">
                          {lvl.title}
                        </p>
                      </div>
                      <ChevronRight
                        className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                          isExpanded ? 'rotate-90 text-[#D4A84B]' : ''
                        }`}
                      />
                    </button>

                    {isExpanded && (
                      <div className="border-t border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/80">
                        {levelLessons.map((lesson) => {
                          const isCurrent = lesson.id === activeLesson.id;
                          const exDone = completedKeys.has(`zero_ex_${lesson.id}`);
                          const qDone = completedKeys.has(`zero_quiz_${lesson.id}`);
                          return (
                            <button
                              key={lesson.id}
                              type="button"
                              onClick={() => selectLesson(lesson.id)}
                              className={`w-full text-left px-4 py-3 text-xs transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                                isCurrent
                                  ? 'bg-[#0A1931] text-white'
                                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#112447]'
                              }`}
                            >
                              <div className="space-y-0.5">
                                <p className="font-semibold leading-snug">
                                  {lesson.lessonNumber}. {lesson.title}
                                </p>
                                <p
                                  className={`text-[11px] ${
                                    isCurrent ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                                  }`}
                                >
                                  ~{lesson.estimatedMinutes} min · +{lesson.xpReward} XP
                                </p>
                              </div>
                              {(exDone || qDone) && (
                                <CheckCircle2
                                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                                    isCurrent ? 'text-[#5FFFA8]' : 'text-[#059669] dark:text-[#5FFFA8]'
                                  }`}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Right Interactive Lesson Workspace */}
          <div className="lg:col-span-8 space-y-6">
            {/* Lesson Briefing Card */}
            <article className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-bold text-[#B48425] dark:text-[#E4BA5E]">
                      Level {activeLesson.levelNumber} · Lesson {activeLesson.lessonNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="w-3.5 h-3.5" /> ~{activeLesson.estimatedMinutes} min
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold text-[#059669] dark:text-[#5FFFA8]">
                      +{activeLesson.xpReward} XP
                    </span>
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A1931] dark:text-white">
                    {activeLesson.title}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeLesson.summary}
                  </p>
                </div>

                {activeLesson.bridgeToMaxDay && (
                  <button
                    type="button"
                    onClick={() => openDay(activeLesson.bridgeToMaxDay!)}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#D4A84B] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    Already know this? 30-Day Max Day {activeLesson.bridgeToMaxDay}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Plain-English Analogy */}
              <div className="rounded-xl bg-slate-50 dark:bg-[#071022] border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
                <p className="text-xs font-semibold text-[#B48425] dark:text-[#E4BA5E] inline-flex items-center gap-1.5">
                  <Lightbulb className="w-3.5 h-3.5" /> Plain-English Mental Model
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {activeLesson.analogy}
                </p>
              </div>

              {/* Objectives & Topics */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <h3 className="font-display text-sm font-bold text-[#0A1931] dark:text-white">
                    Learning Objectives
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    {activeLesson.objectives.map((obj) => (
                      <li key={obj} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-2">
                  <h3 className="font-display text-sm font-bold text-[#0A1931] dark:text-white">
                    Topics Covered
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeLesson.topicsCovered.join(' · ')}
                  </p>
                </div>
              </div>

              {/* Step-by-step Explanation */}
              <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <h3 className="font-display text-base font-bold text-[#0A1931] dark:text-white">
                  Step-by-Step Explanation
                </h3>
                {activeLesson.explanation.map((para, idx) => (
                  <p
                    key={idx}
                    className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed"
                  >
                    {para}
                  </p>
                ))}
              </div>

              {/* Runnable Examples */}
              <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                <h3 className="font-display text-base font-bold text-[#0A1931] dark:text-white">
                  Worked Code Examples
                </h3>
                <div className="grid grid-cols-1 gap-4">
                  {activeLesson.examples.map((ex) => (
                    <div
                      key={ex.title}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#071022] overflow-hidden"
                    >
                      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-[#0A1931] dark:text-white">
                            {ex.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {ex.description}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditorOverrideCode(ex.code)}
                          className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 hover:border-[#D4A84B] text-[11px] font-semibold text-[#B48425] dark:text-[#E4BA5E] cursor-pointer"
                        >
                          Try in Editor Below
                        </button>
                      </div>
                      <pre className="p-4 text-xs font-mono text-slate-800 dark:text-slate-200 overflow-x-auto leading-relaxed">
                        {ex.code}
                      </pre>
                    </div>
                  ))}
                </div>
              </div>
            </article>

            {/* Hands-on Exercise in Built-in Python IDE */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
                    Hands-On Exercise: {activeLesson.exerciseTitle}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    {activeLesson.exercisePrompt}
                  </p>
                </div>
                {completedKeys.has(`zero_ex_${activeLesson.id}`) && (
                  <span className="text-xs font-semibold text-[#059669] dark:text-[#5FFFA8] inline-flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Exercise Passed
                  </span>
                )}
              </div>

              {editorOverrideCode && (
                <div className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-[#D4A84B]/10 border border-[#D4A84B]/40 text-[#0A1931] dark:text-slate-200">
                  <span>Currently trying a worked example in the editor.</span>
                  <button
                    type="button"
                    onClick={() => setEditorOverrideCode(null)}
                    className="font-semibold text-[#B48425] dark:text-[#E4BA5E] hover:underline cursor-pointer"
                  >
                    Restore Exercise Starter Code
                  </button>
                </div>
              )}

              <PythonEditor
                key={`${activeLesson.id}_${editorOverrideCode ? 'example' : 'exercise'}`}
                title={`Level ${activeLesson.levelNumber} · ${activeLesson.exerciseTitle}`}
                initialCode={editorOverrideCode ?? activeLesson.starterCode}
                hint={activeLesson.hint}
                testCases={editorOverrideCode ? undefined : activeLesson.testCases}
                draftScopeKey={editorOverrideCode ? undefined : `zero_${activeLesson.id}`}
                heightClass="h-64"
                submitLabel="Run & Verify Exercise"
                onUnitTestsCompleted={(res) => {
                  if (res.passed) {
                    void markCompletedAndAward(
                      `zero_ex_${activeLesson.id}`,
                      `Python From Zero L${activeLesson.levelNumber} Exercise: ${activeLesson.exerciseTitle}`,
                      activeLesson.xpReward
                    );
                  }
                }}
              />
            </div>

            {/* Interactive Knowledge Check Quiz */}
            <InlineBeginnerQuiz
              quizKey={`quiz_${activeLesson.id}`}
              questions={activeLesson.quiz}
              alreadyPassed={completedKeys.has(`zero_quiz_${activeLesson.id}`)}
              xpReward={25}
              onPass={() => {
                void markCompletedAndAward(
                  `zero_quiz_${activeLesson.id}`,
                  `Python From Zero L${activeLesson.levelNumber} Quiz: ${activeLesson.title}`,
                  25
                );
              }}
            />

            {/* Previous / Next Lesson Controls */}
            <div className="flex items-center justify-between gap-4 pt-2">
              <button
                type="button"
                disabled={activeLessonIndex <= 0}
                onClick={() => selectLesson(PYTHON_FROM_ZERO_LESSONS[activeLessonIndex - 1].id)}
                className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#D4A84B] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Previous Lesson
              </button>

              {activeLessonIndex < PYTHON_FROM_ZERO_LESSONS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => selectLesson(PYTHON_FROM_ZERO_LESSONS[activeLessonIndex + 1].id)}
                  className="px-5 py-2.5 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Next Lesson <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveView('map')}
                  className="px-5 py-2.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Continue to 30-Day Python Max <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* ==================== TAB 2: 30-DAY BEGINNER LEARNING ROADMAP ==================== */
        <div className="space-y-8">
          {/* Roadmap Summary Strip */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
            <div className="space-y-1.5 max-w-3xl">
              <p className="text-xs font-mono text-[#B48425] dark:text-[#E4BA5E]">
                Adapted From roadmap.sh/python · Separate From 30-Day Python Max
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0A1931] dark:text-white">
                30-Day Beginner Python Learning Roadmap
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Start with zero coding background and follow 30 bite-sized daily lessons including 4 hands-on mini-projects (Days 7, 14, 21, 28) and 5 revision checkpoints (Days 6, 13, 20, 27, 30).
              </p>
            </div>
            <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
              <p className="font-display text-2xl font-bold text-[#059669] dark:text-[#5FFFA8] tabular-nums">
                {completedRoadmapCount} / 30 Days
              </p>
              <a
                href={BEGINNER_ROADMAP_SOURCE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-[#B48425] dark:text-[#E4BA5E] hover:underline inline-flex items-center gap-1"
              >
                Reference: roadmap.sh/python <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Left 30-Day Selector Grouped by Phase */}
            <div className="lg:col-span-5 space-y-5">
              {roadmapPhases.map(([phaseName, days]) => (
                <div
                  key={phaseName}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-4 space-y-3"
                >
                  <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#B48425] dark:text-[#E4BA5E]">
                    {phaseName}
                  </h3>
                  <div className="space-y-1.5">
                    {days.map((d) => {
                      const done =
                        completedKeys.has(`bmap_ex_${d.day}`) ||
                        completedKeys.has(`bmap_quiz_${d.day}`);
                      const isSelected = d.day === activeRoadmapDayObj.day;
                      return (
                        <button
                          key={d.day}
                          type="button"
                          onClick={() => selectRoadmap(d.day)}
                          className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                            isSelected
                              ? 'border-[#D4A84B] bg-[#0A1931] text-white'
                              : 'border-slate-100 dark:border-slate-800 hover:border-[#D4A84B]/60 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <div className="min-w-0 flex items-center gap-2.5">
                            <span
                              className={`font-mono text-xs font-bold tabular-nums w-11 shrink-0 ${
                                isSelected ? 'text-[#E4BA5E]' : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              Day {String(d.day).padStart(2, '0')}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold truncate">{d.title}</p>
                              <p
                                className={`text-[10px] ${
                                  isSelected ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                {d.dayType === 'project'
                                  ? 'Mini Project'
                                  : d.dayType === 'revision'
                                  ? 'Revision Checkpoint'
                                  : 'Daily Lesson'}{' '}
                                · +{d.xpReward} XP
                              </p>
                            </div>
                          </div>
                          {done ? (
                            <CheckCircle2
                              className={`w-4 h-4 shrink-0 ${
                                isSelected ? 'text-[#5FFFA8]' : 'text-[#059669] dark:text-[#5FFFA8]'
                              }`}
                            />
                          ) : d.dayType === 'project' ? (
                            <Wrench className="w-3.5 h-3.5 text-[#D4A84B] shrink-0" />
                          ) : d.dayType === 'revision' ? (
                            <Sparkles className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Right Active Roadmap Day Workspace */}
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-6 space-y-5">
                <div className="space-y-1.5 border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-bold text-[#B48425] dark:text-[#E4BA5E]">
                      Beginner Day {activeRoadmapDayObj.day} of 30
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {activeRoadmapDayObj.dayType === 'project'
                        ? 'Mini Project'
                        : activeRoadmapDayObj.dayType === 'revision'
                        ? 'Revision Day'
                        : 'Guided Lesson'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">~{activeRoadmapDayObj.estimatedMinutes} min</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold text-[#059669] dark:text-[#5FFFA8]">
                      +{activeRoadmapDayObj.xpReward} XP
                    </span>
                  </div>
                  <h2 className="font-display text-2xl font-bold text-[#0A1931] dark:text-white">
                    {activeRoadmapDayObj.title}
                  </h2>
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    Roadmap Topic: {activeRoadmapDayObj.roadmapTopic}
                  </p>
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {activeRoadmapDayObj.conceptSummary}
                </p>

                <div className="space-y-2">
                  <h3 className="font-display text-sm font-bold text-[#0A1931] dark:text-white">
                    Today’s Objectives
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    {activeRoadmapDayObj.objectives.map((obj) => (
                      <li key={obj} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#071022] overflow-hidden">
                  <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-[#0A1931] dark:text-slate-200">
                    Quick Example
                  </div>
                  <pre className="p-4 text-xs font-mono text-slate-800 dark:text-slate-200 overflow-x-auto leading-relaxed">
                    {activeRoadmapDayObj.exampleCode}
                  </pre>
                </div>
              </div>

              {/* Daily Practical Exercise */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-[#0A1931] dark:text-white">
                    Day {activeRoadmapDayObj.day} Coding Exercise
                  </h3>
                  {completedKeys.has(`bmap_ex_${activeRoadmapDayObj.day}`) && (
                    <span className="text-xs font-semibold text-[#059669] dark:text-[#5FFFA8] inline-flex items-center gap-1">
                      <Trophy className="w-3.5 h-3.5" /> Completed
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {activeRoadmapDayObj.exercisePrompt}
                </p>
                <PythonEditor
                  key={`bmap_day_${activeRoadmapDayObj.day}`}
                  title={`Beginner Roadmap · Day ${activeRoadmapDayObj.day}`}
                  initialCode={activeRoadmapDayObj.starterCode}
                  hint={activeRoadmapDayObj.hint}
                  testCases={activeRoadmapDayObj.testCases}
                  draftScopeKey={`bmap_day_${activeRoadmapDayObj.day}`}
                  heightClass="h-56"
                  submitLabel="Verify Day Exercise"
                  onUnitTestsCompleted={(res) => {
                    if (res.passed) {
                      void markCompletedAndAward(
                        `bmap_ex_${activeRoadmapDayObj.day}`,
                        `Beginner Roadmap Day ${activeRoadmapDayObj.day} Exercise`,
                        activeRoadmapDayObj.xpReward
                      );
                    }
                  }}
                />
              </div>

              {/* Daily Knowledge Check Quiz */}
              <InlineBeginnerQuiz
                quizKey={`bmap_quiz_${activeRoadmapDayObj.day}`}
                questions={activeRoadmapDayObj.quiz}
                alreadyPassed={completedKeys.has(`bmap_quiz_${activeRoadmapDayObj.day}`)}
                xpReward={20}
                onPass={() => {
                  void markCompletedAndAward(
                    `bmap_quiz_${activeRoadmapDayObj.day}`,
                    `Beginner Roadmap Day ${activeRoadmapDayObj.day} Quiz`,
                    20
                  );
                }}
              />

              {/* Prev / Next Day Navigation */}
              <div className="flex items-center justify-between gap-4">
                <button
                  type="button"
                  disabled={activeRoadmapDayObj.day <= 1}
                  onClick={() => selectRoadmap(activeRoadmapDayObj.day - 1)}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#D4A84B] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Day {Math.max(1, activeRoadmapDayObj.day - 1)}
                </button>
                {activeRoadmapDayObj.day < 30 ? (
                  <button
                    type="button"
                    onClick={() => selectRoadmap(activeRoadmapDayObj.day + 1)}
                    className="px-4 py-2 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    Day {activeRoadmapDayObj.day + 1} <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveView('map')}
                    className="px-4 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    Advance to 30-Day Python Max <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
