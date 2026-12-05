import { GoogleGenAI, ThinkingLevel, type Content } from '@google/genai';
import type { TutorLearningLevel, TutorSpeedMode } from './tutorMarkdown';

export const TUTOR_MODELS: Record<TutorSpeedMode, string> = {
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

const VALID_MODES = new Set<TutorSpeedMode>(['standard', 'fast']);

const ALLOWED_VIEWS = new Set([
  'home',
  'academy',
  'zero',
  'map',
  'curriculum',
  'lesson',
  'practice',
  'projects',
  'mastery',
  'resources',
  'sandbox',
  'leaderboard',
  'dashboard',
  'capstone',
  'verify',
  'admin',
]);

export interface TutorHistoryTurn {
  role: 'user' | 'model';
  text: string;
}

export interface TutorLearningContext {
  activeView?: string;
  currentDayNumber?: number;
  currentDayTitle?: string;
  currentModuleName?: string;
  completedDaysCount?: number;
  totalDays?: number;
  currentStreak?: number;
  currentCodeSnippet?: string;
}

export interface ValidatedTutorRequest {
  message: string;
  level: TutorLearningLevel;
  mode: TutorSpeedMode;
  history: TutorHistoryTurn[];
  context: TutorLearningContext;
}

export class TutorApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'TutorApiError';
    this.status = status;
    this.code = code;
  }
}

export function isGeminiConfigured(): boolean {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

let cachedClient: GoogleGenAI | null = null;
let cachedKey = '';

function getGeminiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new TutorApiError(
      503,
      'GEMINI_NOT_CONFIGURED',
      'The CODE QUEST AI Tutor is not configured yet. Ask the site administrator to set GEMINI_API_KEY on the server.'
    );
  }
  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedKey = apiKey;
  }
  return cachedClient;
}

export function validateTutorRequest(rawBody: unknown): ValidatedTutorRequest {
  if (!rawBody || typeof rawBody !== 'object') {
    throw new TutorApiError(400, 'INVALID_PAYLOAD', 'Request body must be a JSON object.');
  }

  const body = rawBody as Record<string, unknown>;
  const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
  if (!rawMessage) {
    throw new TutorApiError(400, 'EMPTY_MESSAGE', 'Please enter a Python question before sending.');
  }
  if (rawMessage.length > 2000) {
    throw new TutorApiError(400, 'MESSAGE_TOO_LONG', 'Questions must be 2,000 characters or fewer.');
  }

  const rawLevel = typeof body.level === 'string' ? (body.level.trim() as TutorLearningLevel) : 'beginner';
  const level: TutorLearningLevel = VALID_LEVELS.has(rawLevel) ? rawLevel : 'beginner';

  const rawMode = typeof body.mode === 'string' ? (body.mode.trim() as TutorSpeedMode) : 'standard';
  const mode: TutorSpeedMode = VALID_MODES.has(rawMode) ? rawMode : 'standard';

  // Strictly sanitize conversation history (max 12 turns, bounded length)
  const history: TutorHistoryTurn[] = [];
  if (Array.isArray(body.history)) {
    const sliced = body.history.slice(-12);
    for (const item of sliced) {
      if (!item || typeof item !== 'object') continue;
      const entry = item as Record<string, unknown>;
      const role = entry.role === 'user' || entry.role === 'model' ? entry.role : null;
      const text = typeof entry.text === 'string' ? entry.text.trim().slice(0, 2500) : '';
      if (role && text) {
        history.push({ role, text });
      }
    }
  }

  // Strictly allow-list non-PII learning context fields (never forward email, name, uid, etc.)
  const context: TutorLearningContext = {};
  if (body.context && typeof body.context === 'object') {
    const rawCtx = body.context as Record<string, unknown>;
    if (typeof rawCtx.activeView === 'string' && ALLOWED_VIEWS.has(rawCtx.activeView)) {
      context.activeView = rawCtx.activeView;
    }
    if (typeof rawCtx.currentDayNumber === 'number' && Number.isInteger(rawCtx.currentDayNumber)) {
      if (rawCtx.currentDayNumber >= 1 && rawCtx.currentDayNumber <= 30) {
        context.currentDayNumber = rawCtx.currentDayNumber;
      }
    }
    if (typeof rawCtx.currentDayTitle === 'string' && rawCtx.currentDayTitle.trim()) {
      context.currentDayTitle = rawCtx.currentDayTitle.trim().slice(0, 140);
    }
    if (typeof rawCtx.currentModuleName === 'string' && rawCtx.currentModuleName.trim()) {
      context.currentModuleName = rawCtx.currentModuleName.trim().slice(0, 120);
    }
    if (typeof rawCtx.completedDaysCount === 'number' && Number.isFinite(rawCtx.completedDaysCount)) {
      context.completedDaysCount = Math.max(0, Math.min(30, Math.floor(rawCtx.completedDaysCount)));
    }
    if (typeof rawCtx.totalDays === 'number' && Number.isFinite(rawCtx.totalDays)) {
      context.totalDays = Math.max(1, Math.min(365, Math.floor(rawCtx.totalDays)));
    }
    if (typeof rawCtx.currentStreak === 'number' && Number.isFinite(rawCtx.currentStreak)) {
      context.currentStreak = Math.max(0, Math.min(3650, Math.floor(rawCtx.currentStreak)));
    }
    if (typeof rawCtx.currentCodeSnippet === 'string' && rawCtx.currentCodeSnippet.trim()) {
      context.currentCodeSnippet = rawCtx.currentCodeSnippet.slice(0, 3000);
    }
  }

  return {
    message: rawMessage,
    level,
    mode,
    history,
    context,
  };
}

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

export function buildTutorSystemInstruction(
  level: TutorLearningLevel,
  context: TutorLearningContext
): string {
  const contextLines: string[] = [];
  if (context.activeView) {
    contextLines.push(`- Active section: ${context.activeView}`);
  }
  if (context.currentDayNumber) {
    const titlePart = context.currentDayTitle ? ` — ${context.currentDayTitle}` : '';
    const modulePart = context.currentModuleName ? ` (${context.currentModuleName})` : '';
    contextLines.push(`- Current lesson: Day ${context.currentDayNumber}${titlePart}${modulePart}`);
  }
  if (typeof context.completedDaysCount === 'number') {
    const total = context.totalDays ?? 30;
    contextLines.push(`- Curriculum progress: ${context.completedDaysCount}/${total} days completed`);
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
    LEVEL_GUIDANCE[level],
    '',
    'CORE CAPABILITIES:',
    '1. Explain Python concepts clearly at the learner’s chosen level.',
    '2. Diagnose Python errors and tracebacks by explaining what caused the error and how to fix it.',
    '3. Explain code line by line when asked.',
    '4. Give progressive Socratic hints for coding challenges.',
    '5. Define programming terminology clearly.',
    '6. Generate targeted Python practice questions with optional hints.',
    '7. Review completed exercises and suggest cleaner Pythonic improvements.',
    '8. Recommend next lessons or CODE QUEST pathways based on the learner’s progress.',
    '9. Help learners plan, structure, and debug Python projects.',
    '10. Answer general programming questions accurately.',
    '',
    'PEDAGOGY & HINT-FIRST RULE (CRITICAL):',
    '- When a student asks for help solving an exercise or coding challenge, DO NOT immediately give away the complete final solution.',
    '- First explain the concept or mistake, offer a concrete guiding hint or small parallel example, and ask a short follow-up prompt so the student thinks through the fix.',
    '- Only provide a fuller worked solution if the student explicitly asks for the full answer after trying, or asks for a standalone conceptual example.',
    '',
    'RESPONSE STYLE:',
    '- Keep answers focused, warm, and well-structured using standard Markdown (short paragraphs, bullet points, bold key terms, and fenced ```python code blocks).',
    '- Never output raw HTML or script tags.',
    '- Never ask for or repeat personal information (emails, passwords, API keys, or private account details).',
    contextSection,
  ]
    .filter(Boolean)
    .join('\n');
}

function getUpstreamStatus(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const record = err as Record<string, unknown>;
  if (typeof record.status === 'number') return record.status;
  if (typeof record.statusCode === 'number') return record.statusCode;
  if (record.error && typeof record.error === 'object') {
    const nested = record.error as Record<string, unknown>;
    if (typeof nested.code === 'number') return nested.code;
  }
  return undefined;
}

function mapGeminiError(err: unknown): TutorApiError {
  if (err instanceof TutorApiError) return err;

  const status = getUpstreamStatus(err);
  const rawMessage = err instanceof Error ? err.message : String(err || '');
  const lower = rawMessage.toLowerCase();

  if (status === 429 || lower.includes('resource_exhausted') || lower.includes('quota') || lower.includes('rate limit')) {
    return new TutorApiError(
      429,
      'GEMINI_QUOTA_EXCEEDED',
      'The AI Tutor free-tier request quota is temporarily busy. Please wait a moment and try again.'
    );
  }

  if (
    status === 401 ||
    status === 403 ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('permission_denied')
  ) {
    return new TutorApiError(
      503,
      'GEMINI_AUTH_ERROR',
      'The AI Tutor could not authenticate with Gemini. Verify that GEMINI_API_KEY is valid on the server.'
    );
  }

  if (status === 404 || lower.includes('not_found')) {
    return new TutorApiError(
      502,
      'GEMINI_MODEL_UNAVAILABLE',
      'The selected AI Tutor model is temporarily unavailable. Try switching between Standard and Fast mode.'
    );
  }

  if (status === 400 || lower.includes('invalid_argument')) {
    return new TutorApiError(
      400,
      'GEMINI_INVALID_REQUEST',
      'Your prompt could not be processed as formatted. Please shorten or rephrase your question.'
    );
  }

  return new TutorApiError(
    502,
    'GEMINI_UPSTREAM_ERROR',
    'Unable to reach the AI Tutor right now. Please try again in a few seconds.'
  );
}

function isRetryableUpstreamError(err: unknown): boolean {
  if (err instanceof TutorApiError) return false;
  const status = getUpstreamStatus(err);
  if (status !== undefined) {
    return status >= 500 || status === 503 || status === 504;
  }
  const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
  return (
    msg.includes('fetch failed') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('network') ||
    msg.includes('unavailable')
  );
}

export interface TutorGenerateResult {
  reply: string;
  model: string;
  mode: TutorSpeedMode;
  level: TutorLearningLevel;
}

interface MinimalGeminiClient {
  models: {
    generateContent: (params: {
      model: string;
      contents: Content[];
      config?: {
        systemInstruction?: string;
        thinkingConfig?: { thinkingLevel: ThinkingLevel };
      };
    }) => Promise<{ text?: string }>;
  };
}

export async function generateTutorReply(
  request: ValidatedTutorRequest,
  clientOverride?: MinimalGeminiClient
): Promise<TutorGenerateResult> {
  const client = clientOverride ?? getGeminiClient();
  const model = TUTOR_MODELS[request.mode];
  const systemInstruction = buildTutorSystemInstruction(request.level, request.context);

  const contents: Content[] = request.history.map((turn) => ({
    role: turn.role,
    parts: [{ text: turn.text }],
  }));

  const userPrompt = request.context.currentCodeSnippet
    ? `${request.message}\n\nStudent code snippet for reference:\n\`\`\`python\n${request.context.currentCodeSnippet}\n\`\`\``
    : request.message;

  contents.push({
    role: 'user',
    parts: [{ text: userPrompt }],
  });

  const maxAttempts = 3;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await client.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction,
          ...(model === 'gemini-4-hydrogen'
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
        },
      });

      const reply = typeof response.text === 'string' ? response.text.trim() : '';
      if (!reply) {
        throw new TutorApiError(
          502,
          'GEMINI_EMPTY_RESPONSE',
          'The AI Tutor returned an empty reply. Please try rephrasing your question.'
        );
      }

      return {
        reply,
        model,
        mode: request.mode,
        level: request.level,
      };
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts && isRetryableUpstreamError(err)) {
        const delayMs = 300 * attempt;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }
      throw mapGeminiError(err);
    }
  }

  throw mapGeminiError(lastError);
}

// ── AI Code Reviewer (Structured Pedagogical Feedback — Never Simply Dumps Answers) ──

export interface ValidatedCodeReviewRequest {
  code: string;
  level: TutorLearningLevel;
  goal?: string;
  lastError?: string;
}

export interface CodeReviewResult {
  summary: string;
  errorsAndBugs: string[];
  readabilityFeedback: string[];
  bestPractices: string[];
  complexityAnalysis: string;
  alternativeApproach: string;
  nextHint: string;
  model: string;
}

export function validateCodeReviewRequest(rawBody: unknown): ValidatedCodeReviewRequest {
  if (!rawBody || typeof rawBody !== 'object') {
    throw new TutorApiError(400, 'INVALID_PAYLOAD', 'Code review request must be a JSON object.');
  }
  const body = rawBody as Record<string, unknown>;
  const code = typeof body.code === 'string' ? body.code.trim() : '';
  if (!code) {
    throw new TutorApiError(400, 'EMPTY_CODE', 'Please write some Python code before requesting an AI Code Review.');
  }
  if (code.length > 8000) {
    throw new TutorApiError(400, 'CODE_TOO_LONG', 'Code submissions for review must be 8,000 characters or fewer.');
  }

  const rawLevel = typeof body.level === 'string' ? (body.level.trim() as TutorLearningLevel) : 'beginner';
  const level: TutorLearningLevel = VALID_LEVELS.has(rawLevel) ? rawLevel : 'beginner';
  const goal = typeof body.goal === 'string' && body.goal.trim() ? body.goal.trim().slice(0, 300) : undefined;
  const lastError =
    typeof body.lastError === 'string' && body.lastError.trim() ? body.lastError.trim().slice(0, 1200) : undefined;

  return { code, level, goal, lastError };
}

interface MinimalJsonGeminiClient {
  models: {
    generateContent: (params: {
      model: string;
      contents: string;
      config?: {
        systemInstruction?: string;
        responseMimeType?: string;
        responseSchema?: unknown;
        thinkingConfig?: { thinkingLevel: ThinkingLevel };
      };
    }) => Promise<{ text?: string }>;
  };
}

export async function reviewPythonCode(
  req: ValidatedCodeReviewRequest,
  clientOverride?: MinimalJsonGeminiClient
): Promise<CodeReviewResult> {
  const client = (clientOverride ?? getGeminiClient()) as MinimalJsonGeminiClient;
  const model = TUTOR_MODELS.standard;

  const systemInstruction = [
    'You are the CODE QUEST AI Python Code Reviewer.',
    LEVEL_GUIDANCE[req.level],
    'Analyze the student Python code and return clear, constructive, educational feedback in JSON.',
    'TEACHING RULE: Teach the student how to improve their code rather than dumping a complete rewritten solution.',
    'Keep every bullet crisp, actionable, and beginner-friendly when appropriate. Never output HTML.',
  ].join('\n');

  const promptParts = [
    req.goal ? `Exercise / Project Goal: ${req.goal}` : '',
    req.lastError ? `Latest Runtime/Test Error:\n${req.lastError}` : '',
    `Student Python Code:\n\`\`\`python\n${req.code}\n\`\`\``,
  ].filter(Boolean);

  const responseSchema = {
    type: 'OBJECT',
    properties: {
      summary: { type: 'STRING', description: 'Plain-language explanation of what the code currently does.' },
      errorsAndBugs: {
        type: 'ARRAY',
        items: { type: 'STRING' },
        description: 'Concrete bugs, edge cases, or logic issues (empty list if none found).',
      },
      readabilityFeedback: {
        type: 'ARRAY',
        items: { type: 'STRING' },
        description: 'Naming, formatting, PEP 8, and structure suggestions.',
      },
      bestPractices: {
        type: 'ARRAY',
        items: { type: 'STRING' },
        description: 'Pythonic idioms and defensive programming recommendations.',
      },
      complexityAnalysis: {
        type: 'STRING',
        description: 'Brief time/space complexity explanation matched to the student level.',
      },
      alternativeApproach: {
        type: 'STRING',
        description: 'A conceptual alternative way to structure or solve the problem without giving a full copy-paste spoiler.',
      },
      nextHint: {
        type: 'STRING',
        description: 'One concrete next step or guiding question the student should try next.',
      },
    },
    required: [
      'summary',
      'errorsAndBugs',
      'readabilityFeedback',
      'bestPractices',
      'complexityAnalysis',
      'alternativeApproach',
      'nextHint',
    ],
  };

  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await client.models.generateContent({
        model,
        contents: promptParts.join('\n\n'),
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema,
          ...(model === 'gemini-4-hydrogen'
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
        },
      });

      const rawText = typeof response.text === 'string' ? response.text.trim() : '';
      if (!rawText) {
        throw new TutorApiError(502, 'GEMINI_EMPTY_RESPONSE', 'The AI Code Reviewer returned an empty response.');
      }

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
        model,
      };
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts && isRetryableUpstreamError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
        continue;
      }
      if (err instanceof SyntaxError) {
        throw new TutorApiError(502, 'GEMINI_MALFORMED_JSON', 'AI Code Reviewer returned an unreadable format. Please retry.');
      }
      throw mapGeminiError(err);
    }
  }

  throw mapGeminiError(lastError);
}

// ── AI Personalized Learning Recommendation & Revision Exercise Engine ────────

export interface ValidatedRecommendationRequest {
  level: TutorLearningLevel;
  completedDaysCount: number;
  currentStreak: number;
  averageQuizScore: number | null;
  codingPassRate: number | null;
  strugglingTopics: string[];
  recentPassedTopics: string[];
  completedProjectCount: number;
}

export interface PersonalizedLearningPlan {
  learnerSummary: string;
  recommendedDifficulty: TutorLearningLevel;
  focusTopics: string[];
  recommendedLessons: { dayNumber: number; title: string; reason: string }[];
  recommendedProject: { title: string; difficulty: string; reason: string };
  revisionExercise: {
    title: string;
    topic: string;
    difficulty: TutorLearningLevel;
    prompt: string;
    starterCode: string;
    hint: string;
  };
  model: string;
}

export function validateRecommendationRequest(rawBody: unknown): ValidatedRecommendationRequest {
  if (!rawBody || typeof rawBody !== 'object') {
    throw new TutorApiError(400, 'INVALID_PAYLOAD', 'Recommendation request must be a JSON object.');
  }
  const body = rawBody as Record<string, unknown>;
  const rawLevel = typeof body.level === 'string' ? (body.level.trim() as TutorLearningLevel) : 'beginner';
  const level: TutorLearningLevel = VALID_LEVELS.has(rawLevel) ? rawLevel : 'beginner';

  const completedDaysCount = Math.max(0, Math.min(30, Math.floor(Number(body.completedDaysCount) || 0)));
  const currentStreak = Math.max(0, Math.min(3650, Math.floor(Number(body.currentStreak) || 0)));
  const averageQuizScore =
    typeof body.averageQuizScore === 'number' && Number.isFinite(body.averageQuizScore)
      ? Math.max(0, Math.min(100, Math.round(body.averageQuizScore)))
      : null;
  const codingPassRate =
    typeof body.codingPassRate === 'number' && Number.isFinite(body.codingPassRate)
      ? Math.max(0, Math.min(100, Math.round(body.codingPassRate)))
      : null;

  const sanitizeTopics = (arr: unknown): string[] =>
    Array.isArray(arr)
      ? arr
          .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
          .slice(0, 8)
          .map((x) => x.trim().slice(0, 80))
      : [];

  const completedProjectCount = Math.max(0, Math.min(50, Math.floor(Number(body.completedProjectCount) || 0)));

  return {
    level,
    completedDaysCount,
    currentStreak,
    averageQuizScore,
    codingPassRate,
    strugglingTopics: sanitizeTopics(body.strugglingTopics),
    recentPassedTopics: sanitizeTopics(body.recentPassedTopics),
    completedProjectCount,
  };
}

export async function generateLearningRecommendations(
  req: ValidatedRecommendationRequest,
  clientOverride?: MinimalJsonGeminiClient
): Promise<PersonalizedLearningPlan> {
  const client = (clientOverride ?? getGeminiClient()) as MinimalJsonGeminiClient;
  const model = TUTOR_MODELS.standard;

  const systemInstruction = [
    'You are the CODE QUEST Personalized Learning Recommendation Engine.',
    LEVEL_GUIDANCE[req.level],
    'Analyze the anonymous learning telemetry and return a structured JSON study plan.',
    'Recommend specific 30 Days of Python days (1–30), one suitable Project Lab build, 2–4 topics needing extra practice, and one short, runnable personalized revision exercise with starterCode and a guiding hint (never include the final solution in starterCode).',
  ].join('\n');

  const prompt = [
    `Current learning level: ${req.level}`,
    `Completed 30-Day lessons: ${req.completedDaysCount}/30`,
    `Active streak: ${req.currentStreak} day(s)`,
    `Average quiz score: ${req.averageQuizScore !== null ? `${req.averageQuizScore}%` : 'No quizzes yet'}`,
    `Coding submission pass rate: ${req.codingPassRate !== null ? `${req.codingPassRate}%` : 'No submissions yet'}`,
    `Completed Project Lab builds: ${req.completedProjectCount}`,
    `Topics needing extra practice: ${req.strugglingTopics.length > 0 ? req.strugglingTopics.join(', ') : 'None flagged yet'}`,
    `Recently mastered topics: ${req.recentPassedTopics.length > 0 ? req.recentPassedTopics.join(', ') : 'Just starting out'}`,
  ].join('\n');

  const responseSchema = {
    type: 'OBJECT',
    properties: {
      learnerSummary: { type: 'STRING' },
      recommendedDifficulty: {
        type: 'STRING',
        enum: ['absolute_beginner', 'beginner', 'elementary', 'intermediate', 'advanced', 'professional'],
      },
      focusTopics: { type: 'ARRAY', items: { type: 'STRING' } },
      recommendedLessons: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            dayNumber: { type: 'INTEGER' },
            title: { type: 'STRING' },
            reason: { type: 'STRING' },
          },
          required: ['dayNumber', 'title', 'reason'],
        },
      },
      recommendedProject: {
        type: 'OBJECT',
        properties: {
          title: { type: 'STRING' },
          difficulty: { type: 'STRING' },
          reason: { type: 'STRING' },
        },
        required: ['title', 'difficulty', 'reason'],
      },
      revisionExercise: {
        type: 'OBJECT',
        properties: {
          title: { type: 'STRING' },
          topic: { type: 'STRING' },
          difficulty: {
            type: 'STRING',
            enum: ['absolute_beginner', 'beginner', 'elementary', 'intermediate', 'advanced', 'professional'],
          },
          prompt: { type: 'STRING' },
          starterCode: { type: 'STRING' },
          hint: { type: 'STRING' },
        },
        required: ['title', 'topic', 'difficulty', 'prompt', 'starterCode', 'hint'],
      },
    },
    required: [
      'learnerSummary',
      'recommendedDifficulty',
      'focusTopics',
      'recommendedLessons',
      'recommendedProject',
      'revisionExercise',
    ],
  };

  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await client.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema,
          ...(model === 'gemini-4-hydrogen'
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
        },
      });

      const rawText = typeof response.text === 'string' ? response.text.trim() : '';
      if (!rawText) {
        throw new TutorApiError(502, 'GEMINI_EMPTY_RESPONSE', 'Recommendation engine returned an empty response.');
      }

      const parsed = JSON.parse(rawText) as Partial<PersonalizedLearningPlan>;
      const safeDiff =
        parsed.recommendedDifficulty && VALID_LEVELS.has(parsed.recommendedDifficulty)
          ? parsed.recommendedDifficulty
          : req.level;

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
          reason: String(parsed.recommendedProject?.reason || 'Reinforces your current concepts in a practical build.').slice(0, 300),
        },
        revisionExercise: {
          title: String(parsed.revisionExercise?.title || 'Targeted Python Revision Drill').slice(0, 120),
          topic: String(parsed.revisionExercise?.topic || 'Python Core').slice(0, 80),
          difficulty: revDiff,
          prompt: String(parsed.revisionExercise?.prompt || 'Practice writing a clean Python function for this concept.').slice(0, 800),
          starterCode: String(parsed.revisionExercise?.starterCode || '# Write your Python solution here\n').slice(0, 2500),
          hint: String(parsed.revisionExercise?.hint || 'Break the problem into input, processing, and return value.').slice(0, 400),
        },
        model,
      };
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts && isRetryableUpstreamError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
        continue;
      }
      if (err instanceof SyntaxError) {
        throw new TutorApiError(502, 'GEMINI_MALFORMED_JSON', 'Recommendation engine returned an unreadable format. Please retry.');
      }
      throw mapGeminiError(err);
    }
  }

  throw mapGeminiError(lastError);
}
