import {
  addDoc,
  collection,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import type { BackupArchivePayload } from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

const BACKUP_COLLECTIONS = [
  'courses',
  'lessons',
  'customQuizzes',
  'customExercises',
  'projects',
  'announcements',
  'leaderboard',
  'publicCertificates',
  'finalProjects',
  'projectProgress',
  'users',
] as const;

const RESTORABLE_COLLECTIONS = [
  'courses',
  'lessons',
  'customQuizzes',
  'customExercises',
  'projects',
  'announcements',
] as const;

export async function computeSha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function serializeFirestoreValue(val: unknown): unknown {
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
    } catch {
      collectionsData[colName] = [];
      collectionCounts[colName] = 0;
    }
  }

  const canonicalCollectionsJson = JSON.stringify(collectionsData);
  const checksum = await computeSha256Hex(canonicalCollectionsJson);
  const cleanLabel = (params.label.trim() || `Manual Backup ${new Date().toISOString().slice(0, 10)}`).slice(0, 160);

  const archive: BackupArchivePayload = {
    schemaVersion: 'code-quest-backup-v1',
    exportedAt: new Date().toISOString(),
    exportedBy: params.actorEmail,
    label: cleanLabel,
    checksum,
    collectionCounts,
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
    summary: `Exported backup "${cleanLabel}" (${totalDocuments} documents across ${BACKUP_COLLECTIONS.length} collections).`,
  });

  return archive;
}

export async function validateBackupArchive(rawJson: string): Promise<{
  valid: boolean;
  error?: string;
  archive?: BackupArchivePayload;
  restorableDocCount: number;
}> {
  try {
    const parsed = JSON.parse(rawJson) as Partial<BackupArchivePayload>;
    if (parsed.schemaVersion !== 'code-quest-backup-v1') {
      return { valid: false, error: 'Unsupported backup schema version.', restorableDocCount: 0 };
    }
    if (!parsed.collections || typeof parsed.collections !== 'object') {
      return { valid: false, error: 'Backup file is missing collections payload.', restorableDocCount: 0 };
    }
    if (typeof parsed.checksum !== 'string' || parsed.checksum.length < 16) {
      return { valid: false, error: 'Backup file is missing SHA-256 integrity checksum.', restorableDocCount: 0 };
    }

    const recomputed = await computeSha256Hex(JSON.stringify(parsed.collections));
    if (recomputed !== parsed.checksum) {
      return {
        valid: false,
        error: 'Checksum mismatch: backup file appears corrupted or modified after export.',
        restorableDocCount: 0,
      };
    }

    let restorableDocCount = 0;
    for (const colName of RESTORABLE_COLLECTIONS) {
      const list = parsed.collections[colName];
      if (Array.isArray(list)) restorableDocCount += list.length;
    }

    return {
      valid: true,
      archive: parsed as BackupArchivePayload,
      restorableDocCount,
    };
  } catch {
    return { valid: false, error: 'Invalid JSON backup archive.', restorableDocCount: 0 };
  }
}

export async function restoreDatabaseFromArchive(params: {
  archive: BackupArchivePayload;
  actorUid: string;
  actorEmail: string;
}): Promise<{ restoredCount: number; restoredByCollection: Record<string, number> }> {
  const restoredByCollection: Record<string, number> = {};
  let restoredCount = 0;

  for (const colName of RESTORABLE_COLLECTIONS) {
    const docs = params.archive.collections[colName];
    if (!Array.isArray(docs)) {
      restoredByCollection[colName] = 0;
      continue;
    }

    let count = 0;
    for (const entry of docs) {
      if (!entry?.id || !entry?.data || typeof entry.data !== 'object') continue;
      const safeId = String(entry.id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
      if (!safeId) continue;

      const payload: Record<string, unknown> = { ...entry.data };
      if (colName === 'announcements') {
        payload.createdAt = serverTimestamp();
      } else {
        payload.updatedAt = serverTimestamp();
      }

      try {
        await setDoc(doc(db, colName, safeId), payload);
        count += 1;
        restoredCount += 1;
      } catch (err) {
        console.warn(`Skipped restoring ${colName}/${safeId}:`, err);
      }
    }
    restoredByCollection[colName] = count;
  }

  const recoveryLabel = `Recovery from "${params.archive.label}"`.slice(0, 160);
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
    summary: `Recovered ${restoredCount} configuration/curriculum documents from backup "${params.archive.label}".`,
  });

  return { restoredCount, restoredByCollection };
}
