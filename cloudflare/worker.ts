/**
 * CODE QUEST — Cloudflare Workers Free-Tier Edge API
 *
 * 100% Web Standards runtime (zero Node.js built-ins, zero paid Workers bindings).
 * Designed to pair with Firebase Hosting (Spark $0) + Firebase Auth & Firestore (Spark $0).
 *
 * Honestly supported on $0 Cloudflare Workers:
 *  - GET  /api/health                       (capability discovery — reports serverGradingEnabled: false)
 *  - POST /api/tutor/chat                   (Gemini AI Python Tutor using server-side Worker Secret)
 *  - POST /api/tutor/review-code            (Gemini AI Code Reviewer using server-side Worker Secret)
 *  - POST /api/tutor/recommendations        (Authenticated AI Learning Coach)
 *  - GET  /api/exams/catalog                (Smart Exam catalog — zero answer exposure)
 *  - GET  /api/exams/:examId                (Smart Exam questions — zero answer exposure)
 *  - POST /api/exams/:examId/submit         (Objective exam grading + HMAC proof; honest note on code_writing)
 *  - POST /api/certificates/verify-signature(Constant-time Web Crypto HMAC-SHA256 certificate verification)
 *  - POST /api/certificates/sign            (Admin or signed capstoneProof; honest 501 for raw capstoneCode)
 *  - POST /api/xp/verify-award              (Authenticated XP cap check + HMAC-SHA256 receipt signing)
 *  - POST /api/admin/audit-xp               (Verified Admin HMAC-SHA256 XP ledger audit)
 *  - GET  /api/admin/telemetry              (Verified Admin zero-PII isolate metrics)
 *  - POST /api/telemetry/client-error       (Zero-PII client runtime error telemetry)
 *
 * Explicitly NOT supported on $0 Cloudflare Workers:
 *  - POST /api/grade/python                 -> returns HTTP 501 (OS Python 3 cannot spawn in V8 isolate;
 *                                              students use in-browser Pyodide WebAssembly execution)
 */

import {
  SERVER_EXAMS,
  getPublicExamDetail,
  listPublicExams,
  type ExamSubmissionAnswer,
  type GradedExamQuestionResult,
  type TopicBreakdown,
} from '../src/lib/examCatalog';
import type { TutorLearningLevel, TutorSpeedMode } from '../src/lib/tutorMarkdown';

export interface WorkerEnv {
  GEMINI_API_KEY?: string;
  GROQ_API_KEY?: string;
  ASSESSMENT_SIGNING_SECRET?: string;
  ASSESSMENT_SIGNING_PREVIOUS_SECRETS?: string;
  FIREBASE_PROJECT_ID?: string;
  BOOTSTRAP_ADMIN_EMAIL?: string;
  ALLOWED_ORIGINS?: string;
}

const DEFAULT_FIREBASE_PROJECT_ID = 'gen-lang-client-0924729560';
const DEFAULT_ADMIN_EMAIL = 'mystickintec@gmail.com';
const MAX_BODY_BYTES = 100 * 1024;

const GROQ_MODEL = 'llama-3.3-70b-versatile';

const TUTOR_MODELS: Record<TutorSpeedMode, string> = {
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

const CANONICAL_XP_SOURCE_KEY_REGEX =
  /^(day_([1-9]|[12][0-9]|30)_(lesson|challenge|quiz|tier1|tier2|tier3)|ach_[a-zA-Z0-9_-]+|streak_bonus_[a-zA-Z0-9_-]+|daily_sprint_[0-9]{4}-[0-9]{2}-[0-9]{2}|weekly_(consistency|builder)_[0-9]{4}-W[0-9]{2}|smart_exam_[a-zA-Z0-9_-]+|zero_(ex|quiz)_[a-zA-Z0-9_-]+|bmap_(ex|quiz)_[0-9]+|mastery_[a-zA-Z0-9_-]+|practice(_quiz)?_[a-zA-Z0-9_-]+|project_[a-zA-Z0-9_-]+)$/;

// ── Per-Isolate Bounded Memory State (Best-Effort Free-Tier Quotas & Telemetry) ──
// Note: Cloudflare Workers isolates are stateless across edge POPs/restarts.
// These maps provide zero-cost best-effort protection per isolate without paid KV/DO usage.

const MAX_RATE_BUCKETS = 3000;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

const MAX_XP_CLAIMS = 10_000;
const claimedXpLedger = new Set<string>();

interface IsolateTelemetry {
  startedAt: string;
  tutorChats: number;
  codeReviews: number;
  learningPlans: number;
  examSubmissions: number;
  xpAwardsVerified: number;
  xpDuplicateBlocked: number;
  rateLimitRejections: number;
  recentErrors: { timestamp: string; route: string; code: string; status: number }[];
  clientErrors: { timestamp: string; source: string; view: string; message: string }[];
}

const telemetry: IsolateTelemetry = {
  startedAt: new Date().toISOString(),
  tutorChats: 0,
  codeReviews: 0,
  learningPlans: 0,
  examSubmissions: 0,
  xpAwardsVerified: 0,
  xpDuplicateBlocked: 0,
  rateLimitRejections: 0,
  recentErrors: [],
  clientErrors: [],
};

// Ephemeral fallback secret ONLY if ASSESSMENT_SIGNING_SECRET is unconfigured
let ephemeralSecretHex = '';
function getSigningSecret(env: WorkerEnv): string {
  const configured = (env.ASSESSMENT_SIGNING_SECRET || '').trim();
  if (configured.length >= 16) return configured;
  if (!ephemeralSecretHex) {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    ephemeralSecretHex = bytesToHex(bytes);
  }
  return ephemeralSecretHex;
}

function getAllVerificationSecrets(env: WorkerEnv): string[] {
  const list = [getSigningSecret(env)];
  const rotated = (env.ASSESSMENT_SIGNING_PREVIOUS_SECRETS || '').trim();
  for (const part of rotated.split(',')) {
    const t = part.trim();
    if (t.length >= 16 && !list.includes(t)) {
      list.push(t);
    }
  }
  return list;
}

function isPersistentSecretConfigured(env: WorkerEnv): boolean {
  return (env.ASSESSMENT_SIGNING_SECRET || '').trim().length >= 16;
}

function isGeminiConfigured(env: WorkerEnv): boolean {
  const key = (env.GEMINI_API_KEY || '').trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

function isAiConfigured(env: WorkerEnv): boolean {
  const groqKey = (env.GROQ_API_KEY || '').trim();
  return Boolean((groqKey && groqKey !== 'YOUR_GROQ_API_KEY') || isGeminiConfigured(env));
}

function getFirebaseProjectId(env: WorkerEnv): string {
  return (env.FIREBASE_PROJECT_ID || DEFAULT_FIREBASE_PROJECT_ID).trim();
}

function getAdminEmail(env: WorkerEnv): string {
  return (env.BOOTSTRAP_ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
}

// ── Web Crypto Primitives (100% Compatible with Node serverGrader.ts HMACs) ──

const textEncoder = new TextEncoder();

function bytesToHex(bytes: Uint8Array): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, textEncoder.encode(message));
  return bytesToHex(new Uint8Array(sig));
}

function timingSafeEqualString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function signCertificateSeal(
  payload: { certificateNumber: string; studentName: string; courseTitle: string },
  secret: string
): Promise<string> {
  const canonical = [
    payload.certificateNumber.trim().toUpperCase(),
    payload.studentName.trim(),
    payload.courseTitle.trim(),
  ].join('|');
  return (await hmacSha256Hex(secret, canonical)).slice(0, 24).toUpperCase();
}

async function verifyCertificateSeal(
  payload: { certificateNumber: string; studentName: string; courseTitle: string; verificationHash: string },
  env: WorkerEnv
): Promise<boolean> {
  if (!payload.verificationHash || payload.verificationHash.length < 16) return false;
  const candidate = payload.verificationHash.trim().toUpperCase();
  for (const secret of getAllVerificationSecrets(env)) {
    const expected = await signCertificateSeal(payload, secret);
    if (timingSafeEqualString(expected, candidate)) return true;
  }
  return false;
}

async function signXpReceipt(
  payload: { uid: string; sourceKey: string; amount: number },
  secret: string
): Promise<string> {
  const canonical = `${payload.uid.trim()}|${payload.sourceKey.trim()}|${Math.round(payload.amount)}`;
  return (await hmacSha256Hex(secret, canonical)).slice(0, 32);
}

async function verifyXpReceipt(
  payload: { uid: string; sourceKey: string; amount: number; verificationHash: string },
  env: WorkerEnv
): Promise<boolean> {
  if (!payload.verificationHash || payload.verificationHash.length < 16) return false;
  if (!isValidCanonicalXpSourceKey(payload.sourceKey)) return false;
  if (!Number.isFinite(payload.amount) || payload.amount <= 0 || payload.amount > 500) return false;
  const candidate = payload.verificationHash.trim().toLowerCase();
  for (const secret of getAllVerificationSecrets(env)) {
    const expected = await signXpReceipt(payload, secret);
    if (timingSafeEqualString(expected, candidate)) return true;
  }
  return false;
}

async function verifyAssessmentProof(
  payload: {
    uid: string;
    assessmentType: string;
    targetId: string;
    tier?: string;
    passedCount: number;
    totalCount: number;
    verifiedAt: string;
    signature: string;
  },
  env: WorkerEnv
): Promise<boolean> {
  if (!payload.signature || payload.signature.length < 16) return false;
  if (!Number.isInteger(payload.passedCount) || !Number.isInteger(payload.totalCount)) return false;
  if (payload.totalCount <= 0 || payload.passedCount !== payload.totalCount) return false;

  const verifiedMs = Date.parse(payload.verifiedAt);
  if (!Number.isFinite(verifiedMs)) return false;
  const ageMs = Date.now() - verifiedMs;
  if (ageMs < -5 * 60 * 1000 || ageMs > 24 * 60 * 60 * 1000) return false;

  const canonical = [
    payload.uid,
    payload.assessmentType,
    payload.targetId,
    payload.tier || 'default',
    String(payload.passedCount),
    String(payload.totalCount),
    payload.verifiedAt,
  ].join('|');

  const candidate = payload.signature.trim().toLowerCase();
  for (const secret of getAllVerificationSecrets(env)) {
    const expected = (await hmacSha256Hex(secret, canonical)).slice(0, 32);
    if (timingSafeEqualString(expected, candidate)) return true;
  }
  return false;
}

// ── XP Caps & Canonical Validation ───────────────────────────────────────────

function isValidCanonicalXpSourceKey(sourceKey: string): boolean {
  return (
    typeof sourceKey === 'string' &&
    sourceKey.length >= 3 &&
    sourceKey.length <= 120 &&
    CANONICAL_XP_SOURCE_KEY_REGEX.test(sourceKey)
  );
}

function resolveAuthoritativeMaxXp(sourceKey: string): number {
  if (/^day_\d+_lesson$/.test(sourceKey)) return 120;
  if (/^day_\d+_(challenge|tier1|tier2|tier3)$/.test(sourceKey)) return 250;
  if (/^day_\d+_quiz$/.test(sourceKey)) return 200;
  if (sourceKey.startsWith('zero_ex_')) return 100;
  if (sourceKey.startsWith('zero_quiz_')) return 60;
  if (sourceKey.startsWith('bmap_ex_')) return 120;
  if (sourceKey.startsWith('bmap_quiz_')) return 60;
  if (sourceKey.startsWith('mastery_')) return 150;
  if (sourceKey.startsWith('practice_quiz_')) return 200;
  if (sourceKey.startsWith('practice_')) return 200;
  if (sourceKey.startsWith('project_')) return 400;
  if (sourceKey.startsWith('smart_exam_')) return 400;
  if (sourceKey.startsWith('ach_')) return 500;
  if (sourceKey.startsWith('streak_bonus_')) return 500;
  if (sourceKey.startsWith('daily_sprint_')) return 60;
  if (sourceKey.startsWith('weekly_')) return 180;
  return 0;
}

function expectedCertNumberForUid(uid: string, year: number): string {
  const cleanUid = uid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase().padEnd(6, 'X');
  return `PY30-${cleanUid}-${year}`;
}

// ── Firebase ID Token Verification via Google JWKS (Web Crypto RS256) ────────

interface GoogleJwk extends JsonWebKey {
  kid: string;
}

let jwksCache: { keys: Map<string, CryptoKey>; expiresAt: number } | null = null;
let lastJwksFetchAt = 0;
const JWKS_MIN_REFETCH_INTERVAL_MS = 30_000;

async function getFirebasePublicJwk(kid: string): Promise<CryptoKey | null> {
  const now = Date.now();
  if (jwksCache && now < jwksCache.expiresAt) {
    const hit = jwksCache.keys.get(kid);
    if (hit) return hit;
    if (now - lastJwksFetchAt < JWKS_MIN_REFETCH_INTERVAL_MS) {
      return null;
    }
  }

  lastJwksFetchAt = now;
  const resp = await fetch(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) return null;

  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;

  const data = (await resp.json()) as { keys?: GoogleJwk[] };
  const map = new Map<string, CryptoKey>();
  for (const jwk of data.keys || []) {
    if (!jwk.kid) continue;
    const imported = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );
    map.set(jwk.kid, imported);
  }
  jwksCache = { keys: map, expiresAt: now + ttlMs };
  return map.get(kid) ?? null;
}

function base64UrlToUint8Array(input: string): Uint8Array<ArrayBuffer> {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(input.length / 4) * 4, '=');
  const binary = atob(padded);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeBase64UrlJson<T>(input: string): T {
  const bytes = base64UrlToUint8Array(input);
  return JSON.parse(new TextDecoder().decode(bytes)) as T;
}

interface VerifiedUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

async function verifyFirebaseIdToken(token: string, projectId: string): Promise<VerifiedUser | null> {
  if (!token || !projectId) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const [headerB64, payloadB64, sigB64] = parts;
    const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
    if (header.alg !== 'RS256' || !header.kid) return null;

    const publicKey = await getFirebasePublicJwk(header.kid);
    if (!publicKey) return null;

    const sigBytes = base64UrlToUint8Array(sigB64);
    const dataBytes = textEncoder.encode(`${headerB64}.${payloadB64}`);
    const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', publicKey, sigBytes, dataBytes);
    if (!valid) return null;

    const payload = decodeBase64UrlJson<{
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      auth_time?: number;
      email?: string;
      email_verified?: boolean;
    }>(payloadB64);

    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.aud !== projectId) return null;
    if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
    if (!payload.sub || payload.sub.length > 128) return null;
    if (!payload.exp || payload.exp <= nowSec) return null;
    if (!payload.iat || payload.iat > nowSec + 300) return null;
    if (typeof payload.auth_time === 'number' && payload.auth_time > nowSec + 300) return null;

    return {
      uid: payload.sub,
      email: payload.email || '',
      emailVerified: Boolean(payload.email_verified),
    };
  } catch {
    return null;
  }
}

async function resolveAuth(
  request: Request,
  env: WorkerEnv
): Promise<{ verified: VerifiedUser | null; invalidHeader: boolean }> {
  const authHeader = (request.headers.get('authorization') || '').trim();
  if (!authHeader) return { verified: null, invalidHeader: false };
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const verified = await verifyFirebaseIdToken(token, getFirebaseProjectId(env));
  return { verified, invalidHeader: !verified };
}

// ── Strict Origin-Allowlisted CORS & Response Helpers ────────────────────────

function parseAllowedOrigins(env: WorkerEnv): string[] {
  const raw = (env.ALLOWED_ORIGINS || '').trim();
  const configured = raw
    ? raw
        .split(',')
        .map((o) => o.trim().replace(/\/+$/, ''))
        .filter(Boolean)
    : [];

  if (configured.length > 0) return configured;

  const projectId = getFirebaseProjectId(env);
  return [
    `https://${projectId}.web.app`,
    `https://${projectId}.firebaseapp.com`,
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ];
}

function getCorsHeaders(request: Request, env: WorkerEnv): {
  allowed: boolean;
  headers: Record<string, string>;
} {
  const origin = (request.headers.get('origin') || '').trim().replace(/\/+$/, '');
  const baseHeaders: Record<string, string> = {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  };

  if (!origin) {
    return { allowed: true, headers: baseHeaders };
  }

  const allowedOrigins = parseAllowedOrigins(env);
  if (!allowedOrigins.includes(origin)) {
    return { allowed: false, headers: baseHeaders };
  }

  return {
    allowed: true,
    headers: {
      ...baseHeaders,
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '600',
    },
  };
}

function jsonResponse(
  body: unknown,
  status: number,
  corsHeaders: Record<string, string>,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders,
      ...(extraHeaders || {}),
    },
  });
}

async function readJsonBody<T>(request: Request): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  const contentLength = Number(request.headers.get('content-length') || '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return { ok: false, status: 413, error: 'Request payload exceeds 100 KB limit.' };
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    return { ok: false, status: 413, error: 'Request payload exceeds 100 KB limit.' };
  }
  try {
    return { ok: true, data: (text ? JSON.parse(text) : {}) as T };
  } catch {
    return { ok: false, status: 400, error: 'Invalid JSON request body.' };
  }
}

// ── Rate Limiter & Error Recording ───────────────────────────────────────────

function consumeRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    if (!bucket && rateBuckets.size >= MAX_RATE_BUCKETS) {
      for (const [k, v] of rateBuckets) {
        if (now > v.resetAt) rateBuckets.delete(k);
      }
      while (rateBuckets.size >= MAX_RATE_BUCKETS) {
        const oldest = rateBuckets.keys().next().value;
        if (oldest === undefined) break;
        rateBuckets.delete(oldest);
      }
    }
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: Math.max(0, maxRequests - 1), retryAfterSeconds: 0 };
  }
  if (bucket.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }
  bucket.count += 1;
  return { allowed: true, remaining: Math.max(0, maxRequests - bucket.count), retryAfterSeconds: 0 };
}

function getClientIp(request: Request): string {
  return (
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

function recordError(route: string, code: string, status: number): void {
  telemetry.recentErrors.unshift({ timestamp: new Date().toISOString(), route, code, status });
  if (telemetry.recentErrors.length > 30) telemetry.recentErrors.length = 30;
}

// ── Gemini REST API Helper (Zero-SDK Web Fetch using Worker Secret) ──────────

async function callGeminiRest(params: {
  apiKey: string;
  model: string;
  systemInstruction: string;
  contents: Array<{ role: string; parts: Array<{ text: string }> }>;
  jsonSchema?: unknown;
}): Promise<{ ok: true; text: string } | { ok: false; status: number; code: string; message: string }> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(params.model)}:generateContent`;
  const generationConfig: Record<string, unknown> = {};
  if (params.jsonSchema) {
    generationConfig.responseMimeType = 'application/json';
    generationConfig.responseSchema = params.jsonSchema;
  }

  const body = {
    system_instruction: { parts: [{ text: params.systemInstruction }] },
    contents: params.contents,
    ...(Object.keys(generationConfig).length > 0 ? { generationConfig } : {}),
  };

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': params.apiKey,
          'User-Agent': 'aistudio-build',
        },
        body: JSON.stringify(body),
      });

      if (!resp.ok) {
        if (resp.status >= 500 && attempt < 2) continue;
        if (resp.status === 429) {
          return {
            ok: false,
            status: 429,
            code: 'GEMINI_QUOTA_EXCEEDED',
            message: 'The AI Tutor free-tier request quota is temporarily busy. Please wait a moment and try again.',
          };
        }
        if (resp.status === 401 || resp.status === 403) {
          return {
            ok: false,
            status: 503,
            code: 'GEMINI_AUTH_ERROR',
            message: 'The AI Tutor could not authenticate with Gemini. Verify GEMINI_API_KEY in Worker secrets.',
          };
        }
        return {
          ok: false,
          status: 502,
          code: 'GEMINI_UPSTREAM_ERROR',
          message: 'Unable to reach the AI Tutor right now. Please try again shortly.',
        };
      }

      const data = (await resp.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = (data.candidates?.[0]?.content?.parts || [])
        .map((p) => p.text || '')
        .join('')
        .trim();

      if (!text) {
        return {
          ok: false,
          status: 502,
          code: 'GEMINI_EMPTY_RESPONSE',
          message: 'The AI Tutor returned an empty response. Please try rephrasing your question.',
        };
      }
      return { ok: true, text };
    } catch {
      if (attempt < 2) continue;
      return {
        ok: false,
        status: 502,
        code: 'GEMINI_NETWORK_ERROR',
        message: 'Unable to reach the AI Tutor right now. Please try again in a few seconds.',
      };
    }
  }

  return {
    ok: false,
    status: 502,
    code: 'GEMINI_UPSTREAM_ERROR',
    message: 'Unable to reach the AI Tutor right now.',
  };
}

// Groq OpenAI-compatible REST API. The key exists only in the encrypted Worker secret.
async function callGroqRest(params: { apiKey: string; systemInstruction: string; contents: Array<{ role: string; parts: Array<{ text: string }> }>; jsonSchema?: unknown }): Promise<{ ok: true; text: string; model: string } | { ok: false; status: number; code: string; message: string }> {
  try {
    const messages = [{ role: 'system', content: params.systemInstruction }, ...params.contents.map((entry) => ({ role: entry.role === 'model' ? 'assistant' : entry.role, content: entry.parts.map((part) => part.text || '').join('\n') }))];
    const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + params.apiKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: GROQ_MODEL, messages, temperature: 0.4, max_tokens: 1800, ...(params.jsonSchema ? { response_format: { type: 'json_object' } } : {}) }) });
    if (!resp.ok) {
      if (resp.status === 429) return { ok: false, status: 429, code: 'GROQ_RATE_LIMIT', message: 'Groq free-tier rate limit reached. Please wait and try again.' };
      if (resp.status === 401 || resp.status === 403) return { ok: false, status: 503, code: 'GROQ_AUTH_ERROR', message: 'The AI service could not authenticate with Groq. Check the GROQ_API_KEY Worker secret.' };
      return { ok: false, status: resp.status >= 500 ? 502 : 400, code: 'GROQ_UPSTREAM_ERROR', message: 'Groq could not process this request right now. Please try again shortly.' };
    }
    const data = await resp.json() as { choices?: Array<{ message?: { content?: string | null } }> };
    const text = data.choices?.[0]?.message?.content?.trim() || '';
    if (!text) return { ok: false, status: 502, code: 'GROQ_EMPTY_RESPONSE', message: 'Groq returned an empty response. Please try again.' };
    return { ok: true, text, model: GROQ_MODEL };
  } catch { return { ok: false, status: 502, code: 'GROQ_NETWORK_ERROR', message: 'Unable to reach Groq right now. Check your connection and try again.' }; }
}

async function callConfiguredAi(params: { apiKey: string; groqApiKey: string; model: string; systemInstruction: string; contents: Array<{ role: string; parts: Array<{ text: string }> }>; jsonSchema?: unknown }): Promise<{ ok: true; text: string; model: string } | { ok: false; status: number; code: string; message: string }> {
  if (params.groqApiKey) {
    const groq = await callGroqRest({ apiKey: params.groqApiKey, systemInstruction: params.systemInstruction, contents: params.contents, jsonSchema: params.jsonSchema });
    if (groq.ok) return groq;
    if (groq.status === 429 || groq.status === 400 || !params.apiKey) return groq;
  }
  if (params.apiKey) {
    const gemini = await callGeminiRest({ apiKey: params.apiKey, model: params.model, systemInstruction: params.systemInstruction, contents: params.contents, jsonSchema: params.jsonSchema });
    return gemini.ok ? { ...gemini, model: params.model } : gemini;
  }
  return { ok: false, status: 503, code: 'AI_NOT_CONFIGURED', message: 'CODE QUEST AI is not configured. Set the GROQ_API_KEY Worker secret.' };
}
// ── Test-Only State Reset Helper ─────────────────────────────────────────────

export function resetWorkerIsolateStateForTests(): void {
  rateBuckets.clear();
  claimedXpLedger.clear();
  jwksCache = null;
  lastJwksFetchAt = 0;
  telemetry.recentErrors = [];
  telemetry.clientErrors = [];
}

// ── Main Cloudflare Worker Fetch Handler ─────────────────────────────────────

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const method = request.method.toUpperCase();

    const cors = getCorsHeaders(request, env);

    // Handle CORS preflight strictly against allowlist
    if (method === 'OPTIONS') {
      if (!cors.allowed) {
        return new Response(null, { status: 403, headers: cors.headers });
      }
      return new Response(null, { status: 204, headers: cors.headers });
    }

    // Reject disallowed cross-origin browser requests to API endpoints
    if (!cors.allowed && pathname.startsWith('/api/')) {
      return jsonResponse({ error: 'Origin not allowed by CORS policy.' }, 403, cors.headers);
    }

    // ── GET /api/health ──────────────────────────────────────────────────────
    if (method === 'GET' && pathname === '/api/health') {
      return jsonResponse(
        {
          status: 'ok',
          runtime: 'cloudflare-worker-edge',
          serverGradingEnabled: false,
          examCodeGradingSupported: false,
          networkNamespaceIsolated: false,
          firebaseProjectConfigured: Boolean(getFirebaseProjectId(env)),
          persistentSigningSecretConfigured: isPersistentSecretConfigured(env),
          geminiTutorEnabled: isAiConfigured(env),
          smartExamsAvailable: listPublicExams().length,
          timestamp: new Date().toISOString(),
        },
        200,
        cors.headers
      );
    }

    // ── POST /api/grade/python (HONEST 501 on Cloudflare Workers) ────────────
    if (method === 'POST' && pathname === '/api/grade/python') {
      return jsonResponse(
        {
          error:
            'Server-side Python 3 subprocess grading is not available on the free Cloudflare Workers runtime. Run and verify Python exercises locally in the browser Pyodide WebAssembly IDE.',
          code: 'SERVER_PYTHON_UNAVAILABLE_ON_EDGE',
          serverGradingEnabled: false,
        },
        501,
        cors.headers
      );
    }

    // ── GET /api/exams/catalog ───────────────────────────────────────────────
    if (method === 'GET' && pathname === '/api/exams/catalog') {
      return jsonResponse({ exams: listPublicExams() }, 200, cors.headers);
    }

    // ── GET /api/exams/:examId ───────────────────────────────────────────────
    const examDetailMatch = method === 'GET' ? pathname.match(/^\/api\/exams\/([^/]+)$/) : null;
    if (examDetailMatch) {
      const examId = decodeURIComponent(examDetailMatch[1]).trim();
      const detail = getPublicExamDetail(examId);
      if (!detail) {
        return jsonResponse({ error: 'Examination not found.' }, 404, cors.headers);
      }
      return jsonResponse(detail, 200, cors.headers);
    }

    // ── POST /api/exams/:examId/submit ───────────────────────────────────────
    const examSubmitMatch = method === 'POST' ? pathname.match(/^\/api\/exams\/([^/]+)\/submit$/) : null;
    if (examSubmitMatch) {
      const { verified, invalidHeader } = await resolveAuth(request, env);
      if (invalidHeader) {
        return jsonResponse({ error: 'Your sign-in session expired. Please sign in again.' }, 401, cors.headers);
      }

      const identityKey = verified ? `uid:${verified.uid}` : `ip:${getClientIp(request)}`;
      const quota = consumeRateLimit(`exam-submit:${identityKey}`, 15, 60_000);
      if (!quota.allowed) {
        telemetry.rateLimitRejections += 1;
        return jsonResponse(
          { error: 'Too many exam submissions. Please wait a minute.' },
          429,
          cors.headers,
          { 'Retry-After': String(quota.retryAfterSeconds) }
        );
      }

      const parsed = await readJsonBody<{ answers?: ExamSubmissionAnswer[]; durationSeconds?: number }>(request);
      if (!parsed.ok) return jsonResponse({ error: parsed.error }, parsed.status, cors.headers);
      if (!Array.isArray(parsed.data.answers)) {
        return jsonResponse({ error: 'Answers array is required.' }, 400, cors.headers);
      }

      const examId = decodeURIComponent(examSubmitMatch[1]).trim();
      const exam = SERVER_EXAMS.find((e) => e.id === examId);
      if (!exam) return jsonResponse({ error: 'Examination not found.' }, 404, cors.headers);

      const answerMap = new Map<string, ExamSubmissionAnswer>();
      for (const ans of parsed.data.answers.slice(0, 40)) {
        if (ans && typeof ans.questionId === 'string') {
          answerMap.set(ans.questionId, ans);
        }
      }

      const results: GradedExamQuestionResult[] = [];
      const topicStats = new Map<string, { correct: number; total: number }>();
      let skippedCodeQuestions = 0;

      for (const q of exam.questions) {
        const submitted = answerMap.get(q.id);
        if (q.type === 'code_writing') {
          skippedCodeQuestions += 1;
          results.push({
            questionId: q.id,
            type: q.type,
            topic: q.topic,
            passed: false,
            earnedPoints: 0,
            maxPoints: 0, // Excluded from edge denominator so students are graded fairly on objective server checks
            explanation: q.explanation,
            codeFeedback:
              'Server-side Python 3 execution is unavailable on the free Cloudflare Workers tier. Your objective exam questions were graded authoritatively on the server; test this code question directly in the in-browser Pyodide IDE.',
          });
          continue;
        }

        const stat = topicStats.get(q.topic) || { correct: 0, total: 0 };
        stat.total += 1;
        const selectedIndex =
          typeof submitted?.selectedIndex === 'number' && Number.isInteger(submitted.selectedIndex)
            ? submitted.selectedIndex
            : undefined;
        const passed = selectedIndex !== undefined && selectedIndex === q.correctIndex;
        if (passed) stat.correct += 1;
        topicStats.set(q.topic, stat);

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

      const verificationSignature =
        passed && verified?.uid
          ? await hmacSha256Hex(
              getSigningSecret(env),
              `exam|${verified.uid}|${exam.id}|${percentage}|${verifiedAt}`
            )
          : undefined;

      telemetry.examSubmissions += 1;

      return jsonResponse(
        {
          examId: exam.id,
          examTitle: exam.title,
          level: exam.level,
          earnedPoints,
          totalPoints,
          percentage,
          passed,
          passingScore: exam.passingScore,
          xpAwarded: passed ? exam.xpReward : 0,
          durationSeconds: Math.max(0, Math.min(7200, Math.floor(parsed.data.durationSeconds || 0))),
          results,
          topicBreakdown,
          weakTopics: topicBreakdown.filter((t) => t.accuracyPct < 100).map((t) => t.topic),
          verifiedAt,
          verificationSignature,
          edgeGradingNote:
            skippedCodeQuestions > 0
              ? `Objective questions were graded on the Cloudflare Worker (${skippedCodeQuestions} code-writing item excluded from score because server-side Python 3 is unavailable on the free edge tier).`
              : undefined,
        },
        200,
        cors.headers
      );
    }

    // ── POST /api/certificates/verify-signature ──────────────────────────────
    if (method === 'POST' && pathname === '/api/certificates/verify-signature') {
      const quota = consumeRateLimit(`cert-verify:${getClientIp(request)}`, 60, 60_000);
      if (!quota.allowed) {
        telemetry.rateLimitRejections += 1;
        return jsonResponse({ error: 'Rate limit exceeded for certificate verification.' }, 429, cors.headers);
      }

      const parsed = await readJsonBody<{
        certificateNumber?: string;
        studentName?: string;
        courseTitle?: string;
        verificationHash?: string;
      }>(request);
      if (!parsed.ok) return jsonResponse({ error: parsed.error }, parsed.status, cors.headers);

      const validSignature = await verifyCertificateSeal(
        {
          certificateNumber: String(parsed.data.certificateNumber || ''),
          studentName: String(parsed.data.studentName || ''),
          courseTitle: String(parsed.data.courseTitle || ''),
          verificationHash: String(parsed.data.verificationHash || ''),
        },
        env
      );

      return jsonResponse({ validSignature }, 200, cors.headers);
    }

    // ── POST /api/certificates/sign ──────────────────────────────────────────
    if (method === 'POST' && pathname === '/api/certificates/sign') {
      const { verified } = await resolveAuth(request, env);
      if (!verified) {
        return jsonResponse({ error: 'Authentication required to sign certificate credentials.' }, 401, cors.headers);
      }
      const quota = consumeRateLimit(`cert-sign:${verified.uid}`, 10, 60_000);
      if (!quota.allowed) {
        telemetry.rateLimitRejections += 1;
        return jsonResponse({ error: 'Too many certificate signing requests. Please wait a minute.' }, 429, cors.headers);
      }

      const parsed = await readJsonBody<{
        certificateNumber?: string;
        studentName?: string;
        courseTitle?: string;
        capstoneCode?: string;
        capstoneProof?: { signature?: string; verifiedAt?: string; passedCount?: number; totalCount?: number };
      }>(request);
      if (!parsed.ok) return jsonResponse({ error: parsed.error }, parsed.status, cors.headers);

      const certNum = String(parsed.data.certificateNumber || '').trim().toUpperCase();
      const studentName = String(parsed.data.studentName || '').trim().slice(0, 120);
      const courseTitle = String(parsed.data.courseTitle || '30 Days of Python — Code Quest').trim().slice(0, 180);

      if (!/^PY30-[A-Z0-9]{6}-\d{4}$/.test(certNum) || !studentName) {
        return jsonResponse({ error: 'Invalid certificate parameters.' }, 400, cors.headers);
      }

      const isVerifiedAdmin = verified.emailVerified && verified.email.toLowerCase() === getAdminEmail(env);
      const expectedOwnCert = expectedCertNumberForUid(verified.uid, new Date().getFullYear());
      if (!isVerifiedAdmin && certNum !== expectedOwnCert) {
        return jsonResponse({ error: 'Certificate number does not match the authenticated account.' }, 403, cors.headers);
      }

      if (!isVerifiedAdmin) {
        let capstoneVerified = false;
        if (parsed.data.capstoneProof?.signature) {
          capstoneVerified = await verifyAssessmentProof(
            {
              uid: verified.uid,
              assessmentType: 'capstone',
              targetId: 'capstone',
              passedCount: Number(parsed.data.capstoneProof.passedCount),
              totalCount: Number(parsed.data.capstoneProof.totalCount),
              verifiedAt: String(parsed.data.capstoneProof.verifiedAt || ''),
              signature: String(parsed.data.capstoneProof.signature),
            },
            env
          );
        }
        if (!capstoneVerified) {
          if (typeof parsed.data.capstoneCode === 'string' && parsed.data.capstoneCode.trim()) {
            return jsonResponse(
              {
                error:
                  'Server-side Python 3 execution for Capstone code verification is unavailable on Cloudflare Workers Free Tier. Request instructor verification or use a server-Python deployment.',
                code: 'CAPSTONE_SERVER_PYTHON_UNAVAILABLE',
              },
              501,
              cors.headers
            );
          }
          return jsonResponse(
            { error: 'Valid server-verified Capstone proof is required before issuing an official certificate seal.' },
            403,
            cors.headers
          );
        }
      }

      const verificationHash = await signCertificateSeal(
        { certificateNumber: certNum, studentName, courseTitle },
        getSigningSecret(env)
      );

      return jsonResponse(
        {
          certificateNumber: certNum,
          verificationHash,
          verifiedByServer: true,
          signedAt: new Date().toISOString(),
        },
        200,
        cors.headers
      );
    }

    // ── POST /api/xp/verify-award ────────────────────────────────────────────
    if (method === 'POST' && pathname === '/api/xp/verify-award') {
      const { verified } = await resolveAuth(request, env);
      if (!verified) {
        return jsonResponse({ error: 'Authentication required to verify XP awards.' }, 401, cors.headers);
      }

      const quota = consumeRateLimit(`xp-verify:${verified.uid}`, 30, 60_000);
      if (!quota.allowed) {
        telemetry.rateLimitRejections += 1;
        return jsonResponse({ error: 'Too many XP verification requests. Please wait a minute.' }, 429, cors.headers);
      }

      const parsed = await readJsonBody<{
        sourceKey?: string;
        requestedXp?: number;
        allowReplay?: boolean;
        assessmentProof?: {
          assessmentType?: string;
          targetId?: string;
          tier?: string;
          passedCount?: number;
          totalCount?: number;
          verifiedAt?: string;
          signature?: string;
        };
      }>(request);
      if (!parsed.ok) return jsonResponse({ error: parsed.error }, parsed.status, cors.headers);

      const sourceKey = String(parsed.data.sourceKey || '').trim();
      if (!isValidCanonicalXpSourceKey(sourceKey)) {
        return jsonResponse({ error: 'Invalid XP source key.' }, 400, cors.headers);
      }

      const maxAllowed = resolveAuthoritativeMaxXp(sourceKey);
      const requestedXp = Math.round(Number(parsed.data.requestedXp || 0));
      if (!Number.isFinite(requestedXp) || requestedXp <= 0 || maxAllowed <= 0) {
        return jsonResponse({ error: 'Invalid XP amount.' }, 400, cors.headers);
      }

      const claimKey = `${verified.uid}::${sourceKey}`;
      if (!parsed.data.allowReplay && claimedXpLedger.has(claimKey)) {
        telemetry.xpDuplicateBlocked += 1;
        return jsonResponse(
          { approved: false, duplicate: true, error: 'XP reward for this activity has already been issued.' },
          409,
          cors.headers
        );
      }

      let proofVerified = false;
      if (parsed.data.assessmentProof?.signature) {
        const p = parsed.data.assessmentProof;
        proofVerified = await verifyAssessmentProof(
          {
            uid: verified.uid,
            assessmentType: String(p.assessmentType || ''),
            targetId: String(p.targetId || ''),
            tier: typeof p.tier === 'string' ? p.tier : undefined,
            passedCount: Number(p.passedCount),
            totalCount: Number(p.totalCount),
            verifiedAt: String(p.verifiedAt || ''),
            signature: String(p.signature),
          },
          env
        );
        if (!proofVerified) {
          return jsonResponse({ approved: false, error: 'Server assessment proof verification failed.' }, 403, cors.headers);
        }
      }

      const approvedAmount = Math.min(requestedXp, maxAllowed);
      if (!parsed.data.allowReplay) {
        if (claimedXpLedger.size >= MAX_XP_CLAIMS) {
          const oldest = claimedXpLedger.values().next().value;
          if (oldest) claimedXpLedger.delete(oldest);
        }
        claimedXpLedger.add(claimKey);
      }

      const verificationHash = await signXpReceipt(
        { uid: verified.uid, sourceKey, amount: approvedAmount },
        getSigningSecret(env)
      );
      telemetry.xpAwardsVerified += 1;

      return jsonResponse(
        {
          approved: true,
          sourceKey,
          amount: approvedAmount,
          verificationHash,
          verifiedByServer: true,
          proofVerified,
          verifiedAt: new Date().toISOString(),
        },
        200,
        cors.headers
      );
    }

    // ── POST /api/admin/audit-xp ─────────────────────────────────────────────
    if (method === 'POST' && pathname === '/api/admin/audit-xp') {
      const { verified } = await resolveAuth(request, env);
      const isVerifiedAdmin = Boolean(
        verified && verified.emailVerified && verified.email.toLowerCase() === getAdminEmail(env)
      );
      if (!isVerifiedAdmin) {
        return jsonResponse({ error: 'Verified administrator access required.' }, 403, cors.headers);
      }

      const parsed = await readJsonBody<{
        transactions?: Array<{
          id?: string;
          userId?: string;
          sourceKey?: string;
          amount?: number;
          verificationHash?: string;
        }>;
      }>(request);
      if (!parsed.ok) return jsonResponse({ error: parsed.error }, parsed.status, cors.headers);

      const txs = Array.isArray(parsed.data.transactions) ? parsed.data.transactions.slice(0, 500) : [];
      let verifiedCount = 0;
      let unverifiedCount = 0;
      let duplicateCount = 0;
      const seenPairs = new Set<string>();
      const anomalies: Array<{ id: string; userId: string; sourceKey: string; amount: number; issues: string[] }> = [];

      for (const tx of txs) {
        const id = String(tx.id || '');
        const uid = String(tx.userId || '');
        const sourceKey = String(tx.sourceKey || '');
        const amount = Number(tx.amount || 0);
        const hash = String(tx.verificationHash || '');
        const pairKey = `${uid}::${sourceKey}`;
        const issues: string[] = [];

        if (seenPairs.has(pairKey)) {
          duplicateCount += 1;
          issues.push('Duplicate sourceKey for user');
        }
        seenPairs.add(pairKey);

        if (!isValidCanonicalXpSourceKey(sourceKey)) {
          issues.push('Non-canonical sourceKey');
        } else {
          const maxCap = resolveAuthoritativeMaxXp(sourceKey);
          if (!Number.isFinite(amount) || amount <= 0 || amount > maxCap) {
            issues.push(`Amount ${amount} exceeds authoritative cap (${maxCap} XP)`);
          }
        }

        if (hash) {
          if (await verifyXpReceipt({ uid, sourceKey, amount, verificationHash: hash }, env)) {
            verifiedCount += 1;
          } else {
            unverifiedCount += 1;
            issues.push('Invalid HMAC receipt signature');
          }
        } else {
          unverifiedCount += 1;
        }

        if (issues.length > 0) {
          anomalies.push({ id, userId: uid, sourceKey, amount, issues });
        }
      }

      return jsonResponse(
        {
          auditedCount: txs.length,
          verifiedCount,
          unverifiedCount,
          duplicateCount,
          anomalyCount: anomalies.length,
          anomalies,
        },
        200,
        cors.headers
      );
    }

    // ── GET /api/admin/telemetry ─────────────────────────────────────────────
    if (method === 'GET' && pathname === '/api/admin/telemetry') {
      const { verified } = await resolveAuth(request, env);
      const isVerifiedAdmin = Boolean(
        verified && verified.emailVerified && verified.email.toLowerCase() === getAdminEmail(env)
      );
      if (!isVerifiedAdmin) {
        return jsonResponse({ error: 'Verified administrator access required.' }, 403, cors.headers);
      }

      const uptimeSeconds = Math.max(0, Math.floor((Date.now() - Date.parse(telemetry.startedAt)) / 1000));
      return jsonResponse(
        {
          startedAt: telemetry.startedAt,
          uptimeSeconds,
          geminiTutorEnabled: isAiConfigured(env),
          persistentSigningSecretConfigured: isPersistentSecretConfigured(env),
          networkNamespaceIsolated: false,
          activeRateLimitBuckets: rateBuckets.size,
          configStatus: {
            firebaseProjectConfigured: Boolean(getFirebaseProjectId(env)),
            firebaseProjectId: getFirebaseProjectId(env) || 'unconfigured',
            assessmentSigningSecretConfigured: isPersistentSecretConfigured(env),
            geminiApiKeyConfigured: isGeminiConfigured(env),
            bootstrapAdminConfigured: Boolean((env.BOOTSTRAP_ADMIN_EMAIL || '').trim()),
          },
          usage: {
            tutorChats: telemetry.tutorChats,
            codeReviews: telemetry.codeReviews,
            learningPlans: telemetry.learningPlans,
            examSubmissions: telemetry.examSubmissions,
            pythonGradings: 0,
            xpAwardsVerified: telemetry.xpAwardsVerified,
            xpDuplicateBlocked: telemetry.xpDuplicateBlocked,
            rateLimitRejections: telemetry.rateLimitRejections,
          },
          recentErrors: telemetry.recentErrors,
          clientErrors: telemetry.clientErrors,
        },
        200,
        cors.headers
      );
    }

    // ── POST /api/telemetry/client-error ─────────────────────────────────────
    if (method === 'POST' && pathname === '/api/telemetry/client-error') {
      const quota = consumeRateLimit(`client-err:${getClientIp(request)}`, 20, 60_000);
      if (!quota.allowed) {
        return jsonResponse({ error: 'Too many error reports.' }, 429, cors.headers);
      }
      const parsed = await readJsonBody<{ view?: string; code?: string; message?: string }>(request);
      if (!parsed.ok) return jsonResponse({ error: parsed.error }, parsed.status, cors.headers);

      telemetry.clientErrors.unshift({
        timestamp: new Date().toISOString(),
        source: String(parsed.data.code || 'CLIENT_RUNTIME').slice(0, 48),
        view: String(parsed.data.view || 'unknown').slice(0, 48),
        message: String(parsed.data.message || 'Unhandled UI error').replace(/\s+/g, ' ').slice(0, 180),
      });
      if (telemetry.clientErrors.length > 25) telemetry.clientErrors.length = 25;
      return jsonResponse({ recorded: true }, 200, cors.headers);
    }

    // ── POST /api/tutor/chat ─────────────────────────────────────────────────
    if (method === 'POST' && pathname === '/api/tutor/chat') {
      const { verified, invalidHeader } = await resolveAuth(request, env);
      if (invalidHeader) {
        return jsonResponse(
          { error: 'Your sign-in session expired. Please sign in again to continue using the AI Tutor.', code: 'AUTH_TOKEN_INVALID' },
          401,
          cors.headers
        );
      }

      const identityKey = verified ? `uid:${verified.uid}` : `ip:${getClientIp(request)}`;
      const minQuota = consumeRateLimit(`tutor-min:${identityKey}`, verified ? 20 : 8, 60_000);
      if (!minQuota.allowed) {
        telemetry.rateLimitRejections += 1;
        return jsonResponse(
          { error: `AI Tutor per-minute limit reached. Please wait ${minQuota.retryAfterSeconds}s.`, code: 'RATE_LIMIT_MINUTE' },
          429,
          cors.headers,
          { 'Retry-After': String(minQuota.retryAfterSeconds) }
        );
      }
      const hrQuota = consumeRateLimit(`tutor-hr:${identityKey}`, verified ? 60 : 25, 60 * 60_000);
      if (!hrQuota.allowed) {
        telemetry.rateLimitRejections += 1;
        return jsonResponse(
          { error: 'Hourly AI Tutor free-tier budget reached. Please try again later.', code: 'RATE_LIMIT_HOUR' },
          429,
          cors.headers,
          { 'Retry-After': String(hrQuota.retryAfterSeconds) }
        );
      }

      if (!isAiConfigured(env)) {
        return jsonResponse(
          {
            error: 'The CODE QUEST AI Tutor is not configured yet. Ask the site administrator to set GEMINI_API_KEY in Worker secrets.',
            code: 'GEMINI_NOT_CONFIGURED',
          },
          503,
          cors.headers
        );
      }

      const parsed = await readJsonBody<{
        message?: string;
        level?: TutorLearningLevel;
        mode?: TutorSpeedMode;
        history?: Array<{ role?: string; text?: string }>;
        context?: Record<string, unknown>;
      }>(request);
      if (!parsed.ok) return jsonResponse({ error: parsed.error }, parsed.status, cors.headers);

      const message = typeof parsed.data.message === 'string' ? parsed.data.message.trim() : '';
      if (!message) return jsonResponse({ error: 'Please enter a Python question before sending.', code: 'EMPTY_MESSAGE' }, 400, cors.headers);
      if (message.length > 2000) {
        return jsonResponse({ error: 'Questions must be 2,000 characters or fewer.', code: 'MESSAGE_TOO_LONG' }, 400, cors.headers);
      }

      const level: TutorLearningLevel =
        typeof parsed.data.level === 'string' && VALID_LEVELS.has(parsed.data.level)
          ? parsed.data.level
          : 'beginner';
      const mode: TutorSpeedMode = parsed.data.mode === 'fast' ? 'fast' : 'standard';
      const model = env.GROQ_API_KEY?.trim() ? GROQ_MODEL : TUTOR_MODELS[mode];

      const history = Array.isArray(parsed.data.history)
        ? parsed.data.history
            .slice(-12)
            .filter((h) => h && (h.role === 'user' || h.role === 'model') && typeof h.text === 'string' && h.text.trim())
            .map((h) => ({ role: h.role as string, parts: [{ text: String(h.text).trim().slice(0, 2500) }] }))
        : [];

      const ctx = parsed.data.context && typeof parsed.data.context === 'object' ? parsed.data.context : {};
      const ctxLines: string[] = [];
      if (typeof ctx.currentDayNumber === 'number' && ctx.currentDayNumber >= 1 && ctx.currentDayNumber <= 30) {
        const title = typeof ctx.currentDayTitle === 'string' ? ` — ${ctx.currentDayTitle.slice(0, 120)}` : '';
        ctxLines.push(`- Current lesson: Day ${ctx.currentDayNumber}${title}`);
      }
      if (typeof ctx.completedDaysCount === 'number') {
        ctxLines.push(`- Curriculum progress: ${Math.max(0, Math.min(30, Math.floor(ctx.completedDaysCount)))}/30 days`);
      }

      const systemInstruction = [
        'You are the CODE QUEST AI Tutor, an encouraging Python programming mentor.',
        LEVEL_GUIDANCE[level],
        'PEDAGOGY & HINT-FIRST RULE: Guide students with progressive hints and short parallel examples before revealing a complete exercise solution unless explicitly asked after trying.',
        'Format using clean Markdown with fenced ```python blocks. Never output raw HTML or request personal information.',
        ctxLines.length > 0 ? `CURRENT LEARNING CONTEXT (anonymous):\n${ctxLines.join('\n')}` : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      const codeSnippet = typeof ctx.currentCodeSnippet === 'string' && ctx.currentCodeSnippet.trim()
        ? `\n\nStudent code snippet:\n\`\`\`python\n${ctx.currentCodeSnippet.slice(0, 3000)}\n\`\`\``
        : '';

      const result = await callConfiguredAi({
        apiKey: env.GEMINI_API_KEY?.trim() || '',
        groqApiKey: env.GROQ_API_KEY?.trim() || '',
        model,
        systemInstruction,
        contents: [...history, { role: 'user', parts: [{ text: `${message}${codeSnippet}` }] }],
      });

      if (!result.ok) {
        if (result.status >= 500) recordError('/api/tutor/chat', result.code, result.status);
        return jsonResponse({ error: result.message, code: result.code }, result.status, cors.headers);
      }

      telemetry.tutorChats += 1;
      return jsonResponse(
        {
          reply: result.text,
          model,
          mode,
          level,
          rateLimit: {
            remainingMinute: minQuota.remaining,
            remainingHour: hrQuota.remaining,
            authenticated: Boolean(verified),
          },
        },
        200,
        cors.headers
      );
    }

    // ── POST /api/tutor/review-code ──────────────────────────────────────────
    if (method === 'POST' && pathname === '/api/tutor/review-code') {
      const { verified, invalidHeader } = await resolveAuth(request, env);
      if (invalidHeader) {
        return jsonResponse({ error: 'Your sign-in session expired. Please sign in again.', code: 'AUTH_TOKEN_INVALID' }, 401, cors.headers);
      }
      const identityKey = verified ? `uid:${verified.uid}` : `ip:${getClientIp(request)}`;
      const quota = consumeRateLimit(`review-hr:${identityKey}`, verified ? 30 : 10, 60 * 60_000);
      if (!quota.allowed) {
        telemetry.rateLimitRejections += 1;
        return jsonResponse({ error: 'Hourly AI Code Review limit reached. Please try again later.', code: 'RATE_LIMIT_REVIEW' }, 429, cors.headers);
      }
      if (!isAiConfigured(env)) {
        return jsonResponse({ error: 'AI Code Reviewer is not configured on this Worker.', code: 'GEMINI_NOT_CONFIGURED' }, 503, cors.headers);
      }

      const parsed = await readJsonBody<{ code?: string; level?: TutorLearningLevel; goal?: string; lastError?: string }>(request);
      if (!parsed.ok) return jsonResponse({ error: parsed.error }, parsed.status, cors.headers);
      const code = typeof parsed.data.code === 'string' ? parsed.data.code.trim() : '';
      if (!code || code.length > 8000) {
        return jsonResponse({ error: 'Provide between 1 and 8,000 characters of Python code.', code: 'INVALID_CODE' }, 400, cors.headers);
      }

      const level: TutorLearningLevel =
        typeof parsed.data.level === 'string' && VALID_LEVELS.has(parsed.data.level) ? parsed.data.level : 'beginner';
      const model = env.GROQ_API_KEY?.trim() ? GROQ_MODEL : TUTOR_MODELS.standard;

      const result = await callConfiguredAi({
        apiKey: env.GEMINI_API_KEY?.trim() || '',
        groqApiKey: env.GROQ_API_KEY?.trim() || '',
        model,
        systemInstruction: [
          'You are the CODE QUEST AI Python Code Reviewer.',
          LEVEL_GUIDANCE[level],
          'Return constructive educational feedback in JSON. Teach how to improve instead of dumping a full solution rewrite. Never output HTML.',
        ].join('\n'),
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: [
                  parsed.data.goal ? `Goal: ${String(parsed.data.goal).slice(0, 300)}` : '',
                  parsed.data.lastError ? `Last error: ${String(parsed.data.lastError).slice(0, 1000)}` : '',
                  `\`\`\`python\n${code}\n\`\`\``,
                ]
                  .filter(Boolean)
                  .join('\n\n'),
              },
            ],
          },
        ],
        jsonSchema: {
          type: 'OBJECT',
          properties: {
            summary: { type: 'STRING' },
            errorsAndBugs: { type: 'ARRAY', items: { type: 'STRING' } },
            readabilityFeedback: { type: 'ARRAY', items: { type: 'STRING' } },
            bestPractices: { type: 'ARRAY', items: { type: 'STRING' } },
            complexityAnalysis: { type: 'STRING' },
            alternativeApproach: { type: 'STRING' },
            nextHint: { type: 'STRING' },
          },
          required: ['summary', 'errorsAndBugs', 'readabilityFeedback', 'bestPractices', 'complexityAnalysis', 'alternativeApproach', 'nextHint'],
        },
      });

      if (!result.ok) {
        if (result.status >= 500) recordError('/api/tutor/review-code', result.code, result.status);
        return jsonResponse({ error: result.message, code: result.code }, result.status, cors.headers);
      }

      try {
        const json = JSON.parse(result.text) as Record<string, unknown>;
        telemetry.codeReviews += 1;
        return jsonResponse({ ...json, model }, 200, cors.headers);
      } catch {
        return jsonResponse({ error: 'AI Code Reviewer returned an unreadable format. Please retry.' }, 502, cors.headers);
      }
    }

    // ── POST /api/tutor/recommendations ──────────────────────────────────────
    if (method === 'POST' && pathname === '/api/tutor/recommendations') {
      const { verified } = await resolveAuth(request, env);
      if (!verified) {
        return jsonResponse({ error: 'Sign in to generate your personalized AI learning plan.', code: 'AUTH_REQUIRED' }, 401, cors.headers);
      }
      const quota = consumeRateLimit(`plan-hr:uid:${verified.uid}`, 12, 60 * 60_000);
      if (!quota.allowed) {
        telemetry.rateLimitRejections += 1;
        return jsonResponse({ error: 'You can refresh your personalized AI learning plan up to 12 times per hour.' }, 429, cors.headers);
      }
      if (!isAiConfigured(env)) {
        return jsonResponse({ error: 'AI Learning Coach is not configured on this Worker.', code: 'GEMINI_NOT_CONFIGURED' }, 503, cors.headers);
      }

      const parsed = await readJsonBody<Record<string, unknown>>(request);
      if (!parsed.ok) return jsonResponse({ error: parsed.error }, parsed.status, cors.headers);

      const level: TutorLearningLevel =
        typeof parsed.data.level === 'string' && VALID_LEVELS.has(parsed.data.level as TutorLearningLevel)
          ? (parsed.data.level as TutorLearningLevel)
          : 'beginner';
      const model = env.GROQ_API_KEY?.trim() ? GROQ_MODEL : TUTOR_MODELS.standard;

      const result = await callConfiguredAi({
        apiKey: env.GEMINI_API_KEY?.trim() || '',
        groqApiKey: env.GROQ_API_KEY?.trim() || '',
        model,
        systemInstruction: [
          'You are the CODE QUEST Personalized Learning Recommendation Engine.',
          LEVEL_GUIDANCE[level],
          'Return a structured JSON study plan recommending 30 Days of Python days (1-30), one Project Lab build, 2-4 focus topics, and a runnable revision exercise with starterCode and hint (never include the final solution in starterCode).',
        ].join('\n'),
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: [
                  `Level: ${level}`,
                  `Completed days: ${Math.max(0, Math.min(30, Math.floor(Number(parsed.data.completedDaysCount) || 0)))}/30`,
                  `Streak: ${Math.max(0, Math.min(3650, Math.floor(Number(parsed.data.currentStreak) || 0)))} days`,
                  `Struggling topics: ${Array.isArray(parsed.data.strugglingTopics) ? parsed.data.strugglingTopics.slice(0, 8).join(', ') : 'None'}`,
                ].join('\n'),
              },
            ],
          },
        ],
        jsonSchema: {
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
                properties: { dayNumber: { type: 'INTEGER' }, title: { type: 'STRING' }, reason: { type: 'STRING' } },
                required: ['dayNumber', 'title', 'reason'],
              },
            },
            recommendedProject: {
              type: 'OBJECT',
              properties: { title: { type: 'STRING' }, difficulty: { type: 'STRING' }, reason: { type: 'STRING' } },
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
          required: ['learnerSummary', 'recommendedDifficulty', 'focusTopics', 'recommendedLessons', 'recommendedProject', 'revisionExercise'],
        },
      });

      if (!result.ok) {
        if (result.status >= 500) recordError('/api/tutor/recommendations', result.code, result.status);
        return jsonResponse({ error: result.message, code: result.code }, result.status, cors.headers);
      }

      try {
        const json = JSON.parse(result.text) as Record<string, unknown>;
        telemetry.learningPlans += 1;
        return jsonResponse({ ...json, model }, 200, cors.headers);
      } catch {
        return jsonResponse({ error: 'Recommendation engine returned an unreadable format. Please retry.' }, 502, cors.headers);
      }
    }

    return jsonResponse({ error: 'API route not found.' }, 404, cors.headers);
  },
};
