import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import type { BackupArchivePayload, BackupCompletenessReport } from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

/**
 * Complete operational collection list covering curriculum, student profiles,
 * progress, immutable XP ledgers, certificates, submissions, community, and beta state.
 */
export const BACKUP_COLLECTIONS = [
  'courses',
  'lessons',
  'customQuizzes',
  'customExercises',
  'projects',
  'announcements',
  'users',
  'leaderboard',
  'userProgress',
  'xpTransactions',
  'dailyActivity',
  'userAchievements',
  'certificates',
  'publicCertificates',
  'finalProjects',
  'projectProgress',
  'quizAttempts',
  'codingSubmissions',
  'codeDrafts',
  'discussions',
  'discussionReplies',
  'admins',
  'betaInvites',
  'betaFeedback',
] as const;

export const CURRICULUM_RESTORABLE_COLLECTIONS = [
  'courses',
  'lessons',
  'customQuizzes',
  'customExercises',
  'projects',
  'announcements',
] as const;

export const FULL_RECOVERY_STUDENT_COLLECTIONS = [
  'users',
  'leaderboard',
  'userProgress',
  'xpTransactions',
  'dailyActivity',
  'userAchievements',
  'certificates',
  'publicCertificates',
  'finalProjects',
  'projectProgress',
  'quizAttempts',
  'codingSubmissions',
  'betaInvites',
] as const;

export const REQUIRED_STUDENT_COLLECTIONS = [
  'users',
  'leaderboard',
  'userProgress',
  'xpTransactions',
  'dailyActivity',
  'userAchievements',
] as const;

export const REQUIRED_CERTIFICATE_COLLECTIONS = ['certificates', 'publicCertificates'] as const;

export type BackupRecoveryScope = 'curriculum_only' | 'full_disaster_recovery';

export async function computeSha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function serializeFirestoreValue(val: unknown): unknown {
  if (val === null || val === undefined) return val;
  if (typeof val === 'object' && val !== null) {
    const maybeTs = val as { toDate?: () => Date };
    if (typeof maybeTs.toDate === 'function') {
      return { __firestoreTimestampIso: maybeTs.toDate().toISOString() };
    }
    if (Array.isArray(val)) {
      return val.map(serializeFirestoreValue);
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      out[k] = serializeFirestoreValue(v);
    }
    return out;
  }
  return val;
}

export function deserializeFirestoreValue(val: unknown): unknown {
  if (val === null || val === undefined) return val;
  if (typeof val === 'object' && val !== null) {
    if (Array.isArray(val)) {
      return val.map(deserializeFirestoreValue);
    }
    const obj = val as Record<string, unknown>;
    if (
      Object.keys(obj).length === 1 &&
      typeof obj.__firestoreTimestampIso === 'string'
    ) {
      const parsedMs = Date.parse(obj.__firestoreTimestampIso);
      if (Number.isFinite(parsedMs)) {
        return Timestamp.fromDate(new Date(parsedMs));
      }
      return serverTimestamp();
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      out[k] = deserializeFirestoreValue(v);
    }
    return out;
  }
  return val;
}

export function evaluateBackupCompleteness(
  collections: Record<string, unknown>,
  failedCollections: string[] = []
): BackupCompletenessReport {
  const expectedCollections = [...BACKUP_COLLECTIONS];
  const failedSet = new Set(failedCollections);
  const succeededCollections = expectedCollections.filter(
    (col) => !failedSet.has(col) && Array.isArray(collections[col])
  );
  const missingOrFailed = expectedCollections.filter((col) => !succeededCollections.includes(col));
  const studentDataIncluded = REQUIRED_STUDENT_COLLECTIONS.every((col) =>
    succeededCollections.includes(col)
  );
  const certificatesIncluded = REQUIRED_CERTIFICATE_COLLECTIONS.every((col) =>
    succeededCollections.includes(col)
  );

  return {
    expectedCollections,
    succeededCollections,
    failedCollections: missingOrFailed,
    studentDataIncluded,
    certificatesIncluded,
    isComplete: missingOrFailed.length === 0,
  };
}

export async function recordAuditLog(params: {
  actorUid: string;
  actorEmail: string;
  actorRole: 'instructor' | 'admin';
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'auditLogs'), {
      actorUid: params.actorUid.slice(0, 128),
      actorEmail: (params.actorEmail || 'staff@codequest.local').slice(0, 200),
      actorRole: params.actorRole,
      action: params.action.slice(0, 80),
      targetType: params.targetType.slice(0, 80),
      targetId: params.targetId.slice(0, 160),
      summary: params.summary.slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Audit log write warning:', err);
  }
}

export async function createFullDatabaseBackup(params: {
  actorUid: string;
  actorEmail: string;
  label: string;
}): Promise<BackupArchivePayload> {
  const collectionsData: Record<string, { id: string; data: Record<string, unknown> }[]> = {};
  const collectionCounts: Record<string, number> = {};
  const failedCollections: string[] = [];
  let totalDocuments = 0;

  for (const colName of BACKUP_COLLECTIONS) {
    try {
      const snap = await getDocs(collection(db, colName));
      const docs = snap.docs.map((d) => ({
        id: d.id,
        data: serializeFirestoreValue(d.data()) as Record<string, unknown>,
      }));
      collectionsData[colName] = docs;
      collectionCounts[colName] = docs.length;
      totalDocuments += docs.length;
    } catch (err) {
      console.warn(`Backup read failed for collection "${colName}":`, err);
      failedCollections.push(colName);
      collectionsData[colName] = [];
      collectionCounts[colName] = 0;
    }
  }

  const completeness = evaluateBackupCompleteness(collectionsData, failedCollections);
  const canonicalCollectionsJson = JSON.stringify(collectionsData);
  const checksum = await computeSha256Hex(canonicalCollectionsJson);
  const cleanLabel = (params.label.trim() || `Manual Backup ${new Date().toISOString().slice(0, 10)}`).slice(0, 160);

  const archive: BackupArchivePayload = {
    schemaVersion: 'code-quest-backup-v2',
    exportedAt: new Date().toISOString(),
    exportedBy: params.actorEmail,
    label: cleanLabel,
    checksum,
    collectionCounts,
    completeness,
    collections: collectionsData,
  };

  try {
    await addDoc(collection(db, 'backupSnapshots'), {
      createdByUid: params.actorUid,
      createdByEmail: params.actorEmail.slice(0, 200),
      label: cleanLabel,
      operationType: 'backup',
      checksum,
      totalDocuments,
      collectionCounts,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'backupSnapshots');
  }

  await recordAuditLog({
    actorUid: params.actorUid,
    actorEmail: params.actorEmail,
    actorRole: 'admin',
    action: 'backup.exported',
    targetType: 'database',
    targetId: checksum.slice(0, 16),
    summary: `Exported ${completeness.isComplete ? 'complete' : 'partial'} v2 backup "${cleanLabel}" (${totalDocuments} docs across ${completeness.succeededCollections.length}/${BACKUP_COLLECTIONS.length} collections).`,
  });

  return archive;
}

export async function validateBackupArchive(rawJson: string): Promise<{
  valid: boolean;
  error?: string;
  archive?: BackupArchivePayload;
  restorableDocCount: number;
  studentDocCount: number;
  certificateDocCount: number;
  completeness?: BackupCompletenessReport;
}> {
  try {
    const parsed = JSON.parse(rawJson) as Partial<BackupArchivePayload>;
    if (
      parsed.schemaVersion !== 'code-quest-backup-v1' &&
      parsed.schemaVersion !== 'code-quest-backup-v2'
    ) {
      return {
        valid: false,
        error: 'Unsupported backup schema version.',
        restorableDocCount: 0,
        studentDocCount: 0,
        certificateDocCount: 0,
      };
    }
    if (!parsed.collections || typeof parsed.collections !== 'object') {
      return {
        valid: false,
        error: 'Backup file is missing collections payload.',
        restorableDocCount: 0,
        studentDocCount: 0,
        certificateDocCount: 0,
      };
    }
    if (typeof parsed.checksum !== 'string' || parsed.checksum.length < 16) {
      return {
        valid: false,
        error: 'Backup file is missing SHA-256 integrity checksum.',
        restorableDocCount: 0,
        studentDocCount: 0,
        certificateDocCount: 0,
      };
    }

    const recomputed = await computeSha256Hex(JSON.stringify(parsed.collections));
    if (recomputed !== parsed.checksum) {
      return {
        valid: false,
        error: 'Checksum mismatch: backup file appears corrupted or modified after export.',
        restorableDocCount: 0,
        studentDocCount: 0,
        certificateDocCount: 0,
      };
    }

    let restorableDocCount = 0;
    for (const colName of CURRICULUM_RESTORABLE_COLLECTIONS) {
      const list = parsed.collections[colName];
      if (Array.isArray(list)) restorableDocCount += list.length;
    }

    let studentDocCount = 0;
    for (const colName of REQUIRED_STUDENT_COLLECTIONS) {
      const list = parsed.collections[colName];
      if (Array.isArray(list)) studentDocCount += list.length;
    }

    let certificateDocCount = 0;
    for (const colName of REQUIRED_CERTIFICATE_COLLECTIONS) {
      const list = parsed.collections[colName];
      if (Array.isArray(list)) certificateDocCount += list.length;
    }

    const completeness = evaluateBackupCompleteness(
      parsed.collections,
      parsed.completeness?.failedCollections || []
    );

    return {
      valid: true,
      archive: parsed as BackupArchivePayload,
      restorableDocCount,
      studentDocCount,
      certificateDocCount,
      completeness,
    };
  } catch {
    return {
      valid: false,
      error: 'Invalid JSON backup archive.',
      restorableDocCount: 0,
      studentDocCount: 0,
      certificateDocCount: 0,
    };
  }
}

export async function restoreDatabaseFromArchive(params: {
  archive: BackupArchivePayload;
  actorUid: string;
  actorEmail: string;
  scope?: BackupRecoveryScope;
  preserveExistingStudentData?: boolean;
}): Promise<{
  restoredCount: number;
  skippedExistingCount: number;
  restoredByCollection: Record<string, number>;
}> {
  const scope: BackupRecoveryScope = params.scope ?? 'curriculum_only';
  const preserveExisting = params.preserveExistingStudentData ?? true;
  const targetCollections: readonly string[] =
    scope === 'full_disaster_recovery'
      ? [...CURRICULUM_RESTORABLE_COLLECTIONS, ...FULL_RECOVERY_STUDENT_COLLECTIONS]
      : CURRICULUM_RESTORABLE_COLLECTIONS;

  const restoredByCollection: Record<string, number> = {};
  let restoredCount = 0;
  let skippedExistingCount = 0;

  for (const colName of targetCollections) {
    const docs = params.archive.collections[colName];
    if (!Array.isArray(docs)) {
      restoredByCollection[colName] = 0;
      continue;
    }

    const isStudentOrCertCollection = (
      FULL_RECOVERY_STUDENT_COLLECTIONS as readonly string[]
    ).includes(colName);

    let count = 0;
    for (const entry of docs) {
      if (!entry?.id || !entry?.data || typeof entry.data !== 'object') continue;
      const safeId = String(entry.id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
      if (!safeId) continue;

      const docRef = doc(db, colName, safeId);
      if (preserveExisting && isStudentOrCertCollection) {
        try {
          const current = await getDoc(docRef);
          if (current.exists()) {
            skippedExistingCount += 1;
            continue;
          }
        } catch {
          // proceed to attempt write
        }
      }

      const hydrated = deserializeFirestoreValue(entry.data) as Record<string, unknown>;
      const payload: Record<string, unknown> = { ...hydrated };

      // Stamp required server-time fields per firestore.rules create/update checks
      if (
        colName === 'announcements' ||
        colName === 'xpTransactions' ||
        colName === 'quizAttempts' ||
        colName === 'codingSubmissions'
      ) {
        payload.createdAt = serverTimestamp();
      } else if (colName === 'userAchievements') {
        payload.unlockedAt = serverTimestamp();
      } else if (colName === 'certificates' || colName === 'publicCertificates') {
        payload.issuedAt = serverTimestamp();
      } else if (colName === 'users' || colName === 'betaInvites') {
        payload.createdAt = serverTimestamp();
        payload.updatedAt = serverTimestamp();
      } else {
        payload.updatedAt = serverTimestamp();
      }

      try {
        await setDoc(docRef, payload);
        count += 1;
        restoredCount += 1;
      } catch (err) {
        console.warn(`Skipped restoring ${colName}/${safeId}:`, err);
      }
    }
    restoredByCollection[colName] = count;
  }

  const recoveryLabel = `Recovery (${scope}) from "${params.archive.label}"`.slice(0, 160);
  await addDoc(collection(db, 'backupSnapshots'), {
    createdByUid: params.actorUid,
    createdByEmail: params.actorEmail.slice(0, 200),
    label: recoveryLabel,
    operationType: 'recovery',
    checksum: params.archive.checksum,
    totalDocuments: restoredCount,
    collectionCounts: restoredByCollection,
    createdAt: serverTimestamp(),
  }).catch(() => undefined);

  await recordAuditLog({
    actorUid: params.actorUid,
    actorEmail: params.actorEmail,
    actorRole: 'admin',
    action: 'backup.recovered',
    targetType: 'database',
    targetId: params.archive.checksum.slice(0, 16),
    summary: `Recovered ${restoredCount} documents (${skippedExistingCount} existing preserved) via ${scope} from "${params.archive.label}".`,
  });

  return { restoredCount, skippedExistingCount, restoredByCollection };
}
