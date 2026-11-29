import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  gradePythonServerSide,
  isNetworkNamespaceIsolated,
  isPersistentSigningSecretConfigured,
  signCertificateSeal,
  verifyAssessmentProof,
  verifyCertificateSeal,
  type ServerAssessmentType,
} from './src/lib/serverGrader';
import type { ExerciseTierKey } from './src/types';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const BOOTSTRAPPED_ADMIN_EMAIL =
  process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase() || 'mystickintec@gmail.com';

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

function checkRateLimit(key: string, maxRequests = 30, windowMs = 60_000): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    if (!bucket && rateBuckets.size >= MAX_RATE_BUCKETS) {
      pruneRateBuckets(now);
    }
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) return false;
  bucket.count += 1;
  return true;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '100kb' }));

  // ── Public Health Endpoint ─────────────────────────────────────────────────
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      runtime: 'python3-sandbox',
      serverGradingEnabled: true,
      networkNamespaceIsolated: isNetworkNamespaceIsolated(),
      firebaseProjectConfigured: Boolean(FIREBASE_PROJECT_ID),
      persistentSigningSecretConfigured: isPersistentSigningSecretConfigured(),
      timestamp: new Date().toISOString(),
    });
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
