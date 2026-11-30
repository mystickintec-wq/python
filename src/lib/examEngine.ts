import crypto from 'node:crypto';
import { gradePythonServerSide } from './serverGrader';
import type { TutorLearningLevel } from './tutorMarkdown';

export type ExamQuestionType =
  | 'multiple_choice'
  | 'true_false'
  | 'output_prediction'
  | 'debugging'
  | 'code_writing';

export interface ServerExamQuestion {
  id: string;
  type: ExamQuestionType;
  topic: string;
  difficulty: TutorLearningLevel;
  prompt: string;
  codeSnippet?: string;
  options?: string[];
  correctIndex?: number;
  starterCode?: string;
  codeTests?: { id: string; name: string; testCode: string; hidden?: boolean }[];
  explanation: string;
  points: number;
}

export interface ServerExamSpec {
  id: string;
  level: TutorLearningLevel;
  levelLabel: string;
  title: string;
  description: string;
  timeLimitMinutes: number;
  passingScore: number;
  xpReward: number;
  topics: string[];
  questions: ServerExamQuestion[];
}

export interface PublicExamSummary {
  id: string;
  level: TutorLearningLevel;
  levelLabel: string;
  title: string;
  description: string;
  timeLimitMinutes: number;
  passingScore: number;
  xpReward: number;
  questionCount: number;
  totalPoints: number;
  topics: string[];
  questionTypes: ExamQuestionType[];
}

export interface PublicExamQuestion {
  id: string;
  type: ExamQuestionType;
  topic: string;
  difficulty: TutorLearningLevel;
  prompt: string;
  codeSnippet?: string;
  options?: string[];
  starterCode?: string;
  points: number;
}

export interface PublicExamDetail extends PublicExamSummary {
  questions: PublicExamQuestion[];
}

export interface ExamSubmissionAnswer {
  questionId: string;
  selectedIndex?: number;
  code?: string;
}

export interface GradedExamQuestionResult {
  questionId: string;
  type: ExamQuestionType;
  topic: string;
  passed: boolean;
  earnedPoints: number;
  maxPoints: number;
  correctIndex?: number;
  selectedIndex?: number;
  explanation: string;
  codeFeedback?: string;
}

export interface TopicBreakdown {
  topic: string;
  correct: number;
  total: number;
  accuracyPct: number;
}

export interface GradedExamResult {
  examId: string;
  examTitle: string;
  level: TutorLearningLevel;
  earnedPoints: number;
  totalPoints: number;
  percentage: number;
  passed: boolean;
  passingScore: number;
  xpAwarded: number;
  durationSeconds: number;
  results: GradedExamQuestionResult[];
  topicBreakdown: TopicBreakdown[];
  weakTopics: string[];
  verifiedAt: string;
  verificationSignature?: string;
}

// ── Authoritative Server-Side 6-Level Exam Bank (Answers NEVER sent to client before submit) ──

const SERVER_EXAMS: ServerExamSpec[] = [
  {
    id: 'exam_absolute_beginner',
    level: 'absolute_beginner',
    levelLabel: 'Level 1 · Absolute Beginner',
    title: 'Python Foundations & First Programs Exam',
    description:
      'Verifies variables, basic data types, print output, simple arithmetic, and reading starter Python code without prior experience.',
    timeLimitMinutes: 12,
    passingScore: 70,
    xpReward: 120,
    topics: ['Variables', 'Data Types', 'Arithmetic', 'Strings', 'Debugging'],
    questions: [
      {
        id: 'ab_q1',
        type: 'multiple_choice',
        topic: 'Variables',
        difficulty: 'absolute_beginner',
        prompt: 'Which line correctly stores the number 42 in a valid Python variable name?',
        options: [
          '42 = score',
          'user_score = 42',
          'user-score = 42',
          'int user_score = 42',
        ],
        correctIndex: 1,
        explanation:
          'Python variable names use letters, digits, and underscores (never hyphens or leading digits), and Python infers the type automatically without writing "int".',
        points: 15,
      },
      {
        id: 'ab_q2',
        type: 'true_false',
        topic: 'Data Types',
        difficulty: 'absolute_beginner',
        prompt: 'In Python, the value "25" (inside quotes) and the number 25 have the exact same data type.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanation:
          'False. "25" is a string (str), whereas 25 without quotes is an integer (int).',
        points: 15,
      },
      {
        id: 'ab_q3',
        type: 'output_prediction',
        topic: 'Arithmetic',
        difficulty: 'absolute_beginner',
        prompt: 'What will this Python snippet print?',
        codeSnippet: 'apples = 3\nbaskets = 4\ntotal = apples * baskets + 2\nprint(total)',
        options: ['14', '18', '34', '9'],
        correctIndex: 0,
        explanation:
          'Multiplication runs before addition (3 * 4 = 12), and 12 + 2 equals 14.',
        points: 20,
      },
      {
        id: 'ab_q4',
        type: 'debugging',
        topic: 'Debugging',
        difficulty: 'absolute_beginner',
        prompt: 'Why does the code below raise a TypeError?',
        codeSnippet: 'age = "19"\nnext_year = age + 1\nprint(next_year)',
        options: [
          'age is a string and cannot be added directly to the integer 1 without int(age)',
          'print() cannot display numbers',
          'Variables cannot contain underscores',
          'Python does not support the + operator',
        ],
        correctIndex: 0,
        explanation:
          'Because age is stored as the string "19", adding integer 1 raises a TypeError. Convert it first using int(age) + 1.',
        points: 20,
      },
      {
        id: 'ab_q5',
        type: 'code_writing',
        topic: 'Strings',
        difficulty: 'absolute_beginner',
        prompt:
          'Write a function greet_learner(name) that returns "Welcome to Python, <name>!" (for example, greet_learner("Ada") returns "Welcome to Python, Ada!").',
        starterCode: 'def greet_learner(name):\n    # Return the greeting string\n    pass\n',
        codeTests: [
          {
            id: 'ab_t1',
            name: 'Greets Ada correctly',
            testCode: 'assert greet_learner("Ada") == "Welcome to Python, Ada!"',
          },
          {
            id: 'ab_t2',
            name: 'Greets any learner dynamically',
            hidden: true,
            testCode: 'assert greet_learner("Grace") == "Welcome to Python, Grace!"',
          },
        ],
        explanation:
          'Using an f-string like `return f"Welcome to Python, {name}!"` inserts the name cleanly into the greeting.',
        points: 30,
      },
    ],
  },
  {
    id: 'exam_beginner',
    level: 'beginner',
    levelLabel: 'Level 2 · Beginner',
    title: 'Control Flow, Loops & Functions Exam',
    description:
      'Tests if/elif/else conditionals, for/while loops, lists, boolean logic, and writing reusable functions.',
    timeLimitMinutes: 15,
    passingScore: 70,
    xpReward: 150,
    topics: ['Conditionals', 'Loops', 'Lists', 'Functions', 'Debugging'],
    questions: [
      {
        id: 'beg_q1',
        type: 'output_prediction',
        topic: 'Loops',
        difficulty: 'beginner',
        prompt: 'What is printed by the following loop?',
        codeSnippet: 'total = 0\nfor n in range(1, 5):\n    if n % 2 == 0:\n        total += n\nprint(total)',
        options: ['6', '10', '4', '12'],
        correctIndex: 0,
        explanation:
          'range(1, 5) produces 1, 2, 3, 4. Only the even numbers 2 and 4 match n % 2 == 0, so total becomes 2 + 4 = 6.',
        points: 20,
      },
      {
        id: 'beg_q2',
        type: 'true_false',
        topic: 'Conditionals',
        difficulty: 'beginner',
        prompt: 'In an if / elif / else chain, Python can execute both the if branch and the elif branch during the same run.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanation:
          'False. Once a condition in an if/elif/else chain matches, Python skips all remaining elif and else branches.',
        points: 15,
      },
      {
        id: 'beg_q3',
        type: 'multiple_choice',
        topic: 'Lists',
        difficulty: 'beginner',
        prompt: 'Which expression returns the last item of a non-empty list `items`?',
        options: ['items[0]', 'items[-1]', 'items[len(items)]', 'items.last()'],
        correctIndex: 1,
        explanation:
          'Negative indexing `items[-1]` accesses the last element safely, whereas `items[len(items)]` raises an IndexError.',
        points: 15,
      },
      {
        id: 'beg_q4',
        type: 'debugging',
        topic: 'Debugging',
        difficulty: 'beginner',
        prompt: 'What bug prevents `is_passing` from returning True when score is 70?',
        codeSnippet: 'def is_passing(score):\n    if score > 70:\n        return True\n    return False',
        options: [
          'It uses > instead of >= so a score of exactly 70 returns False',
          'Functions cannot have two return statements',
          'score must be converted to float',
          'if statements require an else block',
        ],
        correctIndex: 0,
        explanation:
          'Strict `>` excludes 70 itself. Changing `score > 70` to `score >= 70` includes the passing boundary.',
        points: 20,
      },
      {
        id: 'beg_q5',
        type: 'code_writing',
        topic: 'Functions',
        difficulty: 'beginner',
        prompt:
          'Write a function count_positives(numbers) that returns how many numbers in the list are strictly greater than 0.',
        starterCode: 'def count_positives(numbers):\n    # Count numbers > 0\n    pass\n',
        codeTests: [
          {
            id: 'beg_t1',
            name: 'Counts positive values accurately',
            testCode: 'assert count_positives([-3, 0, 2, 5, -1]) == 2',
          },
          {
            id: 'beg_t2',
            name: 'Handles empty and all-negative lists',
            hidden: true,
            testCode: 'assert count_positives([]) == 0 and count_positives([-5, -2, 0]) == 0',
          },
        ],
        explanation:
          'Iterate through `numbers` and increment a counter whenever `n > 0` (or use `sum(1 for n in numbers if n > 0)`).',
        points: 30,
      },
    ],
  },
  {
    id: 'exam_elementary',
    level: 'elementary',
    levelLabel: 'Level 3 · Elementary',
    title: 'Data Structures, Strings & Error Handling Exam',
    description:
      'Assesses dictionaries, sets, tuples, string transformations, safe dictionary lookup, and exception handling.',
    timeLimitMinutes: 18,
    passingScore: 70,
    xpReward: 180,
    topics: ['Dictionaries', 'Sets', 'Strings', 'Exceptions', 'Debugging'],
    questions: [
      {
        id: 'el_q1',
        type: 'output_prediction',
        topic: 'Sets',
        difficulty: 'elementary',
        prompt: 'What does this code print?',
        codeSnippet: 'tags = ["py", "web", "py", "data", "web"]\nprint(len(set(tags)))',
        options: ['5', '3', '2', 'TypeError'],
        correctIndex: 1,
        explanation:
          'Converting a list to a set removes duplicate items, leaving {"py", "web", "data"} with length 3.',
        points: 20,
      },
      {
        id: 'el_q2',
        type: 'multiple_choice',
        topic: 'Dictionaries',
        difficulty: 'elementary',
        prompt: 'Which method safely reads key "role" from dict `user` and returns "student" if missing without raising KeyError?',
        options: [
          'user["role"] or "student"',
          'user.get("role", "student")',
          'user.find("role", "student")',
          'user.fetch("role")',
        ],
        correctIndex: 1,
        explanation:
          '`dict.get(key, default)` returns the default value when the key does not exist instead of raising KeyError.',
        points: 15,
      },
      {
        id: 'el_q3',
        type: 'true_false',
        topic: 'Dictionaries',
        difficulty: 'elementary',
        prompt: 'A Python list can be used directly as a dictionary key because lists are hashable.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanation:
          'False. Lists are mutable and unhashable, so using a list as a dict key raises TypeError. Tuples of immutable items can be used instead.',
        points: 15,
      },
      {
        id: 'el_q4',
        type: 'debugging',
        topic: 'Exceptions',
        difficulty: 'elementary',
        prompt: 'What is wrong with the exception handler below when dividing by zero?',
        codeSnippet: 'def safe_div(a, b):\n    try:\n        return a / b\n    except ValueError:\n        return 0',
        options: [
          'Dividing by zero raises ZeroDivisionError, not ValueError, so the error is not caught',
          'try blocks cannot contain return statements',
          'a / b always returns an integer',
          'except blocks must print before returning',
        ],
        correctIndex: 0,
        explanation:
          'Division by zero raises `ZeroDivisionError`. Catching `ZeroDivisionError` (or checking `if b == 0`) handles it cleanly.',
        points: 20,
      },
      {
        id: 'el_q5',
        type: 'code_writing',
        topic: 'Dictionaries',
        difficulty: 'elementary',
        prompt:
          'Write a function word_frequency(text) that splits `text` by whitespace, normalizes words to lowercase, and returns a dictionary mapping each word to its count.',
        starterCode: 'def word_frequency(text):\n    # Return dict of lowercase word counts\n    pass\n',
        codeTests: [
          {
            id: 'el_t1',
            name: 'Counts case-insensitive words',
            testCode: 'assert word_frequency("Python python code") == {"python": 2, "code": 1}',
          },
          {
            id: 'el_t2',
            name: 'Handles empty strings cleanly',
            hidden: true,
            testCode: 'assert word_frequency("   ") == {}',
          },
        ],
        explanation:
          'Split `text.lower().split()` and increment `counts[w] = counts.get(w, 0) + 1`.',
        points: 30,
      },
    ],
  },
  {
    id: 'exam_intermediate',
    level: 'intermediate',
    levelLabel: 'Level 4 · Intermediate',
    title: 'OOP, Comprehensions & Pythonic Patterns Exam',
    description:
      'Evaluates object-oriented classes, mutable default argument pitfalls, comprehensions, lambdas, and modular design.',
    timeLimitMinutes: 20,
    passingScore: 75,
    xpReward: 220,
    topics: ['Comprehensions', 'OOP', 'Functions', 'Debugging', 'Iterators'],
    questions: [
      {
        id: 'int_q1',
        type: 'debugging',
        topic: 'Functions',
        difficulty: 'intermediate',
        prompt: 'Why does calling `add_item("a")` followed by `add_item("b")` return `["a", "b"]` instead of `["b"]`?',
        codeSnippet: 'def add_item(x, bucket=[]):\n    bucket.append(x)\n    return bucket',
        options: [
          'Default argument `bucket=[]` is evaluated once at function definition and shared across calls',
          'Lists in Python are always global',
          'append() modifies strings in place',
          'return bucket creates a shallow copy automatically',
        ],
        correctIndex: 0,
        explanation:
          'Mutable default arguments are created once when `def` executes. Use `bucket=None` and initialize `if bucket is None: bucket = []` inside the function.',
        points: 20,
      },
      {
        id: 'int_q2',
        type: 'output_prediction',
        topic: 'Comprehensions',
        difficulty: 'intermediate',
        prompt: 'What does the following snippet print?',
        codeSnippet: 'nums = [1, 2, 3, 4, 5]\nres = [n * n for n in nums if n % 2 == 1]\nprint(res)',
        options: ['[1, 9, 25]', '[4, 16]', '[1, 4, 9, 16, 25]', '[1, 3, 5]'],
        correctIndex: 0,
        explanation:
          'The comprehension filters odd numbers (1, 3, 5) and squares each of them to produce [1, 9, 25].',
        points: 20,
      },
      {
        id: 'int_q3',
        type: 'true_false',
        topic: 'Iterators',
        difficulty: 'intermediate',
        prompt: 'A generator expression like `(x * 2 for x in range(1000000))` immediately allocates all one million doubled values in memory.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanation:
          'False. Generator expressions compute items lazily one at a time, using O(1) memory instead of building a full list.',
        points: 15,
      },
      {
        id: 'int_q4',
        type: 'multiple_choice',
        topic: 'OOP',
        difficulty: 'intermediate',
        prompt: 'Which dunder method customizes the human-readable string returned by `str(obj)` and `print(obj)`?',
        options: ['__init__', '__str__', '__call__', '__len__'],
        correctIndex: 1,
        explanation:
          '`__str__` defines the user-friendly string representation of an object, while `__repr__` targets unambiguous developer representation.',
        points: 15,
      },
      {
        id: 'int_q5',
        type: 'code_writing',
        topic: 'OOP',
        difficulty: 'intermediate',
        prompt:
          'Create a class `BankAccount` with `__init__(self, owner, balance=0)`, `deposit(self, amount)` (raises ValueError if amount <= 0), and `withdraw(self, amount)` (raises ValueError if amount <= 0 or amount > self.balance). Both return the updated balance.',
        starterCode:
          'class BankAccount:\n    def __init__(self, owner, balance=0):\n        self.owner = owner\n        self.balance = balance\n\n    def deposit(self, amount):\n        pass\n\n    def withdraw(self, amount):\n        pass\n',
        codeTests: [
          {
            id: 'int_t1',
            name: 'Deposits and withdraws valid amounts',
            testCode:
              'acct = BankAccount("Ada", 100)\nassert acct.deposit(50) == 150\nassert acct.withdraw(40) == 110\nassert acct.balance == 110',
          },
          {
            id: 'int_t2',
            name: 'Rejects negative deposit and overdraft with ValueError',
            hidden: true,
            testCode:
              'acct = BankAccount("Ada", 25)\nfor bad in (0, -10):\n    try:\n        acct.deposit(bad)\n        raise AssertionError("Expected ValueError on deposit")\n    except ValueError:\n        pass\ntry:\n    acct.withdraw(100)\n    raise AssertionError("Expected ValueError on overdraft")\nexcept ValueError:\n    pass',
          },
        ],
        explanation:
          'Validate amounts strictly before mutating `self.balance`, raising `ValueError` for non-positive deposits or insufficient funds.',
        points: 30,
      },
    ],
  },
  {
    id: 'exam_advanced',
    level: 'advanced',
    levelLabel: 'Level 5 · Advanced',
    title: 'Decorators, Closures, Complexity & Algorithms Exam',
    description:
      'Challenges your mastery of closures, decorators, algorithmic time complexity, memoization, and edge-case engineering.',
    timeLimitMinutes: 25,
    passingScore: 75,
    xpReward: 260,
    topics: ['Complexity', 'Closures', 'Decorators', 'Algorithms', 'Debugging'],
    questions: [
      {
        id: 'adv_q1',
        type: 'multiple_choice',
        topic: 'Complexity',
        difficulty: 'advanced',
        prompt: 'What is the average-case time complexity of checking `x in my_set` versus `x in my_list` for N elements?',
        options: [
          'O(1) for set, O(N) for list',
          'O(N) for set, O(1) for list',
          'O(log N) for both',
          'O(N^2) for set, O(N) for list',
        ],
        correctIndex: 0,
        explanation:
          'Python sets use hash tables giving O(1) average lookup, whereas lists scan linearly in O(N) time.',
        points: 20,
      },
      {
        id: 'adv_q2',
        type: 'output_prediction',
        topic: 'Closures',
        difficulty: 'advanced',
        prompt: 'What does this late-binding closure trap print?',
        codeSnippet: 'funcs = [lambda: i for i in range(3)]\nprint([f() for f in funcs])',
        options: ['[0, 1, 2]', '[2, 2, 2]', '[0, 0, 0]', 'NameError'],
        correctIndex: 1,
        explanation:
          'All lambdas capture the same loop variable `i`, whose final value is 2. Bind `lambda i=i: i` to capture each iteration value.',
        points: 20,
      },
      {
        id: 'adv_q3',
        type: 'true_false',
        topic: 'Decorators',
        difficulty: 'advanced',
        prompt: 'Applying `@functools.wraps(fn)` inside a custom decorator preserves the wrapped function’s `__name__` and `__doc__`.',
        options: ['True', 'False'],
        correctIndex: 0,
        explanation:
          'True. `functools.wraps` copies metadata (`__name__`, `__doc__`, `__wrapped__`) from the original function onto the wrapper.',
        points: 15,
      },
      {
        id: 'adv_q4',
        type: 'debugging',
        topic: 'Debugging',
        difficulty: 'advanced',
        prompt: 'Why does mutating a list while iterating directly over it skip elements in the snippet below?',
        codeSnippet: 'nums = [2, 4, 6, 7]\nfor n in nums:\n    if n % 2 == 0:\n        nums.remove(n)\nprint(nums)',
        options: [
          'Removing an item shifts subsequent elements left while the iterator index advances, skipping adjacent even items',
          'remove() only works on strings',
          'The loop runs backwards by default',
          'Modulo % cannot be used inside a for loop',
        ],
        correctIndex: 0,
        explanation:
          'Removing while iterating shifts remaining items left, causing `4` to be skipped. Build a new filtered list `[n for n in nums if n % 2 != 0]` instead.',
        points: 15,
      },
      {
        id: 'adv_q5',
        type: 'code_writing',
        topic: 'Algorithms',
        difficulty: 'advanced',
        prompt:
          'Implement `two_sum_indices(nums, target)` in O(N) time using a dictionary, returning a tuple `(i, j)` with `i < j` such that `nums[i] + nums[j] == target`, or `None` if no pair exists.',
        starterCode: 'def two_sum_indices(nums, target):\n    # Return (i, j) with i < j or None\n    pass\n',
        codeTests: [
          {
            id: 'adv_t1',
            name: 'Finds valid index pair',
            testCode: 'assert two_sum_indices([2, 7, 11, 15], 9) == (0, 1)',
          },
          {
            id: 'adv_t2',
            name: 'Handles duplicates and missing target',
            hidden: true,
            testCode:
              'assert two_sum_indices([3, 3], 6) == (0, 1)\nassert two_sum_indices([1, 2, 3], 99) is None',
          },
        ],
        explanation:
          'Store `seen[value] = index` as you iterate; when `target - value` is already in `seen`, return `(seen[target - value], index)`.',
        points: 30,
      },
    ],
  },
  {
    id: 'exam_professional',
    level: 'professional',
    levelLabel: 'Level 6 · Professional',
    title: 'Production Python Architecture, Typing & Reliability Exam',
    description:
      'Assesses context managers, immutable data modeling, defensive input validation, concurrency fundamentals, and clean API design.',
    timeLimitMinutes: 25,
    passingScore: 80,
    xpReward: 320,
    topics: ['Context Managers', 'Architecture', 'Concurrency', 'Security', 'Algorithms'],
    questions: [
      {
        id: 'pro_q1',
        type: 'multiple_choice',
        topic: 'Context Managers',
        difficulty: 'professional',
        prompt: 'Why should resources like files or database connections be opened using a `with` statement?',
        options: [
          'It guarantees `__exit__` cleanup runs deterministically even if an exception is raised inside the block',
          'It makes disk I/O run on multiple CPU cores automatically',
          'It disables all exceptions inside the block',
          'It prevents memory garbage collection',
        ],
        correctIndex: 0,
        explanation:
          'Context managers guarantee resource cleanup (`__exit__`) even when exceptions occur, preventing descriptor and connection leaks.',
        points: 20,
      },
      {
        id: 'pro_q2',
        type: 'true_false',
        topic: 'Security',
        difficulty: 'professional',
        prompt: 'Using `subprocess.run(["python3", script_path], shell=False)` is safer against command injection than passing an interpolated string with `shell=True`.',
        options: ['True', 'False'],
        correctIndex: 0,
        explanation:
          'True. Passing an argument list with `shell=False` avoids invoking a shell interpreter and prevents shell metacharacter injection.',
        points: 15,
      },
      {
        id: 'pro_q3',
        type: 'output_prediction',
        topic: 'Architecture',
        difficulty: 'professional',
        prompt: 'What does this dataclass snippet print?',
        codeSnippet:
          'from dataclasses import dataclass\n\n@dataclass(frozen=True)\nclass Point:\n    x: int\n    y: int\n\np1 = Point(2, 3)\np2 = Point(2, 3)\nprint(p1 == p2, hash(p1) == hash(p2))',
        options: ['True True', 'False False', 'True False', 'TypeError'],
        correctIndex: 0,
        explanation:
          '`@dataclass(frozen=True)` generates value-based `__eq__` and makes instances immutable and hashable, so equal points share the same hash.',
        points: 20,
      },
      {
        id: 'pro_q4',
        type: 'debugging',
        topic: 'Concurrency',
        difficulty: 'professional',
        prompt: 'In CPython, why does spawning 8 threads for a pure-Python CPU-bound mathematical loop fail to achieve an 8x speedup?',
        options: [
          'CPython’s Global Interpreter Lock (GIL) allows only one thread to execute Python bytecode at a time; use multiprocessing or native extensions for CPU-bound work',
          'Python threads cannot share memory',
          'Threads only run on Windows',
          'Python limits every process to 2 threads',
        ],
        correctIndex: 0,
        explanation:
          'Threads excel at I/O-bound concurrency, while CPU-bound pure Python benefits from `multiprocessing` or C/Rust extensions releasing the GIL.',
        points: 15,
      },
      {
        id: 'pro_q5',
        type: 'code_writing',
        topic: 'Algorithms',
        difficulty: 'professional',
        prompt:
          'Implement `merge_intervals(intervals)` taking a list of `[start, end]` pairs and returning a sorted list of merged non-overlapping `[start, end]` intervals.',
        starterCode: 'def merge_intervals(intervals):\n    # Sort and merge overlapping intervals\n    pass\n',
        codeTests: [
          {
            id: 'pro_t1',
            name: 'Merges overlapping and touching intervals',
            testCode:
              'assert merge_intervals([[1, 3], [2, 6], [8, 10], [15, 18]]) == [[1, 6], [8, 10], [15, 18]]',
          },
          {
            id: 'pro_t2',
            name: 'Handles unsorted, empty, and nested intervals',
            hidden: true,
            testCode:
              'assert merge_intervals([]) == []\nassert merge_intervals([[5, 7], [1, 10], [2, 3]]) == [[1, 10]]',
          },
        ],
        explanation:
          'Sort intervals by start time, then scan once extending `merged[-1][1] = max(merged[-1][1], end)` whenever `start <= merged[-1][1]`.',
        points: 30,
      },
    ],
  },
];

const EXAM_SIGNING_SECRET =
  process.env.ASSESSMENT_SIGNING_SECRET?.trim() ||
  process.env.CERTIFICATE_SIGNING_SECRET?.trim() ||
  crypto.randomBytes(32).toString('hex');

function signExamProof(payload: {
  uid: string;
  examId: string;
  percentage: number;
  verifiedAt: string;
}): string {
  const canonical = `exam|${payload.uid}|${payload.examId}|${payload.percentage}|${payload.verifiedAt}`;
  return crypto.createHmac('sha256', EXAM_SIGNING_SECRET).update(canonical).digest('hex');
}

export function listPublicExams(): PublicExamSummary[] {
  return SERVER_EXAMS.map((exam) => ({
    id: exam.id,
    level: exam.level,
    levelLabel: exam.levelLabel,
    title: exam.title,
    description: exam.description,
    timeLimitMinutes: exam.timeLimitMinutes,
    passingScore: exam.passingScore,
    xpReward: exam.xpReward,
    questionCount: exam.questions.length,
    totalPoints: exam.questions.reduce((sum, q) => sum + q.points, 0),
    topics: exam.topics,
    questionTypes: Array.from(new Set(exam.questions.map((q) => q.type))),
  }));
}

export function getPublicExamDetail(examId: string): PublicExamDetail | null {
  const exam = SERVER_EXAMS.find((e) => e.id === examId);
  if (!exam) return null;

  return {
    id: exam.id,
    level: exam.level,
    levelLabel: exam.levelLabel,
    title: exam.title,
    description: exam.description,
    timeLimitMinutes: exam.timeLimitMinutes,
    passingScore: exam.passingScore,
    xpReward: exam.xpReward,
    questionCount: exam.questions.length,
    totalPoints: exam.questions.reduce((sum, q) => sum + q.points, 0),
    topics: exam.topics,
    questionTypes: Array.from(new Set(exam.questions.map((q) => q.type))),
    // Strictly omit correctIndex, codeTests, and explanation before submission
    questions: exam.questions.map((q) => ({
      id: q.id,
      type: q.type,
      topic: q.topic,
      difficulty: q.difficulty,
      prompt: q.prompt,
      codeSnippet: q.codeSnippet,
      options: q.options,
      starterCode: q.starterCode,
      points: q.points,
    })),
  };
}

export async function gradeExamSubmission(params: {
  examId: string;
  answers: ExamSubmissionAnswer[];
  durationSeconds?: number;
  uid?: string;
}): Promise<GradedExamResult | null> {
  const exam = SERVER_EXAMS.find((e) => e.id === params.examId);
  if (!exam) return null;

  const answerMap = new Map<string, ExamSubmissionAnswer>();
  for (const ans of params.answers) {
    if (ans && typeof ans.questionId === 'string') {
      answerMap.set(ans.questionId, ans);
    }
  }

  const results: GradedExamQuestionResult[] = [];
  const topicStats = new Map<string, { correct: number; total: number }>();

  for (const q of exam.questions) {
    const submitted = answerMap.get(q.id);
    const stat = topicStats.get(q.topic) || { correct: 0, total: 0 };
    stat.total += 1;

    if (q.type === 'code_writing' && q.codeTests && q.codeTests.length > 0) {
      const code = typeof submitted?.code === 'string' ? submitted.code.slice(0, 12000) : '';
      if (!code.trim()) {
        results.push({
          questionId: q.id,
          type: q.type,
          topic: q.topic,
          passed: false,
          earnedPoints: 0,
          maxPoints: q.points,
          explanation: q.explanation,
          codeFeedback: 'No Python solution was submitted.',
        });
      } else {
        const grade = await gradePythonServerSide({
          assessmentType: 'practice',
          targetId: `exam_${exam.id}_${q.id}`,
          code,
          customTestCases: q.codeTests,
          uid: params.uid,
        });
        const passed = grade.passed;
        if (passed) stat.correct += 1;
        const firstFail = grade.results.find((r) => !r.passed);
        results.push({
          questionId: q.id,
          type: q.type,
          topic: q.topic,
          passed,
          earnedPoints: passed ? q.points : 0,
          maxPoints: q.points,
          explanation: q.explanation,
          codeFeedback: passed
            ? `All ${grade.totalCount} server-side Python unit tests passed.`
            : grade.error || (firstFail ? `${firstFail.name}: ${firstFail.message}` : 'Unit tests did not pass.'),
        });
      }
    } else {
      const selectedIndex =
        typeof submitted?.selectedIndex === 'number' && Number.isInteger(submitted.selectedIndex)
          ? submitted.selectedIndex
          : undefined;
      const passed = selectedIndex !== undefined && selectedIndex === q.correctIndex;
      if (passed) stat.correct += 1;

      results.push({
        questionId: q.id,
        type: q.type,
        topic: q.topic,
        passed,
        earnedPoints: passed ? q.points : 0,
        maxPoints: q.points,
        correctIndex: q.correctIndex,
        selectedIndex,
        explanation: q.explanation,
      });
    }

    topicStats.set(q.topic, stat);
  }

  const totalPoints = results.reduce((sum, r) => sum + r.maxPoints, 0);
  const earnedPoints = results.reduce((sum, r) => sum + r.earnedPoints, 0);
  const percentage = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
  const passed = percentage >= exam.passingScore;
  const verifiedAt = new Date().toISOString();

  const topicBreakdown: TopicBreakdown[] = Array.from(topicStats.entries()).map(([topic, s]) => ({
    topic,
    correct: s.correct,
    total: s.total,
    accuracyPct: s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0,
  }));

  const weakTopics = topicBreakdown.filter((t) => t.accuracyPct < 100).map((t) => t.topic);

  return {
    examId: exam.id,
    examTitle: exam.title,
    level: exam.level,
    earnedPoints,
    totalPoints,
    percentage,
    passed,
    passingScore: exam.passingScore,
    xpAwarded: passed ? exam.xpReward : 0,
    durationSeconds: Math.max(0, Math.min(7200, Math.floor(params.durationSeconds || 0))),
    results,
    topicBreakdown,
    weakTopics,
    verifiedAt,
    verificationSignature:
      passed && params.uid
        ? signExamProof({ uid: params.uid, examId: exam.id, percentage, verifiedAt })
        : undefined,
  };
}
