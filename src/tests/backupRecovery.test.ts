import { describe, expect, it } from 'vitest';
import {
  BACKUP_COLLECTIONS,
  computeSha256Hex,
  deserializeFirestoreValue,
  evaluateBackupCompleteness,
  serializeFirestoreValue,
  validateBackupArchive,
} from '../lib/adminOperations';
import type { BackupArchivePayload } from '../types';

function buildCompleteCollectionsMap(): Record<string, { id: string; data: Record<string, unknown> }[]> {
  const map: Record<string, { id: string; data: Record<string, unknown> }[]> = {};
  for (const col of BACKUP_COLLECTIONS) {
    map[col] = [];
  }
  map.courses = [{ id: 'python-30', data: { title: '30 Days of Python — Code Quest', unlockMode: 'progressive' } }];
  map.users = [
    {
      id: 'student_1',
      data: {
        uid: 'student_1',
        fullName: 'Ada Lovelace',
        email: 'ada@example.com',
        role: 'student',
        dailyGoalXp: 150,
      },
    },
  ];
  map.userProgress = [
    {
      id: 'student_1_day_1',
      data: { userId: 'student_1', dayNumber: 1, status: 'completed', completionPercentage: 100 },
    },
  ];
  map.certificates = [
    {
      id: 'student_1_python30',
      data: { userId: 'student_1', certificateNumber: 'PY30-ABC123-2026', studentName: 'Ada Lovelace' },
    },
  ];
  map.publicCertificates = [
    {
      id: 'PY30-ABC123-2026',
      data: { certificateNumber: 'PY30-ABC123-2026', studentName: 'Ada Lovelace', status: 'valid' },
    },
  ];
  return map;
}

describe('Backup Completeness, Integrity & Recovery Verification', () => {
  it('covers all 24 operational collections including student progress and certificates', () => {
    expect(BACKUP_COLLECTIONS.length).toBe(24);
    expect(BACKUP_COLLECTIONS).toContain('users');
    expect(BACKUP_COLLECTIONS).toContain('leaderboard');
    expect(BACKUP_COLLECTIONS).toContain('userProgress');
    expect(BACKUP_COLLECTIONS).toContain('xpTransactions');
    expect(BACKUP_COLLECTIONS).toContain('dailyActivity');
    expect(BACKUP_COLLECTIONS).toContain('userAchievements');
    expect(BACKUP_COLLECTIONS).toContain('certificates');
    expect(BACKUP_COLLECTIONS).toContain('publicCertificates');
    expect(BACKUP_COLLECTIONS).toContain('betaInvites');
    expect(BACKUP_COLLECTIONS).toContain('betaFeedback');

    const collections = buildCompleteCollectionsMap();
    const report = evaluateBackupCompleteness(collections);
    expect(report.isComplete).toBe(true);
    expect(report.studentDataIncluded).toBe(true);
    expect(report.certificatesIncluded).toBe(true);
    expect(report.failedCollections).toEqual([]);
  });

  it('explicitly flags partial archives when required student or certificate collections are missing', () => {
    const partial = buildCompleteCollectionsMap();
    delete partial.userProgress;
    delete partial.certificates;

    const report = evaluateBackupCompleteness(partial);
    expect(report.isComplete).toBe(false);
    expect(report.studentDataIncluded).toBe(false);
    expect(report.certificatesIncluded).toBe(false);
    expect(report.failedCollections).toContain('userProgress');
    expect(report.failedCollections).toContain('certificates');
  });

  it('validates SHA-256 signed v2 archives and rejects tampered JSON payloads', async () => {
    const collections = buildCompleteCollectionsMap();
    const checksum = await computeSha256Hex(JSON.stringify(collections));
    const archive: BackupArchivePayload = {
      schemaVersion: 'code-quest-backup-v2',
      exportedAt: '2026-11-30T12:00:00.000Z',
      exportedBy: 'admin@codequest.local',
      label: 'Staging Verification Backup',
      checksum,
      collectionCounts: Object.fromEntries(Object.entries(collections).map(([k, v]) => [k, v.length])),
      completeness: evaluateBackupCompleteness(collections),
      collections,
    };

    const validRes = await validateBackupArchive(JSON.stringify(archive));
    expect(validRes.valid).toBe(true);
    expect(validRes.restorableDocCount).toBe(1);
    expect(validRes.studentDocCount).toBe(2);
    expect(validRes.certificateDocCount).toBe(2);
    expect(validRes.completeness?.isComplete).toBe(true);

    // Tamper with a student's progress without recalculating checksum
    const tampered: BackupArchivePayload = structuredClone(archive);
    tampered.collections.userProgress[0].data.completionPercentage = 0;
    const tamperedRes = await validateBackupArchive(JSON.stringify(tampered));
    expect(tamperedRes.valid).toBe(false);
    expect(tamperedRes.error).toContain('Checksum mismatch');
  });

  it('serializes and deserializes Firestore Timestamp-like objects without losing precision', () => {
    const iso = '2026-11-30T14:00:00.000Z';
    const fakeTimestamp = { toDate: () => new Date(iso) };
    const serialized = serializeFirestoreValue({ issuedAt: fakeTimestamp, nested: [{ createdAt: fakeTimestamp }] });
    expect(serialized).toEqual({
      issuedAt: { __firestoreTimestampIso: iso },
      nested: [{ createdAt: { __firestoreTimestampIso: iso } }],
    });

    const hydrated = deserializeFirestoreValue(serialized) as {
      issuedAt: { toDate: () => Date };
      nested: [{ createdAt: { toDate: () => Date } }];
    };
    expect(hydrated.issuedAt.toDate().toISOString()).toBe(iso);
    expect(hydrated.nested[0].createdAt.toDate().toISOString()).toBe(iso);
  });
});
