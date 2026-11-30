import React, { useEffect, useMemo, useState } from 'react';
import {
  Bug,
  CheckCircle2,
  Code2,
  Cpu,
  HelpCircle,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { PythonEditor } from '../components/PythonEditor';
import { SmartExamCenter } from '../components/SmartExamCenter';
import { useApp } from '../context/AppContext';
import { MULTI_TOPIC_SPEED_QUIZ, PRACTICE_CHALLENGES } from '../data/practiceArena';
import { ACADEMY_DEEP_LINK_EVENT, DEEP_LINK_STORAGE_KEYS } from '../lib/academySearch';
import { computeQuizScore } from '../lib/gamification';
import type { PracticeCategory, QuizQuestion } from '../types';

type ArenaTab = PracticeCategory | 'smart_exams';

const ARENA_TABS: { key: ArenaTab; label: string; icon: React.ReactNode }[] = [
  { key: 'algorithms', label: 'Algorithm Challenges', icon: <Cpu className="w-4 h-4" /> },
  { key: 'debugging', label: 'Debugging Tasks', icon: <Bug className="w-4 h-4" /> },
  { key: 'completion', label: 'Code Completion', icon: <Code2 className="w-4 h-4" /> },
  { key: 'speed_quiz', label: 'Multi-Topic Quizzes', icon: <HelpCircle className="w-4 h-4" /> },
  { key: 'smart_exams', label: 'Smart Exams (6 Levels)', icon: <ShieldCheck className="w-4 h-4" /> },
];

export const PracticeArenaView: React.FC = () => {
  const { xpTransactions, awardBonusXp, customQuizzes } = useApp();
  const [activeTab, setActiveTab] = useState<ArenaTab>('algorithms');
  const [selectedId, setSelectedId] = useState<string>(PRACTICE_CHALLENGES[0].id);

  useEffect(() => {
    const consumeDeepLink = () => {
      try {
        const targetId = window.sessionStorage.getItem(DEEP_LINK_STORAGE_KEYS.practiceChallenge);
        if (!targetId) return;
        window.sessionStorage.removeItem(DEEP_LINK_STORAGE_KEYS.practiceChallenge);
        const match = PRACTICE_CHALLENGES.find((c) => c.id === targetId);
        if (match) {
          setActiveTab(match.category);
          setSelectedId(match.id);
        }
      } catch {
        // Ignore storage errors
      }
    };
    consumeDeepLink();
    window.addEventListener(ACADEMY_DEEP_LINK_EVENT, consumeDeepLink);
    return () => window.removeEventListener(ACADEMY_DEEP_LINK_EVENT, consumeDeepLink);
  }, []);

  // Speed Quiz state
  const [selectedQuizId, setSelectedQuizId] = useState<string>('default-speed-quiz');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const solvedSourceKeys = useMemo(
    () => new Set(xpTransactions.map((t) => t.sourceKey)),
    [xpTransactions]
  );

  const filteredChallenges = useMemo(
    () => PRACTICE_CHALLENGES.filter((c) => c.category === activeTab),
    [activeTab]
  );

  const activeChallenge = useMemo(() => {
    const match = filteredChallenges.find((c) => c.id === selectedId);
    return match || filteredChallenges[0] || PRACTICE_CHALLENGES[0];
  }, [filteredChallenges, selectedId]);

  const practiceQuizzes = useMemo(() => {
    const adminPractice = customQuizzes.filter((q) => q.scopeType === 'practice');
    return [
      {
        id: 'default-speed-quiz',
        title: 'Python Core & Idioms Speed Quiz',
        description: 'Test mutability, hashability, comprehensions, and loop-else semantics.',
        passingScore: 70,
        xpReward: 75,
        questions: MULTI_TOPIC_SPEED_QUIZ as QuizQuestion[],
      },
      ...adminPractice.map((q) => ({
        id: q.id,
        title: q.title,
        description: q.description,
        passingScore: q.passingScore || 70,
        xpReward: q.xpReward || 75,
        questions: q.questions,
      })),
    ];
  }, [customQuizzes]);

  const activeQuiz =
    practiceQuizzes.find((q) => q.id === selectedQuizId) || practiceQuizzes[0];

  const handleTabSwitch = (tab: ArenaTab) => {
    setActiveTab(tab);
    if (tab !== 'speed_quiz' && tab !== 'smart_exams') {
      const first = PRACTICE_CHALLENGES.find((c) => c.category === tab);
      if (first) setSelectedId(first.id);
    }
  };

  const handleSubmitSpeedQuiz = async () => {
    setQuizSubmitted(true);
    const correct = activeQuiz.questions.filter(
      (q) => quizAnswers[q.id] === q.correctIndex
    ).length;
    const { percentage, passed } = computeQuizScore(
      correct,
      activeQuiz.questions.length,
      activeQuiz.passingScore
    );
    if (passed) {
      await awardBonusXp(
        `practice_quiz_${activeQuiz.id}`,
        `Passed Practice Quiz: ${activeQuiz.title} (${percentage}%)`,
        activeQuiz.xpReward
      );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#B48425] dark:text-[#E4BA5E]">
            Pillar 2 · Interactive Drills
          </p>
          <h1 className="font-display text-3xl font-bold text-[#0A1931] dark:text-white">
            Python Practice Arena
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Sharpen problem-solving skills with unit-tested algorithm challenges, real bug-fixing exercises, code completion drills, and multi-topic quizzes.
          </p>
        </div>

        <div className="text-right">
          <p className="text-xs text-slate-500 dark:text-slate-400">Arena Drills Solved</p>
          <p className="font-display text-2xl font-bold text-[#059669] dark:text-[#5FFFA8] tabular-nums">
            {PRACTICE_CHALLENGES.filter((c) => solvedSourceKeys.has(`practice_${c.id}`)).length} /{' '}
            {PRACTICE_CHALLENGES.length}
          </p>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {ARENA_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => handleTabSwitch(tab.key)}
            className={`px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === tab.key
                ? 'bg-[#D4A84B] text-[#060E1F] font-semibold'
                : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] text-slate-700 dark:text-slate-300 hover:border-[#D4A84B]/60'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'smart_exams' ? (
        <SmartExamCenter />
      ) : activeTab !== 'speed_quiz' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Challenge Selector */}
          <div className="lg:col-span-4 space-y-3">
            {filteredChallenges.map((item) => {
              const solved = solvedSourceKeys.has(`practice_${item.id}`);
              const isSelected = activeChallenge.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#D4A84B] bg-[#D4A84B]/10 dark:bg-[#112447]'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display font-bold text-sm text-[#0A1931] dark:text-white">
                      {item.title}
                    </h3>
                    {solved && <CheckCircle2 className="w-4 h-4 text-[#059669] dark:text-[#5FFFA8] shrink-0" />}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {item.difficulty.toUpperCase()} · {item.topicTag} · +{item.xpReward} XP
                  </p>
                </button>
              );
            })}
          </div>

          {/* Right Interactive Workspace */}
          <div className="lg:col-span-8 space-y-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#0A1931] dark:text-white">
                  {activeChallenge.title}
                </h2>
                <span className="text-xs font-mono font-semibold text-[#B48425] dark:text-[#E4BA5E] tabular-nums">
                  {activeChallenge.difficulty.toUpperCase()} · +{activeChallenge.xpReward} XP ·{' '}
                  {activeChallenge.testCases.length} Unit Tests
                </span>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {activeChallenge.description}
              </p>
            </div>

            <PythonEditor
              key={activeChallenge.id}
              title={activeChallenge.title}
              initialCode={activeChallenge.starterCode}
              hint={activeChallenge.hint}
              testCases={activeChallenge.testCases}
              draftScopeKey={`practice_${activeChallenge.id}`}
              heightClass="h-80"
              onUnitTestsCompleted={(result) => {
                if (result.passed) {
                  void awardBonusXp(
                    `practice_${activeChallenge.id}`,
                    `Solved Practice Arena: ${activeChallenge.title}`,
                    activeChallenge.xpReward
                  );
                }
              }}
            />
          </div>
        </div>
      ) : (
        /* Multi-Topic Speed Quizzes */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-3">
            {practiceQuizzes.map((qz) => {
              const solved = solvedSourceKeys.has(`practice_quiz_${qz.id}`);
              return (
                <button
                  key={qz.id}
                  type="button"
                  onClick={() => {
                    setSelectedQuizId(qz.id);
                    setQuizAnswers({});
                    setQuizSubmitted(false);
                  }}
                  className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    activeQuiz.id === qz.id
                      ? 'border-[#D4A84B] bg-[#D4A84B]/10 dark:bg-[#112447]'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display font-bold text-sm text-[#0A1931] dark:text-white">
                      {qz.title}
                    </h3>
                    {solved && <Trophy className="w-4 h-4 text-[#D4A84B] shrink-0" />}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {qz.questions.length} Questions · Pass {qz.passingScore}% · +{qz.xpReward} XP
                  </p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0A1931] dark:text-white">
                  {activeQuiz.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {activeQuiz.description}
                </p>
              </div>
              {quizSubmitted && (
                <button
                  type="button"
                  onClick={() => {
                    setQuizAnswers({});
                    setQuizSubmitted(false);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Retake Quiz
                </button>
              )}
            </div>

            <div className="space-y-6">
              {activeQuiz.questions.map((q, idx) => {
                const chosen = quizAnswers[q.id];
                const isCorrect = chosen === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#071022] space-y-3"
                  >
                    <p className="text-sm font-semibold text-[#0A1931] dark:text-white">
                      {idx + 1}. {q.question}
                    </p>
                    {q.codeSnippet && (
                      <pre className="p-3 rounded-lg bg-[#050B18] border border-slate-800 font-mono text-xs text-[#5FFFA8] overflow-x-auto">
                        {q.codeSnippet}
                      </pre>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, oIdx) => {
                        const selected = chosen === oIdx;
                        let style =
                          'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0A1428] text-slate-700 dark:text-slate-200 hover:border-[#D4A84B]';
                        if (quizSubmitted) {
                          if (oIdx === q.correctIndex) {
                            style =
                              'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-[#5FFFA8] font-semibold';
                          } else if (selected && !isCorrect) {
                            style =
                              'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300';
                          }
                        } else if (selected) {
                          style =
                            'border-[#D4A84B] bg-[#D4A84B]/15 text-[#0A1931] dark:text-[#E4BA5E] font-semibold';
                        }
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            disabled={quizSubmitted}
                            onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                            className={`px-3.5 py-2.5 rounded-lg border text-left text-xs transition-colors ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {quizSubmitted && (
                      <div
                        className={`text-xs flex items-start gap-2 pt-1 ${
                          isCorrect ? 'text-emerald-700 dark:text-[#5FFFA8]' : 'text-rose-600 dark:text-rose-300'
                        }`}
                      >
                        {isCorrect ? (
                          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        )}
                        <span>{q.explanation}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {!quizSubmitted ? (
              <button
                type="button"
                disabled={Object.keys(quizAnswers).length < activeQuiz.questions.length}
                onClick={() => void handleSubmitSpeedQuiz()}
                className="px-5 py-2.5 rounded-xl bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] font-semibold text-sm flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Submit Speed Quiz
              </button>
            ) : (
              (() => {
                const correct = activeQuiz.questions.filter(
                  (q) => quizAnswers[q.id] === q.correctIndex
                ).length;
                const { percentage, passed } = computeQuizScore(
                  correct,
                  activeQuiz.questions.length,
                  activeQuiz.passingScore
                );
                return (
                  <div
                    className={`p-4 rounded-xl border text-sm font-medium ${
                      passed
                        ? 'border-emerald-500/60 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-[#5FFFA8]'
                        : 'border-rose-500/60 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300'
                    }`}
                  >
                    Score: {correct} / {activeQuiz.questions.length} ({percentage}%) —{' '}
                    {passed
                      ? `Passed! +${activeQuiz.xpReward} XP awarded.`
                      : `Need at least ${activeQuiz.passingScore}% to pass. Review the explanations and retry.`}
                  </div>
                );
              })()
            )}
          </div>
        </div>
      )}
    </div>
  );
};
