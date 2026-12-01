import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const RULES_PATH = path.join(ROOT, 'firestore.rules');
const BLUEPRINT_PATH = path.join(ROOT, 'firebase-blueprint.json');

const rulesSource = fs.readFileSync(RULES_PATH, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(BLUEPRINT_PATH, 'utf8')) as {
  entities: Record<string, unknown>;
  firestore: Record<string, { schema: string; description: string }>;
};

/**
 * Extracts a top-level collection match block from firestore.rules by collection name.
 */
function extractCollectionBlock(collectionName: string): string {
  const marker = `match /${collectionName}/{`;
  const start = rulesSource.indexOf(marker);
  if (start === -1) {
    throw new Error(`Missing match block for collection "${collectionName}" in firestore.rules`);
  }
  const paramEnd = rulesSource.indexOf('}', start + marker.length);
  const bodyStart = rulesSource.indexOf('{', paramEnd + 1);
  if (paramEnd === -1 || bodyStart === -1) {
    throw new Error(`Malformed match header for collection "${collectionName}"`);
  }
  let depth = 0;
  for (let i = bodyStart; i < rulesSource.length; i++) {
    const ch = rulesSource[i];
    if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return rulesSource.slice(start, i + 1);
      }
    }
  }
  throw new Error(`Unclosed brace for collection "${collectionName}"`);
}

function getOperationRule(block: string, op: 'get' | 'list' | 'create' | 'update' | 'delete'): string {
  const regex = new RegExp(`allow\\s+${op}\\s*:\\s*if\\s+([\\s\\S]*?);`);
  const match = block.match(regex);
  if (!match) {
    throw new Error(`Missing explicit "allow ${op}:" rule inside block:\n${block.slice(0, 140)}`);
  }
  return match[1].trim();
}

const ALL_26_COLLECTIONS = [
  'users',
  'leaderboard',
  'courses',
  'lessons',
  'customQuizzes',
  'customExercises',
  'codeDrafts',
  'projects',
  'projectProgress',
  'userProgress',
  'quizAttempts',
  'codingSubmissions',
  'xpTransactions',
  'dailyActivity',
  'userAchievements',
  'certificates',
  'publicCertificates',
  'finalProjects',
  'announcements',
  'discussions',
  'discussionReplies',
  'admins',
  'auditLogs',
  'backupSnapshots',
  'betaInvites',
  'betaFeedback',
] as const;

describe('Firestore Security Rules & Blueprint Parity (26 Collections)', () => {
  it('maintains 1:1 parity between firebase-blueprint.json and firestore.rules', () => {
    const blueprintCollections = Object.keys(blueprint.firestore).map((p) =>
      p.replace(/^\//, '').split('/')[0]
    );
    expect(blueprintCollections.sort()).toEqual([...ALL_26_COLLECTIONS].sort());

    for (const col of ALL_26_COLLECTIONS) {
      const block = extractCollectionBlock(col);
      expect(block).toContain(`match /${col}/{`);
      // Explicit rule for every CRUD + list operation (no implicit gaps)
      for (const op of ['get', 'list', 'create', 'update', 'delete'] as const) {
        expect(getOperationRule(block, op).length).toBeGreaterThan(0);
      }
    }
  });

  it('enforces global default-deny safety net and verified-email RBAC helpers', () => {
    expect(rulesSource).toMatch(/match \/\{document=\*\*\}\s*\{\s*allow read, write:\s*if false;\s*\}/);

    // isVerified requires email_verified == true
    expect(rulesSource).toMatch(
      /function isVerified\(\)\s*\{\s*return isSignedIn\(\) && request\.auth\.token\.email_verified == true;\s*\}/
    );

    // Both isAdmin() and isStaff() must gate on isVerified() so spoofed unverified accounts fail
    const isAdminMatch = rulesSource.match(/function isAdmin\(\)\s*\{[\s\S]*?\n\s*\}/);
    const isStaffMatch = rulesSource.match(/function isStaff\(\)\s*\{[\s\S]*?\n\s*\}/);
    expect(isAdminMatch?.[0]).toContain('return isVerified()');
    expect(isAdminMatch?.[0]).toContain("data.role == 'admin'");
    expect(isStaffMatch?.[0]).toContain('return isVerified()');
    expect(isStaffMatch?.[0]).toContain('exists(/databases/$(database)/documents/admins/$(request.auth.uid))');
  });
});

describe('RBAC Matrix: Student vs Instructor vs Administrator', () => {
  it('isolates /users PII: Student self-only & cannot escalate role; Instructor denied; Admin full RBAC', () => {
    const usersBlock = extractCollectionBlock('users');
    const getRule = getOperationRule(usersBlock, 'get');
    const listRule = getOperationRule(usersBlock, 'list');
    const createRule = getOperationRule(usersBlock, 'create');
    const updateRule = getOperationRule(usersBlock, 'update');
    const deleteRule = getOperationRule(usersBlock, 'delete');

    // Student reads own profile, Admin reads any, Instructor cannot list/read student PII
    expect(getRule).toContain('isOwner(userId)');
    expect(getRule).toContain('isAdmin()');
    expect(getRule).not.toContain('isStaff()');
    expect(listRule).toBe('isAdmin()');
    expect(deleteRule).toContain('isAdmin()');

    // Student create forced to role == 'student' and email matching auth token
    expect(createRule).toContain("incoming().role == 'student'");
    expect(createRule).toContain('incoming().email == request.auth.token.email');
    expect(createRule).toContain('incoming().createdAt == request.time');

    // Student update cannot alter role or email
    expect(updateRule).toContain('incoming().role == existing().role');
    expect(updateRule).toContain('incoming().email == existing().email');
    expect(updateRule).toContain("affectedKeys().hasOnly(['fullName', 'avatarUrl', 'dailyGoalXp', 'updatedAt'])");
    // Admin may adjust role and beta/production cohort segmentation
    expect(updateRule).toContain(
      "affectedKeys().hasOnly(['fullName', 'avatarUrl', 'role', 'dailyGoalXp', 'accountType', 'cohortTag', 'updatedAt'])"
    );
  });

  it('grants Instructors (isStaff) curriculum & grading permissions without exposing Admin-only controls', () => {
    // Collections Instructors CAN manage (create/update/delete)
    const staffContentCols = ['lessons', 'customQuizzes', 'customExercises', 'projects', 'announcements'] as const;
    for (const col of staffContentCols) {
      const block = extractCollectionBlock(col);
      expect(getOperationRule(block, 'create')).toContain('isStaff()');
      expect(getOperationRule(block, 'update')).toContain('isStaff()');
      expect(getOperationRule(block, 'delete')).toContain('isStaff()');
    }

    // Grading collections: Instructors can list/get and update ONLY status/score/feedback; only Admin can delete
    for (const col of ['projectProgress', 'finalProjects'] as const) {
      const block = extractCollectionBlock(col);
      expect(getOperationRule(block, 'get')).toContain('isStaff()');
      expect(getOperationRule(block, 'list')).toContain('isStaff()');
      expect(getOperationRule(block, 'update')).toContain('isStaff()');
      expect(getOperationRule(block, 'update')).toContain(
        "affectedKeys().hasOnly(['status', 'score', 'feedback', 'updatedAt'])"
      );
      expect(getOperationRule(block, 'delete')).toContain('isAdmin()');
      expect(getOperationRule(block, 'delete')).not.toContain('isStaff()');
    }

    // Admin-only collections where Instructors MUST be denied write/list privileges
    const coursesBlock = extractCollectionBlock('courses');
    expect(getOperationRule(coursesBlock, 'create')).toContain('isAdmin()');
    expect(getOperationRule(coursesBlock, 'update')).toContain('isAdmin()');
    expect(getOperationRule(coursesBlock, 'delete')).toContain('isAdmin()');

    const adminsBlock = extractCollectionBlock('admins');
    expect(getOperationRule(adminsBlock, 'list')).toBe('isAdmin()');
    expect(getOperationRule(adminsBlock, 'create')).toContain('isAdmin()');
    expect(getOperationRule(adminsBlock, 'update')).toContain('isAdmin()');
    expect(getOperationRule(adminsBlock, 'delete')).toContain('isAdmin()');

    const backupsBlock = extractCollectionBlock('backupSnapshots');
    expect(getOperationRule(backupsBlock, 'get')).toContain('isAdmin()');
    expect(getOperationRule(backupsBlock, 'list')).toBe('isAdmin()');
    expect(getOperationRule(backupsBlock, 'create')).toContain('isAdmin()');
    expect(getOperationRule(backupsBlock, 'update')).toBe('false');
    expect(getOperationRule(backupsBlock, 'delete')).toBe('false');
  });

  it('enforces append-only Audit Logs: Staff can append own role, Admin-only read, nobody can update or delete', () => {
    const auditBlock = extractCollectionBlock('auditLogs');
    expect(getOperationRule(auditBlock, 'get')).toContain('isAdmin()');
    expect(getOperationRule(auditBlock, 'list')).toBe('isAdmin()');

    const createRule = getOperationRule(auditBlock, 'create');
    expect(createRule).toContain('isStaff()');
    expect(createRule).toContain('incoming().actorUid == request.auth.uid');
    expect(createRule).toContain('incoming().createdAt == request.time');
    expect(createRule).toContain("incoming().actorRole == 'instructor'");

    // Immutable audit trail
    expect(getOperationRule(auditBlock, 'update')).toBe('false');
    expect(getOperationRule(auditBlock, 'delete')).toBe('false');
  });

  it('protects Controlled Beta collections (betaInvites & betaFeedback) from unauthorized tampering', () => {
    const invitesBlock = extractCollectionBlock('betaInvites');
    // Public exact-code get only; never public list
    expect(getOperationRule(invitesBlock, 'get')).toContain('isValidId(inviteCode)');
    expect(getOperationRule(invitesBlock, 'list')).toBe('isAdmin()');
    expect(getOperationRule(invitesBlock, 'create')).toContain('isAdmin()');
    expect(getOperationRule(invitesBlock, 'delete')).toContain('isAdmin()');
    // Signed-in redemption may only increment usedCount by +1 while active and under maxUses
    const inviteUpdate = getOperationRule(invitesBlock, 'update');
    expect(inviteUpdate).toContain('existing().active == true');
    expect(inviteUpdate).toContain('existing().usedCount < existing().maxUses');
    expect(inviteUpdate).toContain('incoming().usedCount == existing().usedCount + 1');

    const fbBlock = extractCollectionBlock('betaFeedback');
    expect(getOperationRule(fbBlock, 'list')).toContain('resource.data.userId == request.auth.uid');
    expect(getOperationRule(fbBlock, 'list')).toContain('isAdmin()');
    expect(getOperationRule(fbBlock, 'create')).toContain("incoming().status == 'open'");
    expect(getOperationRule(fbBlock, 'update')).toContain('isAdmin()');
    expect(getOperationRule(fbBlock, 'delete')).toContain('isAdmin()');
  });
});

describe('Adversarial ("Dirty Dozen") & XP Anti-Cheat Security Invariants', () => {
  it('prevents Student XP farming, duplicate rewards, direct-API lastTxId replay, arbitrary sourceKeys, and unbacked leaderboard increments', () => {
    const lbBlock = extractCollectionBlock('leaderboard');
    const lbCreate = getOperationRule(lbBlock, 'create');
    expect(lbCreate).toContain('incoming().totalXp == 0');
    expect(lbCreate).toContain('incoming().weeklyXp == 0');
    expect(lbCreate).toContain('incoming().monthlyXp == 0');

    const lbUpdate = getOperationRule(lbBlock, 'update');
    expect(lbUpdate).toContain('incoming().totalXp >= existing().totalXp');
    expect(lbUpdate).toContain('(incoming().totalXp - existing().totalXp) <= 500');
    // Leaderboard XP increment must atomically link to a BRAND-NEW xpTransaction created in the same transaction (blocks ping-pong replay)
    expect(lbUpdate).toContain('!exists(/databases/$(database)/documents/xpTransactions/$(incoming().lastTxId))');
    expect(lbUpdate).toContain('existsAfter(/databases/$(database)/documents/xpTransactions/$(incoming().lastTxId))');
    expect(lbUpdate).toContain(
      'getAfter(/databases/$(database)/documents/xpTransactions/$(incoming().lastTxId)).data.createdAt == request.time'
    );
    expect(lbUpdate).toContain(
      '(incoming().totalXp - existing().totalXp) == getAfter(/databases/$(database)/documents/xpTransactions/$(incoming().lastTxId)).data.amount'
    );
    expect(lbUpdate).toContain('(incoming().completedDaysCount - existing().completedDaysCount) <= 1');
    expect(lbUpdate).toContain('incoming().currentStreak <= existing().currentStreak + 1');
    expect(lbUpdate).toContain('incoming().longestStreak >= existing().longestStreak');
    expect(lbUpdate).toContain('incoming().longestStreak <= existing().longestStreak + 1');
    expect(lbUpdate).toContain('incoming().weeklyXp <= incoming().totalXp');
    expect(lbUpdate).toContain('incoming().monthlyXp <= incoming().totalXp');

    // xpTransactions is strictly immutable, enforces canonical sourceKey allowlist, per-activity caps, and deterministic txId
    const txBlock = extractCollectionBlock('xpTransactions');
    expect(getOperationRule(txBlock, 'update')).toBe('false');
    expect(getOperationRule(txBlock, 'create')).toContain("txId == request.auth.uid + '_' + incoming().sourceKey");
    expect(rulesSource).toContain('function isValidXpSourceKey(key)');
    expect(rulesSource).toContain('function maxXpForSourceKey(key)');
    expect(rulesSource).toContain('isValidXpSourceKey(data.sourceKey)');
    expect(rulesSource).toContain('data.amount <= maxXpForSourceKey(data.sourceKey)');

    // publicCertificates student create is bound to the student's own issued certificate
    const pubCertBlock = extractCollectionBlock('publicCertificates');
    expect(getOperationRule(pubCertBlock, 'create')).toContain(
      "get(/databases/$(database)/documents/certificates/$(request.auth.uid + '_python30')).data.certificateNumber == certNumber"
    );

    // userProgress XP awarded flags are strictly monotonic (cannot flip true -> false)
    const progBlock = extractCollectionBlock('userProgress');
    const progUpdate = getOperationRule(progBlock, 'update');
    expect(progUpdate).toContain('(!existing().xpLessonAwarded || incoming().xpLessonAwarded)');
    expect(progUpdate).toContain('(!existing().xpChallengeAwarded || incoming().xpChallengeAwarded)');
    expect(progUpdate).toContain('(!existing().xpQuizAwarded || incoming().xpQuizAwarded)');
  });

  it('blocks Students from self-approving or forging scores on Project Lab and Capstone', () => {
    for (const col of ['projectProgress', 'finalProjects'] as const) {
      const block = extractCollectionBlock(col);
      const createRule = getOperationRule(block, 'create');
      const updateRule = getOperationRule(block, 'update');

      expect(createRule).toContain('incoming().score == 0');
      expect(createRule).toContain("incoming().feedback == ''");
      expect(createRule).not.toContain("'approved'");

      expect(updateRule).toContain("existing().status != 'approved'");
      expect(updateRule).toContain('incoming().score == existing().score');
      expect(updateRule).toContain('incoming().feedback == existing().feedback');
    }
  });

  it('enforces cross-student isolation while allowing complete Admin backups and disaster recovery', () => {
    const privateStudentCollections = [
      'codeDrafts',
      'userProgress',
      'quizAttempts',
      'codingSubmissions',
      'xpTransactions',
      'dailyActivity',
      'userAchievements',
      'certificates',
    ] as const;

    for (const col of privateStudentCollections) {
      const block = extractCollectionBlock(col);
      const listRule = getOperationRule(block, 'list');
      expect(listRule).toContain('resource.data.userId == request.auth.uid');
      expect(listRule).toContain('isAdmin()');
      // Students cannot read another student's private records (no public or unguarded list)
      expect(listRule).not.toBe('true');
      expect(listRule).not.toBe('isSignedIn()');
    }

    for (const col of ['quizAttempts', 'codingSubmissions', 'userAchievements', 'certificates'] as const) {
      const block = extractCollectionBlock(col);
      expect(getOperationRule(block, 'update')).toBe('false');
    }

    // Certificates enforce canonical {uid}_python30 ID for student creates
    const certBlock = extractCollectionBlock('certificates');
    expect(getOperationRule(certBlock, 'create')).toContain("certId == request.auth.uid + '_python30'");

    // Public certificates allow direct get by certificateNumber, never public listing, and enforce canonical ID format
    const pubCertBlock = extractCollectionBlock('publicCertificates');
    expect(getOperationRule(pubCertBlock, 'get')).toBe('isValidId(certNumber)');
    expect(getOperationRule(pubCertBlock, 'list')).toBe('isAdmin()');
    expect(getOperationRule(pubCertBlock, 'create')).toContain("certNumber.matches('^PY30-[A-Z0-9]{6}-[0-9]{4}$')");
    expect(getOperationRule(pubCertBlock, 'create')).toContain("incoming().status == 'valid'");
    expect(getOperationRule(pubCertBlock, 'create')).toContain('incoming().certificateNumber == certNumber');
    expect(getOperationRule(pubCertBlock, 'update')).toContain('isAdmin()');
  });

  it('prevents Student and Instructor impersonation of Admin badges in Discussion replies', () => {
    const repliesBlock = extractCollectionBlock('discussionReplies');
    const createRule = getOperationRule(repliesBlock, 'create');
    expect(createRule).toContain("incoming().authorRole == 'student' && incoming().isVerifiedAnswer == false");
    expect(createRule).toContain("(isStaff() && incoming().authorRole == 'instructor')");
    expect(createRule).toContain("(isAdmin() && incoming().authorRole in ['admin', 'instructor'])");
    expect(getOperationRule(repliesBlock, 'update')).toContain('isStaff()');
  });

  it('requires valid document IDs and server-trusted timestamps across all 26 collections', () => {
    for (const col of ALL_26_COLLECTIONS) {
      const block = extractCollectionBlock(col);
      expect(getOperationRule(block, 'get')).toContain('isValidId(');
      expect(getOperationRule(block, 'create')).toContain('isValidId(');
      expect(getOperationRule(block, 'create')).toContain('== request.time');
    }
  });
});
