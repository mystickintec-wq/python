import { apiUrl, fetchRuntimeCapabilities } from './apiClient';

export interface XpAuditTransactionInput {
  id: string;
  userId: string;
  sourceKey: string;
  amount: number;
  verificationHash?: string;
}

export interface XpAuditAnomaly {
  id: string;
  userId: string;
  sourceKey: string;
  amount: number;
  issues: string[];
}

export interface XpAuditReport {
  auditMode: 'server-hmac' | 'client-structural';
  auditedCount: number;
  verifiedCount: number;
  unverifiedCount: number;
  duplicateCount: number;
  anomalyCount: number;
  anomalies: XpAuditAnomaly[];
  note?: string;
}

const VALID_XP_SOURCE_KEY_REGEX =
  /^(day_([1-9]|[12][0-9]|30)_(lesson|challenge|quiz|tier1|tier2|tier3)|ach_[a-zA-Z0-9_-]+|streak_bonus_[a-zA-Z0-9_-]+|daily_sprint_[0-9]{4}-[0-9]{2}-[0-9]{2}|weekly_(consistency|builder)_[0-9]{4}-W[0-9]{2}|smart_exam_[a-zA-Z0-9_-]+|zero_(ex|quiz)_[a-zA-Z0-9_-]+|bmap_(ex|quiz)_[0-9]+|mastery_[a-zA-Z0-9_-]+|practice(_quiz)?_[a-zA-Z0-9_-]+|project_[a-zA-Z0-9_-]+)$/;

export function getAuthoritativeClientXpCap(sourceKey: string): number {
  if (/^day_\d+_lesson$/.test(sourceKey)) return 120;
  if (/^day_\d+_(challenge|tier1|tier2|tier3)$/.test(sourceKey)) return 250;
  if (/^day_\d+_quiz$/.test(sourceKey)) return 200;
  if (/^zero_ex_/.test(sourceKey)) return 100;
  if (/^zero_quiz_/.test(sourceKey)) return 60;
  if (/^bmap_ex_/.test(sourceKey)) return 120;
  if (/^bmap_quiz_/.test(sourceKey)) return 60;
  if (/^mastery_/.test(sourceKey)) return 150;
  if (/^practice(_quiz)?_/.test(sourceKey)) return 200;
  if (/^project_/.test(sourceKey)) return 400;
  if (/^smart_exam_/.test(sourceKey)) return 400;
  if (/^daily_sprint_/.test(sourceKey)) return 60;
  if (/^weekly_/.test(sourceKey)) return 180;
  return 500;
}

/**
 * Pure structural ledger audit for Firebase Spark frontend-only deployments.
 * Verifies deterministic IDs, canonical sourceKeys, per-activity caps, and duplicate claims,
 * while honestly reporting that HMAC signature verification requires the optional backend.
 */
export function auditXpLedgerClientSide(transactions: XpAuditTransactionInput[]): XpAuditReport {
  const seenPairs = new Set<string>();
  let unverifiedCount = 0;
  let duplicateCount = 0;
  const anomalies: XpAuditAnomaly[] = [];

  for (const tx of transactions) {
    const issues: string[] = [];
    const expectedId = `${tx.userId}_${tx.sourceKey}`;
    if (tx.id !== expectedId) {
      issues.push('non-deterministic-doc-id');
    }
    if (!VALID_XP_SOURCE_KEY_REGEX.test(tx.sourceKey)) {
      issues.push('invalid-source-key');
    }
    const maxAllowed = getAuthoritativeClientXpCap(tx.sourceKey);
    if (typeof tx.amount !== 'number' || !Number.isFinite(tx.amount) || tx.amount <= 0 || tx.amount > maxAllowed) {
      issues.push(`amount-exceeds-cap(${maxAllowed})`);
    }
    const pairKey = `${tx.userId}::${tx.sourceKey}`;
    if (seenPairs.has(pairKey)) {
      duplicateCount += 1;
      issues.push('duplicate-claim');
    }
    seenPairs.add(pairKey);

    // Without server HMAC secret in frontend code, cryptographic seals cannot be validated client-side
    unverifiedCount += 1;

    if (issues.length > 0) {
      anomalies.push({
        id: tx.id,
        userId: tx.userId,
        sourceKey: tx.sourceKey,
        amount: tx.amount,
        issues,
      });
    }
  }

  return {
    auditMode: 'client-structural',
    auditedCount: transactions.length,
    verifiedCount: 0,
    unverifiedCount,
    duplicateCount,
    anomalyCount: anomalies.length,
    anomalies,
    note:
      'Structural Ledger Audit (Spark Frontend Mode): Checked deterministic IDs, canonical sourceKeys, per-activity XP caps, and duplicate claims. Cryptographic HMAC receipt verification requires connecting the optional backend.',
  };
}

export async function runXpLedgerAudit(params: {
  transactions: XpAuditTransactionInput[];
  idToken: string;
}): Promise<XpAuditReport> {
  const caps = await fetchRuntimeCapabilities();
  if (caps.online) {
    const resp = await fetch(apiUrl('/api/admin/audit-xp'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.idToken}`,
      },
      body: JSON.stringify({ transactions: params.transactions }),
    });
    if (!resp.ok) {
      const errBody = (await resp.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || `XP audit request failed (${resp.status}).`);
    }
    const serverResult = (await resp.json()) as Omit<XpAuditReport, 'auditMode'>;
    return {
      ...serverResult,
      auditMode: 'server-hmac',
    };
  }

  return auditXpLedgerClientSide(params.transactions);
}
