import { apiUrl, fetchRuntimeCapabilities } from './apiClient';
import {
  ensureFirebaseAppCheck,
  firebaseApp,
  isAppCheckConfigured,
} from './firebase';
import type { TutorLearningLevel, TutorSpeedMode } from './tutorMarkdown';
import type {
  CodeReviewResult,
  PersonalizedLearningPlan,
  TutorHistoryTurn,
  TutorLearningContext,
} from './geminiTutor';
import {
  CODE_REVIEW_QUALITY_GUIDANCE,
  LEARNING_PLAN_QUALITY_GUIDANCE,
  TUTOR_QUALITY_GUIDANCE,
} from './aiPromptGuidance';

export type AiProviderPreference = 'auto' | 'backend' | 'firebase-ai-logic';
export type ActiveAiSource = 'backend-api' | 'firebase-ai-logic';

export interface TutorChatResponse {
  reply: string;
  model: string;
  source: ActiveAiSource;
}

export interface AiCodeReviewResponse extends CodeReviewResult {
  source: ActiveAiSource;
}

export interface AiLearningPlanResponse extends PersonalizedLearningPlan {
  source: ActiveAiSource;
}

export interface TutorChatInput {
  message: string;
  level: TutorLearningLevel;
  mode: TutorSpeedMode;
  history: TutorHistoryTurn[];
  context: TutorLearningContext;
  idToken?: string | null;
}

export interface CodeReviewInput {
  code: string;
  level: TutorLearningLevel;
  goal?: string;
  lastError?: string;
  idToken?: string | null;
}

export interface LearningPlanInput {
  level: TutorLearningLevel;
  completedDaysCount: number;
  currentStreak: number;
  averageQuizScore: number | null;
  codingPassRate: number | null;
  strugglingTopics: string[];
  recentPassedTopics: string[];
  completedProjectCount: number;
  idToken?: string | null;
}

export const FRONTEND_AI_MODELS: Record<TutorSpeedMode, string> = {
  standard: 'gemini-4-hydrogen',
  fast: 'gemini-3.1-flash-lite',
};

const VALID_LEVELS = new Set<TutorLearningLevel>([
  'absolute_beginner',
  'beginner',
  'elementary',
  'intermediate',
  'advanced',
  'professional',
]);

const LEVEL_GUIDANCE: Record<TutorLearningLevel, string> = {
  absolute_beginner:
    'The learner is an ABSOLUTE BEGINNER with little or no coding experience. Use plain, everyday English, relatable real-world analogies, short 2-5 line Python examples, and define every technical term when first introduced.',
  beginner:
    'The learner is a BEGINNER learning core Python syntax (variables, conditionals, loops, basic functions). Keep explanations friendly, clear, and concrete with brief runnable examples.',
  elementary:
    'The learner is at an ELEMENTARY level comfortable with basic syntax and working on collections, strings, file handling, and multi-step problems. Reinforce problem decomposition and clean naming.',
  intermediate:
    'The learner is at an INTERMEDIATE level working with functions, OOP, comprehensions, modules, and error handling. Emphasize Pythonic idioms, readability, and debugging strategies.',
  advanced:
    'The learner is at an ADVANCED level. Discuss edge cases, algorithmic complexity, typing, testing, modularity, and clean architecture concisely without over-explaining basics.',
  professional:
    'The learner is a PROFESSIONAL developer. Be concise, precise, and direct — focus on idiomatic Python, maintainability, performance trade-offs, testing, and production best practices.',
};

// Soft client-side UX usage guardrails (NOT a replacement for server-side enforcement or Firebase App Check)
const CLIENT_RATE_LIMITS = {
  chat: { maxRequests: 15, windowMs: 5 * 60_000 },
  review: { maxRequests: 8, windowMs: 5 * 60_000 },
  plan: { maxRequests: 5, windowMs: 5 * 60_000 },
} as const;

type ClientBucketKey = keyof typeof CLIENT_RATE_LIMITS;
const clientRequestLog: Record<ClientBucketKey, number[]> = {
  chat: [],
  review: [],
  plan: [],
};

export function checkClientAiRateLimit(
  bucket: ClientBucketKey,
  nowMs = Date.now()
): { allowed: boolean; retryAfterSec: number; remaining: number } {
  const cfg = CLIENT_RATE_LIMITS[bucket];
  const recent = clientRequestLog[bucket].filter((ts) => nowMs - ts < cfg.windowMs);
  clientRequestLog[bucket] = recent;

  if (recent.length >= cfg.maxRequests) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(1, Math.ceil((cfg.windowMs - (nowMs - oldest)) / 1000));
    return { allowed: false, retryAfterSec, remaining: 0 };
  }

  recent.push(nowMs);
  return {
    allowed: true,
    retryAfterSec: 0,
    remaining: Math.max(0, cfg.maxRequests - recent.length),
  };
}

export function resetClientAiRateLimitsForTests(): void {
  clientRequestLog.chat = [];
  clientRequestLog.review = [];
  clientRequestLog.plan = [];
}

export function getConfiguredAiProvider(override?: string): AiProviderPreference {
  const raw =
    typeof override === 'string'
      ? override
      : typeof import.meta !== 'undefined' && import.meta.env?.VITE_AI_PROVIDER
        ? String(import.meta.env.VITE_AI_PROVIDER)
        : 'auto';

  const normalized = raw.trim().toLowerCase();
  if (normalized === 'backend' || normalized === 'firebase-ai-logic') {
    return normalized;
  }
  return 'auto';
}

export function buildFrontendTutorInstruction(
  level: TutorLearningLevel,
  context: TutorLearningContext
): string {
  const contextLines: string[] = [];
  if (context.activeView) contextLines.push(`- Active section: ${context.activeView}`);
  if (context.currentDayNumber) {
    const titlePart = context.currentDayTitle ? ` — ${context.currentDayTitle}` : '';
    const modulePart = context.currentModuleName ? ` (${context.currentModuleName})` : '';
    contextLines.push(`- Current lesson: Day ${context.currentDayNumber}${titlePart}${modulePart}`);
  }
  if (typeof context.completedDaysCount === 'number') {
    contextLines.push(`- Curriculum progress: ${context.completedDaysCount}/${context.totalDays ?? 30} days completed`);
  }
  if (typeof context.currentStreak === 'number' && context.currentStreak > 0) {
    contextLines.push(`- Learning streak: ${context.currentStreak} consecutive day(s)`);
  }

  const contextSection =
    contextLines.length > 0
      ? `\nCURRENT LEARNING CONTEXT (anonymous, non-personal):\n${contextLines.join('\n')}`
      : '';

  return [
    'You are the CODE QUEST AI Tutor, an encouraging, expert Python programming mentor built into the CODE QUEST learning academy (5 learning pathways: Python From Zero, 30 Days of Python, Practice Arena, Project Lab, and Python Mastery).',
    '',
    'LEARNING-LEVEL ADAPTATION:',
    LEVEL_GUIDANCE[VALID_LEVELS.has(level) ? level : 'beginner'],
    '',
    'PEDAGOGY & HINT-FIRST RULE:',
    '- When a student asks for help solving an exercise or coding challenge, explain the concept or mistake first, offer a guiding hint or small parallel example, and avoid immediately dumping the complete final solution unless explicitly requested.',
    '',
    TUTOR_QUALITY_GUIDANCE,
    '',
    'RESPONSE STYLE:',
    '- Use clear Markdown (short paragraphs, bullet lists, bold key terms, fenced ```python blocks).',
    '- Never output raw HTML or script tags. Never ask for personal information, passwords, or API keys.',
    contextSection,
  ]
    .filter(Boolean)
    .join('\n');
}

export interface MinimalFirebaseAiModel {
  generateContent: (
    request:
      | string
      | {
          contents: Array<{ role: string; parts: Array<{ text: string }> }>;
        }
  ) => Promise<{ response: { text: () => string } }>;
}

export type FirebaseAiModelFactory = (params: {
  model: string;
  systemInstruction: string;
  jsonSchema?: 'code_review' | 'learning_plan';
}) => Promise<MinimalFirebaseAiModel>;

async function defaultFirebaseAiModelFactory(params: {
  model: string;
  systemInstruction: string;
  jsonSchema?: 'code_review' | 'learning_plan';
}): Promise<MinimalFirebaseAiModel> {
  await ensureFirebaseAppCheck();
  const { getAI, getGenerativeModel, GoogleAIBackend, Schema, ThinkingLevel } = await import('firebase/ai');
  const ai = getAI(firebaseApp, { backend: new GoogleAIBackend() });

  const generationConfig: Record<string, unknown> = {};
  if (params.model === 'gemini-4-hydrogen') {
    generationConfig.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
  }

  if (params.jsonSchema === 'code_review') {
    generationConfig.responseMimeType = 'application/json';
    generationConfig.responseSchema = Schema.object({
      properties: {
        summary: Schema.string(),
        errorsAndBugs: Schema.array({ items: Schema.string() }),
        readabilityFeedback: Schema.array({ items: Schema.string() }),
        bestPractices: Schema.array({ items: Schema.string() }),
        complexityAnalysis: Schema.string(),
        alternativeApproach: Schema.string(),
        nextHint: Schema.string(),
      },
    });
  } else if (params.jsonSchema === 'learning_plan') {
    generationConfig.responseMimeType = 'application/json';
    generationConfig.responseSchema = Schema.object({
      properties: {
        learnerSummary: Schema.string(),
        recommendedDifficulty: Schema.enumString({
          enum: ['absolute_beginner', 'beginner', 'elementary', 'intermediate', 'advanced', 'professional'],
        }),
        focusTopics: Schema.array({ items: Schema.string() }),
        recommendedLessons: Schema.array({
          items: Schema.object({
            properties: {
              dayNumber: Schema.integer(),
              title: Schema.string(),
              reason: Schema.string(),
            },
          }),
        }),
        recommendedProject: Schema.object({
          properties: {
            title: Schema.string(),
            difficulty: Schema.string(),
            reason: Schema.string(),
          },
        }),
        revisionExercise: Schema.object({
          properties: {
            title: Schema.string(),
            topic: Schema.string(),
            difficulty: Schema.enumString({
              enum: ['absolute_beginner', 'beginner', 'elementary', 'intermediate', 'advanced', 'professional'],
            }),
            prompt: Schema.string(),
            starterCode: Schema.string(),
            hint: Schema.string(),
          },
        }),
      },
    });
  }

  return getGenerativeModel(
    ai,
    {
      model: params.model,
      systemInstruction: params.systemInstruction,
      ...(Object.keys(generationConfig).length > 0 ? { generationConfig } : {}),
    },
    { timeout: 35_000 }
  ) as unknown as MinimalFirebaseAiModel;
}

function shouldFallbackFirebaseModel(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err || '');
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '').toLowerCase()
      : '';
  const lower = raw.toLowerCase();
  return (
    /\\b(404|429|500|502|503|504)\\b/.test(lower) ||
    code.includes('resource-exhausted') ||
    code.includes('unavailable') ||
    lower.includes('resource_exhausted') ||
    lower.includes('temporarily overloaded') ||
    lower.includes('high demand') ||
    lower.includes('service unavailable')
  );
}

function mapFirebaseAiError(err: unknown): Error {
  const raw = err instanceof Error ? err.message : String(err || '');
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '').toLowerCase()
      : '';
  const lower = raw.toLowerCase();
  const projectId = firebaseApp.options.projectId || 'your-project';
  const consoleUrl = `https://console.firebase.google.com/project/${projectId}/ailogic/`;

  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return new Error(
      'The free-tier Gemini quota is temporarily busy. Please wait a moment and try again.'
    );
  }
  if (
    code === 'ai/api-not-enabled' ||
    code === 'api-not-enabled' ||
    lower.includes('api-not-enabled') ||
    lower.includes('service_disabled') ||
    lower.includes('not been used in project') ||
    lower.includes('requires the firebase ai api')
  ) {
    return new Error(
      `Firebase AI Logic (Gemini Developer API) is not enabled on Firebase project "${projectId}" yet. Open ${consoleUrl}, click "Get started", choose "Gemini Developer API" (Spark free tier), wait 1–2 minutes, and retry.`
    );
  }
  if (lower.includes('[404') || lower.includes('404 not found') || lower.includes('not_found')) {
    return new Error(
      'The selected Gemini model is temporarily unavailable via Firebase AI Logic. Try switching between Tutor and Fast mode.'
    );
  }
  if (
    lower.includes('app-check') ||
    lower.includes('app check') ||
    lower.includes('appcheck') ||
    lower.includes('[401') ||
    lower.includes('401 unauthorized') ||
    lower.includes('unauthenticated')
  ) {
    return new Error(
      isAppCheckConfigured()
        ? `Firebase App Check rejected this request. Make sure your domain is registered under reCAPTCHA & Firebase Console → App Check for project "${projectId}".`
        : `Firebase AI Logic enforces Firebase App Check, but no public reCAPTCHA site key (VITE_RECAPTCHA_SITE_KEY) is configured in this web build yet. Register your web app in Firebase Console → App Check (free Spark tier) and rebuild with VITE_RECAPTCHA_SITE_KEY.`
    );
  }
  if (
    lower.includes('api_key_service_blocked') ||
    lower.includes('api_key_http_referrer_blocked') ||
    lower.includes('referer') ||
    lower.includes('permission_denied') ||
    lower.includes('[403') ||
    lower.includes('403 forbidden')
  ) {
    const appCheckHint = isAppCheckConfigured()
      ? ''
      : ' Also check Firebase Console → App Check: Firebase AI Logic automatically enforces App Check, so configure VITE_RECAPTCHA_SITE_KEY (or unenforce App Check temporarily for testing).';
    return new Error(
      `Firebase AI Logic returned 403 Permission Denied. Confirm Firebase AI Logic (Gemini Developer API) is enabled at ${consoleUrl}, and verify API key / domain settings.${appCheckHint}`
    );
  }
  const sanitized = raw.replace(/AIza[0-9A-Za-z_-]{10,}/g, '[redacted-key]');
  return new Error(
    sanitized && sanitized.length <= 240
      ? sanitized
      : 'Unable to reach Gemini right now. Check your internet connection and try again.'
  );
}

async function shouldUseBackendApi(preference?: AiProviderPreference): Promise<boolean> {
  const pref = preference ?? getConfiguredAiProvider();
  if (pref === 'firebase-ai-logic') return false;
  if (pref === 'backend') return true;
  const caps = await fetchRuntimeCapabilities();
  return caps.online && caps.geminiTutorEnabled;
}

export async function sendTutorChat(
  input: TutorChatInput,
  options?: {
    providerOverride?: AiProviderPreference;
    modelFactory?: FirebaseAiModelFactory;
  }
): Promise<TutorChatResponse> {
  const message = input.message.trim().slice(0, 2000);
  if (!message) {
    throw new Error('Please enter a Python question before sending.');
  }

  const useBackend = await shouldUseBackendApi(options?.providerOverride);
  if (useBackend) {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (input.idToken) {
      headers.Authorization = `Bearer ${input.idToken}`;
    }
    const response = await fetch(apiUrl('/api/tutor/chat'), {
      method: 'POST',
      headers,
      body: JSON.stringify({
        message,
        level: input.level,
        mode: input.mode,
        history: input.history.slice(-10),
        context: input.context,
      }),
    });
    const payload = (await response.json().catch(() => ({}))) as {
      reply?: string;
      model?: string;
      error?: string;
    };
    if (!response.ok || !payload.reply) {
      throw new Error(
        payload.error || 'The AI Tutor could not answer right now. Please try again in a moment.'
      );
    }
    return {
      reply: payload.reply,
      model: payload.model || FRONTEND_AI_MODELS[input.mode],
      source: 'backend-api',
    };
  }

  const throttle = checkClientAiRateLimit('chat');
  if (!throttle.allowed) {
    throw new Error(
      `Client tutor rate limit reached. Please wait ${throttle.retryAfterSec}s before sending another question.`
    );
  }

  const modelName = FRONTEND_AI_MODELS[input.mode];
  const systemInstruction = buildFrontendTutorInstruction(input.level, input.context);
  const factory = options?.modelFactory ?? defaultFirebaseAiModelFactory;
  const contents = input.history
    .slice(-10)
    .filter((t) => (t.role === 'user' || t.role === 'model') && t.text.trim())
    .map((t) => ({
      role: t.role,
      parts: [{ text: t.text.trim().slice(0, 2500) }],
    }));

  const promptText = input.context.currentCodeSnippet
    ? message + "\n\nStudent code snippet for reference:\n\`\`\`python\n" +
      input.context.currentCodeSnippet.slice(0, 3000) + "\n\`\`\`"
    : message;
  contents.push({ role: 'user', parts: [{ text: promptText }] });

  // Standard mode can fall back to the known lightweight model when the primary
  // model is unavailable, overloaded, or has a model-specific quota limit.
  const candidateModels =
    modelName !== FRONTEND_AI_MODELS.fast
      ? [modelName, FRONTEND_AI_MODELS.fast]
      : [modelName];
  let lastError: unknown;

  for (const candidateModel of candidateModels) {
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        const model = await factory({ model: candidateModel, systemInstruction });
        const result = await model.generateContent({ contents });
        const reply = result.response.text().trim();
        if (!reply) {
          throw new Error('The AI Tutor returned an empty reply. Please try rephrasing your question.');
        }
        return {
          reply,
          model: candidateModel,
          source: 'firebase-ai-logic',
        };
      } catch (err) {
        lastError = err;
        if (!shouldFallbackFirebaseModel(err)) {
          throw mapFirebaseAiError(err);
        }
        // Briefly retry transient service overloads once. Quota and missing-model
        // responses go directly to the alternate model instead of wasting a call.
        const raw = err instanceof Error ? err.message : String(err || '');
        const lower = raw.toLowerCase();
        const isQuotaOrMissingModel =
          lower.includes('429') ||
          lower.includes('resource_exhausted') ||
          lower.includes('quota') ||
          lower.includes('404') ||
          lower.includes('not_found');
        if (attempt < 2 && !isQuotaOrMissingModel) {
          await new Promise((resolve) => setTimeout(resolve, 350 * attempt));
          continue;
        }
        break;
      }
    }
  }

  throw mapFirebaseAiError(lastError);
}

export async function requestAiCodeReview(
  input: CodeReviewInput,
  options?: {
    providerOverride?: AiProviderPreference;
    modelFactory?: FirebaseAiModelFactory;
  }
): Promise<AiCodeReviewResponse> {
  const code = input.code.trim().slice(0, 8000);
  if (!code) {
    throw new Error('Please write some Python code before requesting an AI Code Review.');
  }

  const useBackend = await shouldUseBackendApi(options?.providerOverride);
  if (useBackend) {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (input.idToken) {
      headers.Authorization = `Bearer ${input.idToken}`;
    }
    const resp = await fetch(apiUrl('/api/tutor/review-code'), {
      method: 'POST',
      headers,
      body: JSON.stringify({
        code,
        level: input.level,
        goal: input.goal?.slice(0, 300),
        lastError: input.lastError?.slice(0, 1200),
      }),
    });
    const data = (await resp.json().catch(() => ({}))) as CodeReviewResult & { error?: string };
    if (!resp.ok || !data.summary) {
      throw new Error(data.error || `AI Code Review unavailable (${resp.status}).`);
    }
    return { ...data, source: 'backend-api' };
  }

  const throttle = checkClientAiRateLimit('review');
  if (!throttle.allowed) {
    throw new Error(
      `Client code review limit reached. Please wait ${throttle.retryAfterSec}s before requesting another review.`
    );
  }

  const modelName = FRONTEND_AI_MODELS.standard;
  const systemInstruction = [
    'You are the CODE QUEST AI Python Code Reviewer.',
    LEVEL_GUIDANCE[VALID_LEVELS.has(input.level) ? input.level : 'beginner'],
    'Analyze the student Python code and return clear, constructive, educational feedback in JSON.',
    'TEACHING RULE: Teach the student how to improve their code rather than dumping a complete rewritten solution.',
    'Keep every bullet crisp, actionable, and beginner-friendly when appropriate. Never output HTML.',
    CODE_REVIEW_QUALITY_GUIDANCE,
  ].join('\n');

  const promptParts = [
    input.goal ? `Exercise / Project Goal: ${input.goal.slice(0, 300)}` : '',
    input.lastError ? `Latest Runtime/Test Error:\n${input.lastError.slice(0, 1200)}` : '',
    `Student Python Code:\n\`\`\`python\n${code}\n\`\`\``,
  ].filter(Boolean);

  const factory = options?.modelFactory ?? defaultFirebaseAiModelFactory;
  try {
    const model = await factory({
      model: modelName,
      systemInstruction,
      jsonSchema: 'code_review',
    });
    const result = await model.generateContent(promptParts.join('\n\n'));
    const rawText = result.response.text().trim();
    const parsed = JSON.parse(rawText) as Partial<CodeReviewResult>;
    return {
      summary: String(parsed.summary || 'Code reviewed successfully.').slice(0, 1200),
      errorsAndBugs: Array.isArray(parsed.errorsAndBugs)
        ? parsed.errorsAndBugs.slice(0, 6).map((x) => String(x).slice(0, 400))
        : [],
      readabilityFeedback: Array.isArray(parsed.readabilityFeedback)
        ? parsed.readabilityFeedback.slice(0, 6).map((x) => String(x).slice(0, 400))
        : [],
      bestPractices: Array.isArray(parsed.bestPractices)
        ? parsed.bestPractices.slice(0, 6).map((x) => String(x).slice(0, 400))
        : [],
      complexityAnalysis: String(parsed.complexityAnalysis || '').slice(0, 600),
      alternativeApproach: String(parsed.alternativeApproach || '').slice(0, 800),
      nextHint: String(parsed.nextHint || 'Try running edge-case inputs to verify your code.').slice(0, 500),
      model: modelName,
      source: 'firebase-ai-logic',
    };
  } catch (err) {
    if (err instanceof SyntaxError) {
      throw new Error('AI Code Reviewer returned an unreadable format. Please retry.');
    }
    throw mapFirebaseAiError(err);
  }
}

export async function requestAiLearningPlan(
  input: LearningPlanInput,
  options?: {
    providerOverride?: AiProviderPreference;
    modelFactory?: FirebaseAiModelFactory;
  }
): Promise<AiLearningPlanResponse> {
  const useBackend = await shouldUseBackendApi(options?.providerOverride);
  if (useBackend) {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (input.idToken) {
      headers.Authorization = `Bearer ${input.idToken}`;
    }
    const resp = await fetch(apiUrl('/api/tutor/recommendations'), {
      method: 'POST',
      headers,
      body: JSON.stringify({
        level: input.level,
        completedDaysCount: input.completedDaysCount,
        currentStreak: input.currentStreak,
        averageQuizScore: input.averageQuizScore,
        codingPassRate: input.codingPassRate,
        strugglingTopics: input.strugglingTopics.slice(0, 8),
        recentPassedTopics: input.recentPassedTopics.slice(0, 8),
        completedProjectCount: input.completedProjectCount,
      }),
    });
    const data = (await resp.json().catch(() => ({}))) as PersonalizedLearningPlan & { error?: string };
    if (!resp.ok || !data.learnerSummary) {
      throw new Error(data.error || 'Could not generate AI recommendations right now.');
    }
    return { ...data, source: 'backend-api' };
  }

  const throttle = checkClientAiRateLimit('plan');
  if (!throttle.allowed) {
    throw new Error(
      `Client study plan limit reached. Please wait ${throttle.retryAfterSec}s before generating another AI plan.`
    );
  }

  const modelName = FRONTEND_AI_MODELS.standard;
  const systemInstruction = [
    'You are the CODE QUEST Personalized Learning Recommendation Engine.',
    LEVEL_GUIDANCE[VALID_LEVELS.has(input.level) ? input.level : 'beginner'],
    'Analyze the anonymous learning telemetry and return a structured JSON study plan.',
    'Recommend specific 30 Days of Python days (1–30), one suitable Project Lab build, 2–4 topics needing extra practice, and one short, runnable personalized revision exercise with starterCode and a guiding hint (never include the final solution in starterCode).',
    LEARNING_PLAN_QUALITY_GUIDANCE,
  ].join('\n');

  const prompt = [
    `Current learning level: ${input.level}`,
    `Completed 30-Day lessons: ${input.completedDaysCount}/30`,
    `Active streak: ${input.currentStreak} day(s)`,
    `Average quiz score: ${input.averageQuizScore !== null ? `${input.averageQuizScore}%` : 'No quizzes yet'}`,
    `Coding submission pass rate: ${input.codingPassRate !== null ? `${input.codingPassRate}%` : 'No submissions yet'}`,
    `Completed Project Lab builds: ${input.completedProjectCount}`,
    `Topics needing extra practice: ${input.strugglingTopics.length > 0 ? input.strugglingTopics.join(', ') : 'None flagged yet'}`,
    `Recently mastered topics: ${input.recentPassedTopics.length > 0 ? input.recentPassedTopics.join(', ') : 'Just starting out'}`,
  ].join('\n');

  const factory = options?.modelFactory ?? defaultFirebaseAiModelFactory;
  try {
    const model = await factory({
      model: modelName,
      systemInstruction,
      jsonSchema: 'learning_plan',
    });
    const result = await model.generateContent(prompt);
    const rawText = result.response.text().trim();
    const parsed = JSON.parse(rawText) as Partial<PersonalizedLearningPlan>;
    const safeDiff =
      parsed.recommendedDifficulty && VALID_LEVELS.has(parsed.recommendedDifficulty)
        ? parsed.recommendedDifficulty
        : input.level;

    const lessons = Array.isArray(parsed.recommendedLessons)
      ? parsed.recommendedLessons.slice(0, 3).map((l) => ({
          dayNumber: Math.max(1, Math.min(30, Math.floor(Number(l.dayNumber) || 1))),
          title: String(l.title || 'Python Lesson').slice(0, 120),
          reason: String(l.reason || '').slice(0, 260),
        }))
      : [];

    const revDiff =
      parsed.revisionExercise?.difficulty && VALID_LEVELS.has(parsed.revisionExercise.difficulty)
        ? parsed.revisionExercise.difficulty
        : safeDiff;

    return {
      learnerSummary: String(parsed.learnerSummary || 'Personalized study plan ready.').slice(0, 800),
      recommendedDifficulty: safeDiff,
      focusTopics: Array.isArray(parsed.focusTopics)
        ? parsed.focusTopics.slice(0, 5).map((t) => String(t).slice(0, 80))
        : [],
      recommendedLessons: lessons,
      recommendedProject: {
        title: String(parsed.recommendedProject?.title || 'Number Guessing & Analytics CLI').slice(0, 120),
        difficulty: String(parsed.recommendedProject?.difficulty || safeDiff).slice(0, 40),
        reason: String(
          parsed.recommendedProject?.reason || 'Reinforces your current concepts in a practical build.'
        ).slice(0, 300),
      },
      revisionExercise: {
        title: String(parsed.revisionExercise?.title || 'Targeted Python Revision Drill').slice(0, 120),
        topic: String(parsed.revisionExercise?.topic || 'Python Core').slice(0, 80),
        difficulty: revDiff,
        prompt: String(
          parsed.revisionExercise?.prompt || 'Practice writing a clean Python function for this concept.'
        ).slice(0, 800),
        starterCode: String(parsed.revisionExercise?.starterCode || '# Write your Python solution here\n').slice(0, 2500),
        hint: String(
          parsed.revisionExercise?.hint || 'Break the problem into input, processing, and return value.'
        ).slice(0, 400),
      },
      model: modelName,
      source: 'firebase-ai-logic',
    };
  } catch (err) {
    if (err instanceof SyntaxError) {
      throw new Error('AI Learning Coach returned an unreadable format. Please retry.');
    }
    throw mapFirebaseAiError(err);
  }
}
