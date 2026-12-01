import { auth } from './firebase';
import { apiUrl } from './apiClient';
import type { ExerciseTierKey, UnitTestResult } from '../types';

export type ServerAssessmentType = 'day-tier' | 'project' | 'capstone' | 'mastery' | 'practice';

export interface ServerAssessmentSpec {
  assessmentType: ServerAssessmentType;
  targetId: string;
  tier?: ExerciseTierKey;
}

export interface ServerGradeClientResult {
  passed: boolean;
  passedCount: number;
  totalCount: number;
  results: UnitTestResult[];
  stdout: string;
  stderr: string;
  error: string | null;
  executionMs: number;
  timedOut: boolean;
  runtime: 'server-python3';
  assessmentLabel: string;
  serverVerified: boolean;
  verificationSignature?: string;
  verifiedAt?: string;
}

export interface ServerHealthStatus {
  status: string;
  runtime: string;
  serverGradingEnabled: boolean;
  firebaseProjectConfigured: boolean;
  timestamp: string;
}

export async function checkServerGraderHealth(): Promise<ServerHealthStatus | null> {
  try {
    const resp = await fetch(apiUrl('/api/health'));
    if (!resp.ok) return null;
    return (await resp.json()) as ServerHealthStatus;
  } catch {
    return null;
  }
}

export async function runServerSideAssessment(params: {
  spec: ServerAssessmentSpec;
  code: string;
  stdinLines?: string[];
}): Promise<ServerGradeClientResult> {
  const user = auth.currentUser;
  if (!user) {
    return {
      passed: false,
      passedCount: 0,
      totalCount: 0,
      results: [],
      stdout: '',
      stderr: '',
      error: 'Please sign in to run trusted server-side verification.',
      executionMs: 0,
      timedOut: false,
      runtime: 'server-python3',
      assessmentLabel: 'Sign-In Required',
      serverVerified: false,
    };
  }

  try {
    const idToken = await user.getIdToken();
    const resp = await fetch(apiUrl('/api/grade/python'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        assessmentType: params.spec.assessmentType,
        targetId: params.spec.targetId,
        tier: params.spec.tier,
        code: params.code,
        stdinLines: params.stdinLines || [],
      }),
    });

    const data = (await resp.json()) as ServerGradeClientResult & { error?: string };
    if (!resp.ok) {
      return {
        passed: false,
        passedCount: 0,
        totalCount: 0,
        results: [],
        stdout: '',
        stderr: '',
        error: data.error || `Server verification returned HTTP ${resp.status}.`,
        executionMs: 0,
        timedOut: false,
        runtime: 'server-python3',
        assessmentLabel: 'Server Verification Error',
        serverVerified: false,
      };
    }

    return data;
  } catch (err) {
    return {
      passed: false,
      passedCount: 0,
      totalCount: 0,
      results: [],
      stdout: '',
      stderr: '',
      error: err instanceof Error ? err.message : 'Unable to reach server-side Python verifier.',
      executionMs: 0,
      timedOut: false,
      runtime: 'server-python3',
      assessmentLabel: 'Connection Error',
      serverVerified: false,
    };
  }
}

export interface CapstoneProofPayload {
  signature: string;
  verifiedAt: string;
  passedCount: number;
  totalCount: number;
}

export async function requestCertificateServerSeal(params: {
  certificateNumber: string;
  studentName: string;
  courseTitle: string;
  capstoneCode?: string;
  capstoneProof?: CapstoneProofPayload;
}): Promise<{ verificationHash: string; verifiedByServer: boolean; error?: string }> {
  const user = auth.currentUser;
  if (!user) {
    return { verificationHash: '', verifiedByServer: false, error: 'Please sign in first.' };
  }
  try {
    const idToken = await user.getIdToken();
    const resp = await fetch(apiUrl('/api/certificates/sign'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(params),
    });
    const data = (await resp.json().catch(() => ({}))) as {
      verificationHash?: string;
      verifiedByServer?: boolean;
      error?: string;
    };
    if (!resp.ok || !data.verificationHash) {
      return {
        verificationHash: '',
        verifiedByServer: false,
        error: data.error || `Certificate server verification failed (HTTP ${resp.status}).`,
      };
    }
    return {
      verificationHash: data.verificationHash,
      verifiedByServer: Boolean(data.verifiedByServer),
    };
  } catch {
    return {
      verificationHash: '',
      verifiedByServer: false,
      error: 'Unable to contact certificate signing server. Please try again.',
    };
  }
}

export async function verifyCertificateServerSeal(params: {
  certificateNumber: string;
  studentName: string;
  courseTitle: string;
  verificationHash: string;
}): Promise<boolean> {
  try {
    const resp = await fetch(apiUrl('/api/certificates/verify-signature'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!resp.ok) return false;
    const data = (await resp.json()) as { validSignature?: boolean };
    return Boolean(data.validSignature);
  } catch {
    return false;
  }
}

export interface VerifiedXpReceiptResult {
  approved: boolean;
  duplicate?: boolean;
  amount?: number;
  verificationHash?: string;
  verifiedByServer: boolean;
  offlineFallback?: boolean;
}

export async function requestVerifiedXpReceipt(params: {
  sourceKey: string;
  requestedXp: number;
  allowReplay?: boolean;
  assessmentProof?: {
    assessmentType: ServerAssessmentType;
    targetId: string;
    tier?: string;
    passedCount: number;
    totalCount: number;
    verifiedAt: string;
    signature: string;
  };
}): Promise<VerifiedXpReceiptResult> {
  const user = auth.currentUser;
  if (!user) {
    return { approved: true, verifiedByServer: false, offlineFallback: true };
  }
  try {
    const idToken = await user.getIdToken();
    const resp = await fetch(apiUrl('/api/xp/verify-award'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(params),
    });
    const data = (await resp.json().catch(() => ({}))) as {
      approved?: boolean;
      duplicate?: boolean;
      amount?: number;
      verificationHash?: string;
      verifiedByServer?: boolean;
    };
    if (resp.status === 409 && data.duplicate) {
      return { approved: false, duplicate: true, verifiedByServer: true };
    }
    if (resp.ok && data.approved) {
      return {
        approved: true,
        amount: data.amount,
        verificationHash: data.verificationHash,
        verifiedByServer: Boolean(data.verifiedByServer),
      };
    }
    return { approved: true, verifiedByServer: false, offlineFallback: true };
  } catch {
    return { approved: true, verifiedByServer: false, offlineFallback: true };
  }
}

export function reportClientError(params: { view: string; code: string; message: string }): void {
  try {
    if (typeof fetch !== 'function') return;
    void fetch(apiUrl('/api/telemetry/client-error'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        view: params.view.slice(0, 48),
        code: params.code.slice(0, 48),
        message: params.message.slice(0, 220),
      }),
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Telemetry must never throw
  }
}

