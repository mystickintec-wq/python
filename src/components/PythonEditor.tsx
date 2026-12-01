import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Cloud,
  Code2,
  History,
  Keyboard,
  Lightbulb,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
  Wand2,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiUrl, fetchRuntimeCapabilities } from '../lib/apiClient';
import { loadCodeDraft, saveCodeDraft } from '../lib/gamification';
import {
  applyPythonCompletion,
  computeAutoIndentOnEnter,
  explainPythonErrorForBeginners,
  extractPythonErrorLine,
  getPythonCompletions,
  type CompletionCandidate,
} from '../lib/pythonIdeHelpers';
import {
  codeUsesInput,
  pythonSandbox,
  type ChallengeValidationResult,
  type PythonRunResult,
  type SandboxRuntimeStatus,
  type UnitTestSuiteResult,
} from '../lib/pythonSandbox';
import {
  runServerSideAssessment,
  type ServerAssessmentSpec,
  type ServerGradeClientResult,
} from '../lib/serverGraderClient';
import type { TutorLearningLevel } from '../lib/tutorMarkdown';
import type { UnitTestCase } from '../types';

interface PythonEditorProps {
  initialCode: string;
  title?: string;
  expectedOutput?: string;
  testCases?: UnitTestCase[];
  serverAssessment?: ServerAssessmentSpec;
  draftScopeKey?: string;
  hint?: string;
  heightClass?: string;
  submitLabel?: string;
  onValidated?: (result: ChallengeValidationResult, code: string) => void;
  onUnitTestsCompleted?: (result: UnitTestSuiteResult, code: string) => void;
  onServerVerified?: (result: ServerGradeClientResult, code: string) => void;
  onCodeChange?: (code: string) => void;
  externalCodeTrigger?: { code: string; nonce: number } | null;
}

interface HistoryEntry {
  id: number;
  time: string;
  executionMs: number;
  status: 'ok' | 'error' | 'passed' | 'failed';
  summary: string;
  stdout: string;
  error: string | null;
}

interface AiCodeReviewData {
  summary: string;
  errorsAndBugs: string[];
  readabilityFeedback: string[];
  bestPractices: string[];
  complexityAnalysis: string;
  alternativeApproach: string;
  nextHint: string;
  model?: string;
}

function inferLevelFromCompletedDays(completedDays: number): TutorLearningLevel {
  if (completedDays <= 2) return 'absolute_beginner';
  if (completedDays <= 7) return 'beginner';
  if (completedDays <= 13) return 'elementary';
  if (completedDays <= 20) return 'intermediate';
  if (completedDays <= 26) return 'advanced';
  return 'professional';
}

const PY_KEYWORDS = new Set([
  'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break',
  'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally',
  'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal',
  'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield',
]);

const PY_BUILTINS = new Set([
  'print', 'input', 'len', 'range', 'type', 'int', 'float', 'str', 'bool', 'list',
  'tuple', 'set', 'dict', 'sum', 'min', 'max', 'abs', 'round', 'sorted',
  'enumerate', 'zip', 'map', 'filter', 'isinstance', 'super', 'open', 'any', 'all',
]);

function highlightPythonLine(line: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < line.length) {
    if (line[i] === '#') {
      nodes.push(
        <span key={key++} className="text-slate-500 italic">
          {line.slice(i)}
        </span>
      );
      break;
    }

    if (line[i] === '"' || line[i] === "'") {
      const quote = line[i];
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === '\\' && j + 1 < line.length) {
          j += 2;
          continue;
        }
        if (line[j] === quote) {
          j++;
          break;
        }
        j++;
      }
      nodes.push(
        <span key={key++} className="text-[#5FFFA8]">
          {line.slice(i, j)}
        </span>
      );
      i = j;
      continue;
    }

    if (/[A-Za-z_]/.test(line[i])) {
      let j = i + 1;
      while (j < line.length && /[A-Za-z0-9_]/.test(line[j])) j++;
      const word = line.slice(i, j);
      if (PY_KEYWORDS.has(word)) {
        nodes.push(
          <span key={key++} className="text-[#E4BA5E] font-semibold">
            {word}
          </span>
        );
      } else if (PY_BUILTINS.has(word)) {
        nodes.push(
          <span key={key++} className="text-sky-300">
            {word}
          </span>
        );
      } else {
        nodes.push(<span key={key++}>{word}</span>);
      }
      i = j;
      continue;
    }

    if (/[0-9]/.test(line[i])) {
      let j = i + 1;
      while (j < line.length && /[0-9._]/.test(line[j])) j++;
      nodes.push(
        <span key={key++} className="text-amber-300">
          {line.slice(i, j)}
        </span>
      );
      i = j;
      continue;
    }

    nodes.push(<span key={key++}>{line[i]}</span>);
    i++;
  }

  return nodes.length > 0 ? nodes : [<span key="empty">&nbsp;</span>];
}

function formatPythonIndentation(src: string): string {
  return src
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/\t/g, '    ').replace(/[ \t]+$/g, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trimEnd() + '\n';
}

export const PythonEditor: React.FC<PythonEditorProps> = ({
  initialCode,
  title = 'Python Sandbox',
  expectedOutput,
  testCases,
  serverAssessment,
  draftScopeKey,
  hint,
  heightClass = 'h-72',
  submitLabel,
  onValidated,
  onUnitTestsCompleted,
  onServerVerified,
  onCodeChange,
  externalCodeTrigger,
}) => {
  const { firebaseUser, myLeaderboard, openAuthModal } = useApp();
  const [code, setCode] = useState(initialCode);
  const [running, setRunning] = useState(false);
  const [verifyingServer, setVerifyingServer] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showStdin, setShowStdin] = useState(false);
  const [stdinText, setStdinText] = useState('');
  const [fullscreen, setFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [draftState, setDraftState] = useState<'idle' | 'restored' | 'saving' | 'saved'>('idle');

  // Autocomplete & AI Code Reviewer states
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [completions, setCompletions] = useState<CompletionCandidate[]>([]);
  const [selectedCompletionIdx, setSelectedCompletionIdx] = useState(0);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [codeReview, setCodeReview] = useState<AiCodeReviewData | null>(null);

  const [runtimeStatus, setRuntimeStatus] = useState<SandboxRuntimeStatus>('idle');
  const [runtimeDetail, setRuntimeDetail] = useState('');

  const [runResult, setRunResult] = useState<PythonRunResult | null>(null);
  const [validationResult, setValidationResult] = useState<ChallengeValidationResult | null>(null);
  const [unitResult, setUnitResult] = useState<UnitTestSuiteResult | null>(null);
  const [serverProof, setServerProof] = useState<{ signature: string; verifiedAt: string } | null>(null);
  const [serverGradingAvailable, setServerGradingAvailable] = useState<boolean>(true);

  const cloudSaveTimer = useRef<number | null>(null);
  const localStorageKey = draftScopeKey ? `cq_draft_${draftScopeKey}` : null;

  useEffect(() => {
    if (!serverAssessment) return;
    let active = true;
    void fetchRuntimeCapabilities().then((caps) => {
      if (active) {
        setServerGradingAvailable(caps.online && caps.serverGradingEnabled);
      }
    });
    return () => {
      active = false;
    };
  }, [serverAssessment]);

  useEffect(() => {
    return pythonSandbox.subscribeStatus((st, detail) => {
      setRuntimeStatus(st);
      setRuntimeDetail(detail || '');
    });
  }, []);

  // Load initial code or restore saved draft
  useEffect(() => {
    let active = true;
    setRunResult(null);
    setValidationResult(null);
    setUnitResult(null);
    setShowHint(false);

    let restoredCode: string | null = null;
    if (localStorageKey) {
      try {
        restoredCode = window.localStorage.getItem(localStorageKey);
      } catch {
        restoredCode = null;
      }
    }

    if (restoredCode && restoredCode !== initialCode) {
      setCode(restoredCode);
      setDraftState('restored');
    } else {
      setCode(initialCode);
      setDraftState('idle');
    }

    // Also check cloud draft for signed-in users
    if (firebaseUser && draftScopeKey) {
      void loadCodeDraft(firebaseUser.uid, draftScopeKey).then((cloudCode) => {
        if (!active || !cloudCode || cloudCode === initialCode) return;
        if (!restoredCode) {
          setCode(cloudCode);
          setDraftState('restored');
        }
      });
    }

    return () => {
      active = false;
    };
  }, [initialCode, draftScopeKey, localStorageKey, firebaseUser]);

  useEffect(() => {
    if (externalCodeTrigger) {
      setCode(externalCodeTrigger.code);
      setRunResult(null);
      setValidationResult(null);
      setUnitResult(null);
    }
  }, [externalCodeTrigger]);

  // Auto-open input panel when user code calls input()
  const detectedInput = useMemo(() => codeUsesInput(code), [code]);
  useEffect(() => {
    if (detectedInput) setShowStdin(true);
  }, [detectedInput]);

  useEffect(() => {
    return () => {
      if (cloudSaveTimer.current) window.clearTimeout(cloudSaveTimer.current);
    };
  }, []);

  const lines = useMemo(() => code.split('\n'), [code]);
  const stdinLines = useMemo(
    () => (stdinText.length > 0 ? stdinText.replace(/\r\n/g, '\n').split('\n') : []),
    [stdinText]
  );

  const activeErrorText = runResult?.error || runResult?.stderr || null;
  const errorLineNumber = useMemo(
    () => extractPythonErrorLine(activeErrorText),
    [activeErrorText]
  );
  const beginnerErrorTip = useMemo(
    () => explainPythonErrorForBeginners(activeErrorText),
    [activeErrorText]
  );

  const persistDraft = (nextCode: string) => {
    if (!localStorageKey || !draftScopeKey) return;
    try {
      window.localStorage.setItem(localStorageKey, nextCode);
      setDraftState('saving');
    } catch {
      // Ignore storage quota issues
    }
    if (cloudSaveTimer.current) window.clearTimeout(cloudSaveTimer.current);
    cloudSaveTimer.current = window.setTimeout(() => {
      if (firebaseUser) {
        void saveCodeDraft(firebaseUser.uid, draftScopeKey, nextCode).then(() => {
          setDraftState('saved');
        });
      } else {
        setDraftState('saved');
      }
    }, 1000);
  };

  const updateCode = (next: string) => {
    setCode(next);
    onCodeChange?.(next);
    persistDraft(next);
  };

  const pushHistory = (entry: Omit<HistoryEntry, 'id' | 'time'>) => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setHistory((prev) => [{ ...entry, id: Date.now(), time }, ...prev].slice(0, 12));
  };

  const refreshCompletions = (nextCode: string, cursorPos: number) => {
    const matches = getPythonCompletions(nextCode, cursorPos);
    setCompletions(matches);
    setSelectedCompletionIdx(0);
  };

  const insertCompletion = (candidate: CompletionCandidate) => {
    const target = textareaRef.current;
    const cursorPos = target ? target.selectionStart : code.length;
    const { nextCode, nextCursor } = applyPythonCompletion(code, cursorPos, candidate);
    updateCode(nextCode);
    setCompletions([]);
    setSelectedCompletionIdx(0);
    window.requestAnimationFrame(() => {
      if (target) {
        target.focus();
        target.selectionStart = target.selectionEnd = nextCursor;
      }
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      setCompletions([]);
      void handleRun();
      return;
    }

    if (completions.length > 0) {
      if (e.key === 'Escape') {
        e.preventDefault();
        setCompletions([]);
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedCompletionIdx((prev) => (prev + 1) % completions.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedCompletionIdx((prev) => (prev - 1 + completions.length) % completions.length);
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        const chosen = completions[selectedCompletionIdx] || completions[0];
        if (chosen) insertCompletion(chosen);
        return;
      }
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = code.substring(0, start) + '    ' + code.substring(end);
      updateCode(next);
      window.requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 4;
      });
      return;
    }

    if (e.key === 'Enter') {
      const target = e.currentTarget;
      if (target.selectionStart === target.selectionEnd) {
        e.preventDefault();
        const { nextCode, nextCursor } = computeAutoIndentOnEnter(code, target.selectionStart);
        updateCode(nextCode);
        setCompletions([]);
        window.requestAnimationFrame(() => {
          target.selectionStart = target.selectionEnd = nextCursor;
        });
      }
    }
  };

  const handleAiCodeReview = async () => {
    if (!code.trim()) return;
    setReviewLoading(true);
    setReviewError(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (firebaseUser) {
        try {
          const idToken = await firebaseUser.getIdToken();
          headers.Authorization = `Bearer ${idToken}`;
        } catch {
          // Proceed as guest if token refresh fails
        }
      }
      const level = inferLevelFromCompletedDays(myLeaderboard?.completedDaysCount ?? 0);
      const resp = await fetch(apiUrl('/api/tutor/review-code'), {
        method: 'POST',
        headers,
        body: JSON.stringify({
          code,
          level,
          goal: title,
          lastError: activeErrorText || undefined,
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as AiCodeReviewData & { error?: string };
      if (!resp.ok) {
        throw new Error(data.error || `AI Code Review unavailable (${resp.status}).`);
      }
      setCodeReview(data);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Unable to run AI Code Review right now.');
    } finally {
      setReviewLoading(false);
    }
  };

  const handleRun = async () => {
    setRunning(true);
    setValidationResult(null);
    setUnitResult(null);
    const res = await pythonSandbox.run(code, stdinLines);
    setRunResult(res);
    setRunning(false);
    pushHistory({
      executionMs: res.executionMs,
      status: res.error ? 'error' : 'ok',
      summary: res.error ? 'Runtime Error' : 'Executed cleanly',
      stdout: res.stdout,
      error: res.error,
    });
  };

  const handleSubmit = async () => {
    setRunning(true);
    if (testCases && testCases.length > 0) {
      setValidationResult(null);
      const res = await pythonSandbox.runUnitTests(code, testCases, stdinLines);
      setRunResult(res);
      setUnitResult(res);
      setRunning(false);
      pushHistory({
        executionMs: res.executionMs,
        status: res.passed ? 'passed' : 'failed',
        summary: `Unit Tests: ${res.passedCount}/${res.totalCount} passed`,
        stdout: res.stdout,
        error: res.error,
      });
      onUnitTestsCompleted?.(res, code);
      return;
    }

    if (expectedOutput) {
      setUnitResult(null);
      const res = await pythonSandbox.validateChallenge(code, expectedOutput, stdinLines);
      setRunResult(res);
      setValidationResult(res);
      setRunning(false);
      pushHistory({
        executionMs: res.executionMs,
        status: res.passed ? 'passed' : 'failed',
        summary: res.passed ? 'Challenge passed' : 'Output mismatch',
        stdout: res.stdout,
        error: res.error,
      });
      onValidated?.(res, code);
      return;
    }

    setRunning(false);
  };

  const handleServerVerify = async () => {
    if (!serverAssessment) return;
    if (!firebaseUser) {
      openAuthModal();
      return;
    }
    setRunning(true);
    setVerifyingServer(true);
    setValidationResult(null);
    setServerProof(null);

    const srvRes = await runServerSideAssessment({
      spec: serverAssessment,
      code,
      stdinLines,
    });

    const mappedUnit: UnitTestSuiteResult = {
      passed: srvRes.passed,
      passedCount: srvRes.passedCount,
      totalCount: srvRes.totalCount,
      results: srvRes.results,
      stdout: srvRes.stdout,
      stderr: srvRes.stderr,
      error: srvRes.error,
      executionMs: srvRes.executionMs,
      timedOut: srvRes.timedOut,
      runtime: 'pyodide-worker',
    };

    setRunResult(mappedUnit);
    setUnitResult(mappedUnit);
    if (srvRes.passed && srvRes.verificationSignature && srvRes.verifiedAt) {
      setServerProof({
        signature: srvRes.verificationSignature,
        verifiedAt: srvRes.verifiedAt,
      });
    }
    setVerifyingServer(false);
    setRunning(false);

    pushHistory({
      executionMs: srvRes.executionMs,
      status: srvRes.passed ? 'passed' : 'failed',
      summary: `Server Verify: ${srvRes.passedCount}/${srvRes.totalCount} passed`,
      stdout: srvRes.stdout,
      error: srvRes.error,
    });

    onServerVerified?.(srvRes, code);
    onUnitTestsCompleted?.(mappedUnit, code);
  };

  const handleReset = () => {
    setCode(initialCode);
    onCodeChange?.(initialCode);
    setRunResult(null);
    setValidationResult(null);
    setUnitResult(null);
    setServerProof(null);
    setDraftState('idle');
    if (localStorageKey) {
      try {
        window.localStorage.removeItem(localStorageKey);
      } catch {
        // ignore
      }
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleFormat = () => {
    updateCode(formatPythonIndentation(code));
  };

  const canSubmit = Boolean((testCases && testCases.length > 0) || expectedOutput);

  return (
    <div
      className={`${
        fullscreen
          ? 'fixed inset-4 z-50 flex flex-col shadow-2xl'
          : 'rounded-xl'
      } border border-slate-200 dark:border-slate-800 bg-[#0A1428] text-slate-100 overflow-hidden`}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-800 bg-[#071022]">
        <div className="flex items-center gap-2.5 min-w-0">
          <Terminal className="w-4 h-4 text-[#E4BA5E] shrink-0" />
          <span className="text-sm font-medium text-slate-200 truncate">{title}</span>
          <span className="text-xs text-slate-400 hidden lg:inline whitespace-nowrap">
            ·{' '}
            {runtimeStatus === 'loading-package'
              ? runtimeDetail || 'Loading scientific library...'
              : runtimeStatus === 'warming'
              ? 'Warming Python 3.12...'
              : runtimeStatus === 'ready'
              ? 'Python 3.12 Ready'
              : 'Isolated CPython WASM'}
          </span>
          {draftScopeKey && draftState !== 'idle' && (
            <span className="text-xs text-slate-400 hidden sm:inline-flex items-center gap-1 whitespace-nowrap">
              · <Cloud className="w-3 h-3 text-[#5FFFA8]" />
              {draftState === 'restored'
                ? 'Draft restored'
                : draftState === 'saving'
                ? 'Saving...'
                : 'Draft saved'}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowStdin((v) => !v)}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              showStdin
                ? 'border-[#5FFFA8]/60 text-[#5FFFA8] bg-[#5FFFA8]/10'
                : 'border-slate-700 text-slate-300 hover:border-slate-500'
            }`}
            title="Provide lines for Python input()"
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Input</span>
          </button>

          <button
            type="button"
            onClick={handleFormat}
            className="px-2.5 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-300 flex items-center gap-1.5 transition-colors"
            title="Normalize 4-space indentation"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Format</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopy()}
            className="px-2.5 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-300 flex items-center gap-1.5 transition-colors"
            title="Copy code"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#5FFFA8]" /> : <ClipboardCopy className="w-3.5 h-3.5" />}
            <span className="hidden xl:inline">{copied ? 'Copied' : 'Copy'}</span>
          </button>

          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHistory((h) => !h)}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors ${
                showHistory
                  ? 'border-[#E4BA5E]/70 text-[#E4BA5E] bg-[#D4A84B]/10'
                  : 'border-slate-700 text-slate-300 hover:border-slate-500'
              }`}
              title="Execution history"
            >
              <History className="w-3.5 h-3.5" />
              <span className="tabular-nums">{history.length}</span>
            </button>
          )}

          {hint && (
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-700 hover:border-[#D4A84B]/60 text-xs font-medium text-slate-300 hover:text-[#E4BA5E] flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              {showHint ? 'Hide Hint' : 'Hint'}
            </button>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="px-2.5 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-300 flex items-center gap-1.5 transition-colors whitespace-nowrap"
            title="Reset to starter code"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={() => void handleAiCodeReview()}
            disabled={reviewLoading || !code.trim()}
            className="px-2.5 py-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-xs font-semibold text-sky-300 flex items-center gap-1.5 transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
            title="Get structured pedagogical feedback from the Gemini AI Code Reviewer"
          >
            {reviewLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>AI Review</span>
          </button>

          <button
            type="button"
            onClick={() => setFullscreen((f) => !f)}
            className="p-1.5 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-300 transition-colors"
            title={fullscreen ? 'Exit full screen' : 'Full screen editor'}
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => void handleRun()}
            disabled={running}
            className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 text-[#5FFFA8]" />}
            Run Code
          </button>

          {canSubmit && (
            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={running}
              className="px-4 py-1.5 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              {running && !verifyingServer ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              {submitLabel || (testCases?.length ? 'Run Tests & Submit' : 'Submit Solution')}
            </button>
          )}

          {serverAssessment && serverGradingAvailable && (
            <button
              type="button"
              onClick={() => void handleServerVerify()}
              disabled={running}
              title="Run authoritative server-side Python grading and receive a signed verification proof"
              className="px-3.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-[#5FFFA8]/50 text-[#5FFFA8] text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              {verifyingServer ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5" />
              )}
              Server Verify
            </button>
          )}
          {serverAssessment && !serverGradingAvailable && (
            <span
              title="Server-side Python subprocess verification is disabled on this free edge deployment. Tests run locally in your browser via Pyodide WebAssembly."
              className="px-2.5 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700 text-slate-300 text-[11px] font-mono flex items-center gap-1.5 whitespace-nowrap"
            >
              <Terminal className="w-3 h-3 text-[#5FFFA8]" />
              Browser Pyodide Mode
            </span>
          )}
        </div>
      </div>

      {/* Hint Drawer */}
      {showHint && hint && (
        <div className="px-4 py-3 bg-[#112447]/70 border-b border-slate-800 text-xs text-slate-200 flex items-start gap-2.5">
          <Lightbulb className="w-4 h-4 text-[#E4BA5E] shrink-0 mt-0.5" />
          <p className="leading-relaxed">{hint}</p>
        </div>
      )}

      {/* Interactive input() Stdin Panel */}
      {showStdin && (
        <div className="px-4 py-3 bg-[#09142A] border-b border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-medium text-slate-300">
              Interactive <code className="text-[#5FFFA8]">input()</code> Values (one value per line)
            </span>
            <span>{stdinLines.length} line(s) queued</span>
          </div>
          <textarea
            value={stdinText}
            onChange={(e) => setStdinText(e.target.value)}
            rows={2}
            placeholder={"Ada Lovelace\n30"}
            className="w-full px-3 py-2 rounded-lg bg-[#050B18] border border-slate-800 font-mono text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-[#5FFFA8]/60"
          />
        </div>
      )}

      {/* Execution History Drawer */}
      {showHistory && history.length > 0 && (
        <div className="px-4 py-3 bg-[#071022] border-b border-slate-800 max-h-40 overflow-y-auto space-y-1.5">
          <p className="text-xs font-semibold text-slate-300">Recent Runs</p>
          {history.map((h) => (
            <div
              key={h.id}
              className="flex items-center justify-between text-xs font-mono px-2.5 py-1.5 rounded bg-[#0A1428] border border-slate-800"
            >
              <span className="text-slate-400 flex items-center gap-2">
                <Clock className="w-3 h-3" /> {h.time} ·{' '}
                <span
                  className={
                    h.status === 'passed' || h.status === 'ok'
                      ? 'text-[#5FFFA8]'
                      : 'text-rose-400'
                  }
                >
                  {h.summary}
                </span>
              </span>
              <span className="text-slate-500 tabular-nums">{h.executionMs} ms</span>
            </div>
          ))}
        </div>
      )}

      {/* Editor Surface */}
      <div
        className={`relative flex font-mono text-sm leading-6 overflow-auto ${
          fullscreen ? 'flex-1 min-h-0' : heightClass
        }`}
      >
        <div
          aria-hidden="true"
          className="select-none py-4 px-3 text-right text-slate-600 bg-[#071022]/80 border-r border-slate-800/80 tabular-nums shrink-0 min-w-[3rem]"
        >
          {lines.map((_, idx) => {
            const lineNum = idx + 1;
            const isErrorLine = errorLineNumber === lineNum;
            return (
              <div
                key={idx}
                className={
                  isErrorLine
                    ? 'text-rose-400 font-bold bg-rose-500/20 -mx-3 px-3 rounded-r'
                    : undefined
                }
              >
                {lineNum}
              </div>
            );
          })}
        </div>

        <div className="relative flex-1 min-w-0">
          <pre
            aria-hidden="true"
            className="pointer-events-none p-4 m-0 whitespace-pre font-mono text-sm leading-6 text-slate-100"
          >
            {lines.map((line, idx) => {
              const isErrorLine = errorLineNumber === idx + 1;
              return (
                <div
                  key={idx}
                  className={
                    isErrorLine
                      ? 'bg-rose-500/15 -mx-4 px-4 border-l-2 border-rose-400'
                      : undefined
                  }
                >
                  {highlightPythonLine(line)}
                </div>
              );
            })}
          </pre>

          <textarea
            ref={textareaRef}
            value={code}
            onChange={(e) => {
              updateCode(e.target.value);
              refreshCompletions(e.target.value, e.target.selectionStart);
            }}
            onKeyDown={handleKeyDown}
            onBlur={() => {
              window.setTimeout(() => setCompletions([]), 160);
            }}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            aria-label="Python code editor"
            className="absolute inset-0 w-full h-full p-4 bg-transparent text-transparent caret-[#5FFFA8] resize-none focus:outline-none font-mono text-sm leading-6 whitespace-pre overflow-hidden selection:bg-[#D4A84B]/30"
          />
        </div>
      </div>

      {/* Inline Lightweight Autocomplete Bar */}
      {completions.length > 0 && (
        <div className="px-4 py-1.5 bg-[#071022] border-t border-slate-800 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-[11px] text-slate-500 mr-1">
            Tab to insert · Esc to dismiss:
          </span>
          {completions.map((cand, idx) => (
            <button
              key={`${cand.kind}-${cand.label}`}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                insertCompletion(cand);
              }}
              className={`px-2 py-0.5 rounded font-mono text-xs transition-colors cursor-pointer ${
                idx === selectedCompletionIdx
                  ? 'bg-[#D4A84B] text-[#060E1F] font-semibold'
                  : 'bg-slate-800/90 text-slate-200 hover:bg-slate-700'
              }`}
            >
              {cand.label}
            </button>
          ))}
        </div>
      )}

      {/* AI Code Reviewer Feedback Drawer */}
      {(reviewError || codeReview) && (
        <div className="border-t border-sky-900/60 bg-[#08152C] px-4 py-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-sky-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Gemini AI Code Review
            </span>
            <button
              type="button"
              onClick={() => {
                setCodeReview(null);
                setReviewError(null);
              }}
              className="p-1 text-slate-400 hover:text-slate-200 cursor-pointer"
              aria-label="Close AI code review"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {reviewError && (
            <p className="text-xs text-rose-300 bg-rose-950/30 border border-rose-900/60 rounded-lg px-3 py-2">
              {reviewError}
            </p>
          )}

          {codeReview && (
            <div className="space-y-2.5 text-xs text-slate-200">
              <p className="leading-relaxed text-slate-200">{codeReview.summary}</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {codeReview.errorsAndBugs.length > 0 && (
                  <div className="p-3 rounded-lg bg-rose-950/25 border border-rose-900/50 space-y-1">
                    <p className="font-semibold text-rose-300">Bugs & Edge Cases</p>
                    <ul className="list-disc pl-4 space-y-1 text-rose-200/90">
                      {codeReview.errorsAndBugs.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {codeReview.readabilityFeedback.length > 0 && (
                  <div className="p-3 rounded-lg bg-slate-900/70 border border-slate-800 space-y-1">
                    <p className="font-semibold text-[#E4BA5E]">Readability & PEP 8</p>
                    <ul className="list-disc pl-4 space-y-1 text-slate-300">
                      {codeReview.readabilityFeedback.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {codeReview.bestPractices.length > 0 && (
                  <div className="p-3 rounded-lg bg-emerald-950/20 border border-emerald-900/50 space-y-1">
                    <p className="font-semibold text-[#5FFFA8]">Python Best Practices</p>
                    <ul className="list-disc pl-4 space-y-1 text-emerald-100/90">
                      {codeReview.bestPractices.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {(codeReview.complexityAnalysis || codeReview.alternativeApproach) && (
                  <div className="p-3 rounded-lg bg-slate-900/70 border border-slate-800 space-y-1.5">
                    {codeReview.complexityAnalysis && (
                      <p className="text-slate-300">
                        <span className="font-semibold text-sky-300">Complexity: </span>
                        {codeReview.complexityAnalysis}
                      </p>
                    )}
                    {codeReview.alternativeApproach && (
                      <p className="text-slate-300">
                        <span className="font-semibold text-sky-300">Alternative Idea: </span>
                        {codeReview.alternativeApproach}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {codeReview.nextHint && (
                <div className="px-3 py-2 rounded-lg bg-[#D4A84B]/10 border border-[#D4A84B]/40 text-[#E4BA5E] flex items-start gap-2">
                  <Lightbulb className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>
                    <strong className="font-semibold">Next Step Hint:</strong> {codeReview.nextHint}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Console Output & Unit Test Results Panel */}
      <div className="border-t border-slate-800 bg-[#050B18] p-4 max-h-80 overflow-y-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
          <span className="text-xs font-medium text-slate-400 tabular-nums">
            Console Output {runResult ? `· ${runResult.executionMs} ms` : '· Ctrl/Cmd + Enter to run'}
            {runResult?.loadedPackages && runResult.loadedPackages.length > 0
              ? ` · Packages: ${runResult.loadedPackages.join(', ')}`
              : ''}
          </span>

          {unitResult && (
            <span
              className={`text-xs font-semibold flex items-center gap-1.5 tabular-nums ${
                unitResult.passed ? 'text-[#5FFFA8]' : 'text-rose-400'
              }`}
            >
              {unitResult.passed ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  All {unitResult.totalCount} Unit Tests Passed
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4" />
                  {unitResult.passedCount} / {unitResult.totalCount} Unit Tests Passed
                </>
              )}
            </span>
          )}

          {validationResult && (
            <span
              className={`text-xs font-semibold flex items-center gap-1.5 ${
                validationResult.passed ? 'text-[#5FFFA8]' : 'text-rose-400'
              }`}
            >
              {validationResult.passed ? (
                <>
                  <CheckCircle2 className="w-4 h-4" /> Challenge Passed
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4" /> Output did not match expected result
                </>
              )}
            </span>
          )}
        </div>

        {running ? (
          <div className="flex items-center gap-2 text-xs text-slate-400 py-2 font-mono">
            <Loader2 className="w-4 h-4 animate-spin text-[#E4BA5E]" />
            {verifyingServer
              ? 'Running authoritative server-side Python 3 verification...'
              : runtimeStatus === 'loading-package'
              ? runtimeDetail || 'Loading NumPy / Pandas scientific runtime...'
              : 'Executing Python inside isolated sandbox...'}
          </div>
        ) : (
          <div className="space-y-3">
            {serverProof && (
              <div className="px-3 py-2 rounded-lg border border-[#5FFFA8]/40 bg-emerald-950/35 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#5FFFA8]">
                  <ShieldCheck className="w-4 h-4" />
                  Trusted Server-Side Verification Passed
                </span>
                <span className="font-mono text-[11px] text-slate-300">
                  Proof: {serverProof.signature.slice(0, 16)}…
                </span>
              </div>
            )}
            {/* Unit Test Breakdown */}
            {unitResult && unitResult.results.length > 0 && (
              <div className="space-y-1.5">
                {unitResult.results.map((t) => (
                  <div
                    key={t.id}
                    className={`flex items-start justify-between gap-3 px-3 py-2 rounded-lg border text-xs ${
                      t.passed
                        ? 'bg-emerald-950/25 border-emerald-900/60 text-emerald-200'
                        : 'bg-rose-950/25 border-rose-900/60 text-rose-200'
                    }`}
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      {t.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-[#5FFFA8] shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <p className="font-medium flex items-center gap-1.5">
                          {t.hidden && <Lock className="w-3 h-3 text-slate-400" />}
                          {t.name}
                        </p>
                        {!t.passed && (
                          <p className="font-mono text-[11px] text-rose-300 mt-0.5 break-words">
                            {t.message}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="font-mono uppercase text-[10px] shrink-0">
                      {t.passed ? 'PASS' : 'FAIL'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Separate Standard Output & Error Consoles */}
            {runResult?.stdout && (
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-500 mb-1">Standard Output</p>
                <pre className="text-xs font-mono text-[#5FFFA8] whitespace-pre-wrap break-words bg-[#0A1428] p-3 rounded-lg border border-slate-800">
                  {runResult.stdout}
                </pre>
              </div>
            )}

            {(runResult?.error || runResult?.stderr) && (
              <div className="space-y-2">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-rose-400 mb-1">
                    Error Console {errorLineNumber ? `· Line ${errorLineNumber} highlighted` : ''}
                  </p>
                  <pre className="text-xs font-mono text-rose-300 whitespace-pre-wrap break-words bg-rose-950/30 p-3 rounded-lg border border-rose-900/60">
                    {runResult.error || runResult.stderr}
                  </pre>
                </div>
                {beginnerErrorTip && (
                  <div className="px-3 py-2.5 rounded-lg bg-amber-950/30 border border-amber-800/60 text-xs text-amber-200 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-[#E4BA5E] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-[#E4BA5E]">Why did this happen?</p>
                      <p className="mt-0.5 leading-relaxed">{beginnerErrorTip}</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {runResult && !runResult.stdout && !runResult.error && !runResult.stderr && !unitResult && (
              <p className="text-xs font-mono text-slate-500">
                Program finished with no output. Add a print() statement to inspect values.
              </p>
            )}

            {validationResult && !validationResult.passed && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="p-3 rounded-lg bg-[#0A1428] border border-slate-800">
                  <p className="text-xs font-medium text-slate-400 mb-1">Expected Output</p>
                  <pre className="text-xs font-mono text-[#E4BA5E] whitespace-pre-wrap">
                    {validationResult.expectedOutput}
                  </pre>
                </div>
                <div className="p-3 rounded-lg bg-[#0A1428] border border-slate-800">
                  <p className="text-xs font-medium text-slate-400 mb-1">Your Output</p>
                  <pre className="text-xs font-mono text-slate-200 whitespace-pre-wrap">
                    {validationResult.actualOutput || '(empty)'}
                  </pre>
                </div>
              </div>
            )}

            {!runResult && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500 py-1">
                <span>Click Run Code to execute Python (supports stdlib, sqlite3, numpy, pandas, and input()).</span>
                {testCases && testCases.length > 0 && (
                  <span className="flex items-center gap-1 text-slate-400">
                    <Code2 className="w-3.5 h-3.5 text-[#E4BA5E]" /> {testCases.length} automated unit tests ready
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
