import type { MasteryCategoryKey, MasteryTopic } from '../types';

export const LEARN_PYTHON_SOURCE_URL = 'https://github.com/trekhleb/learn-python';

export const MASTERY_CATEGORIES: { key: MasteryCategoryKey | 'all'; label: string }[] = [
  { key: 'all', label: 'All Topics' },
  { key: 'getting_started', label: 'Getting Started' },
  { key: 'operators', label: 'Operators' },
  { key: 'data_types', label: 'Data Types' },
  { key: 'control_flow', label: 'Control Flow' },
  { key: 'functions', label: 'Functions' },
  { key: 'classes', label: 'Classes & OOP' },
  { key: 'modules', label: 'Modules' },
  { key: 'files', label: 'Files & Context' },
  { key: 'standard_libraries', label: 'Standard Libraries' },
];

/**
 * Python Mastery supplementary learning library mapped to the inspected src/
 * taxonomy of https://github.com/trekhleb/learn-python (MIT License).
 * Uses assertion-driven interactive playgrounds to reinforce core Python idioms.
 */
export const PYTHON_MASTERY_TOPICS: MasteryTopic[] = [
  {
    id: 'mastery-getting-started',
    category: 'getting_started',
    categoryLabel: 'Getting Started',
    title: 'Assertion-Driven Python & Dynamic Variables',
    summary:
      'Master Python’s indentation rules, dynamic typing, and using assert statements as executable specifications.',
    explanation:
      'Inspired by trekhleb/learn-python’s assertion-based learning philosophy, every Python concept can be verified live using assert statements. Variables bind names to objects dynamically without explicit type declarations, and clean PEP 8 indentation defines every code block.',
    keyTakeaways: [
      'Python blocks are scoped by 4-space indentation rather than curly braces.',
      'assert condition, "message" verifies expectations inline during experimentation.',
      'Multiple assignment (a, b = 1, 2) swaps values without temporary variables.',
    ],
    codeExample: `# Assertion-driven verification
language = "Python"
version = 3.12
a, b = 10, 20
a, b = b, a

assert language.startswith("Py")
assert isinstance(version, float)
assert (a, b) == (20, 10)
print("All getting_started assertions passed!")`,
    practicePrompt: 'Implement swap_and_label(x, y) returning a tuple (y, x, type(x).__name__).',
    practiceStarterCode: `def swap_and_label(x, y):
    # Return swapped values plus the type name of original x
    pass

assert swap_and_label(10, "hi") == ("hi", 10, "int")
print("Verified!")`,
    testCases: [
      { id: 'm_gs_1', name: 'Swaps and attaches type name', testCode: 'assert swap_and_label(10, "hi") == ("hi", 10, "int")' },
      { id: 'm_gs_2', name: 'Hidden float type check', hidden: true, testCode: 'assert swap_and_label(3.5, True) == (True, 3.5, "float")' },
    ],
    sourceUrl: `${LEARN_PYTHON_SOURCE_URL}/tree/master/src/getting_started`,
    sourcePath: 'src/getting_started',
    xpReward: 40,
  },
  {
    id: 'mastery-operators',
    category: 'operators',
    categoryLabel: 'Operators',
    title: 'Bitwise, Identity (is), & Membership (in) Operators',
    summary:
      'Go beyond arithmetic to understand identity checks (is vs ==), membership testing, and bitwise flags.',
    explanation:
      'In Python, == checks value equality whereas is checks whether two variables point to the exact same object in memory (always use `is None`, never `== None`). Bitwise operators (&, |, ^, <<, >>) enable compact permission flags and fast powers of two.',
    keyTakeaways: [
      'Always compare singletons with `is None` or `is not None`.',
      'Membership tests (`in`) run in O(1) average time on sets and dicts, O(n) on lists.',
      'Bitwise `n & (n - 1) == 0` tests if a positive integer is a power of two.',
    ],
    codeExample: `READ, WRITE, EXEC = 0b100, 0b010, 0b001
perms = READ | WRITE

assert (perms & READ) == READ
assert (perms & EXEC) == 0
assert (16 & 15) == 0  # Power of 2 check
print("Bitwise & identity assertions passed!")`,
    practicePrompt: 'Implement is_power_of_two(n) returning True iff positive integer n is a power of two using bitwise logic.',
    practiceStarterCode: `def is_power_of_two(n):
    # Return True if n > 0 and n is a power of 2
    pass

assert is_power_of_two(16) is True
assert is_power_of_two(18) is False
print("Verified!")`,
    testCases: [
      { id: 'm_op_1', name: 'Recognizes powers of two', testCode: 'assert is_power_of_two(1) and is_power_of_two(16) and is_power_of_two(1024)' },
      { id: 'm_op_2', name: 'Hidden zero and negative rejection', hidden: true, testCode: 'assert not is_power_of_two(0) and not is_power_of_two(-8) and not is_power_of_two(12)' },
    ],
    sourceUrl: `${LEARN_PYTHON_SOURCE_URL}/tree/master/src/operators`,
    sourcePath: 'src/operators',
    xpReward: 45,
  },
  {
    id: 'mastery-data-types',
    category: 'data_types',
    categoryLabel: 'Data Types',
    title: 'Mutability Deep Dive: Lists, Tuples, Sets, & Dict Views',
    summary:
      'Understand shallow vs deep copying, hashability requirements for dict keys, and dictionary view operations.',
    explanation:
      'Lists, sets, and dictionaries are mutable, while ints, floats, strings, and tuples (containing immutable elements) are immutable and hashable. Mutating a list shared by two variables changes both references unless you explicitly copy it.',
    keyTakeaways: [
      'Only hashable (immutable) objects like str, int, and tuples can be dictionary keys or set items.',
      'dict.keys() supports set-like intersection (&) and difference (-) directly.',
      'Use copy.deepcopy() when duplicating nested mutable collections.',
    ],
    codeExample: `profile_a = {"python": 5, "sql": 4, "git": 5}
profile_b = {"python": 4, "docker": 3, "git": 4}

shared_keys = profile_a.keys() & profile_b.keys()
assert shared_keys == {"python", "git"}
print("Shared skills:", sorted(shared_keys))`,
    practicePrompt: 'Write common_high_scores(d1, d2, threshold) returning sorted keys present in both dicts where BOTH values are >= threshold.',
    practiceStarterCode: `def common_high_scores(d1, d2, threshold):
    pass

print(common_high_scores({"a": 80, "b": 50}, {"a": 90, "b": 70}, 75))`,
    testCases: [
      { id: 'm_dt_1', name: 'Finds common keys meeting threshold', testCode: 'assert common_high_scores({"a": 80, "b": 50}, {"a": 90, "b": 70}, 75) == ["a"]' },
      { id: 'm_dt_2', name: 'Hidden multiple sorted keys check', hidden: true, testCode: 'assert common_high_scores({"z": 9, "a": 8, "m": 4}, {"z": 10, "a": 8, "m": 9}, 8) == ["a", "z"]' },
    ],
    sourceUrl: `${LEARN_PYTHON_SOURCE_URL}/tree/master/src/data_types`,
    sourcePath: 'src/data_types',
    xpReward: 50,
  },
  {
    id: 'mastery-control-flow',
    category: 'control_flow',
    categoryLabel: 'Control Flow',
    title: 'Loop-Else Clauses, Break/Continue, & Short-Circuiting',
    summary:
      'Use Python’s unique for...else construct and short-circuit boolean expressions to write crystal-clear search logic.',
    explanation:
      'Python’s `for ... else:` block runs ONLY if the loop completes naturally without hitting a `break` statement. This eliminates noisy boolean `found = False` flags in search loops.',
    keyTakeaways: [
      'A `for ... else` block executes when no `break` interrupted the loop.',
      '`any()` and `all()` short-circuit immediately on the first decisive element.',
      'Guard clauses at the top of functions flatten deeply nested conditionals.',
    ],
    codeExample: `def first_even(nums):
    for n in nums:
        if n % 2 == 0:
            return n
    return None

assert first_even([1, 3, 8, 10]) == 8
assert first_even([1, 3, 5]) is None
print("Control flow assertions passed!")`,
    practicePrompt: 'Write find_first_divisible(nums, divisor) returning the first number divisible by divisor, or -1 if none exists.',
    practiceStarterCode: `def find_first_divisible(nums, divisor):
    pass

assert find_first_divisible([5, 7, 12, 18], 6) == 12
print("Verified!")`,
    testCases: [
      { id: 'm_cf_1', name: 'Returns first divisible item', testCode: 'assert find_first_divisible([5, 7, 12, 18], 6) == 12' },
      { id: 'm_cf_2', name: 'Hidden no-match returns -1', hidden: true, testCode: 'assert find_first_divisible([1, 2, 4], 7) == -1 and find_first_divisible([], 3) == -1' },
    ],
    sourceUrl: `${LEARN_PYTHON_SOURCE_URL}/tree/master/src/control_flow`,
    sourcePath: 'src/control_flow',
    xpReward: 50,
  },
  {
    id: 'mastery-functions',
    category: 'functions',
    categoryLabel: 'Functions',
    title: 'Scopes (LEGB), Closures, *args/**kwargs, & Mutable Defaults',
    summary:
      'Avoid the infamous mutable default argument trap and harness closures to build stateful factories.',
    explanation:
      'Default argument values are evaluated ONCE when `def` executes, never on each call. Always default mutable parameters to `None` and initialize inside the body. Closures remember variables from enclosing scopes via the LEGB lookup rule.',
    keyTakeaways: [
      'Never write `def f(items=[]):`; instead use `def f(items=None): items = [] if items is None else items`.',
      'Closures capture enclosing variables cleanly for multiplier or counter factories.',
      'Keyword-only parameters after `*` make call sites self-documenting.',
    ],
    codeExample: `def make_multiplier(factor):
    def multiply(value):
        return value * factor
    return multiply

triple = make_multiplier(3)
assert triple(7) == 21
print("Closure verified:", triple(7))`,
    practicePrompt: 'Write append_safe(item, bucket=None) that safely appends item to bucket without sharing a default list across calls.',
    practiceStarterCode: `def append_safe(item, bucket=None):
    pass

assert append_safe(1) == [1]
assert append_safe(2) == [2]
print("No mutable default leak!")`,
    testCases: [
      { id: 'm_fn_1', name: 'Separate calls do not share default list', testCode: 'assert append_safe(1) == [1] and append_safe(2) == [2]' },
      { id: 'm_fn_2', name: 'Hidden appends to provided list', hidden: true, testCode: 'existing = [10]\nassert append_safe(20, existing) == [10, 20]' },
    ],
    sourceUrl: `${LEARN_PYTHON_SOURCE_URL}/tree/master/src/functions`,
    sourcePath: 'src/functions',
    xpReward: 55,
  },
  {
    id: 'mastery-classes',
    category: 'classes',
    categoryLabel: 'Classes & OOP',
    title: 'Dunder Methods, @property, & Clean Inheritance',
    summary:
      'Customize object printing (__repr__), equality (__eq__), and validated attributes with @property.',
    explanation:
      'Python data models rely on dunder ("double underscore") methods so custom classes integrate seamlessly with built-in operators like `==`, `len()`, and `str()`. Using `@property` lets you enforce invariants without breaking attribute syntax.',
    keyTakeaways: [
      'Implement `__repr__` for unambiguous debugging output.',
      'Use `@property` + setter to validate attribute updates transparently.',
      'Call `super().__init__(...)` when extending a base class.',
    ],
    codeExample: `class Temperature:
    def __init__(self, celsius):
        self._c = celsius

    @property
    def fahrenheit(self):
        return round(self._c * 9 / 5 + 32, 2)

t = Temperature(100)
assert t.fahrenheit == 212.0
print("100C =", t.fahrenheit, "F")`,
    practicePrompt: 'Implement class Vector2D(x, y) supporting vector addition via __add__ and equality via __eq__.',
    practiceStarterCode: `class Vector2D:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def __add__(self, other):
        pass

    def __eq__(self, other):
        pass

assert Vector2D(1, 2) + Vector2D(3, 4) == Vector2D(4, 6)
print("Vector2D verified!")`,
    testCases: [
      { id: 'm_cl_1', name: 'Adds two Vector2D instances', testCode: 'assert Vector2D(1, 2) + Vector2D(3, 4) == Vector2D(4, 6)' },
      { id: 'm_cl_2', name: 'Hidden inequality & negative coordinates', hidden: true, testCode: 'assert (Vector2D(-2, 5) + Vector2D(2, -5) == Vector2D(0, 0)) and (Vector2D(1, 1) != Vector2D(1, 2))' },
    ],
    sourceUrl: `${LEARN_PYTHON_SOURCE_URL}/tree/master/src/classes`,
    sourcePath: 'src/classes',
    xpReward: 60,
  },
  {
    id: 'mastery-modules',
    category: 'modules',
    categoryLabel: 'Modules',
    title: 'Python Imports, Namespaces, & __name__ == "__main__"',
    summary:
      'Structure clean multi-file packages and understand how Python resolves module namespaces.',
    explanation:
      'Every Python file is a module with its own namespace. Checking `if __name__ == "__main__":` ensures test or CLI code runs only when invoked directly, not when imported by another module.',
    keyTakeaways: [
      'Prefer explicit imports (`from math import sqrt`) over wildcard imports (`from math import *`).',
      'Group imports: standard library, third-party packages, then local modules.',
      'Use `dir(module)` to inspect exported attributes dynamically.',
    ],
    codeExample: `import math
from statistics import median

assert math.gcd(48, 18) == 6
assert median([10, 2, 8]) == 8
print("Standard module imports verified!")`,
    practicePrompt: 'Using math.gcd, write simplify_fraction(num, den) returning the reduced (num, den) tuple.',
    practiceStarterCode: `import math

def simplify_fraction(num, den):
    pass

assert simplify_fraction(12, 18) == (2, 3)
print("Verified!")`,
    testCases: [
      { id: 'm_md_1', name: 'Reduces 12/18 to (2, 3)', testCode: 'assert simplify_fraction(12, 18) == (2, 3)' },
      { id: 'm_md_2', name: 'Hidden co-prime and unit fractions', hidden: true, testCode: 'assert simplify_fraction(7, 13) == (7, 13) and simplify_fraction(25, 5) == (5, 1)' },
    ],
    sourceUrl: `${LEARN_PYTHON_SOURCE_URL}/tree/master/src/modules`,
    sourcePath: 'src/modules',
    xpReward: 50,
  },
  {
    id: 'mastery-files',
    category: 'files',
    categoryLabel: 'Files & Context',
    title: 'Context Managers (with) & In-Memory File Streams',
    summary:
      'Write leak-free file I/O using `with` context managers and test file code cleanly with io.StringIO.',
    explanation:
      'The `with` statement guarantees resources are closed even when exceptions occur. In automated tests, `io.StringIO` behaves identically to an open text file without touching disk.',
    keyTakeaways: [
      'Always open files with `with open(path, mode, encoding="utf-8") as f:`.',
      'Read large files line-by-line (`for line in f:`) to keep memory constant.',
      'Use `io.StringIO` for fast, deterministic unit tests of file parsers.',
    ],
    codeExample: `import io

csv_stream = io.StringIO("name,xp\\nAda,400\\nGrace,550\\n")
with csv_stream as f:
    header = f.readline().strip()
    rows = [line.strip().split(",") for line in f]

assert header == "name,xp" and len(rows) == 2
print("Parsed rows:", rows)`,
    practicePrompt: 'Write parse_kv_stream(text) using io.StringIO to parse "key=value" lines (ignoring blank lines and # comments) into a dict.',
    practiceStarterCode: `import io

def parse_kv_stream(text):
    pass

sample = "# config\\nhost=localhost\\n\\nport=8080\\n"
assert parse_kv_stream(sample) == {"host": "localhost", "port": "8080"}
print("Verified!")`,
    testCases: [
      { id: 'm_fl_1', name: 'Parses key=value ignoring comments & blanks', testCode: 'assert parse_kv_stream("# c\\nhost=localhost\\n\\nport=8080\\n") == {"host": "localhost", "port": "8080"}' },
      { id: 'm_fl_2', name: 'Hidden whitespace trimming check', hidden: true, testCode: 'assert parse_kv_stream("  mode = prod \\n# end") == {"mode": "prod"}' },
    ],
    sourceUrl: `${LEARN_PYTHON_SOURCE_URL}/tree/master/src/files`,
    sourcePath: 'src/files',
    xpReward: 55,
  },
  {
    id: 'mastery-standard-libraries',
    category: 'standard_libraries',
    categoryLabel: 'Standard Libraries',
    title: 'Power Tools: collections.Counter, itertools, & json',
    summary:
      'Write concise, idiomatic Python by leaning on Python’s batteries-included standard library.',
    explanation:
      'Python ships with battle-tested standard library utilities. `collections.Counter` tallies frequencies in one line, `collections.defaultdict` simplifies grouping, and `json` handles lossless structured serialization.',
    keyTakeaways: [
      '`Counter(items).most_common(k)` finds top-K elements in clean, readable C-backed speed.',
      '`json.dumps(obj, sort_keys=True)` produces deterministic JSON snapshots.',
      '`itertools.groupby` and `combinations` eliminate tedious manual loops.',
    ],
    codeExample: `from collections import Counter
import json

counts = Counter(["py", "sql", "py", "git", "py", "sql"])
assert counts.most_common(2) == [("py", 3), ("sql", 2)]
payload = json.dumps(dict(counts), sort_keys=True)
print("Serialized:", payload)`,
    practicePrompt: 'Using collections.Counter, write top_k_words(text, k) returning the top k lowercase words as a list of (word, count) tuples.',
    practiceStarterCode: `from collections import Counter

def top_k_words(text, k):
    pass

assert top_k_words("py code py quest py code", 2) == [("py", 3), ("code", 2)]
print("Verified!")`,
    testCases: [
      { id: 'm_sl_1', name: 'Returns top K word frequencies', testCode: 'assert top_k_words("py code py quest py code", 2) == [("py", 3), ("code", 2)]' },
      { id: 'm_sl_2', name: 'Hidden case-insensitive check', hidden: true, testCode: 'assert top_k_words("Alpha alpha BETA", 1) == [("alpha", 2)]' },
    ],
    sourceUrl: `${LEARN_PYTHON_SOURCE_URL}/tree/master/src/standard_libraries`,
    sourcePath: 'src/standard_libraries',
    xpReward: 60,
  },
];
