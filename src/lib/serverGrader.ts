import { spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { BASE_CURRICULUM } from '../data/curriculum';
import { getExerciseTiersForDay } from '../data/multiTierExercises';
import { PRACTICE_CHALLENGES } from '../data/practiceArena';
import { ALL_PROJECT_LAB_ITEMS } from '../data/projectLab';
import { PYTHON_MASTERY_TOPICS } from '../data/pythonMastery';
import type { ExerciseTierKey, UnitTestCase, UnitTestResult } from '../types';

export type ServerAssessmentType = 'day-tier' | 'project' | 'capstone' | 'mastery' | 'practice';

export interface ServerGradeRequest {
  assessmentType: ServerAssessmentType;
  targetId: string;
  tier?: ExerciseTierKey;
  code: string;
  stdinLines?: string[];
  uid?: string;
  /** Server-internal only (never populate from untrusted client HTTP bodies). */
  customTestCases?: UnitTestCase[];
}

export interface ServerGradeResponse {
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

const MAX_CODE_CHARS = 20000;
const MAX_OUTPUT_CHARS = 24000;
const SERVER_EXECUTION_TIMEOUT_MS = 4500;
const DEFAULT_PROOF_MAX_AGE_MS = 24 * 60 * 60 * 1000;

// Detect kernel network-namespace isolation once at startup
const UNSHARE_NET_AVAILABLE: boolean = (() => {
  try {
    const probe = spawnSync('unshare', ['--net', 'true'], { stdio: 'ignore', timeout: 1500 });
    return probe.status === 0;
  } catch {
    return false;
  }
})();

export function isNetworkNamespaceIsolated(): boolean {
  return UNSHARE_NET_AVAILABLE;
}

// Signing secret from environment with ephemeral runtime fallback (never hardcoded)
const FALLBACK_SIGNING_SECRET = crypto.randomBytes(32).toString('hex');

export function isPersistentSigningSecretConfigured(): boolean {
  const configured = process.env.ASSESSMENT_SIGNING_SECRET?.trim();
  return Boolean(configured && configured.length >= 16);
}

function getSigningSecret(): string {
  const configured = process.env.ASSESSMENT_SIGNING_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : FALLBACK_SIGNING_SECRET;
}

function getAllVerificationSecrets(): string[] {
  const secrets = [getSigningSecret()];
  const rotated = process.env.ASSESSMENT_SIGNING_PREVIOUS_SECRETS || '';
  for (const part of rotated.split(',')) {
    const trimmed = part.trim();
    if (trimmed.length >= 16 && !secrets.includes(trimmed)) {
      secrets.push(trimmed);
    }
  }
  return secrets;
}

export const CAPSTONE_SERVER_TESTS: UnitTestCase[] = [
  {
    id: 'cap_ast_classes',
    name: 'Defines at least 2 Python classes with __init__ constructors (OOP)',
    testCode: `import ast
tree = ast.parse(__USER_CODE__)
classes = [n for n in ast.walk(tree) if isinstance(n, ast.ClassDef)]
init_classes = [c for c in classes if any(isinstance(m, ast.FunctionDef) and m.name == '__init__' for m in c.body)]
assert len(init_classes) >= 2, f"Expected at least 2 classes with __init__, found {len(init_classes)}"`,
  },
  {
    id: 'cap_ast_validation',
    name: 'Includes input validation or exception handling (ValueError / try-except)',
    testCode: `import ast
tree = ast.parse(__USER_CODE__)
has_raise = any(isinstance(n, ast.Raise) for n in ast.walk(tree))
has_try = any(isinstance(n, ast.Try) for n in ast.walk(tree))
assert has_raise or has_try, "Include at least one raise ValueError or try/except validation block"`,
  },
  {
    id: 'cap_runtime_report',
    name: 'Executes cleanly and outputs a structured analytics report',
    testCode: `assert len(__STDOUT__.strip()) >= 20, "Program should print a meaningful analytics summary (>= 20 chars)"`,
  },
  {
    id: 'cap_hidden_modularity',
    name: 'Hidden check: defines reusable helper methods or functions',
    hidden: true,
    testCode: `import ast
tree = ast.parse(__USER_CODE__)
funcs = [n for n in ast.walk(tree) if isinstance(n, ast.FunctionDef) and n.name != '__init__']
assert len(funcs) >= 2, "Expected at least 2 helper methods or functions"`,
  },
];

export function resolveAuthoritativeAssessment(params: {
  assessmentType: ServerAssessmentType;
  targetId: string;
  tier?: ExerciseTierKey;
}): { label: string; testCases: UnitTestCase[] } | null {
  const { assessmentType, targetId, tier } = params;

  if (assessmentType === 'day-tier') {
    const dayNum = Number(targetId);
    if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > 30) return null;
    const day = BASE_CURRICULUM.find((d) => d.dayNumber === dayNum);
    if (!day) return null;
    const tiers = getExerciseTiersForDay(day);
    const selectedTier = tiers.find((t) => t.tier === (tier || 'tier1'));
    if (!selectedTier) return null;
    return {
      label: `Day ${dayNum} · ${selectedTier.label} (${selectedTier.title})`,
      testCases: selectedTier.testCases,
    };
  }

  if (assessmentType === 'project') {
    const project = ALL_PROJECT_LAB_ITEMS.find((p) => p.id === targetId);
    if (!project) return null;
    return {
      label: `Project Lab · ${project.title}`,
      testCases: project.testCases,
    };
  }

  if (assessmentType === 'mastery') {
    const topic = PYTHON_MASTERY_TOPICS.find((t) => t.id === targetId);
    if (!topic) return null;
    return {
      label: `Python Mastery · ${topic.title}`,
      testCases: topic.testCases,
    };
  }

  if (assessmentType === 'practice') {
    const challenge = PRACTICE_CHALLENGES.find((c) => c.id === targetId);
    if (!challenge) return null;
    return {
      label: `Practice Arena · ${challenge.title}`,
      testCases: challenge.testCases,
    };
  }

  if (assessmentType === 'capstone') {
    return {
      label: 'Day 30 Capstone Final Assessment',
      testCases: CAPSTONE_SERVER_TESTS,
    };
  }

  return null;
}

function signAssessmentWithSecret(
  payload: {
    uid: string;
    assessmentType: ServerAssessmentType;
    targetId: string;
    tier?: string;
    passedCount: number;
    totalCount: number;
    verifiedAt: string;
  },
  secret: string
): string {
  const canonical = [
    payload.uid,
    payload.assessmentType,
    payload.targetId,
    payload.tier || 'default',
    String(payload.passedCount),
    String(payload.totalCount),
    payload.verifiedAt,
  ].join('|');
  return crypto.createHmac('sha256', secret).update(canonical).digest('hex').slice(0, 32);
}

export function signAssessmentProof(payload: {
  uid: string;
  assessmentType: ServerAssessmentType;
  targetId: string;
  tier?: string;
  passedCount: number;
  totalCount: number;
  verifiedAt: string;
}): string {
  return signAssessmentWithSecret(payload, getSigningSecret());
}

export function verifyAssessmentProof(payload: {
  uid: string;
  assessmentType: ServerAssessmentType;
  targetId: string;
  tier?: string;
  passedCount: number;
  totalCount: number;
  verifiedAt: string;
  signature: string;
  maxAgeMs?: number;
}): boolean {
  if (!payload.signature || payload.signature.length < 16) return false;
  if (!Number.isInteger(payload.passedCount) || !Number.isInteger(payload.totalCount)) return false;
  if (payload.totalCount <= 0 || payload.passedCount !== payload.totalCount) return false;

  const verifiedMs = Date.parse(payload.verifiedAt);
  if (!Number.isFinite(verifiedMs)) return false;
  const ageMs = Date.now() - verifiedMs;
  const maxAge = payload.maxAgeMs ?? DEFAULT_PROOF_MAX_AGE_MS;
  if (ageMs < -5 * 60 * 1000 || ageMs > maxAge) return false;

  const candidate = Buffer.from(payload.signature.trim().toLowerCase(), 'utf8');
  for (const secret of getAllVerificationSecrets()) {
    const expected = signAssessmentWithSecret(payload, secret);
    const expectedBuf = Buffer.from(expected, 'utf8');
    if (expectedBuf.length === candidate.length && crypto.timingSafeEqual(expectedBuf, candidate)) {
      return true;
    }
  }
  return false;
}

function signCertificateWithSecret(
  payload: { certificateNumber: string; studentName: string; courseTitle: string },
  secret: string
): string {
  const canonical = [
    payload.certificateNumber.trim().toUpperCase(),
    payload.studentName.trim(),
    payload.courseTitle.trim(),
  ].join('|');
  return crypto.createHmac('sha256', secret).update(canonical).digest('hex').slice(0, 24).toUpperCase();
}

export function signCertificateSeal(payload: {
  certificateNumber: string;
  studentName: string;
  courseTitle: string;
}): string {
  return signCertificateWithSecret(payload, getSigningSecret());
}

export function verifyCertificateSeal(payload: {
  certificateNumber: string;
  studentName: string;
  courseTitle: string;
  verificationHash: string;
}): boolean {
  if (!payload.verificationHash || payload.verificationHash.length < 16) return false;
  const candidate = Buffer.from(payload.verificationHash.trim().toUpperCase(), 'utf8');

  for (const secret of getAllVerificationSecrets()) {
    const expected = signCertificateWithSecret(
      {
        certificateNumber: payload.certificateNumber,
        studentName: payload.studentName,
        courseTitle: payload.courseTitle,
      },
      secret
    );
    const expectedBuf = Buffer.from(expected, 'utf8');
    if (expectedBuf.length === candidate.length && crypto.timingSafeEqual(expectedBuf, candidate)) {
      return true;
    }
  }
  return false;
}

// ── Server-Signed XP Receipt Anti-Cheat Primitives ───────────────────────────

export const CANONICAL_XP_SOURCE_KEY_REGEX =
  /^(day_([1-9]|[12][0-9]|30)_(lesson|challenge|quiz|tier1|tier2|tier3)|ach_[a-zA-Z0-9_-]+|streak_bonus_[a-zA-Z0-9_-]+|daily_sprint_[0-9]{4}-[0-9]{2}-[0-9]{2}|weekly_(consistency|builder)_[0-9]{4}-W[0-9]{2}|smart_exam_[a-zA-Z0-9_-]+|zero_(ex|quiz)_[a-zA-Z0-9_-]+|bmap_(ex|quiz)_[0-9]+|mastery_[a-zA-Z0-9_-]+|practice(_quiz)?_[a-zA-Z0-9_-]+|project_[a-zA-Z0-9_-]+)$/;

export function isValidCanonicalXpSourceKey(sourceKey: string): boolean {
  return (
    typeof sourceKey === 'string' &&
    sourceKey.length >= 3 &&
    sourceKey.length <= 120 &&
    CANONICAL_XP_SOURCE_KEY_REGEX.test(sourceKey)
  );
}

export function resolveAuthoritativeMaxXp(sourceKey: string): number {
  if (/^day_\d+_lesson$/.test(sourceKey)) return 120;
  if (/^day_\d+_(challenge|tier1|tier2|tier3)$/.test(sourceKey)) return 250;
  if (/^day_\d+_quiz$/.test(sourceKey)) return 200;
  if (sourceKey.startsWith('zero_ex_')) return 100;
  if (sourceKey.startsWith('zero_quiz_')) return 60;
  if (sourceKey.startsWith('bmap_ex_')) return 120;
  if (sourceKey.startsWith('bmap_quiz_')) return 60;
  if (sourceKey.startsWith('mastery_')) return 150;
  if (sourceKey.startsWith('practice_quiz_')) return 200;
  if (sourceKey.startsWith('practice_')) return 200;
  if (sourceKey.startsWith('project_')) return 400;
  if (sourceKey.startsWith('smart_exam_')) return 400;
  if (sourceKey.startsWith('ach_')) return 500;
  if (sourceKey.startsWith('streak_bonus_')) return 500;
  if (sourceKey.startsWith('daily_sprint_')) return 60;
  if (sourceKey.startsWith('weekly_')) return 180;
  return 0;
}

function signXpReceiptWithSecret(
  payload: { uid: string; sourceKey: string; amount: number },
  secret: string
): string {
  const canonical = `${payload.uid.trim()}|${payload.sourceKey.trim()}|${Math.round(payload.amount)}`;
  return crypto.createHmac('sha256', secret).update(canonical).digest('hex').slice(0, 32);
}

export function signXpReceipt(payload: { uid: string; sourceKey: string; amount: number }): string {
  return signXpReceiptWithSecret(payload, getSigningSecret());
}

export function verifyXpReceipt(payload: {
  uid: string;
  sourceKey: string;
  amount: number;
  verificationHash: string;
}): boolean {
  if (!payload.verificationHash || payload.verificationHash.length < 16) return false;
  if (!isValidCanonicalXpSourceKey(payload.sourceKey)) return false;
  if (!Number.isFinite(payload.amount) || payload.amount <= 0 || payload.amount > 500) return false;

  const candidate = Buffer.from(payload.verificationHash.trim().toLowerCase(), 'utf8');
  for (const secret of getAllVerificationSecrets()) {
    const expected = signXpReceiptWithSecret(payload, secret);
    const expectedBuf = Buffer.from(expected, 'utf8');
    if (expectedBuf.length === candidate.length && crypto.timingSafeEqual(expectedBuf, candidate)) {
      return true;
    }
  }
  return false;
}

export interface XpAuditTransactionInput {
  id?: string;
  userId?: string;
  sourceKey?: string;
  amount?: number;
  verificationHash?: string;
}

export interface XpAuditAnomaly {
  id: string;
  userId: string;
  sourceKey: string;
  amount: number;
  issues: string[];
}

export interface XpAuditSummary {
  auditedCount: number;
  verifiedCount: number;
  unverifiedCount: number;
  duplicateCount: number;
  anomalyCount: number;
  anomalies: XpAuditAnomaly[];
}

export function auditXpTransactions(transactions: XpAuditTransactionInput[]): XpAuditSummary {
  const txs = Array.isArray(transactions) ? transactions.slice(0, 500) : [];
  let verifiedCount = 0;
  let unverifiedCount = 0;
  let duplicateCount = 0;
  const seenPairs = new Set<string>();
  const anomalies: XpAuditAnomaly[] = [];

  for (const tx of txs) {
    const id = String(tx.id || '');
    const uid = String(tx.userId || '');
    const sourceKey = String(tx.sourceKey || '');
    const amount = Number(tx.amount || 0);
    const hash = String(tx.verificationHash || '');
    const pairKey = `${uid}::${sourceKey}`;
    const issues: string[] = [];

    if (seenPairs.has(pairKey)) {
      duplicateCount += 1;
      issues.push('Duplicate sourceKey for user');
    }
    seenPairs.add(pairKey);

    if (!isValidCanonicalXpSourceKey(sourceKey)) {
      issues.push('Non-canonical sourceKey');
    } else {
      const maxCap = resolveAuthoritativeMaxXp(sourceKey);
      if (!Number.isFinite(amount) || amount <= 0 || amount > maxCap) {
        issues.push(`Amount ${amount} exceeds authoritative cap (${maxCap} XP)`);
      }
    }

    if (hash) {
      if (verifyXpReceipt({ uid, sourceKey, amount, verificationHash: hash })) {
        verifiedCount += 1;
      } else {
        unverifiedCount += 1;
        issues.push('Invalid HMAC receipt signature');
      }
    } else {
      unverifiedCount += 1;
    }

    if (issues.length > 0) {
      anomalies.push({ id, userId: uid, sourceKey, amount, issues });
    }
  }

  return {
    auditedCount: txs.length,
    verifiedCount,
    unverifiedCount,
    duplicateCount,
    anomalyCount: anomalies.length,
    anomalies,
  };
}

const MAX_CONCURRENT_GRADES = 6;
const MAX_QUEUED_GRADES = 18;
let activeGrades = 0;
const gradeWaitQueue: Array<() => void> = [];

async function acquireGradeSlot(): Promise<boolean> {
  if (activeGrades < MAX_CONCURRENT_GRADES) {
    activeGrades += 1;
    return true;
  }
  if (gradeWaitQueue.length >= MAX_QUEUED_GRADES) {
    return false;
  }
  await new Promise<void>((resolve) => {
    gradeWaitQueue.push(resolve);
  });
  activeGrades += 1;
  return true;
}

function releaseGradeSlot(): void {
  activeGrades = Math.max(0, activeGrades - 1);
  const next = gradeWaitQueue.shift();
  if (next) next();
}

const PYTHON_SANDBOX_RUNNER = `
import sys, io, json, ast, traceback, builtins, resource

try:
    resource.setrlimit(resource.RLIMIT_CPU, (3, 3))
    resource.setrlimit(resource.RLIMIT_FSIZE, (0, 0))
    resource.setrlimit(resource.RLIMIT_AS, (256 * 1024 * 1024, 256 * 1024 * 1024))
    resource.setrlimit(resource.RLIMIT_NOFILE, (64, 64))
except Exception:
    pass

ALLOWED_MODULES = {
    'math', 'statistics', 're', 'json', 'datetime', 'collections', 'itertools',
    'functools', 'string', 'random', 'secrets', 'hmac', 'heapq', 'bisect', 'sqlite3', 'decimal',
    'fractions', 'typing', 'dataclasses', 'enum', 'copy', 'operator', 'csv',
    'io', 'hashlib', 'base64', 'ast', 'time', 'abc', 'numbers', 'types',
    'calendar', 'textwrap', 'unicodedata', 'uuid', 'urllib.parse'
}

FORBIDDEN_DUNDERS = {
    '__subclasses__', '__globals__', '__builtins__', '__code__', '__closure__',
    '__import__', '__loader__', '__spec__', '__mro__', '__bases__', '__base__',
    '__getattribute__', '__setattr__', '__delattr__', '__reduce__', '__reduce_ex__',
    '__dict__', '__class__'
}

FORBIDDEN_NAMES = {'getattr', 'setattr', 'delattr', 'vars', 'globals', 'locals'}

_real_import = builtins.__import__
def _safe_import(name, globals=None, locals=None, fromlist=(), level=0):
    root = name.split('.')[0]
    if name not in ALLOWED_MODULES and root not in ALLOWED_MODULES:
        raise ImportError(f"Module '{name}' is blocked in the trusted assessment sandbox.")
    return _real_import(name, globals, locals, fromlist, level)

raw_input = sys.stdin.read()
payload = json.loads(raw_input)
user_code = payload.get('code', '')
stdin_lines = payload.get('stdinLines', [])
test_cases = payload.get('testCases', [])

def _make_input_fn(lines):
    queue = list(lines)
    def _custom_input(prompt=""):
        if prompt:
            sys.stdout.write(str(prompt))
        if queue:
            return str(queue.pop(0))
        return ""
    return _custom_input

def _validate_user_ast(source):
    tree = ast.parse(source, filename='<submission>')
    for node in ast.walk(tree):
        if isinstance(node, ast.Attribute) and node.attr in FORBIDDEN_DUNDERS:
            raise PermissionError(f"Attribute '{node.attr}' is restricted in the assessment sandbox.")
        if isinstance(node, ast.Name) and (node.id in FORBIDDEN_DUNDERS or node.id in FORBIDDEN_NAMES):
            raise PermissionError(f"Identifier '{node.id}' is restricted in the assessment sandbox.")

safe_builtins = {}
BLOCKED_BUILTINS = {
    'open', 'exec', 'eval', 'compile', 'breakpoint', 'exit', 'quit', 'help',
    'input', '__import__', 'getattr', 'setattr', 'delattr', 'vars', 'globals', 'locals'
}
for k, v in builtins.__dict__.items():
    if k not in BLOCKED_BUILTINS:
        safe_builtins[k] = v
safe_builtins['__import__'] = _safe_import
safe_builtins['input'] = _make_input_fn(stdin_lines)

_orig_stdout = sys.stdout
_orig_stderr = sys.stderr
_buf_out = io.StringIO()
_buf_err = io.StringIO()
sys.stdout = _buf_out
sys.stderr = _buf_err

user_ns = {'__name__': '__main__', '__builtins__': safe_builtins}
user_error = None
try:
    _validate_user_ast(user_code)
    compiled = compile(user_code, '<submission>', 'exec')
    exec(compiled, user_ns)
except Exception:
    user_error = traceback.format_exc()

captured_stdout = _buf_out.getvalue()[:24000]
captured_stderr = _buf_err.getvalue()[:12000]
sys.stdout = _orig_stdout
sys.stderr = _orig_stderr

results = []
if user_error is not None:
    for tc in test_cases:
        results.append({
            'id': tc.get('id', ''),
            'name': tc.get('name', 'Test'),
            'hidden': bool(tc.get('hidden', False)),
            'passed': False,
            'message': 'Code raised a runtime or syntax error before unit tests could execute.'
        })
else:
    for tc in test_cases:
        tc_id = tc.get('id', '')
        tc_name = tc.get('name', 'Test')
        tc_hidden = bool(tc.get('hidden', False))
        tc_code = tc.get('testCode', '')
        tc_stdin = tc.get('stdin')

        if isinstance(tc_stdin, list) and len(tc_stdin) > 0:
            safe_builtins['input'] = _make_input_fn(tc_stdin)

        test_ns = dict(user_ns)
        test_ns['__STDOUT__'] = captured_stdout
        test_ns['__USER_CODE__'] = user_code

        _t_out = io.StringIO()
        _t_err = io.StringIO()
        sys.stdout = _t_out
        sys.stderr = _t_err
        try:
            exec(compile(tc_code, '<test>', 'exec'), test_ns)
            results.append({
                'id': tc_id,
                'name': tc_name,
                'hidden': tc_hidden,
                'passed': True,
                'message': 'Passed (Server-Verified)'
            })
        except AssertionError as ae:
            msg = str(ae).strip() or 'Assertion failed'
            results.append({
                'id': tc_id,
                'name': tc_name,
                'hidden': tc_hidden,
                'passed': False,
                'message': 'Hidden test case failed. Check edge cases and return values.' if tc_hidden else msg
            })
        except Exception as exc:
            results.append({
                'id': tc_id,
                'name': tc_name,
                'hidden': tc_hidden,
                'passed': False,
                'message': 'Hidden test case raised an exception.' if tc_hidden else f"{type(exc).__name__}: {exc}"
            })
        finally:
            sys.stdout = _orig_stdout
            sys.stderr = _orig_stderr

print(json.dumps({
    'stdout': captured_stdout,
    'stderr': captured_stderr,
    'error': user_error,
    'results': results
}))
`;

export async function gradePythonServerSide(req: ServerGradeRequest): Promise<ServerGradeResponse> {
  const started = Date.now();

  // Never execute untrusted submissions unless kernel network isolation is confirmed.
  // Some hosted containers deny unshare; failing closed is safer than running code on the host network.
  if (!UNSHARE_NET_AVAILABLE) {
    return {
      passed: false,
      passedCount: 0,
      totalCount: 0,
      results: [],
      stdout: '',
      stderr: '',
      error: 'Secure server grading is unavailable on this host because network namespace isolation is not supported. Use the browser-based Python runner instead.',
      executionMs: Date.now() - started,
      timedOut: false,
      runtime: 'server-python3',
      assessmentLabel: 'Secure Grading Unavailable',
      serverVerified: false,
    };
  }

  if (typeof req.code !== 'string' || req.code.length > MAX_CODE_CHARS) {
    return {
      passed: false,
      passedCount: 0,
      totalCount: 0,
      results: [],
      stdout: '',
      stderr: '',
      error: `Submitted code exceeds maximum allowed length (${MAX_CODE_CHARS} characters).`,
      executionMs: Date.now() - started,
      timedOut: false,
      runtime: 'server-python3',
      assessmentLabel: 'Validation Error',
      serverVerified: false,
    };
  }

  const resolved =
    Array.isArray(req.customTestCases) && req.customTestCases.length > 0
      ? { label: `Smart Exam · ${req.targetId}`, testCases: req.customTestCases }
      : resolveAuthoritativeAssessment({
          assessmentType: req.assessmentType,
          targetId: req.targetId,
          tier: req.tier,
        });

  if (!resolved) {
    return {
      passed: false,
      passedCount: 0,
      totalCount: 0,
      results: [],
      stdout: '',
      stderr: '',
      error: 'Unknown assessment target.',
      executionMs: Date.now() - started,
      timedOut: false,
      runtime: 'server-python3',
      assessmentLabel: 'Unknown Assessment',
      serverVerified: false,
    };
  }

  const stdinLines = Array.isArray(req.stdinLines)
    ? req.stdinLines.slice(0, 30).map((line) => String(line).slice(0, 500))
    : [];

  const slotAcquired = await acquireGradeSlot();
  if (!slotAcquired) {
    return {
      passed: false,
      passedCount: 0,
      totalCount: resolved.testCases.length,
      results: [],
      stdout: '',
      stderr: '',
      error: 'Server grading queue is temporarily saturated. Please retry in a few seconds.',
      executionMs: Date.now() - started,
      timedOut: false,
      runtime: 'server-python3',
      assessmentLabel: resolved.label,
      serverVerified: false,
    };
  }

  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cq-py-'));
  const cleanupWorkDir = () => {
    try {
      fs.rmSync(workDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors on already-removed directories
    }
  };

  try {
    return await new Promise<ServerGradeResponse>((resolve) => {
      const command = UNSHARE_NET_AVAILABLE ? 'unshare' : 'python3';
      const args = UNSHARE_NET_AVAILABLE
        ? ['--net', 'python3', '-I', '-S', '-c', PYTHON_SANDBOX_RUNNER]
        : ['-I', '-S', '-c', PYTHON_SANDBOX_RUNNER];

      const child = spawn(command, args, {
        shell: false,
        detached: true,
        cwd: workDir,
        stdio: ['pipe', 'pipe', 'pipe'],
        env: {
          PYTHONIOENCODING: 'utf-8',
          PYTHONDONTWRITEBYTECODE: '1',
          HOME: workDir,
          TMPDIR: workDir,
        },
      });

      const killProcessGroup = () => {
        if (child.pid) {
          try {
            process.kill(-child.pid, 'SIGKILL');
            return;
          } catch {
            // Fall through to single-process kill if already exited
          }
        }
        try {
          child.kill('SIGKILL');
        } catch {
          // Process already exited
        }
      };

      let stdoutBuf = '';
      let stderrBuf = '';
      let finished = false;

      const timer = setTimeout(() => {
        if (finished) return;
        finished = true;
        killProcessGroup();
        resolve({
          passed: false,
          passedCount: 0,
          totalCount: resolved.testCases.length,
          results: resolved.testCases.map((tc) => ({
            id: tc.id,
            name: tc.name,
            hidden: Boolean(tc.hidden),
            passed: false,
            message: 'Server execution timed out (4.5s limit). Check for infinite loops.',
          })),
          stdout: stdoutBuf.slice(0, MAX_OUTPUT_CHARS),
          stderr: stderrBuf.slice(0, 4000),
          error: 'TimeoutError: Server-side grading exceeded the 4.5-second CPU limit.',
          executionMs: Date.now() - started,
          timedOut: true,
          runtime: 'server-python3',
          assessmentLabel: resolved.label,
          serverVerified: true,
        });
      }, SERVER_EXECUTION_TIMEOUT_MS);

      child.stdout.on('data', (chunk: Buffer) => {
        if (stdoutBuf.length < MAX_OUTPUT_CHARS * 2) {
          stdoutBuf += chunk.toString('utf8');
        }
      });

      child.stderr.on('data', (chunk: Buffer) => {
        if (stderrBuf.length < 8000) {
          stderrBuf += chunk.toString('utf8');
        }
      });

      child.on('error', (err) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        killProcessGroup();
        resolve({
          passed: false,
          passedCount: 0,
          totalCount: resolved.testCases.length,
          results: [],
          stdout: '',
          stderr: '',
          error: `Server Python runtime unavailable: ${err.message}`,
          executionMs: Date.now() - started,
          timedOut: false,
          runtime: 'server-python3',
          assessmentLabel: resolved.label,
          serverVerified: false,
        });
      });

      child.on('close', () => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        killProcessGroup();
        const executionMs = Date.now() - started;

        try {
          const parsed = JSON.parse(stdoutBuf.trim()) as {
            stdout: string;
            stderr: string;
            error: string | null;
            results: UnitTestResult[];
          };
          const results = Array.isArray(parsed.results) ? parsed.results : [];
          const passedCount = results.filter((r) => r.passed).length;
          const totalCount = results.length;
          const passed = !parsed.error && totalCount > 0 && passedCount === totalCount;
          const verifiedAt = new Date().toISOString();

          const verificationSignature = passed
            ? signAssessmentProof({
                uid: req.uid || 'anonymous',
                assessmentType: req.assessmentType,
                targetId: req.targetId,
                tier: req.tier,
                passedCount,
                totalCount,
                verifiedAt,
              })
            : undefined;

          resolve({
            passed,
            passedCount,
            totalCount,
            results,
            stdout: (parsed.stdout || '').slice(0, MAX_OUTPUT_CHARS),
            stderr: (parsed.stderr || '').slice(0, 8000),
            error: parsed.error || null,
            executionMs,
            timedOut: false,
            runtime: 'server-python3',
            assessmentLabel: resolved.label,
            serverVerified: true,
            verificationSignature,
            verifiedAt,
          });
        } catch {
          resolve({
            passed: false,
            passedCount: 0,
            totalCount: resolved.testCases.length,
            results: [],
            stdout: '',
            stderr: stderrBuf.slice(0, 4000),
            error: stderrBuf.trim() || 'Unexpected server grader response.',
            executionMs,
            timedOut: false,
            runtime: 'server-python3',
            assessmentLabel: resolved.label,
            serverVerified: false,
          });
        }
      });

      const inputPayload = JSON.stringify({
        code: req.code,
        stdinLines,
        testCases: resolved.testCases,
      });
      child.stdin.write(inputPayload);
      child.stdin.end();
    });
  } finally {
    cleanupWorkDir();
    releaseGradeSlot();
  }
}
