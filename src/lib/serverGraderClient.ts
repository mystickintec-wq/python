import { auth } from './firebase';
import {
  apiUrl,
  fetchRuntimeCapabilities,
  getCachedRuntimeCapabilities,
} from './apiClient';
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

export interface LocalClientErrorEntry {
  timestamp: string;
  source: string;
  view: string;
  message: string;
}

const LOCAL_CLIENT_ERRORS_KEY = 'codequest_local_client_errors_v1';

export function getLocalClientErrors(): LocalClientErrorEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(LOCAL_CLIENT_ERRORS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as LocalClientErrorEntry[]).slice(0, 15) : [];
  } catch {
    return [];
  }
}

function recordLocalClientError(entry: LocalClientErrorEntry): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = getLocalClientErrors();
    const next = [entry, ...existing].slice(0, 15);
    window.sessionStorage.setItem(LOCAL_CLIENT_ERRORS_KEY, JSON.stringify(next));
  } catch {
    // Ignore sessionStorage quota issues
  }
}

export async function checkServerGraderHealth(): Promise<ServerHealthStatus | null> {
  try {
    const resp = await fetch(apiUrl('/api/health'));
    if (!resp.ok) return null;
    const contentType = resp.headers?.get?.('content-type') || '';
    if (contentType && !contentType.toLowerCase().includes('application/json')) {
      return null;
    }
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

  const caps = await fetchRuntimeCapabilities();
  if (!caps.online || !caps.serverGradingEnabled) {
    return {
      passed: false,
      passedCount: 0,
      totalCount: 0,
      results: [],
      stdout: '',
      stderr: '',
      error:
        'Trusted server-side Python grading is not attached on this Firebase Spark deployment. Run and test your solution in Browser Pyodide Mode.',
      executionMs: 0,
      timedOut: false,
      runtime: 'server-python3',
      assessmentLabel: 'Browser Pyodide Mode',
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

  const caps = await fetchRuntimeCapabilities();
  if (!caps.online) {
    return {
      verificationHash: '',
      verifiedByServer: false,
      error:
        'Cryptographically sealed official certificates require the optional signing backend (not active on Spark-only hosting). Your Capstone submission is still saved safely in Firestore.',
    };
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

export type CertificateSealCheckStatus = 'verified' | 'invalid' | 'backend-unavailable';

export async function verifyCertificateSealStatus(params: {
  certificateNumber: string;
  studentName: string;
  courseTitle: string;
  verificationHash: string;
}): Promise<CertificateSealCheckStatus> {
  const caps = await fetchRuntimeCapabilities();
  if (!caps.online) {
    return 'backend-unavailable';
  }
  try {
    const resp = await fetch(apiUrl('/api/certificates/verify-signature'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!resp.ok) return 'invalid';
    const data = (await resp.json()) as { validSignature?: boolean };
    return data.validSignature ? 'verified' : 'invalid';
  } catch {
    return 'backend-unavailable';
  }
}

export async function verifyCertificateServerSeal(params: {
  certificateNumber: string;
  studentName: string;
  courseTitle: string;
  verificationHash: string;
}): Promise<boolean> {
  const status = await verifyCertificateSealStatus(params);
  return status === 'verified';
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

  const cachedCaps = getCachedRuntimeCapabilities();
  if (cachedCaps && !cachedCaps.online) {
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
    const entry: LocalClientErrorEntry = {
      timestamp: new Date().toISOString(),
      source: params.code.slice(0, 48),
      view: params.view.slice(0, 48),
      message: params.message.slice(0, 220),
    };
    recordLocalClientError(entry);

    const cachedCaps = getCachedRuntimeCapabilities();
    if (cachedCaps && !cachedCaps.online) {
      // Avoid noisy 404 telemetry POSTs on frontend-only Firebase Hosting Spark deployments
      return;
    }

    if (typeof fetch !== 'function') return;
    void fetch(apiUrl('/api/telemetry/client-error'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        view: entry.view,
        code: entry.source,
        message: entry.message,
      }),
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Telemetry must never throw
  }
}
