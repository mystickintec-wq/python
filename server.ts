import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  auditXpTransactions,
  gradePythonServerSide,
  isNetworkNamespaceIsolated,
  isPersistentSigningSecretConfigured,
  isValidCanonicalXpSourceKey,
  resolveAuthoritativeMaxXp,
  signCertificateSeal,
  signXpReceipt,
  verifyAssessmentProof,
  verifyCertificateSeal,
  type ServerAssessmentType,
} from './src/lib/serverGrader';
import {
  generateLearningRecommendations,
  generateTutorReply,
  isGeminiConfigured,
  reviewPythonCode,
  TutorApiError,
  validateCodeReviewRequest,
  validateRecommendationRequest,
  validateTutorRequest,
} from './src/lib/geminiTutor';
import {
  getPublicExamDetail,
  gradeExamSubmission,
  listPublicExams,
  type ExamSubmissionAnswer,
} from './src/lib/examEngine';
import type { ExerciseTierKey } from './src/types';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const BOOTSTRAPPED_ADMIN_EMAIL =
  process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase() || 'mystickintec@gmail.com';

// ── Bounded Server Telemetry (Zero PII, Zero Secrets — Admin Monitoring) ────
interface ServerErrorLog {
  timestamp: string;
  route: string;
  code: string;
  status: number;
}

interface ClientErrorLog {
  timestamp: string;
  view: string;
  code: string;
  message: string;
}

const serverTelemetry = {
  startedAt: new Date().toISOString(),
  tutorChats: 0,
  codeReviews: 0,
  learningPlans: 0,
  examSubmissions: 0,
  pythonGradings: 0,
  xpAwardsVerified: 0,
  xpDuplicateBlocked: 0,
  rateLimitRejections: 0,
  recentErrors: [] as ServerErrorLog[],
  clientErrors: [] as ClientErrorLog[],
};

// Bounded server-side duplicate XP claim guard (keyed by uid::sourceKey)
const MAX_CLAIMED_XP_ENTRIES = 25000;
const claimedXpLedger = new Set<string>();

function rememberXpClaim(key: string): void {
  if (claimedXpLedger.size >= MAX_CLAIMED_XP_ENTRIES) {
    const oldest = claimedXpLedger.values().next().value;
    if (oldest !== undefined) claimedXpLedger.delete(oldest);
  }
  claimedXpLedger.add(key);
}

function recordServerError(route: string, code: string, status: number): void {
  serverTelemetry.recentErrors.unshift({
    timestamp: new Date().toISOString(),
    route,
    code: code.slice(0, 64),
    status,
  });
  if (serverTelemetry.recentErrors.length > 25) {
    serverTelemetry.recentErrors.length = 25;
  }
}

function recordClientError(view: string, code: string, message: string): void {
  serverTelemetry.clientErrors.unshift({
    timestamp: new Date().toISOString(),
    view: view.slice(0, 48),
    code: code.slice(0, 48),
    message: message.replace(/Bearer\s+[A-Za-z0-9._-]+/gi, '[REDACTED]').slice(0, 220),
  });
  if (serverTelemetry.clientErrors.length > 30) {
    serverTelemetry.clientErrors.length = 30;
  }
}

function expectedCertNumberForUid(uid: string, year: number): string {
  const short = uid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase().padEnd(6, 'X');
  return `PY30-${short}-${year}`;
}

interface FirebaseConfig {
  projectId: string;
}

function loadFirebaseProjectId(): string {
  try {
    const raw = fs.readFileSync(path.resolve(process.cwd(), 'firebase-applet-config.json'), 'utf8');
    const parsed = JSON.parse(raw) as FirebaseConfig;
    return parsed.projectId || '';
  } catch {
    return '';
  }
}

const FIREBASE_PROJECT_ID = loadFirebaseProjectId();

// ── Public-key Firebase ID token verifier (requires ZERO IAM roles) ──────────
interface CertCache {
  certs: Record<string, string>;
  expiresAt: number;
}
let certCache: CertCache = { certs: {}, expiresAt: 0 };

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  if (Date.now() < certCache.expiresAt && Object.keys(certCache.certs).length > 0) {
    return certCache.certs;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error(`Unable to fetch Firebase public keys (${resp.status})`);
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;
  const certs = (await resp.json()) as Record<string, string>;
  certCache = { certs, expiresAt: Date.now() + ttlMs };
  return certs;
}

interface VerifiedTokenPayload {
  uid: string;
  email: string;
  emailVerified: boolean;
}

async function verifyFirebaseIdToken(token: string): Promise<VerifiedTokenPayload | null> {
  if (!token || !FIREBASE_PROJECT_ID) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const [headerB64, payloadB64, sigB64] = parts;
    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    if (header.alg !== 'RS256' || !header.kid) return null;

    const certs = await getFirebasePublicCerts();
    const certPem = certs[header.kid];
    if (!certPem) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();

    const sigBuf = Buffer.from(sigB64, 'base64url');
    const isValidSig = verifier.verify(certPem, sigBuf);
    if (!isValidSig) return null;

    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
    };

    const nowSec = Math.floor(Date.now() / 1000);
    const expectedIss = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;

    if (payload.aud !== FIREBASE_PROJECT_ID) return null;
    if (payload.iss !== expectedIss) return null;
    if (!payload.sub || payload.sub.length > 128) return null;
    if (!payload.exp || payload.exp <= nowSec) return null;
    if (!payload.iat || payload.iat > nowSec + 300) return null;

    return {
      uid: payload.sub,
      email: payload.email || '',
      emailVerified: Boolean(payload.email_verified),
    };
  } catch {
    return null;
  }
}

// ── Bounded TTL per-user / per-IP rate limiter (prevents unbounded memory growth) ──
const MAX_RATE_BUCKETS = 5000;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function pruneRateBuckets(now: number): void {
  for (const [k, v] of rateBuckets) {
    if (now > v.resetAt) {
      rateBuckets.delete(k);
    }
  }
  while (rateBuckets.size >= MAX_RATE_BUCKETS) {
    const oldestKey = rateBuckets.keys().next().value;
    if (oldestKey === undefined) break;
    rateBuckets.delete(oldestKey);
  }
}

setInterval(() => pruneRateBuckets(Date.now()), 5 * 60_000).unref();

function consumeRateLimit(
  key: string,
  maxRequests = 30,
  windowMs = 60_000
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    if (!bucket && rateBuckets.size >= MAX_RATE_BUCKETS) {
      pruneRateBuckets(now);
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
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - bucket.count),
    retryAfterSeconds: 0,
  };
}

function checkRateLimit(key: string, maxRequests = 30, windowMs = 60_000): boolean {
  return consumeRateLimit(key, maxRequests, windowMs).allowed;
}

async function resolveOptionalAuth(req: express.Request): Promise<{
  verified: VerifiedTokenPayload | null;
  invalidHeader: boolean;
}> {
  const authHeader = (req.headers.authorization || '').trim();
  if (!authHeader) return { verified: null, invalidHeader: false };
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const verified = await verifyFirebaseIdToken(token);
  return { verified, invalidHeader: !verified };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Defense-in-depth HTTP security headers (iframe-compatible: omits X-Frame-Options)
  const configuredCorsOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (req.path.startsWith('/api/')) {
      res.setHeader('Cache-Control', 'no-store');
      const origin = String(req.headers.origin || '').trim().replace(/\/+$/, '');
      if (origin && configuredCorsOrigins.length > 0) {
        res.setHeader('Vary', 'Origin');
        if (configuredCorsOrigins.includes(origin)) {
          res.setHeader('Access-Control-Allow-Origin', origin);
          res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
          res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
          res.setHeader('Access-Control-Max-Age', '600');
          if (req.method === 'OPTIONS') {
            res.status(204).end();
            return;
          }
        } else {
          res.status(403).json({ error: 'Origin not allowed by CORS policy.' });
          return;
        }
      }
    }
    next();
  });

  app.use(express.json({ limit: '100kb' }));

  // ── Public Health Endpoint ─────────────────────────────────────────────────
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      runtime: 'python3-sandbox',
      serverGradingEnabled: true,
      examCodeGradingSupported: true,
      networkNamespaceIsolated: isNetworkNamespaceIsolated(),
      firebaseProjectConfigured: Boolean(FIREBASE_PROJECT_ID),
      persistentSigningSecretConfigured: isPersistentSigningSecretConfigured(),
      geminiTutorEnabled: isGeminiConfigured(),
      smartExamsAvailable: listPublicExams().length,
      timestamp: new Date().toISOString(),
    });
  });

  // ── Admin-Only Server & AI Telemetry Endpoint ──────────────────────────────
  app.get('/api/admin/telemetry', async (req, res) => {
    const { verified } = await resolveOptionalAuth(req);
    const isVerifiedAdmin = Boolean(
      verified && verified.emailVerified && verified.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL
    );
    if (!isVerifiedAdmin) {
      res.status(403).json({ error: 'Verified administrator access required.' });
      return;
    }

    res.json({
      startedAt: serverTelemetry.startedAt,
      uptimeSeconds: Math.floor(process.uptime()),
      geminiTutorEnabled: isGeminiConfigured(),
      persistentSigningSecretConfigured: isPersistentSigningSecretConfigured(),
      networkNamespaceIsolated: isNetworkNamespaceIsolated(),
      activeRateLimitBuckets: rateBuckets.size,
      configStatus: {
        firebaseProjectConfigured: Boolean(FIREBASE_PROJECT_ID),
        firebaseProjectId: FIREBASE_PROJECT_ID || 'unconfigured',
        assessmentSigningSecretConfigured: isPersistentSigningSecretConfigured(),
        geminiApiKeyConfigured: isGeminiConfigured(),
        bootstrapAdminConfigured: Boolean(process.env.BOOTSTRAP_ADMIN_EMAIL?.trim()),
      },
      usage: {
        tutorChats: serverTelemetry.tutorChats,
        codeReviews: serverTelemetry.codeReviews,
        learningPlans: serverTelemetry.learningPlans,
        examSubmissions: serverTelemetry.examSubmissions,
        pythonGradings: serverTelemetry.pythonGradings,
        xpAwardsVerified: serverTelemetry.xpAwardsVerified,
        xpDuplicateBlocked: serverTelemetry.xpDuplicateBlocked,
        rateLimitRejections: serverTelemetry.rateLimitRejections,
      },
      recentErrors: serverTelemetry.recentErrors,
      clientErrors: serverTelemetry.clientErrors,
    });
  });

  // ── Client Runtime Error Monitoring Endpoint (Zero PII, Bounded) ───────────
  app.post('/api/telemetry/client-error', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`client-err:${clientIp}`, 20, 60_000)) {
      res.status(429).json({ error: 'Too many error reports.' });
      return;
    }
    const body = req.body as { view?: string; code?: string; message?: string };
    const view = typeof body?.view === 'string' && body.view.trim() ? body.view.trim() : 'unknown';
    const code = typeof body?.code === 'string' && body.code.trim() ? body.code.trim() : 'CLIENT_RUNTIME';
    const message = typeof body?.message === 'string' && body.message.trim() ? body.message.trim() : 'Unhandled UI error';
    recordClientError(view, code, message);
    res.json({ recorded: true });
  });

  // ── Trusted Server-Side XP Award Verification & Receipt Signing ────────────
  app.post('/api/xp/verify-award', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const verified = await verifyFirebaseIdToken(token);
    if (!verified) {
      res.status(401).json({ error: 'Authentication required to verify XP awards.' });
      return;
    }

    if (!checkRateLimit(`xp-verify:${verified.uid}`, 30, 60_000)) {
      serverTelemetry.rateLimitRejections += 1;
      res.status(429).json({ error: 'Too many XP verification requests. Please wait a minute.' });
      return;
    }

    const body = req.body as {
      sourceKey?: string;
      requestedXp?: number;
      allowReplay?: boolean;
      assessmentProof?: {
        assessmentType?: ServerAssessmentType;
        targetId?: string;
        tier?: string;
        passedCount?: number;
        totalCount?: number;
        verifiedAt?: string;
        signature?: string;
      };
    };

    const sourceKey = String(body?.sourceKey || '').trim();
    if (!isValidCanonicalXpSourceKey(sourceKey)) {
      res.status(400).json({ error: 'Invalid XP source key.' });
      return;
    }

    const maxAllowed = resolveAuthoritativeMaxXp(sourceKey);
    const requestedXp = Math.round(Number(body?.requestedXp || 0));
    if (!Number.isFinite(requestedXp) || requestedXp <= 0 || maxAllowed <= 0) {
      res.status(400).json({ error: 'Invalid XP amount.' });
      return;
    }

    const claimKey = `${verified.uid}::${sourceKey}`;
    if (!body?.allowReplay && claimedXpLedger.has(claimKey)) {
      serverTelemetry.xpDuplicateBlocked += 1;
      res.status(409).json({
        approved: false,
        duplicate: true,
        error: 'XP reward for this activity has already been issued.',
      });
      return;
    }

    // Verify cryptographic proof when an assessment proof is attached
    let proofVerified = false;
    if (body?.assessmentProof && typeof body.assessmentProof.signature === 'string') {
      const p = body.assessmentProof;
      const allowedTypes: ServerAssessmentType[] = ['day-tier', 'project', 'capstone', 'mastery', 'practice'];
      if (p.assessmentType && allowedTypes.includes(p.assessmentType) && typeof p.targetId === 'string') {
        proofVerified = verifyAssessmentProof({
          uid: verified.uid,
          assessmentType: p.assessmentType,
          targetId: p.targetId,
          tier: typeof p.tier === 'string' ? p.tier : undefined,
          passedCount: Number(p.passedCount),
          totalCount: Number(p.totalCount),
          verifiedAt: String(p.verifiedAt || ''),
          signature: String(p.signature),
        });
        if (!proofVerified) {
          res.status(403).json({
            approved: false,
            error: 'Server assessment proof verification failed.',
          });
          return;
        }
      }
    }

    const approvedAmount = Math.min(requestedXp, maxAllowed);
    if (!body?.allowReplay) {
      rememberXpClaim(claimKey);
    }

    const verificationHash = signXpReceipt({
      uid: verified.uid,
      sourceKey,
      amount: approvedAmount,
    });
    serverTelemetry.xpAwardsVerified += 1;

    res.json({
      approved: true,
      sourceKey,
      amount: approvedAmount,
      verificationHash,
      verifiedByServer: true,
      proofVerified,
      verifiedAt: new Date().toISOString(),
    });
  });

  // ── Admin-Only XP & Leaderboard Integrity Audit Endpoint ───────────────────
  app.post('/api/admin/audit-xp', async (req, res) => {
    const { verified } = await resolveOptionalAuth(req);
    const isVerifiedAdmin = Boolean(
      verified && verified.emailVerified && verified.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL
    );
    if (!isVerifiedAdmin) {
      res.status(403).json({ error: 'Verified administrator access required.' });
      return;
    }

    const body = req.body as {
      transactions?: Array<{
        id?: string;
        userId?: string;
        sourceKey?: string;
        amount?: number;
        verificationHash?: string;
        verifiedByServer?: boolean;
      }>;
    };
    const txs = Array.isArray(body?.transactions) ? body.transactions.slice(0, 500) : [];
    const summary = auditXpTransactions(txs);
    res.json(summary);
  });

  // ── Context-Aware Gemini AI Python Tutor Endpoint ──────────────────────────
  app.post('/api/tutor/chat', async (req, res) => {
    const { verified, invalidHeader } = await resolveOptionalAuth(req);
    if (invalidHeader) {
      res.status(401).json({
        error: 'Your sign-in session expired. Please sign in again to continue using the AI Tutor.',
        code: 'AUTH_TOKEN_INVALID',
      });
      return;
    }

    const identityKey = verified ? `uid:${verified.uid}` : `ip:${req.ip || 'unknown'}`;
    const perMinuteLimit = verified ? 20 : 8;
    const perHourLimit = verified ? 60 : 25;

    const minuteQuota = consumeRateLimit(`tutor-min:${identityKey}`, perMinuteLimit, 60_000);
    if (!minuteQuota.allowed) {
      serverTelemetry.rateLimitRejections += 1;
      res.setHeader('Retry-After', String(minuteQuota.retryAfterSeconds));
      res.status(429).json({
        error: verified
          ? `You have reached the per-minute AI Tutor limit. Please wait ${minuteQuota.retryAfterSeconds}s before sending another question.`
          : `Guest AI Tutor limit reached (${perMinuteLimit}/min). Sign in for higher free-tier limits or retry in ${minuteQuota.retryAfterSeconds}s.`,
        code: 'RATE_LIMIT_MINUTE',
      });
      return;
    }

    const hourQuota = consumeRateLimit(`tutor-hr:${identityKey}`, perHourLimit, 60 * 60_000);
    if (!hourQuota.allowed) {
      serverTelemetry.rateLimitRejections += 1;
      res.setHeader('Retry-After', String(hourQuota.retryAfterSeconds));
      res.status(429).json({
        error: verified
          ? 'Hourly AI Tutor free-tier budget reached. Please try again later.'
          : 'Guest hourly AI Tutor limit reached. Sign in with a free Code Quest account for higher usage limits.',
        code: 'RATE_LIMIT_HOUR',
      });
      return;
    }

    try {
      const validated = validateTutorRequest(req.body);
      const result = await generateTutorReply(validated);
      serverTelemetry.tutorChats += 1;
      res.json({
        reply: result.reply,
        model: result.model,
        mode: result.mode,
        level: result.level,
        rateLimit: {
          remainingMinute: minuteQuota.remaining,
          remainingHour: hourQuota.remaining,
          authenticated: Boolean(verified),
        },
      });
    } catch (err) {
      if (err instanceof TutorApiError) {
        if (err.status >= 500) recordServerError('/api/tutor/chat', err.code, err.status);
        res.status(err.status).json({ error: err.message, code: err.code });
        return;
      }
      recordServerError('/api/tutor/chat', 'TUTOR_UNEXPECTED_ERROR', 502);
      console.error('AI Tutor unexpected error:', err instanceof Error ? err.message : 'unknown');
      res.status(502).json({
        error: 'Unable to reach the AI Tutor right now. Please try again shortly.',
        code: 'TUTOR_UNEXPECTED_ERROR',
      });
    }
  });

  // ── AI Python Code Reviewer Endpoint ───────────────────────────────────────
  app.post('/api/tutor/review-code', async (req, res) => {
    const { verified, invalidHeader } = await resolveOptionalAuth(req);
    if (invalidHeader) {
      res.status(401).json({ error: 'Your sign-in session expired. Please sign in again.', code: 'AUTH_TOKEN_INVALID' });
      return;
    }

    const identityKey = verified ? `uid:${verified.uid}` : `ip:${req.ip || 'unknown'}`;
    const quota = consumeRateLimit(`review-hr:${identityKey}`, verified ? 30 : 10, 60 * 60_000);
    if (!quota.allowed) {
      serverTelemetry.rateLimitRejections += 1;
      res.setHeader('Retry-After', String(quota.retryAfterSeconds));
      res.status(429).json({
        error: verified
          ? 'Hourly AI Code Review limit reached. Please try again later.'
          : 'Guest AI Code Review limit reached. Sign in for higher free-tier limits.',
        code: 'RATE_LIMIT_REVIEW',
      });
      return;
    }

    try {
      const validated = validateCodeReviewRequest(req.body);
      const review = await reviewPythonCode(validated);
      serverTelemetry.codeReviews += 1;
      res.json(review);
    } catch (err) {
      if (err instanceof TutorApiError) {
        if (err.status >= 500) recordServerError('/api/tutor/review-code', err.code, err.status);
        res.status(err.status).json({ error: err.message, code: err.code });
        return;
      }
      recordServerError('/api/tutor/review-code', 'REVIEW_UNEXPECTED_ERROR', 502);
      res.status(502).json({ error: 'Unable to complete AI Code Review right now.', code: 'REVIEW_UNEXPECTED_ERROR' });
    }
  });

  // ── AI Personalized Learning Recommendations & Revision Engine ─────────────
  app.post('/api/tutor/recommendations', async (req, res) => {
    const { verified } = await resolveOptionalAuth(req);
    if (!verified) {
      res.status(401).json({
        error: 'Sign in to generate your personalized AI learning plan and revision exercise.',
        code: 'AUTH_REQUIRED',
      });
      return;
    }

    const quota = consumeRateLimit(`plan-hr:uid:${verified.uid}`, 12, 60 * 60_000);
    if (!quota.allowed) {
      serverTelemetry.rateLimitRejections += 1;
      res.setHeader('Retry-After', String(quota.retryAfterSeconds));
      res.status(429).json({
        error: 'You can refresh your personalized AI learning plan up to 12 times per hour.',
        code: 'RATE_LIMIT_PLAN',
      });
      return;
    }

    try {
      const validated = validateRecommendationRequest(req.body);
      const plan = await generateLearningRecommendations(validated);
      serverTelemetry.learningPlans += 1;
      res.json(plan);
    } catch (err) {
      if (err instanceof TutorApiError) {
        if (err.status >= 500) recordServerError('/api/tutor/recommendations', err.code, err.status);
        res.status(err.status).json({ error: err.message, code: err.code });
        return;
      }
      recordServerError('/api/tutor/recommendations', 'PLAN_UNEXPECTED_ERROR', 502);
      res.status(502).json({ error: 'Unable to generate personalized recommendations right now.' });
    }
  });

  // ── Smart Examination System (Zero Frontend Answer Exposure) ───────────────
  app.get('/api/exams/catalog', (_req, res) => {
    res.json({ exams: listPublicExams() });
  });

  app.get('/api/exams/:examId', (req, res) => {
    const examId = String(req.params.examId || '').trim();
    const detail = getPublicExamDetail(examId);
    if (!detail) {
      res.status(404).json({ error: 'Examination not found.' });
      return;
    }
    res.json(detail);
  });

  app.post('/api/exams/:examId/submit', async (req, res) => {
    const { verified, invalidHeader } = await resolveOptionalAuth(req);
    if (invalidHeader) {
      res.status(401).json({ error: 'Your sign-in session expired. Please sign in again.' });
      return;
    }

    const identityKey = verified ? `uid:${verified.uid}` : `ip:${req.ip || 'unknown'}`;
    if (!checkRateLimit(`exam-submit:${identityKey}`, 15, 60_000)) {
      serverTelemetry.rateLimitRejections += 1;
      res.status(429).json({ error: 'Too many exam submissions. Please wait a minute.' });
      return;
    }

    const examId = String(req.params.examId || '').trim();
    const body = req.body as {
      answers?: ExamSubmissionAnswer[];
      durationSeconds?: number;
    };

    if (!Array.isArray(body?.answers)) {
      res.status(400).json({ error: 'Answers array is required.' });
      return;
    }

    try {
      const graded = await gradeExamSubmission({
        examId,
        answers: body.answers.slice(0, 40),
        durationSeconds: typeof body.durationSeconds === 'number' ? body.durationSeconds : 0,
        uid: verified?.uid,
      });
      if (!graded) {
        res.status(404).json({ error: 'Examination not found.' });
        return;
      }
      serverTelemetry.examSubmissions += 1;
      res.json(graded);
    } catch (err) {
      recordServerError('/api/exams/submit', 'EXAM_GRADE_ERROR', 500);
      console.error('Exam grading error:', err instanceof Error ? err.message : 'unknown');
      res.status(500).json({ error: 'Unable to grade examination right now. Please try again.' });
    }
  });

  // ── Trusted Server-Side Python Assessment Grader ───────────────────────────
  app.post('/api/grade/python', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const verified = await verifyFirebaseIdToken(token);

    if (!verified) {
      res.status(401).json({ error: 'Authentication required for trusted server-side grading.' });
      return;
    }

    if (!checkRateLimit(`grade:${verified.uid}`, 30, 60_000)) {
      serverTelemetry.rateLimitRejections += 1;
      res.status(429).json({ error: 'Rate limit exceeded. Please wait a few seconds before re-verifying.' });
      return;
    }

    const body = req.body as {
      assessmentType?: ServerAssessmentType;
      targetId?: string;
      tier?: ExerciseTierKey;
      code?: string;
      stdinLines?: string[];
    };

    const allowedTypes: ServerAssessmentType[] = ['day-tier', 'project', 'capstone', 'mastery', 'practice'];
    if (!body.assessmentType || !allowedTypes.includes(body.assessmentType)) {
      res.status(400).json({ error: 'Invalid assessmentType.' });
      return;
    }
    if (typeof body.targetId !== 'string' || !body.targetId.trim() || body.targetId.length > 100) {
      res.status(400).json({ error: 'Invalid targetId.' });
      return;
    }
    if (typeof body.code !== 'string' || !body.code.trim()) {
      res.status(400).json({ error: 'Python source code is required.' });
      return;
    }

    const result = await gradePythonServerSide({
      assessmentType: body.assessmentType,
      targetId: body.targetId.trim(),
      tier: body.tier,
      code: body.code,
      stdinLines: Array.isArray(body.stdinLines) ? body.stdinLines : [],
      uid: verified.uid,
    });
    serverTelemetry.pythonGradings += 1;

    res.json(result);
  });

  // ── Trusted Certificate Cryptographic Seal Issuance ────────────────────────
  app.post('/api/certificates/sign', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const verified = await verifyFirebaseIdToken(token);

    if (!verified) {
      res.status(401).json({ error: 'Authentication required to sign certificate credentials.' });
      return;
    }

    if (!checkRateLimit(`cert-sign:${verified.uid}`, 10, 60_000)) {
      res.status(429).json({ error: 'Too many certificate signing requests. Please wait a minute.' });
      return;
    }

    const body = req.body as {
      certificateNumber?: string;
      studentName?: string;
      courseTitle?: string;
      capstoneCode?: string;
      capstoneProof?: {
        signature?: string;
        verifiedAt?: string;
        passedCount?: number;
        totalCount?: number;
      };
    };

    const certNum = String(body.certificateNumber || '').trim().toUpperCase();
    const studentName = String(body.studentName || '').trim().slice(0, 120);
    const courseTitle = String(body.courseTitle || '30 Days of Python — Code Quest').trim().slice(0, 180);

    if (!/^PY30-[A-Z0-9]{6}-\d{4}$/.test(certNum) || !studentName) {
      res.status(400).json({ error: 'Invalid certificate parameters.' });
      return;
    }

    const isVerifiedAdmin =
      verified.emailVerified && verified.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;
    const currentYear = new Date().getFullYear();
    const expectedOwnCert = expectedCertNumberForUid(verified.uid, currentYear);
    if (!isVerifiedAdmin && certNum !== expectedOwnCert) {
      res.status(403).json({ error: 'Certificate number does not match the authenticated account.' });
      return;
    }

    // Require server-verified Capstone completion before signing a student's official seal
    if (!isVerifiedAdmin) {
      let capstoneVerified = false;
      let failureDetail =
        'Run and pass the Day 30 Capstone Project server verification before issuing an official certificate.';

      if (body.capstoneProof && typeof body.capstoneProof.signature === 'string') {
        capstoneVerified = verifyAssessmentProof({
          uid: verified.uid,
          assessmentType: 'capstone',
          targetId: 'capstone',
          passedCount: Number(body.capstoneProof.passedCount),
          totalCount: Number(body.capstoneProof.totalCount),
          verifiedAt: String(body.capstoneProof.verifiedAt || ''),
          signature: body.capstoneProof.signature,
        });
      }

      if (!capstoneVerified && typeof body.capstoneCode === 'string' && body.capstoneCode.trim().length > 0) {
        const gradeRes = await gradePythonServerSide({
          assessmentType: 'capstone',
          targetId: 'capstone',
          code: body.capstoneCode,
          uid: verified.uid,
        });
        if (gradeRes.passed) {
          capstoneVerified = true;
        } else {
          const failedCheck = gradeRes.results.find((r) => !r.passed && !r.hidden);
          failureDetail =
            gradeRes.error ||
            (failedCheck
              ? `Capstone check failed: ${failedCheck.name} (${failedCheck.message})`
              : 'Capstone code did not pass all server verification checks.');
        }
      }

      if (!capstoneVerified) {
        res.status(403).json({ error: failureDetail });
        return;
      }
    }

    const verificationHash = signCertificateSeal({
      certificateNumber: certNum,
      studentName,
      courseTitle,
    });

    res.json({
      certificateNumber: certNum,
      verificationHash,
      verifiedByServer: true,
      signedAt: new Date().toISOString(),
    });
  });

  // ── Public Certificate Cryptographic Seal Verifier ─────────────────────────
  app.post('/api/certificates/verify-signature', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`cert-verify:${clientIp}`, 60, 60_000)) {
      res.status(429).json({ error: 'Rate limit exceeded for certificate verification.' });
      return;
    }

    const body = req.body as {
      certificateNumber?: string;
      studentName?: string;
      courseTitle?: string;
      verificationHash?: string;
    };

    const validSignature = verifyCertificateSeal({
      certificateNumber: String(body.certificateNumber || ''),
      studentName: String(body.studentName || ''),
      courseTitle: String(body.courseTitle || ''),
      verificationHash: String(body.verificationHash || ''),
    });

    res.json({ validSignature });
  });

  // ── Vite Dev Middleware or Static Production Build ─────────────────────────
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Code Quest server listening on http://0.0.0.0:${PORT} (${IS_PROD ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Code Quest server:', err);
  process.exit(1);
});
