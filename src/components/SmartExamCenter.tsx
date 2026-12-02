import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Clock,
  Code2,
  FileCheck2,
  Loader2,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { PythonEditor } from './PythonEditor';
import { useApp } from '../context/AppContext';
import {
  loadExamCatalog,
  loadExamDetail,
  submitSmartExam,
  type ClientGradedExamResult,
  type ExamGradingMode,
} from '../lib/examService';
import type { PublicExamDetail, PublicExamSummary } from '../lib/examCatalog';

interface SavedExamAttempt {
  examId: string;
  examTitle: string;
  level: string;
  percentage: number;
  passed: boolean;
  verifiedAt: string;
}

const EXAM_HISTORY_STORAGE_KEY = 'codequest_smart_exam_history_v1';

const QUESTION_TYPE_LABELS: Record<string, string> = {
  multiple_choice: 'Multiple Choice',
  true_false: 'True / False',
  output_prediction: 'Output Prediction',
  debugging: 'Debugging',
  code_writing: 'Code Writing (Python)',
};

function readExamHistory(): SavedExamAttempt[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(EXAM_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as SavedExamAttempt[]).slice(0, 20) : [];
  } catch {
    return [];
  }
}

function saveExamAttempt(attempt: SavedExamAttempt): SavedExamAttempt[] {
  const existing = readExamHistory();
  const next = [attempt, ...existing].slice(0, 20);
  try {
    window.localStorage.setItem(EXAM_HISTORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
  return next;
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const SmartExamCenter: React.FC = () => {
  const { firebaseUser, awardBonusXp, xpTransactions, notify } = useApp();

  const [catalog, setCatalog] = useState<PublicExamSummary[]>([]);
  const [examMode, setExamMode] = useState<ExamGradingMode>('browser-educational');
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [activeExam, setActiveExam] = useState<PublicExamDetail | null>(null);
  const [loadingExam, setLoadingExam] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [codeAnswers, setCodeAnswers] = useState<Record<string, string>>({});
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [startedAtMs, setStartedAtMs] = useState<number>(0);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [gradedResult, setGradedResult] = useState<ClientGradedExamResult | null>(null);
  const [examHistory, setExamHistory] = useState<SavedExamAttempt[]>(() => readExamHistory());

  const passedExamKeys = useMemo(
    () => new Set(xpTransactions.map((t) => t.sourceKey)),
    [xpTransactions]
  );

  useEffect(() => {
    let active = true;
    setLoadingCatalog(true);
    loadExamCatalog()
      .then((res) => {
        if (active) {
          setCatalog(res.exams);
          setExamMode(res.mode);
          setCatalogError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setCatalogError(err instanceof Error ? err.message : 'Unable to load exams.');
        }
      })
      .finally(() => {
        if (active) setLoadingCatalog(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSubmitExam = useCallback(async () => {
    if (!activeExam || submitting || gradedResult) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      let idToken: string | null = null;
      if (firebaseUser) {
        idToken = await firebaseUser.getIdToken();
      }

      const answers = activeExam.questions.map((q) => ({
        questionId: q.id,
        selectedIndex: selectedAnswers[q.id],
        code: q.type === 'code_writing' ? codeAnswers[q.id] ?? q.starterCode ?? '' : undefined,
      }));

      const durationSeconds = startedAtMs
        ? Math.max(1, Math.round((Date.now() - startedAtMs) / 1000))
        : 0;

      const payload = await submitSmartExam({
        examId: activeExam.id,
        answers,
        durationSeconds,
        idToken,
      });

      setGradedResult(payload);
      setExamMode(payload.gradingMode);
      setExamHistory(
        saveExamAttempt({
          examId: payload.examId,
          examTitle: payload.examTitle,
          level: payload.level,
          percentage: payload.percentage,
          passed: payload.passed,
          verifiedAt: payload.verifiedAt,
        })
      );

      if (payload.passed && payload.xpAwarded > 0) {
        await awardBonusXp(
          `smart_exam_${payload.examId}`,
          `Passed ${payload.examTitle} (${payload.percentage}%)`,
          payload.xpAwarded,
          { enforceSingleClaim: true }
        );
      } else {
        notify(
          payload.passed ? 'Exam Passed!' : 'Exam Graded',
          `Score: ${payload.percentage}% (passing threshold: ${payload.passingScore}%). Review explanations below.`,
          payload.passed ? 'success' : 'info'
        );
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit exam.');
    } finally {
      setSubmitting(false);
    }
  }, [activeExam, submitting, gradedResult, firebaseUser, selectedAnswers, codeAnswers, startedAtMs, awardBonusXp, notify]);

  // Countdown timer while exam is active and unsubmitted
  useEffect(() => {
    if (!activeExam || gradedResult || remainingSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeExam, gradedResult, remainingSeconds]);

  // Auto-submit when countdown hits 0
  useEffect(() => {
    if (activeExam && !gradedResult && !submitting && remainingSeconds === 0 && startedAtMs > 0) {
      void handleSubmitExam();
    }
  }, [activeExam, gradedResult, submitting, remainingSeconds, startedAtMs, handleSubmitExam]);

  const startExam = async (examId: string) => {
    setLoadingExam(true);
    setSubmitError(null);
    setGradedResult(null);
    try {
      const { exam: detail, mode } = await loadExamDetail(examId);
      setExamMode(mode);
      const initialCodes: Record<string, string> = {};
      for (const q of detail.questions) {
        if (q.type === 'code_writing' && q.starterCode) {
          initialCodes[q.id] = q.starterCode;
        }
      }
      setActiveExam(detail);
      setSelectedAnswers({});
      setCodeAnswers(initialCodes);
      setRemainingSeconds(detail.timeLimitMinutes * 60);
      setStartedAtMs(Date.now());
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : 'Unable to load examination.');
    } finally {
      setLoadingExam(false);
    }
  };

  const exitExam = () => {
    setActiveExam(null);
    setGradedResult(null);
    setSubmitError(null);
    setRemainingSeconds(0);
    setStartedAtMs(0);
  };

  if (loadingCatalog) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="w-4 h-4 animate-spin text-[#D4A84B]" />
        Loading server-verified examinations...
      </div>
    );
  }

  if (catalogError && !activeExam) {
    return (
      <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-6 text-sm text-rose-700 dark:text-rose-200 flex items-center gap-2">
        <AlertCircle className="w-4 h-4 shrink-0" />
        {catalogError}
      </div>
    );
  }

  // Active Exam Runner View
  if (activeExam) {
    const answeredCount = activeExam.questions.filter((q) =>
      q.type === 'code_writing'
        ? Boolean((codeAnswers[q.id] || '').trim())
        : selectedAnswers[q.id] !== undefined
    ).length;

    return (
      <div className="space-y-6">
        {/* Sticky Exam Header Bar */}
        <div className="rounded-xl border border-[#D4A84B]/50 bg-white dark:bg-[#0D1C38] p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-[#B48425] dark:text-[#E4BA5E]">
              {activeExam.levelLabel} ·{' '}
              {examMode === 'server-authoritative'
                ? 'Server-Graded Examination'
                : examMode === 'edge-objective'
                  ? 'Edge-Graded Examination'
                  : 'Browser Practice Examination (Pyodide)'}
            </p>
            <h2 className="font-display text-xl font-bold text-[#0A1931] dark:text-white">
              {activeExam.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {answeredCount}/{activeExam.questions.length} answered · Pass {activeExam.passingScore}% · +{activeExam.xpReward} XP
            </p>
          </div>

          <div className="flex items-center gap-3">
            {!gradedResult && (
              <div
                className={`px-3.5 py-2 rounded-lg border font-mono text-sm font-bold tabular-nums flex items-center gap-2 ${
                  remainingSeconds <= 120
                    ? 'border-rose-500/60 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-[#0A1931] dark:text-[#5FFFA8]'
                }`}
              >
                <Clock className="w-4 h-4" />
                {formatTimer(remainingSeconds)}
              </div>
            )}
            <button
              type="button"
              onClick={exitExam}
              className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-[#D4A84B] cursor-pointer"
            >
              Back to Exams
            </button>
          </div>
        </div>

        {/* Post-Submission Analytics Summary */}
        {gradedResult && (
          <div
            className={`rounded-2xl border p-6 space-y-5 ${
              gradedResult.passed
                ? 'border-emerald-500/60 bg-emerald-50/70 dark:bg-emerald-950/25'
                : 'border-amber-500/60 bg-amber-50/70 dark:bg-amber-950/25'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-mono uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#059669] dark:text-[#5FFFA8]" />
                  {gradedResult.gradingMode === 'server-authoritative'
                    ? 'Authoritative Server Grading Complete'
                    : gradedResult.gradingMode === 'edge-objective'
                      ? 'Edge Objective Grading Complete'
                      : 'Browser Practice Grading Complete (Pyodide)'}
                </p>
                <h3 className="font-display text-2xl font-bold text-[#0A1931] dark:text-white">
                  {gradedResult.passed ? 'Examination Passed!' : 'Keep Practicing — Review Explanations Below'}
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  Score: <strong className="font-mono">{gradedResult.percentage}%</strong> ({gradedResult.earnedPoints}/{gradedResult.totalPoints} pts) ·
                  Required: {gradedResult.passingScore}%
                  {gradedResult.passed && ` · +${gradedResult.xpAwarded} XP`}
                </p>
                {gradedResult.edgeGradingNote && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 pt-1">
                    {gradedResult.edgeGradingNote}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => void startExam(activeExam.id)}
                className="px-4 py-2 rounded-lg bg-[#0A1931] dark:bg-[#D4A84B] text-white dark:text-[#060E1F] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Retake Exam
              </button>
            </div>

            {/* Topic-by-Topic Performance Breakdown */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {gradedResult.topicBreakdown.map((tb) => (
                <div
                  key={tb.topic}
                  className="p-3 rounded-xl bg-white dark:bg-[#0B1730] border border-slate-200 dark:border-slate-800"
                >
                  <p className="text-xs font-semibold text-[#0A1931] dark:text-white truncate">{tb.topic}</p>
                  <p
                    className={`font-mono text-lg font-bold tabular-nums mt-0.5 ${
                      tb.accuracyPct >= 70
                        ? 'text-[#059669] dark:text-[#5FFFA8]'
                        : 'text-rose-500'
                    }`}
                  >
                    {tb.accuracyPct}%
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {tb.correct}/{tb.total} correct
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Questions List */}
        <div className="space-y-5">
          {activeExam.questions.map((q, idx) => {
            const gradedQ = gradedResult?.results.find((r) => r.questionId === q.id);
            return (
              <div
                key={q.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-[#B48425] dark:text-[#E4BA5E]">
                      Q{idx + 1}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-[#071022] text-slate-600 dark:text-slate-300 font-medium">
                      {QUESTION_TYPE_LABELS[q.type] || q.type}
                    </span>
                    <span className="text-slate-500">· {q.topic}</span>
                  </div>
                  <span className="text-xs font-mono text-slate-500 tabular-nums">
                    {gradedQ ? `${gradedQ.earnedPoints}/${gradedQ.maxPoints} pts` : `${q.points} pts`}
                  </span>
                </div>

                <p className="text-sm font-semibold text-[#0A1931] dark:text-white leading-relaxed">
                  {q.prompt}
                </p>

                {q.codeSnippet && (
                  <pre className="p-3.5 rounded-lg bg-[#050B18] border border-slate-800 font-mono text-xs text-[#5FFFA8] overflow-x-auto">
                    {q.codeSnippet}
                  </pre>
                )}

                {q.type === 'code_writing' ? (
                  <div className="space-y-2">
                    <PythonEditor
                      initialCode={codeAnswers[q.id] ?? q.starterCode ?? ''}
                      title={`Exam Q${idx + 1} · ${q.topic}`}
                      heightClass="h-52"
                      onCodeChange={(nextCode) =>
                        setCodeAnswers((prev) => ({ ...prev, [q.id]: nextCode }))
                      }
                    />
                    {gradedQ?.codeFeedback && (
                      <div
                        className={`p-3 rounded-lg border text-xs font-mono ${
                          gradedQ.passed
                            ? 'border-emerald-500/50 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-[#5FFFA8]'
                            : 'border-rose-500/50 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {gradedQ.codeFeedback}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(q.options || []).map((opt, oIdx) => {
                      const chosen = selectedAnswers[q.id] === oIdx;
                      let btnStyle =
                        'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#071022] text-slate-700 dark:text-slate-200 hover:border-[#D4A84B]';

                      if (gradedQ) {
                        if (oIdx === gradedQ.correctIndex) {
                          btnStyle =
                            'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-[#5FFFA8] font-semibold';
                        } else if (chosen && !gradedQ.passed) {
                          btnStyle =
                            'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300';
                        }
                      } else if (chosen) {
                        btnStyle =
                          'border-[#D4A84B] bg-[#D4A84B]/15 text-[#0A1931] dark:text-[#E4BA5E] font-semibold';
                      }

                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={Boolean(gradedResult)}
                          onClick={() =>
                            setSelectedAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                          }
                          className={`px-3.5 py-2.5 rounded-lg border text-left text-xs transition-colors cursor-pointer disabled:cursor-default ${btnStyle}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                )}

                {gradedQ && (
                  <div
                    className={`flex items-start gap-2 text-xs pt-2 border-t border-slate-100 dark:border-slate-800 ${
                      gradedQ.passed
                        ? 'text-emerald-700 dark:text-[#5FFFA8]'
                        : 'text-rose-600 dark:text-rose-300'
                    }`}
                  >
                    {gradedQ.passed ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <span className="leading-relaxed">{gradedQ.explanation}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {submitError && (
          <div className="rounded-xl border border-rose-400 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs text-rose-700 dark:text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {submitError}
          </div>
        )}

        {!gradedResult && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {examMode === 'server-authoritative'
                ? 'All objective & code-writing answers are graded authoritatively on the server.'
                : examMode === 'edge-objective'
                  ? 'Objective answers are graded on the edge API; test code questions in Pyodide above.'
                  : 'Browser Practice Grading: objective and Python code answers are graded locally via Pyodide (not tamper-proof; connect optional backend for proctored verification).'}
            </p>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleSubmitExam()}
              className="px-6 py-2.5 rounded-xl bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] font-semibold text-sm inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {examMode === 'browser-educational' ? 'Grading in Browser...' : 'Grading on Server...'}
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  {examMode === 'browser-educational'
                    ? 'Submit Exam for Browser Grading'
                    : 'Submit Exam for Server Grading'}
                </>
              )}
            </button>
          </div>
        )}
      </div>
    );
  }

  // Catalog View (6 Progressive Python Level Exams + History)
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-mono text-[#059669] dark:text-[#5FFFA8] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            {examMode === 'server-authoritative'
              ? 'Zero Client Answer Exposure · Timed & Server Sandbox-Verified'
              : examMode === 'edge-objective'
                ? 'Edge Objective Grading · Timed Certification Practice'
                : 'Browser Practice Mode (Pyodide) · Self-Paced Timed Assessment'}
          </p>
          <h2 className="font-display text-xl font-bold text-[#0A1931] dark:text-white">
            6-Level Python Certification Examinations
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-2xl">
            {examMode === 'browser-educational'
              ? 'Each exam combines multiple-choice, true/false, output prediction, debugging, and live browser Pyodide code-writing questions. Browser-side scores are for self-paced learning and are not tamper-proof; connect the optional backend for proctored verification.'
              : 'Each exam combines multiple-choice, true/false, output prediction, debugging, and live server-graded Python code-writing questions.'}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-500">Exams Passed</p>
          <p className="font-display text-2xl font-bold text-[#B48425] dark:text-[#E4BA5E] tabular-nums">
            {catalog.filter((e) => passedExamKeys.has(`smart_exam_${e.id}`)).length} / {catalog.length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {catalog.map((exam) => {
          const passed = passedExamKeys.has(`smart_exam_${exam.id}`);
          return (
            <div
              key={exam.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-5 flex flex-col justify-between gap-4 hover:border-[#D4A84B]/70 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-[#B48425] dark:text-[#E4BA5E]">
                    {exam.levelLabel}
                  </span>
                  {passed ? (
                    <span className="inline-flex items-center gap-1 text-[#059669] dark:text-[#5FFFA8] font-semibold">
                      <Award className="w-3.5 h-3.5" /> Passed
                    </span>
                  ) : (
                    <span className="font-mono text-[#059669] dark:text-[#5FFFA8]">
                      +{exam.xpReward} XP
                    </span>
                  )}
                </div>

                <h3 className="font-display text-base font-bold text-[#0A1931] dark:text-white">
                  {exam.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {exam.description}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {exam.timeLimitMinutes} min
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <FileCheck2 className="w-3.5 h-3.5" /> {exam.questionCount} questions
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Code2 className="w-3.5 h-3.5" /> Pass {exam.passingScore}%
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={loadingExam}
                onClick={() => void startExam(exam.id)}
                className="w-full py-2.5 rounded-xl bg-[#0A1931] dark:bg-[#D4A84B] hover:opacity-95 text-white dark:text-[#060E1F] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {loadingExam ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                {passed ? 'Retake Timed Exam' : 'Start Timed Exam'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Recent Assessment History */}
      {examHistory.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-5 space-y-3">
          <h3 className="font-display text-sm font-bold text-[#0A1931] dark:text-white">
            Recent Examination History
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {examHistory.slice(0, 6).map((h, i) => (
              <div key={`${h.examId}_${i}`} className="py-2 flex items-center justify-between gap-3">
                <span className="text-slate-700 dark:text-slate-200 truncate">{h.examTitle}</span>
                <span
                  className={`font-mono font-semibold shrink-0 ${
                    h.passed ? 'text-[#059669] dark:text-[#5FFFA8]' : 'text-rose-500'
                  }`}
                >
                  {h.percentage}% · {h.passed ? 'Passed' : 'Retry'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
