import { spawnSync } from 'node:child_process';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../lib/firebase', () => ({
  BOOTSTRAPPED_ADMIN_EMAIL: 'mystickintec@gmail.com',
  db: {},
  OperationType: {
    CREATE: 'create',
    UPDATE: 'update',
    DELETE: 'delete',
    LIST: 'list',
    GET: 'get',
    WRITE: 'write',
  },
  handleFirestoreError: (err: unknown) => {
    throw err;
  },
}));

import { BASE_CURRICULUM, CAPSTONE_STARTER_CODE } from '../data/curriculum';
import { getExerciseTiersForDay } from '../data/multiTierExercises';
import { BASE_PROJECT_LAB_ITEMS } from '../data/projectLab';
import { computeSha256Hex, validateBackupArchive } from '../lib/adminOperations';
import {
  gradePythonServerSide,
  isNetworkNamespaceIsolated,
  resolveAuthoritativeAssessment,
  signAssessmentProof,
  signCertificateSeal,
  verifyAssessmentProof,
  verifyCertificateSeal,
} from '../lib/serverGrader';
import type { BackupArchivePayload } from '../types';

const WORKING_PROJECT_SOLUTIONS: Record<string, string> = {
  'proj-cli-task-manager': `class TaskQueue:
    def __init__(self):
        self.tasks = []
        self._next_id = 1

    def add_task(self, title, priority="medium"):
        task = {
            "id": self._next_id,
            "title": title.strip(),
            "priority": priority,
            "done": False,
        }
        self._next_id += 1
        self.tasks.append(task)
        return task

    def complete_task(self, task_id):
        for t in self.tasks:
            if t["id"] == task_id:
                t["done"] = True
                return True
        return False

    def pending_tasks(self, priority=None):
        return [
            t for t in self.tasks
            if not t["done"] and (priority is None or t["priority"] == priority)
        ]`,

  'proj-flask-web-router': `class MiniFlask:
    def __init__(self):
        self.routes = {}

    def route(self, path, method="GET"):
        def decorator(fn):
            self.routes[(method.upper(), path)] = fn
            return fn
        return decorator

    def dispatch(self, path, method="GET", payload=None):
        fn = self.routes.get((method.upper(), path))
        if fn is None:
            return (404, {"error": "Not Found"})
        return (200, fn(payload))

app = MiniFlask()

@app.route("/health")
def health(payload=None):
    return {"status": "ok"}`,

  'proj-rest-microservice-api': `class MicroserviceAPI:
    def __init__(self):
        self._items = {}
        self._seq = 1

    def post_item(self, payload):
        name = str(payload.get("name", "")).strip() if isinstance(payload, dict) else ""
        if not name:
            return 400, {"error": "name is required"}
        item = {"id": self._seq, "name": name}
        self._items[self._seq] = item
        self._seq += 1
        return 201, item

    def get_item(self, item_id):
        item = self._items.get(item_id)
        if item is None:
            return (404, {"error": "not found"})
        return (200, item)

    def list_items(self, page=1, limit=10):
        all_items = list(self._items.values())
        start = (page - 1) * limit
        return (200, {"items": all_items[start:start + limit], "total": len(all_items)})`,

  'proj-linear-regression-scratch': `class SimpleLinearRegression:
    def __init__(self):
        self.slope = 0.0
        self.intercept = 0.0

    def fit(self, xs, ys):
        mx = sum(xs) / len(xs)
        my = sum(ys) / len(ys)
        num = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
        den = sum((x - mx) ** 2 for x in xs)
        self.slope = num / den if den != 0 else 0.0
        self.intercept = my - self.slope * mx

    def predict(self, x):
        return round(self.slope * x + self.intercept, 4)`,

  'proj-sentiment-analyzer': `import re

POSITIVE = {"great", "love", "awesome", "fast", "clean", "helpful", "excellent"}
NEGATIVE = {"bad", "slow", "broken", "hate", "bug", "terrible", "crash"}

def analyze_sentiment(text):
    words = re.findall(r"[a-z]+", text.lower())
    score = sum(1 if w in POSITIVE else (-1 if w in NEGATIVE else 0) for w in words)
    label = "positive" if score > 0 else ("negative" if score < 0 else "neutral")
    return {"score": score, "label": label}`,

  'proj-bot-command-router': `class BotEngine:
    def __init__(self):
        self.handlers = {}
        self.user_counts = {}

    def register(self, command, fn):
        self.handlers[command.lstrip("/").lower()] = fn

    def handle_message(self, user_id, message):
        msg = message.strip()
        if not msg.startswith("/"):
            return None
        parts = msg[1:].split()
        if not parts:
            return "Unknown command"
        cmd = parts[0].lower()
        args = parts[1:]
        fn = self.handlers.get(cmd)
        if fn is None:
            return "Unknown command"
        self.user_counts[user_id] = self.user_counts.get(user_id, 0) + 1
        return fn(user_id, args)`,

  'proj-sqlite-query-repository': `import sqlite3

def build_course_totals(rows):
    conn = sqlite3.connect(":memory:")
    cur = conn.cursor()
    cur.execute("CREATE TABLE courses (title TEXT, category TEXT, xp INTEGER)")
    if rows:
        cur.executemany("INSERT INTO courses VALUES (?, ?, ?)", rows)
    cur.execute("SELECT category, SUM(xp) FROM courses GROUP BY category")
    result = {cat: total for cat, total in cur.fetchall()}
    conn.close()
    return result`,

  'proj-neural-perceptron': `class Perceptron:
    def __init__(self, n_features, lr=0.1):
        self.weights = [0.0] * n_features
        self.bias = 0.0
        self.lr = lr

    def predict(self, x):
        total = sum(w * xi for w, xi in zip(self.weights, x)) + self.bias
        return 1 if total >= 0 else 0

    def fit(self, X, y, epochs=20):
        for _ in range(epochs):
            for xi, target in zip(X, y):
                pred = self.predict(xi)
                err = target - pred
                for i in range(len(self.weights)):
                    self.weights[i] += self.lr * err * xi[i]
                self.bias += self.lr * err`,

  'proj-portfolio-recommender': `import math

def cosine_similarity(vec_a, vec_b):
    dot = sum(a * b for a, b in zip(vec_a, vec_b))
    mag_a = math.sqrt(sum(a * a for a in vec_a))
    mag_b = math.sqrt(sum(b * b for b in vec_b))
    if mag_a == 0 or mag_b == 0:
        return 0.0
    return dot / (mag_a * mag_b)

def recommend_top(user_vec, catalog, top_k=2):
    scored = sorted(
        catalog,
        key=lambda item: cosine_similarity(user_vec, item["vector"]),
        reverse=True,
    )
    return [item["title"] for item in scored[:top_k]]`,
};

describe('All 30 Days & 90 Difficulty-Tier Exercise Sets Verification', () => {
  it('resolves all 90 day-tier sets server-side and validates Python 3 AST syntax across every starter & test', () => {
    const snippetsToCheck: { label: string; code: string }[] = [];
    let totalTiers = 0;

    for (const day of BASE_CURRICULUM) {
      const tiers = getExerciseTiersForDay(day);
      expect(tiers).toHaveLength(3);

      for (const tierSpec of tiers) {
        totalTiers += 1;
        expect(tierSpec.title.trim().length).toBeGreaterThan(2);
        expect(tierSpec.instructions.trim().length).toBeGreaterThan(10);
        expect(tierSpec.hint.trim().length).toBeGreaterThan(5);
        expect(tierSpec.starterCode.trim().length).toBeGreaterThan(5);
        expect(tierSpec.testCases.length).toBeGreaterThanOrEqual(2);

        const resolved = resolveAuthoritativeAssessment({
          assessmentType: 'day-tier',
          targetId: String(day.dayNumber),
          tier: tierSpec.tier,
        });
        expect(resolved).not.toBeNull();
        expect(resolved?.testCases.length).toBe(tierSpec.testCases.length);

        snippetsToCheck.push({
          label: `Day ${day.dayNumber} ${tierSpec.tier} starterCode`,
          code: tierSpec.starterCode,
        });
        for (const tc of tierSpec.testCases) {
          snippetsToCheck.push({
            label: `Day ${day.dayNumber} ${tierSpec.tier} test ${tc.id}`,
            code: tc.testCode,
          });
        }
      }
    }

    expect(totalTiers).toBe(90);

    // Run real python3 ast.parse across all 90 starter snippets + all unit tests in one fast process
    const checker = `
import ast, json, sys
items = json.loads(sys.stdin.read())
errors = []
for item in items:
    try:
        ast.parse(item["code"])
    except SyntaxError as e:
        errors.append(f'{item["label"]}: {e}')
print(json.dumps({"checked": len(items), "errors": errors}))
`;
    const proc = spawnSync('python3', ['-I', '-S', '-c', checker], {
      input: JSON.stringify(snippetsToCheck),
      encoding: 'utf8',
    });
    expect(proc.status).toBe(0);
    const parsed = JSON.parse(proc.stdout) as { checked: number; errors: string[] };
    expect(parsed.checked).toBeGreaterThanOrEqual(300);
    expect(parsed.errors).toEqual([]);
  });

  it('grades real Python solutions and rejects starter code on representative multi-tier exercises', async () => {
    // Starter code fails Day 1 Tier 2
    const day1Tier2Starter = getExerciseTiersForDay(BASE_CURRICULUM[0]).find((t) => t.tier === 'tier2')!;
    const failRes = await gradePythonServerSide({
      assessmentType: 'day-tier',
      targetId: '1',
      tier: 'tier2',
      code: day1Tier2Starter.starterCode,
      uid: 'student_test_1',
    });
    expect(failRes.serverVerified).toBe(true);
    expect(failRes.passed).toBe(false);
    expect(failRes.verificationSignature).toBeUndefined();

    // Valid solution passes Day 1 Tier 2 with cryptographic proof
    const passRes = await gradePythonServerSide({
      assessmentType: 'day-tier',
      targetId: '1',
      tier: 'tier2',
      code: `def euclidean_distance(p1, p2):
    return round(((p2[0] - p1[0]) ** 2 + (p2[1] - p1[1]) ** 2) ** 0.5, 2)
print(euclidean_distance((2, 3), (10, 8)))`,
      uid: 'student_test_1',
    });
    expect(passRes.passed).toBe(true);
    expect(passRes.passedCount).toBe(passRes.totalCount);
    expect(passRes.verificationSignature).toMatch(/^[a-f0-9]{32}$/);

    // Valid solution passes Day 2 Tier 3 (Safe Numeric Parser)
    const d2t3Res = await gradePythonServerSide({
      assessmentType: 'day-tier',
      targetId: '2',
      tier: 'tier3',
      code: `def sum_numeric_strings(values):
    total = 0.0
    for v in values:
        if isinstance(v, bool):
            continue
        try:
            total += float(v)
        except (ValueError, TypeError):
            pass
    return round(total, 2)`,
      uid: 'student_test_1',
    });
    expect(d2t3Res.passed).toBe(true);
    expect(d2t3Res.passedCount).toBe(3);
  });
});

describe('Project Lab End-to-End Verification (All 9 Projects)', () => {
  it('verifies every Project Lab item has instructions, milestones, MIT attribution, failing starter code, and passing real Python solution', async () => {
    expect(BASE_PROJECT_LAB_ITEMS).toHaveLength(9);

    for (const proj of BASE_PROJECT_LAB_ITEMS) {
      // Metadata & attribution completeness
      expect(proj.summary.length).toBeGreaterThan(20);
      expect(proj.objectives.length).toBeGreaterThanOrEqual(3);
      expect(proj.milestones.length).toBeGreaterThanOrEqual(3);
      expect(proj.hint.length).toBeGreaterThan(10);
      expect(proj.testCases.length).toBeGreaterThanOrEqual(3);
      expect(proj.testCases.some((t) => t.hidden)).toBe(true);
      expect(proj.sourceAttribution.repoName).toBe('practical-tutorials/project-based-learning');
      expect(proj.sourceAttribution.license).toContain('MIT');

      // Starter code must NOT pass tests trivially
      const starterRes = await gradePythonServerSide({
        assessmentType: 'project',
        targetId: proj.id,
        code: proj.starterCode,
        uid: 'student_proj_check',
      });
      expect(starterRes.serverVerified).toBe(true);
      expect(starterRes.passed).toBe(false);

      // Working reference solution MUST pass 100% of visible + hidden tests on real python3
      const solution = WORKING_PROJECT_SOLUTIONS[proj.id];
      expect(solution, `Missing reference test solution for ${proj.id}`).toBeTruthy();

      const passRes = await gradePythonServerSide({
        assessmentType: 'project',
        targetId: proj.id,
        code: solution,
        uid: 'student_proj_check',
      });
      expect(passRes.error, `Unexpected error in ${proj.id}: ${passRes.error}`).toBeNull();
      expect(passRes.passed, `Failed tests in ${proj.id}: ${JSON.stringify(passRes.results)}`).toBe(true);
      expect(passRes.passedCount).toBe(proj.testCases.length);
      expect(passRes.verificationSignature).toMatch(/^[a-f0-9]{32}$/);
    }
  });
});

describe('Server Python Grader: input(), Sandbox Isolation & Capstone Verification', () => {
  it('supports queued interactive Python input() lines cleanly', async () => {
    const res = await gradePythonServerSide({
      assessmentType: 'day-tier',
      targetId: '1',
      tier: 'tier2',
      stdinLines: ['Ada Lovelace', '30'],
      code: `name = input("Name: ")
days = int(input("Days: "))
print(f"Welcome {name} to {days} Days of Python")

def euclidean_distance(p1, p2):
    return round(((p2[0] - p1[0]) ** 2 + (p2[1] - p1[1]) ** 2) ** 0.5, 2)`,
      uid: 'student_input_test',
    });

    expect(res.passed).toBe(true);
    expect(res.stdout).toContain('Welcome Ada Lovelace to 30 Days of Python');
  });

  it('blocks dangerous imports and filesystem builtins in the trusted sandbox', async () => {
    const osAttempt = await gradePythonServerSide({
      assessmentType: 'day-tier',
      targetId: '1',
      tier: 'tier2',
      code: `import os\nprint(os.listdir('.'))`,
      uid: 'attacker_1',
    });
    expect(osAttempt.passed).toBe(false);
    expect(osAttempt.error).toContain("Module 'os' is blocked");

    const subprocessAttempt = await gradePythonServerSide({
      assessmentType: 'day-tier',
      targetId: '1',
      tier: 'tier2',
      code: `import subprocess\nsubprocess.run(['id'])`,
      uid: 'attacker_2',
    });
    expect(subprocessAttempt.passed).toBe(false);
    expect(subprocessAttempt.error).toContain("Module 'subprocess' is blocked");

    const fileAttempt = await gradePythonServerSide({
      assessmentType: 'day-tier',
      targetId: '1',
      tier: 'tier2',
      code: `print(open('/etc/passwd').read())`,
      uid: 'attacker_3',
    });
    expect(fileAttempt.passed).toBe(false);
    expect(fileAttempt.error).toContain('NameError');

    // Classic Python sandbox escape via __class__.__base__.__subclasses__()
    const dunderEscape = await gradePythonServerSide({
      assessmentType: 'day-tier',
      targetId: '1',
      tier: 'tier2',
      code: `print(().__class__.__base__.__subclasses__())`,
      uid: 'attacker_4',
    });
    expect(dunderEscape.passed).toBe(false);
    expect(dunderEscape.error).toContain('PermissionError');

    // Memory bomb blocked by RLIMIT_AS (256MB)
    const memBomb = await gradePythonServerSide({
      assessmentType: 'day-tier',
      targetId: '1',
      tier: 'tier2',
      code: `buf = bytearray(300 * 1024 * 1024)\nprint(len(buf))`,
      uid: 'attacker_5',
    });
    expect(memBomb.passed).toBe(false);
    expect(memBomb.error).toContain('MemoryError');

    // Network module blocked by sandbox import policy AND Linux network namespace
    const socketAttempt = await gradePythonServerSide({
      assessmentType: 'day-tier',
      targetId: '1',
      tier: 'tier2',
      code: `import socket\ns = socket.socket()\ns.connect(('1.1.1.1', 80))`,
      uid: 'attacker_7',
    });
    expect(socketAttempt.passed).toBe(false);
    expect(socketAttempt.error).toContain("Module 'socket' is blocked");
    expect(typeof isNetworkNamespaceIsolated()).toBe('boolean');

    // Infinite loop terminated cleanly by CPU/wall-clock limit
    const timeoutRun = await gradePythonServerSide({
      assessmentType: 'day-tier',
      targetId: '1',
      tier: 'tier2',
      code: `while True:\n    pass`,
      uid: 'attacker_6',
    });
    expect(timeoutRun.passed).toBe(false);
    expect(timeoutRun.timedOut || Boolean(timeoutRun.error)).toBe(true);
  }, 15000);

  it('handles 8 concurrent server-side grading submissions cleanly without cross-talk', async () => {
    const validCode = `def euclidean_distance(p1, p2):
    return round(((p2[0] - p1[0]) ** 2 + (p2[1] - p1[1]) ** 2) ** 0.5, 2)`;

    const runs = await Promise.all(
      Array.from({ length: 8 }, (_, idx) =>
        gradePythonServerSide({
          assessmentType: 'day-tier',
          targetId: '1',
          tier: 'tier2',
          code: `${validCode}\nprint("worker_${idx}")`,
          uid: `concurrent_student_${idx}`,
        })
      )
    );

    runs.forEach((res, idx) => {
      expect(res.passed).toBe(true);
      expect(res.stdout.trim()).toBe(`worker_${idx}`);
      expect(res.verificationSignature).toMatch(/^[a-f0-9]{32}$/);
    });
  }, 15000);

  it('verifies Capstone OOP AST structure & runtime report, validates HMAC proof binding, and rejects trivial code', async () => {
    const passCapstone = await gradePythonServerSide({
      assessmentType: 'capstone',
      targetId: 'capstone',
      code: CAPSTONE_STARTER_CODE,
      uid: 'grad_student_1',
    });
    expect(passCapstone.passed).toBe(true);
    expect(passCapstone.passedCount).toBe(4);
    expect(passCapstone.verificationSignature).toMatch(/^[a-f0-9]{32}$/);
    expect(passCapstone.verifiedAt).toBeTruthy();

    // Valid proof passes for the owning student
    expect(
      verifyAssessmentProof({
        uid: 'grad_student_1',
        assessmentType: 'capstone',
        targetId: 'capstone',
        passedCount: passCapstone.passedCount,
        totalCount: passCapstone.totalCount,
        verifiedAt: passCapstone.verifiedAt!,
        signature: passCapstone.verificationSignature!,
      })
    ).toBe(true);

    // Proof replay by a different student UID MUST fail
    expect(
      verifyAssessmentProof({
        uid: 'other_student_2',
        assessmentType: 'capstone',
        targetId: 'capstone',
        passedCount: passCapstone.passedCount,
        totalCount: passCapstone.totalCount,
        verifiedAt: passCapstone.verifiedAt!,
        signature: passCapstone.verificationSignature!,
      })
    ).toBe(false);

    // Expired proof (>24h old) MUST fail
    const oldTime = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
    const expiredSig = signAssessmentProof({
      uid: 'grad_student_1',
      assessmentType: 'capstone',
      targetId: 'capstone',
      passedCount: 4,
      totalCount: 4,
      verifiedAt: oldTime,
    });
    expect(
      verifyAssessmentProof({
        uid: 'grad_student_1',
        assessmentType: 'capstone',
        targetId: 'capstone',
        passedCount: 4,
        totalCount: 4,
        verifiedAt: oldTime,
        signature: expiredSig,
      })
    ).toBe(false);

    const trivialCapstone = await gradePythonServerSide({
      assessmentType: 'capstone',
      targetId: 'capstone',
      code: `print("hello world")`,
      uid: 'grad_student_1',
    });
    expect(trivialCapstone.passed).toBe(false);
    expect(trivialCapstone.passedCount).toBe(0);
    expect(trivialCapstone.verificationSignature).toBeUndefined();
  });
});

describe('Cryptographic Certificate Seals & Backup SHA-256 Recovery Integrity', () => {
  it('signs certificates with HMAC-SHA256, supports key rotation, and detects any field tampering', () => {
    const prevPrimary = process.env.ASSESSMENT_SIGNING_SECRET;
    const prevRotated = process.env.ASSESSMENT_SIGNING_PREVIOUS_SECRETS;

    try {
      const cert = {
        certificateNumber: 'PY30-ADA123-2026',
        studentName: 'Ada Lovelace',
        courseTitle: '30 Days of Python — Code Quest',
      };

      // Sign with key v1
      process.env.ASSESSMENT_SIGNING_SECRET = 'secret-v1-persistent-test-key-9876543210';
      delete process.env.ASSESSMENT_SIGNING_PREVIOUS_SECRETS;
      const sealV1 = signCertificateSeal(cert);
      expect(sealV1).toMatch(/^[A-F0-9]{24}$/);
      expect(verifyCertificateSeal({ ...cert, verificationHash: sealV1 })).toBe(true);

      // Rotate primary key to v2 while placing v1 in ASSESSMENT_SIGNING_PREVIOUS_SECRETS
      process.env.ASSESSMENT_SIGNING_SECRET = 'secret-v2-rotated-test-key-0123456789abcd';
      process.env.ASSESSMENT_SIGNING_PREVIOUS_SECRETS = 'secret-v1-persistent-test-key-9876543210';
      expect(verifyCertificateSeal({ ...cert, verificationHash: sealV1 })).toBe(true);

      const sealV2 = signCertificateSeal(cert);
      expect(sealV2).not.toBe(sealV1);
      expect(verifyCertificateSeal({ ...cert, verificationHash: sealV2 })).toBe(true);

      // Tampered student name must fail
      expect(
        verifyCertificateSeal({
          ...cert,
          studentName: 'Eve Mallory',
          verificationHash: sealV2,
        })
      ).toBe(false);

      // Tampered certificate number must fail
      expect(
        verifyCertificateSeal({
          ...cert,
          certificateNumber: 'PY30-EVE999-2026',
          verificationHash: sealV2,
        })
      ).toBe(false);

      // Tampered signature must fail
      const flipped = (sealV2[0] === 'A' ? 'B' : 'A') + sealV2.slice(1);
      expect(verifyCertificateSeal({ ...cert, verificationHash: flipped })).toBe(false);
    } finally {
      if (prevPrimary === undefined) delete process.env.ASSESSMENT_SIGNING_SECRET;
      else process.env.ASSESSMENT_SIGNING_SECRET = prevPrimary;
      if (prevRotated === undefined) delete process.env.ASSESSMENT_SIGNING_PREVIOUS_SECRETS;
      else process.env.ASSESSMENT_SIGNING_PREVIOUS_SECRETS = prevRotated;
    }
  });

  it('validates intact SHA-256 backup archives and rejects tampered or malformed backups', async () => {
    const collections = {
      courses: [{ id: 'python-30-days', data: { title: '30 Days of Python', unlockMode: 'progressive' } }],
      lessons: [{ id: 'day-1', data: { dayNumber: 1, title: 'Introduction' } }],
      announcements: [],
    };
    const checksum = await computeSha256Hex(JSON.stringify(collections));

    const archive: BackupArchivePayload = {
      schemaVersion: 'code-quest-backup-v1',
      exportedAt: new Date().toISOString(),
      exportedBy: 'mystickintec@gmail.com',
      label: 'Pre-launch Snapshot',
      checksum,
      collectionCounts: { courses: 1, lessons: 1, announcements: 0 },
      collections,
    };

    const validResult = await validateBackupArchive(JSON.stringify(archive));
    expect(validResult.valid).toBe(true);
    expect(validResult.restorableDocCount).toBe(2);

    // Tamper with lesson title after signing
    const tampered: BackupArchivePayload = {
      ...archive,
      collections: {
        ...collections,
        lessons: [{ id: 'day-1', data: { dayNumber: 1, title: 'Tampered Lesson Title' } }],
      },
    };
    const tamperedResult = await validateBackupArchive(JSON.stringify(tampered));
    expect(tamperedResult.valid).toBe(false);
    expect(tamperedResult.error).toContain('Checksum mismatch');

    // Invalid JSON
    const brokenResult = await validateBackupArchive('{not-valid-json');
    expect(brokenResult.valid).toBe(false);
  });
});
