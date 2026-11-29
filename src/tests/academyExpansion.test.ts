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

import { BEGINNER_ROADMAP_30 } from '../data/beginnerRoadmap30';
import { BASE_CURRICULUM } from '../data/curriculum';
import { PRACTICE_CHALLENGES } from '../data/practiceArena';
import { ALL_PROJECT_LAB_ITEMS, BASE_PROJECT_LAB_ITEMS } from '../data/projectLab';
import { PYTHON_CAREER_FIELDS } from '../data/pythonCareers';
import { PYTHON_FROM_ZERO_LESSONS, PYTHON_FROM_ZERO_LEVELS } from '../data/pythonFromZero';
import { PYTHON_MASTERY_TOPICS } from '../data/pythonMastery';
import { EXPANDED_PROJECT_LAB_ITEMS } from '../data/pythonMiniProjects';
import { PYTHON_RESOURCES } from '../data/pythonResources';
import { gradePythonServerSide } from '../lib/serverGrader';

function runBatchPythonChecks(
  items: { label: string; code: string; tests?: string[] }[]
): { checked: number; errors: string[] } {
  const runner = `
import json, sys, traceback

items = json.loads(sys.stdin.read())
errors = []

for item in items:
    ns = {}
    try:
        exec(compile(item["code"], item["label"], "exec"), ns, ns)
        for idx, tcode in enumerate(item.get("tests") or []):
            exec(compile(tcode, f'{item["label"]}::test_{idx}', "exec"), ns, ns)
    except Exception as exc:
        errors.append(f'{item["label"]}: {type(exc).__name__}: {exc}')

print(json.dumps({"checked": len(items), "errors": errors}))
`;
  const proc = spawnSync('python3', ['-I', '-c', runner], {
    input: JSON.stringify(items),
    encoding: 'utf8',
    timeout: 25000,
  });
  if (proc.status !== 0) {
    throw new Error(`Python batch runner failed (status ${proc.status}): ${proc.stderr || proc.stdout}`);
  }
  const lines = proc.stdout.trim().split('\n');
  return JSON.parse(lines[lines.length - 1]) as { checked: number; errors: string[] };
}

const EXPANDED_PROJECT_SOLUTIONS: Record<string, string> = {
  'mini-number-guessing-engine': `def evaluate_guess(secret, guess, low=1, high=100):
    if guess < low or guess > high:
        return "Out of range"
    if guess < secret:
        return "Too low"
    if guess > secret:
        return "Too high"
    return "Correct"

def run_game(secret, guesses, low=1, high=100):
    hints = []
    won = False
    for g in guesses:
        hint = evaluate_guess(secret, g, low, high)
        hints.append(hint)
        if hint == "Correct":
            won = True
            break
    return {"won": won, "attempts": len(hints), "hints": hints}`,

  'mini-leap-year-calendar': `def is_leap_year(year):
    return (year % 400 == 0) or (year % 4 == 0 and year % 100 != 0)

def days_in_month(year, month):
    if not isinstance(month, int) or month < 1 or month > 12:
        raise ValueError("month must be 1..12")
    table = [31, 29 if is_leap_year(year) else 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    return table[month - 1]`,

  'mini-rock-paper-scissors': `BEATS = {
    "rock": "scissors",
    "paper": "rock",
    "scissors": "paper",
}

def judge_round(p1, p2):
    a = p1.strip().lower()
    b = p2.strip().lower()
    if a not in BEATS or b not in BEATS:
        raise ValueError("Invalid move")
    if a == b:
        return "tie"
    return "p1" if BEATS[a] == b else "p2"

def score_match(rounds):
    tally = {"p1": 0, "p2": 0, "tie": 0}
    for p1, p2 in rounds:
        tally[judge_round(p1, p2)] += 1
    return tally`,

  'mini-password-generator': `import secrets
import string

SYMBOLS = "!@#$%&*?"

def generate_password(length=12):
    if length < 8:
        raise ValueError("Password length must be at least 8")
    chars = [
        secrets.choice(string.ascii_lowercase),
        secrets.choice(string.ascii_uppercase),
        secrets.choice(string.digits),
        secrets.choice(SYMBOLS),
    ]
    pool = string.ascii_lowercase + string.ascii_uppercase + string.digits + SYMBOLS
    chars.extend(secrets.choice(pool) for _ in range(length - 4))
    secrets.SystemRandom().shuffle(chars)
    return "".join(chars)

def check_strength(pw):
    return (
        len(pw) >= 8
        and any(c in string.ascii_lowercase for c in pw)
        and any(c in string.ascii_uppercase for c in pw)
        and any(c in string.digits for c in pw)
        and any(c in SYMBOLS for c in pw)
    )`,

  'mini-json-csv-converter': `import csv
import io
import json

def json_to_csv(raw_json):
    data = json.loads(raw_json)
    if not data:
        return ""
    headers = sorted({k for row in data for k in row.keys()})
    buf = io.StringIO()
    writer = csv.DictWriter(buf, fieldnames=headers, restval="", lineterminator="\\n")
    writer.writeheader()
    for row in data:
        writer.writerow(row)
    return buf.getvalue()`,

  'mini-tictactoe-minimax': `WIN_LINES = [
    (0, 1, 2), (3, 4, 5), (6, 7, 8),
    (0, 3, 6), (1, 4, 7), (2, 5, 8),
    (0, 4, 8), (2, 4, 6),
]

def check_winner(board):
    for a, b, c in WIN_LINES:
        if board[a] and board[a] == board[b] == board[c]:
            return board[a]
    if "" not in board:
        return "draw"
    return None

def choose_best_move(board, ai_mark="O"):
    human_mark = "X" if ai_mark == "O" else "O"
    b = list(board)

    def minimax(is_max, depth):
        w = check_winner(b)
        if w == ai_mark:
            return 10 - depth
        if w == human_mark:
            return depth - 10
        if w == "draw":
            return 0
        if is_max:
            best = -999
            for i in range(9):
                if b[i] == "":
                    b[i] = ai_mark
                    best = max(best, minimax(False, depth + 1))
                    b[i] = ""
            return best
        best = 999
        for i in range(9):
            if b[i] == "":
                b[i] = human_mark
                best = min(best, minimax(True, depth + 1))
                b[i] = ""
        return best

    best_score = -999
    best_idx = None
    for i in range(9):
        if b[i] == "":
            b[i] = ai_mark
            score = minimax(False, 0)
            b[i] = ""
            if score > best_score:
                best_score = score
                best_idx = i
    return best_idx`,

  'pbl-conway-game-of-life': `def count_neighbors(grid, r, c):
    rows, cols = len(grid), len(grid[0])
    total = 0
    for dr in (-1, 0, 1):
        for dc in (-1, 0, 1):
            if dr == 0 and dc == 0:
                continue
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols:
                total += grid[nr][nc]
    return total

def next_generation(grid):
    rows, cols = len(grid), len(grid[0])
    out = [[0] * cols for _ in range(rows)]
    for r in range(rows):
        for c in range(cols):
            n = count_neighbors(grid, r, c)
            if grid[r][c] == 1:
                out[r][c] = 1 if n in (2, 3) else 0
            else:
                out[r][c] = 1 if n == 3 else 0
    return out`,

  'pbl-mini-blockchain': `import hashlib
import json

def compute_hash(index, data, prev_hash):
    payload = json.dumps({"index": index, "data": data, "prev_hash": prev_hash}, sort_keys=True)
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()

class MiniBlockchain:
    def __init__(self):
        self.chain = []
        genesis_hash = compute_hash(0, "Genesis", "0")
        self.chain.append({"index": 0, "data": "Genesis", "prev_hash": "0", "hash": genesis_hash})

    def add_block(self, data):
        idx = len(self.chain)
        prev = self.chain[-1]["hash"]
        block = {"index": idx, "data": data, "prev_hash": prev, "hash": compute_hash(idx, data, prev)}
        self.chain.append(block)
        return block

    def is_valid(self):
        for i, block in enumerate(self.chain):
            expected = compute_hash(block["index"], block["data"], block["prev_hash"])
            if block["hash"] != expected:
                return False
            if i > 0 and block["prev_hash"] != self.chain[i - 1]["hash"]:
                return False
        return True`,
};

const ZERO_LESSON_SOLUTIONS: Record<string, string> = {
  'zero-l1-01': `def welcome_learner(name):\n    return f"Welcome to Python, {name}!"`,
  'zero-l1-02': `def format_badge(username, score):\n    return f"{username}: {score} pts"`,
  'zero-l2-01': `def build_profile():\n    return {"name": "Nadia", "age": 20, "gpa": 3.85, "is_beginner": True}`,
  'zero-l2-02': `def split_bill(bill_text, tip_percent_text, diners_text):\n    return round((float(bill_text) * (1 + float(tip_percent_text) / 100)) / int(diners_text), 2)`,
  'zero-l3-01': `def can_ride(height_cm, has_adult):\n    return height_cm >= 120 or (height_cm >= 100 and bool(has_adult))`,
  'zero-l3-02': `def shipping_cost(weight_kg, is_express=False):\n    if weight_kg <= 0:\n        return 0\n    if weight_kg <= 2:\n        base = 5\n    elif weight_kg <= 10:\n        base = 12\n    else:\n        base = 25\n    return base + (10 if is_express else 0)`,
  'zero-l4-01': `def sum_multiples(limit, factor):\n    total = 0\n    for n in range(1, limit + 1):\n        if n % factor == 0:\n            total += n\n    return total`,
  'zero-l4-02': `def collect_until_stop(items):\n    result = []\n    for x in items:\n        if x == 0:\n            break\n        if x < 0:\n            continue\n        result.append(x)\n    return result`,
  'zero-l5-01': `def top_three(scores):\n    return tuple(sorted(scores, reverse=True)[:3])`,
  'zero-l5-02': `def merge_stock(warehouse_a, warehouse_b):\n    merged = dict(warehouse_a)\n    for item, qty in warehouse_b.items():\n        merged[item] = merged.get(item, 0) + qty\n    return merged`,
  'zero-l6-01': `def apply_discount(price, discount_pct=10):\n    pct = max(0, min(100, discount_pct))\n    return round(price * (1 - pct / 100), 2)`,
  'zero-l6-02': `from statistics import mean\ndef rank_and_average(records):\n    if not records:\n        return {"ranking": [], "average": 0.0}\n    ordered = sorted(records, key=lambda r: (-r["score"], r["name"]))\n    return {"ranking": [r["name"] for r in ordered], "average": round(mean(r["score"] for r in records), 2)}`,
  'zero-l7-01': `import json\ndef sum_json_expenses(json_text):\n    try:\n        data = json.loads(json_text)\n    except (json.JSONDecodeError, TypeError):\n        return 0.0\n    if not isinstance(data, list):\n        return 0.0\n    total = 0.0\n    for entry in data:\n        if isinstance(entry, dict) and isinstance(entry.get("amount"), (int, float)):\n            total += float(entry["amount"])\n    return round(total, 2)`,
  'zero-l7-02': `class Student:\n    def __init__(self, name):\n        self.name = name\n        self._scores = []\n    def add_score(self, score):\n        if score < 0 or score > 100:\n            raise ValueError("Invalid score")\n        self._scores.append(score)\n    def average(self):\n        return round(sum(self._scores) / len(self._scores), 1) if self._scores else 0.0\nclass HonorsStudent(Student):\n    def is_honors(self):\n        return self.average() >= 90`,
  'zero-l8-01': `def squares_up_to(n):\n    for i in range(1, n + 1):\n        yield i * i\ndef strip_result(fn):\n    def wrapper(*args, **kwargs):\n        return fn(*args, **kwargs).strip()\n    return wrapper`,
  'zero-l8-02': `def validate_api_payload(method, payload=None):\n    verb = str(method).upper().strip()\n    if verb == "GET":\n        return (200, {"ok": True})\n    if verb == "POST":\n        if isinstance(payload, dict) and isinstance(payload.get("title"), str) and payload["title"].strip():\n            return (201, {"ok": True, "title": payload["title"].strip()})\n        return (400, {"error": "title required"})\n    return (405, {"error": "Method not allowed"})`,
};

const ROADMAP_DAY_SOLUTIONS: Record<number, string> = {
  1: `def say_hello(): return "Hello, Python!"`,
  2: `def swap_labels(a, b): return (b, a)`,
  3: `def share_items(total, people): return (total // people, total % people)`,
  4: `def format_username(raw_name): return raw_name.strip().lower().replace(" ", "_")`,
  5: `def add_text_numbers(a_text, b_text): return round(float(a_text) + float(b_text), 2)`,
  6: `def study_summary(name, hours_text): return f"{name.strip().title()} studied {int(float(hours_text) * 60)} minutes"`,
  7: `def build_age_card(name, birth_year_text, current_year=2026):\n    by = int(birth_year_text)\n    return {"name": name.strip().title(), "age": current_year - by, "turns_100_in": by + 100}`,
  8: `def is_teenager(age): return 13 <= age <= 19`,
  9: `def traffic_action(light):\n    c = str(light).strip().lower()\n    if c == "green": return "Go"\n    elif c == "yellow": return "Slow down"\n    elif c == "red": return "Stop"\n    return "Caution"`,
  10: `def count_vowels(text): return sum(1 for ch in text.lower() if ch in "aeiou")`,
  11: `def doublings_to_reach(start, target):\n    value, steps = start, 0\n    while value < target:\n        value *= 2\n        steps += 1\n    return steps`,
  12: `def find_first_even(numbers):\n    for n in numbers:\n        if n % 2 == 0:\n            return n\n    return None`,
  13: `def fizzbuzz_list(n):\n    out = []\n    for i in range(1, n + 1):\n        if i % 15 == 0: out.append("FizzBuzz")\n        elif i % 3 == 0: out.append("Fizz")\n        elif i % 5 == 0: out.append("Buzz")\n        else: out.append(str(i))\n    return out`,
  14: `def play_guessing_session(secret, guesses, max_attempts=5):\n    feedback, won = [], False\n    for g in guesses[:max_attempts]:\n        if g < secret: feedback.append("Too low")\n        elif g > secret: feedback.append("Too high")\n        else:\n            feedback.append("Correct")\n            won = True\n            break\n    return {"won": won, "attempts": len(feedback), "feedback": feedback}`,
  15: `def first_and_last(items): return (items[0], items[-1]) if items else None`,
  16: `def reverse_without_ends(items): return items[1:-1][::-1]`,
  17: `def min_max_tuple(numbers): return (min(numbers), max(numbers)) if numbers else None`,
  18: `def shared_tags(list_a, list_b): return sorted(set(list_a) & set(list_b))`,
  19: `def invert_lookup(mapping): return {v: k for k, v in mapping.items()}`,
  20: `def group_words_by_length(words):\n    groups = {}\n    for w in sorted(set(words)):\n        groups.setdefault(len(w), []).append(w)\n    return groups`,
  21: `def summarize_budget(expenses):\n    by_cat = {}\n    for e in expenses:\n        by_cat[e["category"]] = round(by_cat.get(e["category"], 0.0) + float(e["amount"]), 2)\n    total = round(sum(by_cat.values()), 2)\n    top = max(by_cat, key=by_cat.get) if by_cat else None\n    return {"total": total, "by_category": by_cat, "top_category": top}`,
  22: `def is_palindrome(text):\n    c = text.replace(" ", "").lower()\n    return c == c[::-1]`,
  23: `def make_badge(name, role="Student", level=1): return f"[L{level}] {name} ({role})"`,
  24: `from collections import Counter\ndef most_frequent_word(sentence):\n    words = sentence.lower().split()\n    return Counter(words).most_common(1)[0][0] if words else None`,
  25: `def safe_ratio(a_text, b_text):\n    try:\n        return round(float(a_text) / float(b_text), 2)\n    except (ValueError, TypeError, ZeroDivisionError):\n        return None`,
  26: `import csv, io\ndef csv_names_over_age(csv_text, min_age):\n    return [row["name"] for row in csv.DictReader(io.StringIO(csv_text.strip())) if int(row["age"]) >= min_age]`,
  27: `def parse_valid_ints(items):\n    out = []\n    for x in items:\n        try:\n            out.append(int(x))\n        except (ValueError, TypeError):\n            continue\n    return out`,
  28: `class ContactBook:\n    def __init__(self): self._entries = {}\n    def add(self, name, phone): self._entries[name.strip().lower()] = str(phone).strip()\n    def lookup(self, name): return self._entries.get(name.strip().lower())\n    def search(self, prefix):\n        p = prefix.strip().lower()\n        return sorted(k for k in self._entries if k.startswith(p))`,
  29: `class CounterWidget:\n    def __init__(self, start=0): self.count = max(0, start)\n    def increment(self, step=1): self.count += step\n    def decrement(self, step=1): self.count = max(0, self.count - step)`,
  30: `def graduate_report(raw_scores_csv):\n    valid = []\n    for part in raw_scores_csv.split(","):\n        try:\n            v = int(part.strip())\n            if 0 <= v <= 100: valid.append(v)\n        except ValueError:\n            continue\n    if not valid:\n        return {"valid_count": 0, "average": 0.0, "passed": False}\n    avg = round(sum(valid) / len(valid), 1)\n    return {"valid_count": len(valid), "average": avg, "passed": avg >= 70}`,
};

describe('Python From Zero Course (8 Levels, 16 Lessons) Verification', () => {
  it('validates all 8 levels, 16 lessons, quiz integrity, runnable examples, and unit-tested solutions', () => {
    expect(PYTHON_FROM_ZERO_LEVELS).toHaveLength(8);
    expect(PYTHON_FROM_ZERO_LESSONS).toHaveLength(16);

    const exampleChecks: { label: string; code: string }[] = [];
    const solutionChecks: { label: string; code: string; tests: string[] }[] = [];

    for (const lesson of PYTHON_FROM_ZERO_LESSONS) {
      expect(lesson.explanation.length).toBeGreaterThanOrEqual(3);
      expect(lesson.analogy.length).toBeGreaterThan(20);
      expect(lesson.examples.length).toBeGreaterThanOrEqual(2);
      expect(lesson.testCases.length).toBeGreaterThanOrEqual(2);
      expect(lesson.quiz).toHaveLength(3);

      for (const q of lesson.quiz) {
        expect(q.options.length).toBe(4);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.options.length);
        expect(q.explanation.trim().length).toBeGreaterThan(10);
      }

      lesson.examples.forEach((ex, i) => {
        exampleChecks.push({ label: `${lesson.id}::example_${i + 1}`, code: ex.code });
      });

      const solution = ZERO_LESSON_SOLUTIONS[lesson.id];
      expect(solution, `Missing reference solution for ${lesson.id}`).toBeTruthy();
      solutionChecks.push({
        label: `${lesson.id}::solution`,
        code: solution,
        tests: lesson.testCases.map((tc) => tc.testCode),
      });
    }

    const exResult = runBatchPythonChecks(exampleChecks);
    expect(exResult.checked).toBe(32);
    expect(exResult.errors).toEqual([]);

    const solResult = runBatchPythonChecks(solutionChecks);
    expect(solResult.checked).toBe(16);
    expect(solResult.errors).toEqual([]);
  });
});

describe('30-Day Beginner Learning Roadmap Verification', () => {
  it('validates all 30 sequential days, 4 mini-projects, 5 revision checkpoints, examples, and passing solutions', () => {
    expect(BEGINNER_ROADMAP_30).toHaveLength(30);

    const projectDays = BEGINNER_ROADMAP_30.filter((d) => d.dayType === 'project');
    const revisionDays = BEGINNER_ROADMAP_30.filter((d) => d.dayType === 'revision');
    const lessonDays = BEGINNER_ROADMAP_30.filter((d) => d.dayType === 'lesson');

    expect(projectDays).toHaveLength(4);
    expect(revisionDays).toHaveLength(5);
    expect(lessonDays).toHaveLength(21);

    const exampleChecks: { label: string; code: string }[] = [];
    const solutionChecks: { label: string; code: string; tests: string[] }[] = [];

    BEGINNER_ROADMAP_30.forEach((day, idx) => {
      expect(day.day).toBe(idx + 1);
      expect(day.objectives.length).toBeGreaterThanOrEqual(2);
      expect(day.quiz.length).toBeGreaterThanOrEqual(2);
      for (const q of day.quiz) {
        expect(q.options.length).toBe(4);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.options.length);
      }

      exampleChecks.push({ label: `roadmap_day_${day.day}::example`, code: day.exampleCode });
      const sol = ROADMAP_DAY_SOLUTIONS[day.day];
      expect(sol, `Missing roadmap solution for day ${day.day}`).toBeTruthy();
      solutionChecks.push({
        label: `roadmap_day_${day.day}::solution`,
        code: sol,
        tests: day.testCases.map((tc) => tc.testCode),
      });
    });

    const exRes = runBatchPythonChecks(exampleChecks);
    expect(exRes.checked).toBe(30);
    expect(exRes.errors).toEqual([]);

    const solRes = runBatchPythonChecks(solutionChecks);
    expect(solRes.checked).toBe(30);
    expect(solRes.errors).toEqual([]);
  });
});

describe('Expanded Project Lab & Python Mini Projects (8 New Builds + 9 Original Preserved)', () => {
  it('preserves all 9 original Project Lab builds and verifies all 8 new projects end-to-end on real Python 3', async () => {
    expect(BASE_PROJECT_LAB_ITEMS).toHaveLength(9);
    expect(EXPANDED_PROJECT_LAB_ITEMS).toHaveLength(8);
    expect(ALL_PROJECT_LAB_ITEMS).toHaveLength(17);

    const miniProjects = EXPANDED_PROJECT_LAB_ITEMS.filter((p) => p.collectionType === 'mini');
    const newPblProjects = EXPANDED_PROJECT_LAB_ITEMS.filter((p) => p.collectionType === 'pbl');
    expect(miniProjects).toHaveLength(6);
    expect(newPblProjects).toHaveLength(2);

    for (const proj of EXPANDED_PROJECT_LAB_ITEMS) {
      // Full 12-part educational structure & verified MIT attribution
      expect(proj.concepts && proj.concepts.length >= 3).toBe(true);
      expect(proj.prerequisites && proj.prerequisites.length >= 1).toBe(true);
      expect(proj.steps && proj.steps.length >= 3).toBe(true);
      expect(proj.challenges && proj.challenges.length >= 2).toBe(true);
      expect(proj.improvements && proj.improvements.length >= 2).toBe(true);
      expect(proj.expectedOutput && proj.expectedOutput.length > 10).toBe(true);
      expect(proj.realWorldConnection && proj.realWorldConnection.length > 20).toBe(true);
      expect(proj.sourceAttribution.license).toContain('MIT');
      expect(proj.testCases.length).toBeGreaterThanOrEqual(3);
      expect(proj.testCases.some((t) => t.hidden)).toBe(true);

      // Starter code must fail server grading
      const starterRes = await gradePythonServerSide({
        assessmentType: 'project',
        targetId: proj.id,
        code: proj.starterCode,
        uid: 'student_expanded_proj',
      });
      expect(starterRes.serverVerified).toBe(true);
      expect(starterRes.passed).toBe(false);

      // Reference solution must pass 100% of visible + hidden tests with valid HMAC proof
      const sol = EXPANDED_PROJECT_SOLUTIONS[proj.id];
      expect(sol, `Missing reference solution for ${proj.id}`).toBeTruthy();

      const passRes = await gradePythonServerSide({
        assessmentType: 'project',
        targetId: proj.id,
        code: sol,
        uid: 'student_expanded_proj',
      });
      expect(passRes.error, `Error in ${proj.id}: ${passRes.error}`).toBeNull();
      expect(passRes.passed, `Failed in ${proj.id}: ${JSON.stringify(passRes.results)}`).toBe(true);
      expect(passRes.passedCount).toBe(proj.testCases.length);
      expect(passRes.verificationSignature).toMatch(/^[a-f0-9]{32}$/);
    }
  }, 20000);
});

describe('Interactive Python Resources, Real-World Fields & Duplicate-Content Prevention', () => {
  it('verifies all 18 resources use valid HTTPS URLs, omit timed-out codepad.org, and cover all 10 career fields', () => {
    expect(PYTHON_RESOURCES).toHaveLength(18);
    const urls = new Set<string>();
    const ids = new Set<string>();
    for (const res of PYTHON_RESOURCES) {
      expect(res.url.startsWith('https://')).toBe(true);
      expect(res.url).not.toContain('codepad.org');
      expect(res.whatItDoes.length).toBeGreaterThan(20);
      expect(res.whenToUse.length).toBeGreaterThan(20);
      expect(res.attributionNote.length).toBeGreaterThan(10);
      expect(urls.has(res.url)).toBe(false);
      expect(ids.has(res.id)).toBe(false);
      urls.add(res.url);
      ids.add(res.id);
    }

    expect(PYTHON_CAREER_FIELDS).toHaveLength(10);
    for (const field of PYTHON_CAREER_FIELDS) {
      expect(field.whatItMeans.length).toBeGreaterThan(30);
      expect(field.howPythonIsUsed.length).toBeGreaterThan(30);
      expect(field.whatStudentsCanBuild.length).toBeGreaterThanOrEqual(4);
      expect(field.libraries.length).toBeGreaterThanOrEqual(4);
      expect(field.beginnerProjects.length).toBeGreaterThanOrEqual(2);
      expect(field.careerDirections.length).toBeGreaterThanOrEqual(4);
      expect(field.portfolioTip.length).toBeGreaterThan(20);
    }
  });

  it('prevents duplicate IDs, slugs, and titles across all courses, projects, mastery topics, and arena challenges', () => {
    const normalize = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ');

    // Projects: unique IDs, slugs, and titles across all 17 builds
    const projectIds = new Set(ALL_PROJECT_LAB_ITEMS.map((p) => p.id));
    const projectSlugs = new Set(ALL_PROJECT_LAB_ITEMS.map((p) => p.slug));
    const projectTitles = new Set(ALL_PROJECT_LAB_ITEMS.map((p) => normalize(p.title)));
    expect(projectIds.size).toBe(ALL_PROJECT_LAB_ITEMS.length);
    expect(projectSlugs.size).toBe(ALL_PROJECT_LAB_ITEMS.length);
    expect(projectTitles.size).toBe(ALL_PROJECT_LAB_ITEMS.length);

    // Zero lessons, Beginner Roadmap days, and 30-Day Max curriculum titles have zero overlap
    const zeroIds = new Set(PYTHON_FROM_ZERO_LESSONS.map((l) => l.id));
    expect(zeroIds.size).toBe(PYTHON_FROM_ZERO_LESSONS.length);

    const maxTitles = new Set(BASE_CURRICULUM.map((d) => normalize(d.title)));
    const zeroTitles = new Set(PYTHON_FROM_ZERO_LESSONS.map((l) => normalize(l.title)));
    const roadmapTitles = new Set(BEGINNER_ROADMAP_30.map((d) => normalize(d.title)));

    expect(zeroTitles.size).toBe(PYTHON_FROM_ZERO_LESSONS.length);
    expect(roadmapTitles.size).toBe(BEGINNER_ROADMAP_30.length);

    for (const t of zeroTitles) {
      expect(maxTitles.has(t)).toBe(false);
      expect(roadmapTitles.has(t)).toBe(false);
    }
    for (const t of roadmapTitles) {
      expect(maxTitles.has(t)).toBe(false);
    }

    // Practice Arena & Mastery remain intact with unique IDs
    expect(new Set(PYTHON_MASTERY_TOPICS.map((m) => m.id)).size).toBe(PYTHON_MASTERY_TOPICS.length);
    expect(new Set(PRACTICE_CHALLENGES.map((c) => c.id)).size).toBe(PRACTICE_CHALLENGES.length);
  });
});
