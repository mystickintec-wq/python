import { beforeEach, describe, expect, it, vi } from 'vitest';
import worker, { resetWorkerIsolateStateForTests, type WorkerEnv } from '../../cloudflare/worker';
import {
  apiUrl,
  fetchRuntimeCapabilities,
  getApiBaseUrl,
  resetRuntimeCapabilitiesCache,
} from '../lib/apiClient';
import { signCertificateSeal } from '../lib/serverGrader';

const TEST_SECRET = 'code-quest-shared-test-secret-0123456789abcdef';

const BASE_ENV: WorkerEnv = {
  FIREBASE_PROJECT_ID: 'gen-lang-client-0924729560',
  BOOTSTRAP_ADMIN_EMAIL: 'mystickintec@gmail.com',
  ALLOWED_ORIGINS: 'https://gen-lang-client-0924729560.web.app,https://gen-lang-client-0924729560.firebaseapp.com',
  ASSESSMENT_SIGNING_SECRET: TEST_SECRET,
  GEMINI_API_KEY: '',
  GROQ_API_KEY: '',
};

describe('Origin-Aware API Client & Capability Probe', () => {
  beforeEach(() => {
    resetRuntimeCapabilitiesCache();
    vi.restoreAllMocks();
  });

  it('preserves same-origin relative /api paths when VITE_API_BASE_URL is unset and joins valid HTTPS bases', () => {
    expect(getApiBaseUrl('')).toBe('');
    expect(apiUrl('/api/health', '')).toBe('/api/health');
    expect(apiUrl('/api/tutor/chat', 'https://code-quest-api.example.workers.dev/')).toBe(
      'https://code-quest-api.example.workers.dev/api/tutor/chat'
    );
    // Rejects insecure or malformed remote origins
    expect(getApiBaseUrl('http://evil.example.com')).toBe('');
    expect(getApiBaseUrl('javascript:alert(1)')).toBe('');
  });

  it('detects Cloudflare Worker edge capabilities honestly from /api/health', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          status: 'ok',
          runtime: 'cloudflare-worker-edge',
          serverGradingEnabled: false,
          examCodeGradingSupported: false,
          geminiTutorEnabled: true,
          smartExamsAvailable: 6,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const caps = await fetchRuntimeCapabilities({ force: true });
    expect(caps.online).toBe(true);
    expect(caps.runtime).toBe('cloudflare-worker-edge');
    expect(caps.serverGradingEnabled).toBe(false);
    expect(caps.examCodeGradingSupported).toBe(false);
    expect(caps.geminiTutorEnabled).toBe(true);
    expect(caps.smartExamsAvailable).toBe(6);
  });

  it('falls back cleanly to offline capabilities when /api/health is unreachable', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Network down'));
    const caps = await fetchRuntimeCapabilities({ force: true });
    expect(caps.online).toBe(false);
    expect(caps.serverGradingEnabled).toBe(false);
  });
});

describe('Cloudflare Workers Free-Tier Edge API', () => {
  beforeEach(() => {
    resetWorkerIsolateStateForTests();
  });

  it('GET /api/health honestly reports cloudflare-worker-edge and serverGradingEnabled: false', async () => {
    const req = new Request('https://api.example.workers.dev/api/health', {
      headers: { Origin: 'https://gen-lang-client-0924729560.web.app' },
    });
    const res = await worker.fetch(req, BASE_ENV);
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('https://gen-lang-client-0924729560.web.app');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');

    const body = (await res.json()) as Record<string, unknown>;
    expect(body.status).toBe('ok');
    expect(body.runtime).toBe('cloudflare-worker-edge');
    expect(body.serverGradingEnabled).toBe(false);
    expect(body.examCodeGradingSupported).toBe(false);
    expect(body.persistentSigningSecretConfigured).toBe(true);
    expect(body.smartExamsAvailable).toBe(6);
  });

  it('strictly blocks disallowed cross-origin requests and preflights (never wildcard *)', async () => {
    const preflight = new Request('https://api.example.workers.dev/api/tutor/chat', {
      method: 'OPTIONS',
      headers: { Origin: 'https://attacker.example.com' },
    });
    const preRes = await worker.fetch(preflight, BASE_ENV);
    expect(preRes.status).toBe(403);
    expect(preRes.headers.get('Access-Control-Allow-Origin')).toBeNull();

    const apiReq = new Request('https://api.example.workers.dev/api/exams/catalog', {
      headers: { Origin: 'https://attacker.example.com' },
    });
    const apiRes = await worker.fetch(apiReq, BASE_ENV);
    expect(apiRes.status).toBe(403);
  });

  it('POST /api/grade/python honestly returns HTTP 501 instead of faking server Python execution', async () => {
    const req = new Request('https://api.example.workers.dev/api/grade/python', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assessmentType: 'day-tier', targetId: '1', code: 'print(1)' }),
    });
    const res = await worker.fetch(req, BASE_ENV);
    expect(res.status).toBe(501);
    const body = (await res.json()) as { code?: string; serverGradingEnabled?: boolean };
    expect(body.code).toBe('SERVER_PYTHON_UNAVAILABLE_ON_EDGE');
    expect(body.serverGradingEnabled).toBe(false);
  });

  it('serves Smart Exam catalog and strips all answer keys before submission', async () => {
    const catRes = await worker.fetch(new Request('https://api.example.workers.dev/api/exams/catalog'), BASE_ENV);
    expect(catRes.status).toBe(200);
    const cat = (await catRes.json()) as { exams: Array<{ id: string }> };
    expect(cat.exams.length).toBe(6);

    const detailRes = await worker.fetch(
      new Request(`https://api.example.workers.dev/api/exams/${cat.exams[0].id}`),
      BASE_ENV
    );
    expect(detailRes.status).toBe(200);
    const rawText = await detailRes.text();
    expect(rawText).not.toContain('correctIndex');
    expect(rawText).not.toContain('codeTests');
  });

  it('grades Smart Exam objective questions authoritatively on the Worker with honest edge note', async () => {
    const submitReq = new Request('https://api.example.workers.dev/api/exams/exam_absolute_beginner/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        answers: [
          { questionId: 'ab_q1', selectedIndex: 1 },
          { questionId: 'ab_q2', selectedIndex: 0 },
        ],
        durationSeconds: 90,
      }),
    });
    const res = await worker.fetch(submitReq, BASE_ENV);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      examId: string;
      percentage: number;
      results: Array<{ type: string; maxPoints: number; codeFeedback?: string }>;
      edgeGradingNote?: string;
    };
    expect(body.examId).toBe('exam_absolute_beginner');
    expect(typeof body.percentage).toBe('number');
    const codeResult = body.results.find((r) => r.type === 'code_writing');
    if (codeResult) {
      expect(codeResult.maxPoints).toBe(0);
      expect(codeResult.codeFeedback).toContain('Pyodide');
      expect(body.edgeGradingNote).toContain('Cloudflare Worker');
    }
  });

  it('verifies certificate HMAC-SHA256 seals cross-compatibly with Node serverGrader and rejects forgeries', async () => {
    const prevSecret = process.env.ASSESSMENT_SIGNING_SECRET;
    process.env.ASSESSMENT_SIGNING_SECRET = TEST_SECRET;
    try {
      const payload = {
        certificateNumber: 'PY30-ABC123-2026',
        studentName: 'Ada Lovelace',
        courseTitle: '30 Days of Python — Code Quest',
      };
      const nodeSeal = signCertificateSeal(payload);

      const validRes = await worker.fetch(
        new Request('https://api.example.workers.dev/api/certificates/verify-signature', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, verificationHash: nodeSeal }),
        }),
        BASE_ENV
      );
      expect(validRes.status).toBe(200);
      expect(((await validRes.json()) as { validSignature: boolean }).validSignature).toBe(true);

      const forgedRes = await worker.fetch(
        new Request('https://api.example.workers.dev/api/certificates/verify-signature', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, verificationHash: 'DEADBEEFDEADBEEFDEADBEEF' }),
        }),
        BASE_ENV
      );
      expect(forgedRes.status).toBe(200);
      expect(((await forgedRes.json()) as { validSignature: boolean }).validSignature).toBe(false);
    } finally {
      if (prevSecret === undefined) delete process.env.ASSESSMENT_SIGNING_SECRET;
      else process.env.ASSESSMENT_SIGNING_SECRET = prevSecret;
    }
  });

  it('blocks unauthenticated access to protected XP, Certificate Sign, and Admin endpoints', async () => {
    const xpRes = await worker.fetch(
      new Request('https://api.example.workers.dev/api/xp/verify-award', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sourceKey: 'day_1_lesson', requestedXp: 100 }),
      }),
      BASE_ENV
    );
    expect(xpRes.status).toBe(401);

    const signRes = await worker.fetch(
      new Request('https://api.example.workers.dev/api/certificates/sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ certificateNumber: 'PY30-ABC123-2026', studentName: 'Test' }),
      }),
      BASE_ENV
    );
    expect(signRes.status).toBe(401);

    const adminTelemetryRes = await worker.fetch(
      new Request('https://api.example.workers.dev/api/admin/telemetry'),
      BASE_ENV
    );
    expect(adminTelemetryRes.status).toBe(403);

    const adminAuditRes = await worker.fetch(
      new Request('https://api.example.workers.dev/api/admin/audit-xp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactions: [] }),
      }),
      BASE_ENV
    );
    expect(adminAuditRes.status).toBe(403);
  });

  it('routes tutor requests through Groq using the encrypted Worker secret and preserves the response contract', async () => {
    const env: WorkerEnv = { ...BASE_ENV, GROQ_API_KEY: 'test-groq-secret' };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(JSON.stringify({ choices: [{ message: { content: 'A Python variable stores a value.' } }] }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    const response = await worker.fetch(new Request('https://api.example.workers.dev/api/tutor/chat', { method: 'POST', headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '203.0.113.88' }, body: JSON.stringify({ message: 'What is a variable?', level: 'beginner', mode: 'standard' }) }), env);
    expect(response.status).toBe(200);
    const payload = await response.json() as { reply: string; model: string };
    expect(payload.reply).toContain('stores a value');
    expect(payload.model).toBe('llama-3.3-70b-versatile');
    expect(fetchSpy).toHaveBeenCalledWith('https://api.groq.com/openai/v1/chat/completions', expect.objectContaining({ method: 'POST', headers: expect.objectContaining({ Authorization: 'Bearer test-groq-secret' }) }));
  });
  it('enforces honest 503 when both AI provider secrets are unset and rate limits excessive guest tutor bursts', async () => {
    const envWithIp = { ...BASE_ENV };
    for (let i = 0; i < 8; i += 1) {
      const res = await worker.fetch(
        new Request('https://api.example.workers.dev/api/tutor/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '203.0.113.42' },
          body: JSON.stringify({ message: 'What is a Python list?' }),
        }),
        envWithIp
      );
      expect(res.status).toBe(503);
    }

    const throttled = await worker.fetch(
      new Request('https://api.example.workers.dev/api/tutor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '203.0.113.42' },
        body: JSON.stringify({ message: 'One too many!' }),
      }),
      envWithIp
    );
    expect(throttled.status).toBe(429);
    expect(throttled.headers.get('Retry-After')).toBeTruthy();
  });
});

// ── Real Cryptographic RS256 Firebase JWT, Admin Authorization & Express<->Worker HMAC Parity ──

function toBase64Url(input: string | Uint8Array): string {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function createTestRsaJwksFixture() {
  const keyPair = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify']
  );
  const publicJwk = (await crypto.subtle.exportKey('jwk', keyPair.publicKey)) as JsonWebKey & { kid?: string };
  publicJwk.kid = 'test-firebase-kid-2026';

  async function signJwt(
    payloadOverrides: Record<string, unknown>,
    headerOverrides: Record<string, unknown> = {}
  ): Promise<string> {
    const now = Math.floor(Date.now() / 1000);
    const header = { alg: 'RS256', typ: 'JWT', kid: publicJwk.kid, ...headerOverrides };
    const payload = {
      aud: 'gen-lang-client-0924729560',
      iss: 'https://securetoken.google.com/gen-lang-client-0924729560',
      sub: 'studentUid123456',
      email: 'student@example.com',
      email_verified: true,
      iat: now - 30,
      auth_time: now - 30,
      exp: now + 3600,
      ...payloadOverrides,
    };
    const signingInput = `${toBase64Url(JSON.stringify(header))}.${toBase64Url(JSON.stringify(payload))}`;
    const sigBuf = await crypto.subtle.sign(
      'RSASSA-PKCS1-v1_5',
      keyPair.privateKey,
      new TextEncoder().encode(signingInput)
    );
    return `${signingInput}.${toBase64Url(new Uint8Array(sigBuf))}`;
  }

  return { publicJwk, signJwt };
}

describe('Cloudflare Worker RS256 Firebase Auth, Admin RBAC & Express HMAC Compatibility', () => {
  beforeEach(() => {
    resetWorkerIsolateStateForTests();
    vi.restoreAllMocks();
  });

  it('verifies real RS256 Firebase JWTs, enforces verified-email admin RBAC, and rejects forged tokens', async () => {
    const { publicJwk, signJwt } = await createTestRsaJwksFixture();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes('securetoken@system.gserviceaccount.com')) {
        return new Response(JSON.stringify({ keys: [publicJwk] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' },
        });
      }
      throw new Error(`Unexpected outbound fetch in test: ${url}`);
    });

    const studentJwt = await signJwt({
      sub: 'stu123456789',
      email: 'student@example.com',
      email_verified: true,
    });
    const unverifiedAdminJwt = await signJwt({
      sub: 'spoofAdminUid',
      email: 'mystickintec@gmail.com',
      email_verified: false,
    });
    const verifiedAdminJwt = await signJwt({
      sub: 'realAdminUid',
      email: 'mystickintec@gmail.com',
      email_verified: true,
    });

    // 1. Valid student JWT succeeds on student XP verification & gets blocked on admin routes
    const stuXp = await worker.fetch(
      new Request('https://api.example.workers.dev/api/xp/verify-award', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentJwt}` },
        body: JSON.stringify({ sourceKey: 'day_1_lesson', requestedXp: 120 }),
      }),
      BASE_ENV
    );
    expect(stuXp.status).toBe(200);

    // Duplicate XP claim blocked with 409
    const stuXpDup = await worker.fetch(
      new Request('https://api.example.workers.dev/api/xp/verify-award', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentJwt}` },
        body: JSON.stringify({ sourceKey: 'day_1_lesson', requestedXp: 120 }),
      }),
      BASE_ENV
    );
    expect(stuXpDup.status).toBe(409);

    const stuAdmin = await worker.fetch(
      new Request('https://api.example.workers.dev/api/admin/telemetry', {
        headers: { Authorization: `Bearer ${studentJwt}` },
      }),
      BASE_ENV
    );
    expect(stuAdmin.status).toBe(403);

    // Student cannot sign someone else's certificate number
    const stuOtherCert = await worker.fetch(
      new Request('https://api.example.workers.dev/api/certificates/sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentJwt}` },
        body: JSON.stringify({
          certificateNumber: `PY30-OTHER1-${new Date().getFullYear()}`,
          studentName: 'Student Name',
        }),
      }),
      BASE_ENV
    );
    expect(stuOtherCert.status).toBe(403);

    // 2. Unverified admin email MUST be blocked (403) on admin endpoints
    const unverifiedTelemetry = await worker.fetch(
      new Request('https://api.example.workers.dev/api/admin/telemetry', {
        headers: { Authorization: `Bearer ${unverifiedAdminJwt}` },
      }),
      BASE_ENV
    );
    expect(unverifiedTelemetry.status).toBe(403);

    const unverifiedAudit = await worker.fetch(
      new Request('https://api.example.workers.dev/api/admin/audit-xp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${unverifiedAdminJwt}` },
        body: JSON.stringify({ transactions: [] }),
      }),
      BASE_ENV
    );
    expect(unverifiedAudit.status).toBe(403);

    // 3. Verified admin succeeds on admin telemetry & audit
    const adminTelemetry = await worker.fetch(
      new Request('https://api.example.workers.dev/api/admin/telemetry', {
        headers: { Authorization: `Bearer ${verifiedAdminJwt}` },
      }),
      BASE_ENV
    );
    expect(adminTelemetry.status).toBe(200);

    // 4. Forged / invalid JWT attacks MUST all be rejected
    const now = Math.floor(Date.now() / 1000);
    const badTokens = [
      await signJwt({ aud: 'other-firebase-project' }),
      await signJwt({ iss: 'https://securetoken.google.com/other-firebase-project' }),
      await signJwt({ exp: now - 60 }),
      await signJwt({ iat: now + 900 }),
      await signJwt({ auth_time: now + 900 }),
      // alg: none attack
      `${toBase64Url(JSON.stringify({ alg: 'none', kid: publicJwk.kid }))}.${toBase64Url(JSON.stringify({ aud: 'gen-lang-client-0924729560', iss: 'https://securetoken.google.com/gen-lang-client-0924729560', sub: 'hacker', exp: now + 3600, iat: now - 10 }))}.`,
      // Tampered payload keeping valid signature from studentJwt
      (() => {
        const parts = studentJwt.split('.');
        const tamperedPayload = toBase64Url(
          JSON.stringify({
            aud: 'gen-lang-client-0924729560',
            iss: 'https://securetoken.google.com/gen-lang-client-0924729560',
            sub: 'realAdminUid',
            email: 'mystickintec@gmail.com',
            email_verified: true,
            iat: now - 30,
            exp: now + 3600,
          })
        );
        return `${parts[0]}.${tamperedPayload}.${parts[2]}`;
      })(),
    ];

    for (const badToken of badTokens) {
      const r = await worker.fetch(
        new Request('https://api.example.workers.dev/api/xp/verify-award', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${badToken}` },
          body: JSON.stringify({ sourceKey: 'day_2_lesson', requestedXp: 100 }),
        }),
        BASE_ENV
      );
      expect(r.status).toBe(401);
    }
  });

  it('guarantees byte-for-byte bidirectional HMAC compatibility with original Express certificates, XP receipts, proofs, and secret rotation', async () => {
    const { signAssessmentProof, signXpReceipt, verifyCertificateSeal, verifyXpReceipt } = await import(
      '../lib/serverGrader'
    );
    const { publicJwk, signJwt } = await createTestRsaJwksFixture();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      new Response(JSON.stringify({ keys: [publicJwk] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' },
      })
    );

    const LEGACY_SECRET = 'legacy-express-secret-before-rotation-9876543210';
    const prevSecret = process.env.ASSESSMENT_SIGNING_SECRET;
    const prevRotated = process.env.ASSESSMENT_SIGNING_PREVIOUS_SECRETS;

    try {
      // A. Sign legacy certificate & legacy XP receipt using Express with LEGACY_SECRET
      process.env.ASSESSMENT_SIGNING_SECRET = LEGACY_SECRET;
      const legacyCertPayload = {
        certificateNumber: 'PY30-LEG001-2026',
        studentName: 'Grace Hopper',
        courseTitle: '30 Days of Python — Code Quest',
      };
      const legacyCertSeal = signCertificateSeal(legacyCertPayload);
      const legacyXpHash = signXpReceipt({ uid: 'stu_legacy_1', sourceKey: 'day_5_lesson', amount: 120 });

      // B. Switch to current TEST_SECRET with LEGACY_SECRET in PREVIOUS_SECRETS
      process.env.ASSESSMENT_SIGNING_SECRET = TEST_SECRET;
      process.env.ASSESSMENT_SIGNING_PREVIOUS_SECRETS = LEGACY_SECRET;
      const rotatedEnv: WorkerEnv = {
        ...BASE_ENV,
        ASSESSMENT_SIGNING_SECRET: TEST_SECRET,
        ASSESSMENT_SIGNING_PREVIOUS_SECRETS: LEGACY_SECRET,
      };

      const expressXpHash = signXpReceipt({ uid: 'stu_curr_1', sourceKey: 'day_3_quiz', amount: 150 });
      const verifiedAdminJwt = await signJwt({
        sub: 'admin_uid_1',
        email: 'mystickintec@gmail.com',
        email_verified: true,
      });
      const studentUid = 'abc123student';
      const studentJwt = await signJwt({
        sub: studentUid,
        email: 'ada@example.com',
        email_verified: true,
      });

      // 1. Worker verifies legacy Express certificate via key rotation
      const verifyLegacyCert = await worker.fetch(
        new Request('https://api.example.workers.dev/api/certificates/verify-signature', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...legacyCertPayload, verificationHash: legacyCertSeal }),
        }),
        rotatedEnv
      );
      expect(((await verifyLegacyCert.json()) as { validSignature: boolean }).validSignature).toBe(true);

      // 2. Worker Admin XP Audit validates BOTH current & rotated legacy Express XP receipts and flags forged ones
      const auditRes = await worker.fetch(
        new Request('https://api.example.workers.dev/api/admin/audit-xp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${verifiedAdminJwt}` },
          body: JSON.stringify({
            transactions: [
              { id: 't1', userId: 'stu_curr_1', sourceKey: 'day_3_quiz', amount: 150, verificationHash: expressXpHash },
              { id: 't2', userId: 'stu_legacy_1', sourceKey: 'day_5_lesson', amount: 120, verificationHash: legacyXpHash },
              { id: 't3', userId: 'stu_bad', sourceKey: 'day_1_lesson', amount: 120, verificationHash: '00001111222233334444555566667777' },
            ],
          }),
        }),
        rotatedEnv
      );
      expect(auditRes.status).toBe(200);
      const auditData = (await auditRes.json()) as { verifiedCount: number; anomalyCount: number };
      expect(auditData.verifiedCount).toBe(2);
      expect(auditData.anomalyCount).toBe(1);

      // 3. Worker issues XP receipt -> EXACT byte-for-byte match with Express signXpReceipt & accepted by verifyXpReceipt
      const workerXpRes = await worker.fetch(
        new Request('https://api.example.workers.dev/api/xp/verify-award', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentJwt}` },
          body: JSON.stringify({ sourceKey: 'day_4_lesson', requestedXp: 100 }),
        }),
        rotatedEnv
      );
      const workerXpData = (await workerXpRes.json()) as { verificationHash: string; amount: number };
      const expectedExpressXpHash = signXpReceipt({ uid: studentUid, sourceKey: 'day_4_lesson', amount: 100 });
      expect(workerXpData.verificationHash).toBe(expectedExpressXpHash);
      expect(
        verifyXpReceipt({
          uid: studentUid,
          sourceKey: 'day_4_lesson',
          amount: 100,
          verificationHash: workerXpData.verificationHash,
        })
      ).toBe(true);

      // 4. Express-signed capstone assessment proof -> Worker signs official certificate seal -> EXACT match with Express!
      const verifiedAt = new Date().toISOString();
      const capstoneProofSig = signAssessmentProof({
        uid: studentUid,
        assessmentType: 'capstone',
        targetId: 'capstone',
        passedCount: 4,
        totalCount: 4,
        verifiedAt,
      });
      const ownCertNum = `PY30-ABC123-${new Date().getFullYear()}`;
      const workerCertRes = await worker.fetch(
        new Request('https://api.example.workers.dev/api/certificates/sign', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentJwt}` },
          body: JSON.stringify({
            certificateNumber: ownCertNum,
            studentName: 'Ada Lovelace',
            courseTitle: '30 Days of Python — Code Quest',
            capstoneProof: {
              signature: capstoneProofSig,
              verifiedAt,
              passedCount: 4,
              totalCount: 4,
            },
          }),
        }),
        rotatedEnv
      );
      expect(workerCertRes.status).toBe(200);
      const workerCertData = (await workerCertRes.json()) as { verificationHash: string };
      const expectedExpressSeal = signCertificateSeal({
        certificateNumber: ownCertNum,
        studentName: 'Ada Lovelace',
        courseTitle: '30 Days of Python — Code Quest',
      });
      expect(workerCertData.verificationHash).toBe(expectedExpressSeal);
      expect(
        verifyCertificateSeal({
          certificateNumber: ownCertNum,
          studentName: 'Ada Lovelace',
          courseTitle: '30 Days of Python — Code Quest',
          verificationHash: workerCertData.verificationHash,
        })
      ).toBe(true);
    } finally {
      if (prevSecret === undefined) delete process.env.ASSESSMENT_SIGNING_SECRET;
      else process.env.ASSESSMENT_SIGNING_SECRET = prevSecret;
      if (prevRotated === undefined) delete process.env.ASSESSMENT_SIGNING_PREVIOUS_SECRETS;
      else process.env.ASSESSMENT_SIGNING_PREVIOUS_SECRETS = prevRotated;
    }
  });

  it('validates Firebase Hosting and Cloudflare Worker configs enforce free-tier guardrails and production CORS origins', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const root = process.cwd();

    const firebaseJson = JSON.parse(fs.readFileSync(path.join(root, 'firebase.json'), 'utf8')) as Record<
      string,
      unknown
    >;
    const appletConfig = JSON.parse(
      fs.readFileSync(path.join(root, 'firebase-applet-config.json'), 'utf8')
    ) as { projectId: string };
    const wranglerExample = fs.readFileSync(path.join(root, 'cloudflare/wrangler.toml.example'), 'utf8');

    // Firebase Hosting must stay Spark-compatible (no Cloud Functions / App Hosting / Cloud Run rewrites)
    expect('functions' in firebaseJson).toBe(false);
    expect('apphosting' in firebaseJson).toBe(false);
    const hosting = firebaseJson.hosting as { public: string; rewrites: Array<{ destination?: string; run?: unknown; function?: unknown }> };
    expect(hosting.public).toBe('dist');
    for (const rw of hosting.rewrites) {
      expect(rw.run).toBeUndefined();
      expect(rw.function).toBeUndefined();
    }

    // Cloudflare template must match projectId, strictly pin production HTTPS origins, and contain zero paid bindings
    expect(wranglerExample).toContain(`FIREBASE_PROJECT_ID = "${appletConfig.projectId}"`);
    expect(wranglerExample).toContain(`https://${appletConfig.projectId}.web.app`);
    expect(wranglerExample).toContain(`https://${appletConfig.projectId}.firebaseapp.com`);
    expect(wranglerExample).not.toMatch(/ALLOWED_ORIGINS\s*=\s*".*(\*|localhost)/);
    expect(wranglerExample).not.toMatch(/^\s*\[\[(kv_namespaces|durable_objects|r2_buckets|d1_databases|queues)/m);
  });
});

