import type { UnitTestCase, UnitTestResult } from '../types';

export type SandboxRuntimeStatus = 'idle' | 'warming' | 'ready' | 'loading-package' | 'error';

export interface PythonRunResult {
  stdout: string;
  stderr: string;
  error: string | null;
  executionMs: number;
  timedOut: boolean;
  runtime: 'pyodide-worker' | 'fallback';
  loadedPackages?: string[];
}

export interface ChallengeValidationResult extends PythonRunResult {
  passed: boolean;
  expectedOutput: string;
  actualOutput: string;
}

export interface UnitTestSuiteResult extends PythonRunResult {
  passed: boolean;
  passedCount: number;
  totalCount: number;
  results: UnitTestResult[];
}

const EXECUTION_TIMEOUT_MS = 6000;
const PACKAGE_LOAD_TIMEOUT_MS = 28000;
const MAX_OUTPUT_CHARS = 32000;
const SUPPORTED_SCIENTIFIC_PACKAGES = ['numpy', 'pandas'] as const;

export function detectRequestedPackages(code: string): string[] {
  const needed: string[] = [];
  for (const pkg of SUPPORTED_SCIENTIFIC_PACKAGES) {
    const pattern = new RegExp(`(^|\\n)\\s*(import\\s+${pkg}\\b|from\\s+${pkg}\\b)`, 'm');
    if (pattern.test(code)) {
      needed.push(pkg);
    }
  }
  return needed;
}

export function codeUsesInput(code: string): boolean {
  return /(^|[^A-Za-z0-9_])input\s*\(/.test(code);
}

export function normalizePythonOutput(s: string): string {
  return s
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();
}

const WORKER_SCRIPT = `
let pyodideReady = null;
let pyodide = null;
const loadedPackages = new Set();

async function initPyodide() {
  if (pyodide) return pyodide;
  if (!pyodideReady) {
    pyodideReady = (async () => {
      importScripts("https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js");
      const py = await loadPyodide({
        indexURL: "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/"
      });
      pyodide = py;
      return py;
    })();
  }
  return pyodideReady;
}

async function ensurePackages(py, packages) {
  const toLoad = (packages || []).filter((p) => !loadedPackages.has(p));
  if (toLoad.length === 0) return [];
  self.postMessage({ type: "status", status: "loading-package", packages: toLoad });
  await py.loadPackage(toLoad);
  toLoad.forEach((p) => loadedPackages.add(p));
  self.postMessage({ type: "status", status: "ready", packages: Array.from(loadedPackages) });
  return toLoad;
}

self.onmessage = async (event) => {
  const data = event.data || {};
  const { id, action, code, stdinLines, packages, testCases } = data;
  const started = performance.now();

  try {
    const py = await initPyodide();

    if (action === "warmup") {
      self.postMessage({
        id,
        type: "warmup-done",
        ready: true,
        executionMs: Math.round(performance.now() - started)
      });
      return;
    }

    await ensurePackages(py, packages || []);

    py.globals.set("__USER_CODE__", code || "");
    py.globals.set("__STDIN_LINES__", Array.isArray(stdinLines) ? stdinLines : []);

    if (action === "run-tests") {
      py.globals.set("__TEST_CASES__", Array.isArray(testCases) ? testCases : []);
      const testRunner = \`
import sys, io, traceback, builtins, json

_orig_stdout = sys.stdout
_orig_stderr = sys.stderr
_orig_input = builtins.input

def _make_input_fn(lines):
    _queue = list(lines)
    def _custom_input(prompt=""):
        if prompt:
            sys.stdout.write(str(prompt))
        if _queue:
            val = str(_queue.pop(0))
            sys.stdout.write(val + "\\\\n")
            return val
        raise EOFError("input() requested more values than provided in the Input panel.")
    return _custom_input

_stdout_buf = io.StringIO()
_stderr_buf = io.StringIO()
_exec_error = None

sys.stdout = _stdout_buf
sys.stderr = _stderr_buf
builtins.input = _make_input_fn(list(__STDIN_LINES__))

_sandbox_globals = {"__name__": "__main__"}
try:
    exec(__USER_CODE__, _sandbox_globals)
except Exception:
    _exec_error = traceback.format_exc()
finally:
    sys.stdout = _orig_stdout
    sys.stderr = _orig_stderr
    builtins.input = _orig_input

_captured_stdout = _stdout_buf.getvalue()[:32000]
_captured_stderr = _stderr_buf.getvalue()[:16000]
_results = []

for _tc in list(__TEST_CASES__):
    _tc_id = str(_tc.get("id", ""))
    _tc_name = str(_tc.get("name", "Test Case"))
    _tc_hidden = bool(_tc.get("hidden", False))
    _tc_code = str(_tc.get("testCode", ""))
    _tc_stdin = _tc.get("stdin", None)

    if _exec_error is not None:
        _results.append({
            "id": _tc_id,
            "name": _tc_name,
            "hidden": _tc_hidden,
            "passed": False,
            "message": "Your program raised an error before tests could execute."
        })
        continue

    try:
        if _tc_stdin is not None:
            _re_stdout = io.StringIO()
            _re_globals = {"__name__": "__main__"}
            sys.stdout = _re_stdout
            builtins.input = _make_input_fn(list(_tc_stdin))
            try:
                exec(__USER_CODE__, _re_globals)
            finally:
                sys.stdout = _orig_stdout
                builtins.input = _orig_input
            _test_env = dict(_re_globals)
            _test_env["__STDOUT__"] = _re_stdout.getvalue().strip()
        else:
            _test_env = dict(_sandbox_globals)
            _test_env["__STDOUT__"] = _captured_stdout.strip()

        _t_out = io.StringIO()
        sys.stdout = _t_out
        try:
            exec(_tc_code, _test_env)
        finally:
            sys.stdout = _orig_stdout

        _results.append({
            "id": _tc_id,
            "name": _tc_name,
            "hidden": _tc_hidden,
            "passed": True,
            "message": "Passed"
        })
    except AssertionError as _ae:
        _msg = str(_ae).strip()
        if _tc_hidden:
            _msg = "Hidden test assertion failed. Check edge cases and avoid hardcoded outputs."
        elif not _msg:
            _msg = "Assertion failed — output or return value did not satisfy test criteria."
        _results.append({
            "id": _tc_id,
            "name": _tc_name,
            "hidden": _tc_hidden,
            "passed": False,
            "message": _msg
        })
    except Exception as _ex:
        _msg = "Hidden test encountered a runtime error." if _tc_hidden else f"{type(_ex).__name__}: {_ex}"
        _results.append({
            "id": _tc_id,
            "name": _tc_name,
            "hidden": _tc_hidden,
            "passed": False,
            "message": _msg
        })

json.dumps({
    "stdout": _captured_stdout,
    "stderr": _captured_stderr,
    "error": _exec_error,
    "results": _results
})
\`;
      const jsonStr = await py.runPythonAsync(testRunner);
      const parsed = JSON.parse(jsonStr);
      self.postMessage({
        id,
        stdout: parsed.stdout || "",
        stderr: parsed.stderr || "",
        error: parsed.error || null,
        results: parsed.results || [],
        loadedPackages: Array.from(loadedPackages),
        executionMs: Math.round(performance.now() - started),
        runtime: "pyodide-worker"
      });
      return;
    }

    const runner = \`
import sys, io, traceback, builtins

_stdout_buf = io.StringIO()
_stderr_buf = io.StringIO()
_orig_stdout = sys.stdout
_orig_stderr = sys.stderr
_orig_input = builtins.input
_exec_error = None

_queue = list(__STDIN_LINES__)
def _custom_input(prompt=""):
    if prompt:
        sys.stdout.write(str(prompt))
    if _queue:
        val = str(_queue.pop(0))
        sys.stdout.write(val + "\\\\n")
        return val
    raise EOFError("Program called input() but no more lines were provided in the Interactive Input panel.")

sys.stdout = _stdout_buf
sys.stderr = _stderr_buf
builtins.input = _custom_input

_sandbox_globals = {"__name__": "__main__"}
try:
    exec(__USER_CODE__, _sandbox_globals)
except Exception:
    _exec_error = traceback.format_exc()
finally:
    sys.stdout = _orig_stdout
    sys.stderr = _orig_stderr
    builtins.input = _orig_input

(_stdout_buf.getvalue()[:32000], _stderr_buf.getvalue()[:16000], _exec_error)
\`;
    const resultProxy = await py.runPythonAsync(runner);
    const [stdout, stderr, execError] = resultProxy.toJs();
    resultProxy.destroy();
    self.postMessage({
      id,
      stdout: stdout || "",
      stderr: stderr || "",
      error: execError || null,
      loadedPackages: Array.from(loadedPackages),
      executionMs: Math.round(performance.now() - started),
      runtime: "pyodide-worker"
    });
  } catch (err) {
    self.postMessage({
      id,
      stdout: "",
      stderr: "",
      error: err && err.message ? err.message : String(err),
      results: [],
      loadedPackages: Array.from(loadedPackages),
      executionMs: Math.round(performance.now() - started),
      runtime: "pyodide-worker"
    });
  }
};
`;

type StatusListener = (status: SandboxRuntimeStatus, detail?: string) => void;

class IsolatedPythonSandbox {
  private worker: Worker | null = null;
  private workerUrl: string | null = null;
  private isWarm = false;
  private reqCounter = 0;
  private status: SandboxRuntimeStatus = 'idle';
  private statusDetail = '';
  private listeners = new Set<StatusListener>();
  private warmingPromise: Promise<void> | null = null;

  private setStatus(status: SandboxRuntimeStatus, detail = '') {
    this.status = status;
    this.statusDetail = detail;
    this.listeners.forEach((fn) => fn(status, detail));
  }

  getStatus(): { status: SandboxRuntimeStatus; detail: string } {
    return { status: this.status, detail: this.statusDetail };
  }

  subscribeStatus(listener: StatusListener): () => void {
    this.listeners.add(listener);
    listener(this.status, this.statusDetail);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private ensureWorker(): Worker {
    if (!this.worker) {
      const blob = new Blob([WORKER_SCRIPT], { type: 'application/javascript' });
      this.workerUrl = URL.createObjectURL(blob);
      this.worker = new Worker(this.workerUrl);
      this.worker.addEventListener('message', (event: MessageEvent) => {
        if (event.data?.type === 'status') {
          const st = event.data.status as SandboxRuntimeStatus;
          const pkgs = Array.isArray(event.data.packages) ? event.data.packages.join(', ') : '';
          this.setStatus(st, st === 'loading-package' ? `Loading ${pkgs}...` : pkgs);
        }
      });
    }
    return this.worker;
  }

  private terminateAndReset() {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    if (this.workerUrl) {
      URL.revokeObjectURL(this.workerUrl);
      this.workerUrl = null;
    }
    this.isWarm = false;
    this.warmingPromise = null;
    this.setStatus('idle');
  }

  warmUp(): Promise<void> {
    if (this.isWarm) return Promise.resolve();
    if (this.warmingPromise) return this.warmingPromise;

    this.setStatus('warming', 'Initializing CPython 3.12 WebAssembly...');
    const worker = this.ensureWorker();
    const id = ++this.reqCounter;

    this.warmingPromise = new Promise<void>((resolve) => {
      const timer = window.setTimeout(() => {
        worker.removeEventListener('message', onMsg);
        this.warmingPromise = null;
        resolve();
      }, 25000);

      const onMsg = (event: MessageEvent) => {
        if (event.data?.id !== id) return;
        window.clearTimeout(timer);
        worker.removeEventListener('message', onMsg);
        this.isWarm = true;
        this.setStatus('ready', 'CPython 3.12 ready');
        resolve();
      };

      worker.addEventListener('message', onMsg);
      worker.postMessage({ id, action: 'warmup' });
    });

    return this.warmingPromise;
  }

  async run(code: string, stdinLines: string[] = []): Promise<PythonRunResult> {
    if (code.length > 25000) {
      return {
        stdout: '',
        stderr: '',
        error: 'Code exceeds maximum allowed length (25,000 characters).',
        executionMs: 0,
        timedOut: false,
        runtime: 'pyodide-worker',
      };
    }

    const started = performance.now();
    const packages = detectRequestedPackages(code);
    const worker = this.ensureWorker();
    const id = ++this.reqCounter;
    const timeoutMs =
      packages.length > 0 ? PACKAGE_LOAD_TIMEOUT_MS : this.isWarm ? EXECUTION_TIMEOUT_MS : 22000;

    return new Promise<PythonRunResult>((resolve) => {
      let settled = false;

      const timer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        this.terminateAndReset();
        resolve({
          stdout: '',
          stderr: '',
          error: `Execution timed out after ${Math.round(timeoutMs / 1000)}s. Check for infinite loops or unbounded recursion.`,
          executionMs: Math.round(performance.now() - started),
          timedOut: true,
          runtime: 'pyodide-worker',
        });
      }, timeoutMs);

      const handleMessage = (event: MessageEvent) => {
        if (event.data?.id !== id || settled) return;
        settled = true;
        window.clearTimeout(timer);
        worker.removeEventListener('message', handleMessage);
        worker.removeEventListener('error', handleError);
        this.isWarm = true;
        this.setStatus('ready', 'CPython 3.12 ready');
        resolve({
          stdout: String(event.data.stdout ?? '').slice(0, MAX_OUTPUT_CHARS),
          stderr: String(event.data.stderr ?? '').slice(0, MAX_OUTPUT_CHARS),
          error: event.data.error ?? null,
          executionMs: event.data.executionMs ?? Math.round(performance.now() - started),
          timedOut: false,
          runtime: 'pyodide-worker',
          loadedPackages: event.data.loadedPackages || [],
        });
      };

      const handleError = (err: ErrorEvent) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        worker.removeEventListener('message', handleMessage);
        worker.removeEventListener('error', handleError);
        this.terminateAndReset();
        this.setStatus('error', 'Runtime failed to load');
        resolve({
          stdout: '',
          stderr: '',
          error: `Sandbox worker error: ${err.message || 'Unable to load CPython WebAssembly runtime. Check your network connection.'}`,
          executionMs: Math.round(performance.now() - started),
          timedOut: false,
          runtime: 'fallback',
        });
      };

      worker.addEventListener('message', handleMessage);
      worker.addEventListener('error', handleError);
      worker.postMessage({ id, action: 'run', code, stdinLines, packages });
    });
  }

  async runUnitTests(
    code: string,
    testCases: UnitTestCase[],
    stdinLines: string[] = []
  ): Promise<UnitTestSuiteResult> {
    if (code.length > 25000) {
      return {
        stdout: '',
        stderr: '',
        error: 'Code exceeds maximum allowed length (25,000 characters).',
        executionMs: 0,
        timedOut: false,
        runtime: 'pyodide-worker',
        passed: false,
        passedCount: 0,
        totalCount: testCases.length,
        results: [],
      };
    }

    const started = performance.now();
    const packages = detectRequestedPackages(code);
    const worker = this.ensureWorker();
    const id = ++this.reqCounter;
    const timeoutMs =
      packages.length > 0 ? PACKAGE_LOAD_TIMEOUT_MS : this.isWarm ? EXECUTION_TIMEOUT_MS + 2000 : 24000;

    return new Promise<UnitTestSuiteResult>((resolve) => {
      let settled = false;

      const timer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        this.terminateAndReset();
        resolve({
          stdout: '',
          stderr: '',
          error: `Test suite timed out after ${Math.round(timeoutMs / 1000)}s. Check for infinite loops.`,
          executionMs: Math.round(performance.now() - started),
          timedOut: true,
          runtime: 'pyodide-worker',
          passed: false,
          passedCount: 0,
          totalCount: testCases.length,
          results: testCases.map((tc) => ({
            id: tc.id,
            name: tc.name,
            hidden: Boolean(tc.hidden),
            passed: false,
            message: 'Execution timed out.',
          })),
        });
      }, timeoutMs);

      const handleMessage = (event: MessageEvent) => {
        if (event.data?.id !== id || settled) return;
        settled = true;
        window.clearTimeout(timer);
        worker.removeEventListener('message', handleMessage);
        worker.removeEventListener('error', handleError);
        this.isWarm = true;
        this.setStatus('ready', 'CPython 3.12 ready');

        const results: UnitTestResult[] = Array.isArray(event.data.results) ? event.data.results : [];
        const passedCount = results.filter((r) => r.passed).length;
        const allPassed = !event.data.error && results.length > 0 && passedCount === results.length;

        resolve({
          stdout: String(event.data.stdout ?? '').slice(0, MAX_OUTPUT_CHARS),
          stderr: String(event.data.stderr ?? '').slice(0, MAX_OUTPUT_CHARS),
          error: event.data.error ?? null,
          executionMs: event.data.executionMs ?? Math.round(performance.now() - started),
          timedOut: false,
          runtime: 'pyodide-worker',
          loadedPackages: event.data.loadedPackages || [],
          passed: allPassed,
          passedCount,
          totalCount: results.length || testCases.length,
          results,
        });
      };

      const handleError = (err: ErrorEvent) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        worker.removeEventListener('message', handleMessage);
        worker.removeEventListener('error', handleError);
        this.terminateAndReset();
        resolve({
          stdout: '',
          stderr: '',
          error: `Sandbox worker error: ${err.message || 'Unable to load CPython WebAssembly runtime.'}`,
          executionMs: Math.round(performance.now() - started),
          timedOut: false,
          runtime: 'fallback',
          passed: false,
          passedCount: 0,
          totalCount: testCases.length,
          results: [],
        });
      };

      worker.addEventListener('message', handleMessage);
      worker.addEventListener('error', handleError);
      worker.postMessage({
        id,
        action: 'run-tests',
        code,
        stdinLines,
        packages,
        testCases,
      });
    });
  }

  async validateChallenge(
    code: string,
    expectedOutput: string,
    stdinLines: string[] = []
  ): Promise<ChallengeValidationResult> {
    const res = await this.run(code, stdinLines);
    const actualNorm = normalizePythonOutput(res.stdout);
    const expectedNorm = normalizePythonOutput(expectedOutput);
    const passed = !res.error && !res.timedOut && actualNorm === expectedNorm;

    return {
      ...res,
      passed,
      expectedOutput: expectedNorm,
      actualOutput: actualNorm,
    };
  }
}

export const pythonSandbox = new IsolatedPythonSandbox();
