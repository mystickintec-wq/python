import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  checkClientAiRateLimit,
  FRONTEND_AI_MODELS,
  getConfiguredAiProvider,
  requestAiCodeReview,
  requestAiLearningPlan,
  resetClientAiRateLimitsForTests,
  sendTutorChat,
  type FirebaseAiModelFactory,
} from '../lib/aiService';
import {
  buildLocalRuleBasedLearningPlan,
  computeLearnerAnalytics,
  getLast7Days,
} from '../lib/learningCoachService';
import {
  gradeExamInBrowser,
  loadExamCatalog,
  loadExamDetail,
  submitSmartExam,
} from '../lib/examService';
import {
  auditXpLedgerClientSide,
  getAuthoritativeClientXpCap,
} from '../lib/xpAuditClient';
import {
  fetchRuntimeCapabilities,
  getCachedRuntimeCapabilities,
  resetRuntimeCapabilitiesCache,
} from '../lib/apiClient';
import {
  checkServerGraderHealth,
  verifyCertificateSealStatus,
} from '../lib/serverGraderClient';
import { BASE_CURRICULUM } from '../data/curriculum';

describe('Frontend-First Spark Architecture Adapters', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    resetClientAiRateLimitsForTests();
    resetRuntimeCapabilitiesCache();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  describe('apiClient Spark detection & HTML fallback guard', () => {
    it('treats HTML SPA responses from /api/health as Spark frontend-only mode instead of crashing', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue(
        new Response('<!doctype html><html><body>SPA</body></html>', {
          status: 200,
          headers: { 'content-type': 'text/html; charset=utf-8' },
        })
      );

      const caps = await fetchRuntimeCapabilities({ force: true });
      expect(caps.online).toBe(false);
      expect(caps.mode).toBe('frontend-spark');
      expect(caps.geminiTutorEnabled).toBe(false);
      expect(getCachedRuntimeCapabilities()?.mode).toBe('frontend-spark');

      const health = await checkServerGraderHealth();
      expect(health).toBeNull();
    });

    it('detects Express backend mode when /api/health returns valid JSON capabilities', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            status: 'ok',
            runtime: 'python3',
            serverGradingEnabled: true,
            examCodeGradingSupported: true,
            geminiTutorEnabled: true,
            smartExamsAvailable: 6,
          }),
          {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }
        )
      );

      const caps = await fetchRuntimeCapabilities({ force: true });
      expect(caps.online).toBe(true);
      expect(caps.mode).toBe('express-server');
      expect(caps.serverGradingEnabled).toBe(true);
      expect(caps.geminiTutorEnabled).toBe(true);
    });
  });

  describe('aiService — Firebase AI Logic & Hybrid Provider Adapter', () => {
    it('parses provider preference safely and defaults to auto', () => {
      expect(getConfiguredAiProvider('firebase-ai-logic')).toBe('firebase-ai-logic');
      expect(getConfiguredAiProvider('backend')).toBe('backend');
      expect(getConfiguredAiProvider('unexpected')).toBe('auto');
    });

    it('routes Tutor chat through Firebase AI Logic with active Gemini models and zero private keys', async () => {
      const capturedParams: Array<{ model: string; systemInstruction: string }> = [];
      const mockFactory: FirebaseAiModelFactory = async (params) => {
        capturedParams.push({ model: params.model, systemInstruction: params.systemInstruction });
        return {
          generateContent: async () => ({
            response: {
              text: () => 'A Python `list` is mutable while a `tuple` is immutable.',
            },
          }),
        };
      };

      const res = await sendTutorChat(
        {
          message: 'What is the difference between a list and a tuple?',
          level: 'beginner',
          mode: 'fast',
          history: [{ role: 'user', text: 'Hi tutor!' }],
          context: { activeView: 'lesson', currentDayNumber: 5, currentDayTitle: 'Lists' },
        },
        { providerOverride: 'firebase-ai-logic', modelFactory: mockFactory }
      );

      expect(res.source).toBe('firebase-ai-logic');
      expect(res.model).toBe(FRONTEND_AI_MODELS.fast);
      expect(res.reply).toContain('mutable');
      expect(capturedParams[0].model).toBe(FRONTEND_AI_MODELS.fast);
      expect(capturedParams[0].systemInstruction).toContain('Day 5');
    });

    it('falls back from a quota-busy standard Gemini model to the known lightweight tutor model', async () => {
      const attemptedModels: string[] = [];
      const mockFactory: FirebaseAiModelFactory = async (params) => {
        attemptedModels.push(params.model);
        if (params.model === FRONTEND_AI_MODELS.standard) {
          throw new Error('429 RESOURCE_EXHAUSTED: model quota exceeded');
        }
        return {
          generateContent: async () => ({
            response: { text: () => 'A Python dictionary stores key-value pairs.' },
          }),
        };
      };

      const result = await sendTutorChat(
        {
          message: 'What is a dictionary?',
          level: 'beginner',
          mode: 'standard',
          history: [],
          context: {},
        },
        { providerOverride: 'firebase-ai-logic', modelFactory: mockFactory }
      );

      expect(attemptedModels).toEqual([FRONTEND_AI_MODELS.standard, FRONTEND_AI_MODELS.fast]);
      expect(result.model).toBe(FRONTEND_AI_MODELS.fast);
      expect(result.reply).toContain('key-value pairs');
    });

    it('routes AI Code Review through Firebase AI Logic and validates structured JSON response', async () => {
      const mockFactory: FirebaseAiModelFactory = async (params) => {
        expect(params.jsonSchema).toBe('code_review');
        return {
          generateContent: async () => ({
            response: {
              text: () =>
                JSON.stringify({
                  summary: 'Clean loop structure with one off-by-one boundary to check.',
                  errorsAndBugs: ['range(1, n) excludes n when inclusive sum is required.'],
                  readabilityFeedback: ['Use descriptive variable names like total_sum.'],
                  bestPractices: ['Consider sum(range(1, n + 1)) for clarity.'],
                  complexityAnalysis: 'O(n) time, O(1) space.',
                  alternativeApproach: 'Use Gauss formula n * (n + 1) // 2.',
                  nextHint: 'Test with n = 5 and verify whether 5 is included.',
                }),
            },
          }),
        };
      };

      const review = await requestAiCodeReview(
        {
          code: 'def total(n):\n    s = 0\n    for i in range(1, n):\n        s += i\n    return s',
          level: 'beginner',
          goal: 'Return inclusive sum 1..n',
        },
        { providerOverride: 'firebase-ai-logic', modelFactory: mockFactory }
      );

      expect(review.source).toBe('firebase-ai-logic');
      expect(review.model).toBe(FRONTEND_AI_MODELS.standard);
      expect(review.errorsAndBugs[0]).toContain('range(1, n)');
      expect(review.nextHint).toContain('n = 5');
    });

    it('routes AI Learning Coach plan through Firebase AI Logic and clamps invalid day numbers safely', async () => {
      const mockFactory: FirebaseAiModelFactory = async (params) => {
        expect(params.jsonSchema).toBe('learning_plan');
        return {
          generateContent: async () => ({
            response: {
              text: () =>
                JSON.stringify({
                  learnerSummary: 'Solid momentum in Python fundamentals.',
                  recommendedDifficulty: 'elementary',
                  focusTopics: ['Dictionaries', 'Functions'],
                  recommendedLessons: [
                    { dayNumber: 99, title: 'Capstone', reason: 'Clamped to 30' },
                    { dayNumber: 0, title: 'Day 1', reason: 'Clamped to 1' },
                  ],
                  recommendedProject: {
                    title: 'Word Counter CLI',
                    difficulty: 'beginner',
                    reason: 'Strengthens dictionaries.',
                  },
                  revisionExercise: {
                    title: 'Frequency Map',
                    topic: 'Dictionaries',
                    difficulty: 'elementary',
                    prompt: 'Count words in a sentence.',
                    starterCode: 'def count_words(text):\n    pass\n',
                    hint: 'Split text and update a dict.',
                  },
                }),
            },
          }),
        };
      };

      const plan = await requestAiLearningPlan(
        {
          level: 'beginner',
          completedDaysCount: 8,
          currentStreak: 4,
          averageQuizScore: 82,
          codingPassRate: 78,
          strugglingTopics: ['Dictionaries'],
          recentPassedTopics: ['Loops'],
          completedProjectCount: 1,
        },
        { providerOverride: 'firebase-ai-logic', modelFactory: mockFactory }
      );

      expect(plan.source).toBe('firebase-ai-logic');
      expect(plan.recommendedLessons[0].dayNumber).toBe(30);
      expect(plan.recommendedLessons[1].dayNumber).toBe(1);
      expect(plan.recommendedDifficulty).toBe('elementary');
    });

    it('enforces soft client-side sliding-window rate limits per AI bucket', () => {
      const baseTime = 1_700_000_000_000;
      for (let i = 0; i < 5; i += 1) {
        const allowed = checkClientAiRateLimit('plan', baseTime + i * 1000);
        expect(allowed.allowed).toBe(true);
      }
      const blocked = checkClientAiRateLimit('plan', baseTime + 6000);
      expect(blocked.allowed).toBe(false);
      expect(blocked.retryAfterSec).toBeGreaterThan(0);

      // After 5-minute window expires, requests are permitted again
      const recovered = checkClientAiRateLimit('plan', baseTime + 5 * 60_000 + 10_000);
      expect(recovered.allowed).toBe(true);
    });

    it('maps Firebase AI Logic disabled/quota errors into clear actionable messages', async () => {
      const disabledFactory: FirebaseAiModelFactory = async () => {
        throw new Error('PERMISSION_DENIED: firebasevertexai API has not been used in project');
      };
      await expect(
        sendTutorChat(
          {
            message: 'Explain decorators',
            level: 'intermediate',
            mode: 'standard',
            history: [],
            context: {},
          },
          { providerOverride: 'firebase-ai-logic', modelFactory: disabledFactory }
        )
      ).rejects.toThrow(/Firebase AI Logic/i);

      const quotaFactory: FirebaseAiModelFactory = async () => {
        throw new Error('429 RESOURCE_EXHAUSTED quota exceeded');
      };
      await expect(
        sendTutorChat(
          {
            message: 'Explain generators',
            level: 'intermediate',
            mode: 'standard',
            history: [],
            context: {},
          },
          { providerOverride: 'firebase-ai-logic', modelFactory: quotaFactory }
        )
      ).rejects.toThrow(/quota/i);

      // Regression: a 404 error whose URL contains firebasevertexai.googleapis.com must NOT say "not enabled"
      const model404Factory: FirebaseAiModelFactory = async () => {
        throw new Error(
          'Error fetching from https://firebasevertexai.googleapis.com/v1beta/projects/gen-lang-client-0924729560/models/x:generateContent: [404 Not Found] models/x is not found'
        );
      };
      await expect(
        sendTutorChat(
          {
            message: 'Explain sets',
            level: 'beginner',
            mode: 'standard',
            history: [],
            context: {},
          },
          { providerOverride: 'firebase-ai-logic', modelFactory: model404Factory }
        )
      ).rejects.toThrow(/model is temporarily unavailable/i);

      const blocked403Factory: FirebaseAiModelFactory = async () => {
        throw new Error(
          'Error fetching from https://firebasevertexai.googleapis.com/v1beta/projects/gen-lang-client-0924729560/models/x:generateContent: [403 Forbidden] API_KEY_HTTP_REFERRER_BLOCKED'
        );
      };
      await expect(
        sendTutorChat(
          {
            message: 'Explain tuples',
            level: 'beginner',
            mode: 'standard',
            history: [],
            context: {},
          },
          { providerOverride: 'firebase-ai-logic', modelFactory: blocked403Factory }
        )
      ).rejects.toThrow(/403 Permission Denied/i);

      const appCheck401Factory: FirebaseAiModelFactory = async () => {
        throw new Error(
          'Error fetching from https://firebasevertexai.googleapis.com/v1beta/projects/gen-lang-client-0924729560/models/gemini-4-hydrogen:generateContent: [401 Unauthorized] Firebase App Check token is invalid.'
        );
      };
      await expect(
        sendTutorChat(
          {
            message: 'Explain dicts',
            level: 'beginner',
            mode: 'standard',
            history: [],
            context: {},
          },
          { providerOverride: 'firebase-ai-logic', modelFactory: appCheck401Factory }
        )
      ).rejects.toThrow(/App Check/i);
    });

    it('preserves optional backend proxy routing when providerOverride is backend', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ reply: 'Backend answer', model: 'gemini-4-hydrogen' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      );

      const res = await sendTutorChat(
        {
          message: 'Explain recursion',
          level: 'intermediate',
          mode: 'standard',
          history: [],
          context: {},
          idToken: 'fake-token',
        },
        { providerOverride: 'backend' }
      );

      expect(res.source).toBe('backend-api');
      expect(res.reply).toBe('Backend answer');
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    });
  });

  describe('learningCoachService — Local Analytics & Transparent Rule-Based Fallback', () => {
    it('computes accurate weekly series, pass rates, and struggling topics from local progress', () => {
      const refDate = new Date('2026-12-01T12:00:00Z');
      const last7 = getLast7Days(refDate);
      expect(last7).toHaveLength(7);

      const analytics = computeLearnerAnalytics({
        curriculum: BASE_CURRICULUM,
        progressMap: {
          1: {
            userId: 'u',
            dayNumber: 1,
            lessonRead: true,
            challengePassed: true,
            quizPassed: true,
            quizBestScore: 90,
            completionPercentage: 100,
            status: 'completed',
            bookmarked: false,
            notes: '',
            xpLessonAwarded: true,
            xpChallengeAwarded: true,
            xpQuizAwarded: true,
          },
          2: {
            userId: 'u',
            dayNumber: 2,
            lessonRead: true,
            challengePassed: true,
            quizPassed: true,
            quizBestScore: 80,
            completionPercentage: 100,
            status: 'completed',
            bookmarked: false,
            notes: '',
            xpLessonAwarded: true,
            xpChallengeAwarded: true,
            xpQuizAwarded: true,
          },
        },
        projectProgressMap: {},
        quizAttempts: [
          {
            id: 'q1',
            userId: 'u',
            dayNumber: 1,
            score: 90,
            totalQuestions: 5,
            passed: true,
          },
          {
            id: 'q2',
            userId: 'u',
            dayNumber: 2,
            score: 60,
            totalQuestions: 5,
            passed: false,
          },
        ],
        codingSubmissions: [
          {
            id: 'c1',
            userId: 'u',
            dayNumber: 1,
            exerciseTitle: 'Hello Python',
            submittedCode: 'print("hi")',
            executionStatus: 'passed',
            output: 'hi',
          },
        ],
        dailyActivities: [
          {
            userId: 'u',
            activityDate: last7[6].dateKey,
            activitiesCompleted: 2,
            xpEarned: 250,
          },
        ],
        totalXp: 250,
        referenceDate: refDate,
      });

      expect(analytics.completedDaysCount).toBe(2);
      expect(analytics.remainingLessons).toBe(28);
      expect(analytics.avgQuizScore).toBe(75);
      expect(analytics.codingPassRate).toBe(100);
      expect(analytics.weeklyTotalXp).toBe(250);
      expect(analytics.strugglingTopics).toContain(BASE_CURRICULUM[1].title);
      expect(analytics.nextIncompleteDays[0].dayNumber).toBe(3);

      const fallbackPlan = buildLocalRuleBasedLearningPlan(analytics, 'Quota busy');
      expect(fallbackPlan.planSource).toBe('local-analytics');
      expect(fallbackPlan.fallbackNotice).toContain('rule-based study plan');
      expect(fallbackPlan.recommendedLessons[0].dayNumber).toBe(3);
      expect(fallbackPlan.revisionExercise.starterCode.length).toBeGreaterThan(10);
    });
  });

  describe('examService — Browser Pyodide Smart Exam Execution', () => {
    it('loads public exam catalog and detail locally in Spark mode without exposing answer keys', async () => {
      const catalog = await loadExamCatalog({ modeOverride: 'browser-educational' });
      expect(catalog.mode).toBe('browser-educational');
      expect(catalog.exams.length).toBeGreaterThanOrEqual(6);

      const firstId = catalog.exams[0].id;
      const detail = await loadExamDetail(firstId, { modeOverride: 'browser-educational' });
      expect(detail.mode).toBe('browser-educational');
      expect(detail.exam.questions.length).toBeGreaterThan(0);
      // Public questions strip correctIndex before grading
      for (const q of detail.exam.questions) {
        expect('correctIndex' in q).toBe(false);
      }
    });

    it('grades objective and Pyodide code_writing questions locally and badges browser-educational mode honestly', async () => {
      const catalog = await loadExamCatalog({ modeOverride: 'browser-educational' });
      const targetExamId = catalog.exams[0].id;
      const detail = await loadExamDetail(targetExamId, { modeOverride: 'browser-educational' });

      const answers = detail.exam.questions.map((q) =>
        q.type === 'code_writing'
          ? { questionId: q.id, code: 'def solve():\n    return 42\n' }
          : { questionId: q.id, selectedIndex: 0 }
      );

      let codeRunnerCalls = 0;
      const result = await gradeExamInBrowser({
        examId: targetExamId,
        answers,
        durationSeconds: 120,
        runCodeTests: async (_code, testCases) => {
          codeRunnerCalls += 1;
          return {
            passed: true,
            passedCount: testCases.length,
            totalCount: testCases.length,
            results: testCases.map((t) => ({
              id: t.id,
              name: t.name,
              passed: true,
              hidden: Boolean(t.hidden),
              message: 'ok',
            })),
            stdout: '',
            stderr: '',
            error: null,
            executionMs: 12,
            timedOut: false,
            runtime: 'pyodide-worker',
          };
        },
      });

      expect(result.gradingMode).toBe('browser-educational');
      expect(result.edgeGradingNote).toContain('not tamper-proof');
      expect(result.totalPoints).toBeGreaterThan(0);
      expect(result.results.length).toBe(detail.exam.questions.length);

      const hasCodeQuestion = detail.exam.questions.some((q) => q.type === 'code_writing');
      if (hasCodeQuestion) {
        expect(codeRunnerCalls).toBeGreaterThan(0);
      }

      // submitSmartExam with browser-educational override delegates to local Pyodide grading
      const submitted = await submitSmartExam({
        examId: targetExamId,
        answers,
        durationSeconds: 95,
        modeOverride: 'browser-educational',
        runCodeTests: async (_code, testCases) => ({
          passed: false,
          passedCount: 0,
          totalCount: testCases.length,
          results: testCases.map((t) => ({
            id: t.id,
            name: t.name,
            passed: false,
            hidden: Boolean(t.hidden),
            message: 'AssertionError: expected 42',
          })),
          stdout: '',
          stderr: '',
          error: null,
          executionMs: 9,
          timedOut: false,
          runtime: 'pyodide-worker',
        }),
      });
      expect(submitted.gradingMode).toBe('browser-educational');
    });
  });

  describe('xpAuditClient & serverGraderClient Spark honesty boundaries', () => {
    it('flags non-deterministic IDs, invalid sourceKeys, cap violations, and duplicates in structural audit', () => {
      expect(getAuthoritativeClientXpCap('day_1_lesson')).toBe(120);
      expect(getAuthoritativeClientXpCap('smart_exam_foundations')).toBe(400);

      const report = auditXpLedgerClientSide([
        {
          id: 'uid1_day_1_lesson',
          userId: 'uid1',
          sourceKey: 'day_1_lesson',
          amount: 100,
        },
        {
          id: 'random_doc_id',
          userId: 'uid1',
          sourceKey: 'invalid!key',
          amount: 9999,
        },
        {
          id: 'uid1_day_1_lesson',
          userId: 'uid1',
          sourceKey: 'day_1_lesson',
          amount: 100,
        },
      ]);

      expect(report.auditMode).toBe('client-structural');
      expect(report.auditedCount).toBe(3);
      expect(report.verifiedCount).toBe(0);
      expect(report.unverifiedCount).toBe(3);
      expect(report.duplicateCount).toBe(1);
      expect(report.anomalyCount).toBe(2);
      expect(report.anomalies[0].issues).toContain('non-deterministic-doc-id');
      expect(report.anomalies[0].issues).toContain('invalid-source-key');
      expect(report.anomalies[0].issues.some((i) => i.startsWith('amount-exceeds-cap'))).toBe(true);
      expect(report.anomalies[1].issues).toContain('duplicate-claim');
      expect(report.note).toContain('HMAC');
    });

    it('reports backend-unavailable for HMAC certificate seal verification when running on Spark without backend', async () => {
      globalThis.fetch = vi.fn().mockRejectedValue(new Error('Network offline'));

      const status = await verifyCertificateSealStatus({
        certificateNumber: 'CQ-2026-0001',
        studentName: 'Ada Lovelace',
        courseTitle: '30 Days of Python',
        verificationHash: 'abc123',
      });
      expect(status).toBe('backend-unavailable');
    });
  });

  describe('firebase.json Spark Hosting & /api exclusion config', () => {
    it('excludes /api/** from SPA index.html catch-all rewrite and keeps zero paid Blaze bindings', () => {
      const firebaseConfig = JSON.parse(
        fs.readFileSync(path.join(process.cwd(), 'firebase.json'), 'utf8')
      ) as {
        hosting: {
          public: string;
          rewrites: Array<{ source?: string; regex?: string; destination?: string }>;
        };
      };

      expect(firebaseConfig.hosting.public).toBe('dist');
      expect(firebaseConfig.hosting.rewrites).toEqual([
        {
          source: '!/api/**',
          destination: '/index.html',
        },
      ]);
    });
  });
});
