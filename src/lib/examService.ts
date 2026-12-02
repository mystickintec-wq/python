import { apiUrl, fetchRuntimeCapabilities } from './apiClient';
import {
  getPublicExamDetail,
  listPublicExams,
  SERVER_EXAMS,
  type ExamSubmissionAnswer,
  type GradedExamQuestionResult,
  type GradedExamResult,
  type PublicExamDetail,
  type PublicExamSummary,
  type TopicBreakdown,
} from './examCatalog';
import { pythonSandbox, type UnitTestSuiteResult } from './pythonSandbox';
import type { UnitTestCase } from '../types';

export type ExamGradingMode = 'server-authoritative' | 'edge-objective' | 'browser-educational';

export interface ExamCatalogLoadResult {
  exams: PublicExamSummary[];
  mode: ExamGradingMode;
}

export interface ExamDetailLoadResult {
  exam: PublicExamDetail;
  mode: ExamGradingMode;
}

export interface ClientGradedExamResult extends GradedExamResult {
  gradingMode: ExamGradingMode;
}

export type BrowserUnitTestRunner = (
  code: string,
  testCases: UnitTestCase[]
) => Promise<UnitTestSuiteResult>;

async function resolveExamBackendMode(modeOverride?: ExamGradingMode): Promise<ExamGradingMode> {
  if (modeOverride) return modeOverride;
  const caps = await fetchRuntimeCapabilities();
  if (!caps.online || caps.smartExamsAvailable <= 0) {
    return 'browser-educational';
  }
  return caps.examCodeGradingSupported ? 'server-authoritative' : 'edge-objective';
}

export async function loadExamCatalog(options?: {
  modeOverride?: ExamGradingMode;
}): Promise<ExamCatalogLoadResult> {
  const mode = await resolveExamBackendMode(options?.modeOverride);
  if (mode !== 'browser-educational') {
    try {
      const resp = await fetch(apiUrl('/api/exams/catalog'));
      const data = (await resp.json().catch(() => ({}))) as { exams?: PublicExamSummary[] };
      if (resp.ok && Array.isArray(data.exams) && data.exams.length > 0) {
        return { exams: data.exams, mode };
      }
    } catch {
      // Fall back to local Spark catalog if optional backend becomes unreachable
    }
  }

  return {
    exams: listPublicExams(),
    mode: 'browser-educational',
  };
}

export async function loadExamDetail(
  examId: string,
  options?: { modeOverride?: ExamGradingMode }
): Promise<ExamDetailLoadResult> {
  const mode = await resolveExamBackendMode(options?.modeOverride);
  if (mode !== 'browser-educational') {
    try {
      const resp = await fetch(apiUrl(`/api/exams/${encodeURIComponent(examId)}`));
      const detail = (await resp.json().catch(() => ({}))) as PublicExamDetail;
      if (resp.ok && Array.isArray(detail.questions)) {
        return { exam: detail, mode };
      }
    } catch {
      // Fall back to local Spark exam catalog
    }
  }

  const localDetail = getPublicExamDetail(examId);
  if (!localDetail) {
    throw new Error('Examination not found.');
  }
  return { exam: localDetail, mode: 'browser-educational' };
}

/**
 * Browser-side educational exam grading using the isolated Pyodide Web Worker for code_writing questions.
 * Clearly labeled as browser practice grading (not tamper-proof); preserves future server verification.
 */
export async function gradeExamInBrowser(params: {
  examId: string;
  answers: ExamSubmissionAnswer[];
  durationSeconds: number;
  runCodeTests?: BrowserUnitTestRunner;
}): Promise<ClientGradedExamResult> {
  const exam = SERVER_EXAMS.find((e) => e.id === params.examId);
  if (!exam) {
    throw new Error('Examination not found.');
  }

  const answerMap = new Map(params.answers.map((a) => [a.questionId, a]));
  const runner: BrowserUnitTestRunner =
    params.runCodeTests ?? ((code, tests) => pythonSandbox.runUnitTests(code, tests));

  const results: GradedExamQuestionResult[] = [];
  const topicStats = new Map<string, { correct: number; total: number }>();
  let earnedPoints = 0;
  let totalPoints = 0;

  for (const q of exam.questions) {
    totalPoints += q.points;
    const entry = topicStats.get(q.topic) || { correct: 0, total: 0 };
    entry.total += 1;

    const submitted = answerMap.get(q.id);

    if (q.type === 'code_writing' && q.codeTests && q.codeTests.length > 0) {
      const submittedCode = typeof submitted?.code === 'string' ? submitted.code : '';
      let passed = false;
      let codeFeedback = 'No Python code was submitted.';

      if (submittedCode.trim()) {
        const unitCases: UnitTestCase[] = q.codeTests.map((t) => ({
          id: t.id,
          name: t.name,
          testCode: t.testCode,
          hidden: t.hidden,
        }));
        const runRes = await runner(submittedCode, unitCases);
        passed = runRes.passed;
        if (runRes.error) {
          codeFeedback = runRes.error.slice(0, 400);
        } else if (passed) {
          codeFeedback = `All ${runRes.passedCount}/${runRes.totalCount} Pyodide browser tests passed.`;
        } else {
          const firstFail = runRes.results.find((r) => !r.passed);
          codeFeedback =
            firstFail?.message ||
            `${runRes.passedCount}/${runRes.totalCount} Pyodide browser tests passed.`;
        }
      }

      if (passed) {
        earnedPoints += q.points;
        entry.correct += 1;
      }

      results.push({
        questionId: q.id,
        type: q.type,
        topic: q.topic,
        passed,
        earnedPoints: passed ? q.points : 0,
        maxPoints: q.points,
        explanation: q.explanation,
        codeFeedback,
      });
    } else {
      const selected =
        typeof submitted?.selectedIndex === 'number' ? submitted.selectedIndex : undefined;
      const passed = selected !== undefined && selected === q.correctIndex;
      if (passed) {
        earnedPoints += q.points;
        entry.correct += 1;
      }

      results.push({
        questionId: q.id,
        type: q.type,
        topic: q.topic,
        passed,
        earnedPoints: passed ? q.points : 0,
        maxPoints: q.points,
        correctIndex: q.correctIndex,
        selectedIndex: selected,
        explanation: q.explanation,
      });
    }

    topicStats.set(q.topic, entry);
  }

  const percentage = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
  const passed = percentage >= exam.passingScore;

  const topicBreakdown: TopicBreakdown[] = Array.from(topicStats.entries()).map(([topic, stat]) => ({
    topic,
    correct: stat.correct,
    total: stat.total,
    accuracyPct: stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0,
  }));

  const weakTopics = topicBreakdown.filter((t) => t.accuracyPct < 70).map((t) => t.topic);

  return {
    examId: exam.id,
    examTitle: exam.title,
    level: exam.level,
    earnedPoints,
    totalPoints,
    percentage,
    passed,
    passingScore: exam.passingScore,
    xpAwarded: passed ? exam.xpReward : 0,
    durationSeconds: Math.max(0, Math.round(params.durationSeconds || 0)),
    results,
    topicBreakdown,
    weakTopics,
    verifiedAt: new Date().toISOString(),
    gradingMode: 'browser-educational',
    edgeGradingNote:
      'Browser Practice Grading (Spark Frontend Mode): Objective and Python code checks ran locally in Pyodide. Browser-side scores support self-paced learning and are not tamper-proof; connect the optional backend for proctored server verification.',
  };
}

export async function submitSmartExam(params: {
  examId: string;
  answers: ExamSubmissionAnswer[];
  durationSeconds: number;
  idToken?: string | null;
  modeOverride?: ExamGradingMode;
  runCodeTests?: BrowserUnitTestRunner;
}): Promise<ClientGradedExamResult> {
  const mode = await resolveExamBackendMode(params.modeOverride);
  if (mode !== 'browser-educational') {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (params.idToken) {
      headers.Authorization = `Bearer ${params.idToken}`;
    }
    const resp = await fetch(apiUrl(`/api/exams/${encodeURIComponent(params.examId)}/submit`), {
      method: 'POST',
      headers,
      body: JSON.stringify({
        answers: params.answers,
        durationSeconds: params.durationSeconds,
      }),
    });
    const payload = (await resp.json().catch(() => ({}))) as GradedExamResult & { error?: string };
    if (!resp.ok || typeof payload.percentage !== 'number') {
      throw new Error(payload.error || 'Server could not grade this exam right now.');
    }
    return {
      ...payload,
      gradingMode: payload.edgeGradingNote ? 'edge-objective' : 'server-authoritative',
    };
  }

  return gradeExamInBrowser({
    examId: params.examId,
    answers: params.answers,
    durationSeconds: params.durationSeconds,
    runCodeTests: params.runCodeTests,
  });
}
