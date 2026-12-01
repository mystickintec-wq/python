import crypto from 'node:crypto';
import { gradePythonServerSide } from './serverGrader';
import {
  SERVER_EXAMS,
  listPublicExams,
  getPublicExamDetail,
  type ExamQuestionType,
  type ServerExamQuestion,
  type ServerExamSpec,
  type PublicExamSummary,
  type PublicExamQuestion,
  type PublicExamDetail,
  type ExamSubmissionAnswer,
  type GradedExamQuestionResult,
  type TopicBreakdown,
  type GradedExamResult,
} from './examCatalog';

export {
  listPublicExams,
  getPublicExamDetail,
  type ExamQuestionType,
  type ServerExamQuestion,
  type ServerExamSpec,
  type PublicExamSummary,
  type PublicExamQuestion,
  type PublicExamDetail,
  type ExamSubmissionAnswer,
  type GradedExamQuestionResult,
  type TopicBreakdown,
  type GradedExamResult,
};

const FALLBACK_EXAM_SIGNING_SECRET = crypto.randomBytes(32).toString('hex');

function getExamSigningSecret(): string {
  const configured =
    process.env.ASSESSMENT_SIGNING_SECRET?.trim() ||
    process.env.CERTIFICATE_SIGNING_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : FALLBACK_EXAM_SIGNING_SECRET;
}

function signExamProof(payload: {
  uid: string;
  examId: string;
  percentage: number;
  verifiedAt: string;
}): string {
  const canonical = `exam|${payload.uid}|${payload.examId}|${payload.percentage}|${payload.verifiedAt}`;
  return crypto.createHmac('sha256', getExamSigningSecret()).update(canonical).digest('hex');
}


export async function gradeExamSubmission(params: {
  examId: string;
  answers: ExamSubmissionAnswer[];
  durationSeconds?: number;
  uid?: string;
}): Promise<GradedExamResult | null> {
  const exam = SERVER_EXAMS.find((e) => e.id === params.examId);
  if (!exam) return null;

  const answerMap = new Map<string, ExamSubmissionAnswer>();
  for (const ans of params.answers) {
    if (ans && typeof ans.questionId === 'string') {
      answerMap.set(ans.questionId, ans);
    }
  }

  const results: GradedExamQuestionResult[] = [];
  const topicStats = new Map<string, { correct: number; total: number }>();

  for (const q of exam.questions) {
    const submitted = answerMap.get(q.id);
    const stat = topicStats.get(q.topic) || { correct: 0, total: 0 };
    stat.total += 1;

    if (q.type === 'code_writing' && q.codeTests && q.codeTests.length > 0) {
      const code = typeof submitted?.code === 'string' ? submitted.code.slice(0, 12000) : '';
      if (!code.trim()) {
        results.push({
          questionId: q.id,
          type: q.type,
          topic: q.topic,
          passed: false,
          earnedPoints: 0,
          maxPoints: q.points,
          explanation: q.explanation,
          codeFeedback: 'No Python solution was submitted.',
        });
      } else {
        const grade = await gradePythonServerSide({
          assessmentType: 'practice',
          targetId: `exam_${exam.id}_${q.id}`,
          code,
          customTestCases: q.codeTests,
          uid: params.uid,
        });
        const passed = grade.passed;
        if (passed) stat.correct += 1;
        const firstFail = grade.results.find((r) => !r.passed);
        results.push({
          questionId: q.id,
          type: q.type,
          topic: q.topic,
          passed,
          earnedPoints: passed ? q.points : 0,
          maxPoints: q.points,
          explanation: q.explanation,
          codeFeedback: passed
            ? `All ${grade.totalCount} server-side Python unit tests passed.`
            : grade.error || (firstFail ? `${firstFail.name}: ${firstFail.message}` : 'Unit tests did not pass.'),
        });
      }
    } else {
      const selectedIndex =
        typeof submitted?.selectedIndex === 'number' && Number.isInteger(submitted.selectedIndex)
          ? submitted.selectedIndex
          : undefined;
      const passed = selectedIndex !== undefined && selectedIndex === q.correctIndex;
      if (passed) stat.correct += 1;

      results.push({
        questionId: q.id,
        type: q.type,
        topic: q.topic,
        passed,
        earnedPoints: passed ? q.points : 0,
        maxPoints: q.points,
        correctIndex: q.correctIndex,
        selectedIndex,
        explanation: q.explanation,
      });
    }

    topicStats.set(q.topic, stat);
  }

  const totalPoints = results.reduce((sum, r) => sum + r.maxPoints, 0);
  const earnedPoints = results.reduce((sum, r) => sum + r.earnedPoints, 0);
  const percentage = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
  const passed = percentage >= exam.passingScore;
  const verifiedAt = new Date().toISOString();

  const topicBreakdown: TopicBreakdown[] = Array.from(topicStats.entries()).map(([topic, s]) => ({
    topic,
    correct: s.correct,
    total: s.total,
    accuracyPct: s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0,
  }));

  const weakTopics = topicBreakdown.filter((t) => t.accuracyPct < 100).map((t) => t.topic);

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
    durationSeconds: Math.max(0, Math.min(7200, Math.floor(params.durationSeconds || 0))),
    results,
    topicBreakdown,
    weakTopics,
    verifiedAt,
    verificationSignature:
      passed && params.uid
        ? signExamProof({ uid: params.uid, examId: exam.id, percentage, verifiedAt })
        : undefined,
  };
}
