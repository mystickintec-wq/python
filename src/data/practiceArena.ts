import type { PracticeChallenge, QuizQuestion } from '../types';

export const PRACTICE_CHALLENGES: PracticeChallenge[] = [
  {
    id: 'alg-two-sum',
    category: 'algorithms',
    title: 'Two Sum Index Finder',
    difficulty: 'beginner',
    topicTag: 'Hash Maps · O(n)',
    description:
      'Write a function two_sum(nums, target) that returns a tuple of the two 0-based indices (i, j) with i < j whose values add up to target. Return None if no pair exists.',
    starterCode: `def two_sum(nums, target):
    # Track seen values -> index in a dictionary for O(n) lookup
    pass

print(two_sum([2, 7, 11, 15], 9))`,
    hint: 'Store seen[val] = idx as you iterate; check if (target - val) is already in seen.',
    xpReward: 85,
    testCases: [
      { id: 'pa_1_1', name: 'Finds (0, 1) for [2, 7, 11, 15], target 9', testCode: 'assert two_sum([2, 7, 11, 15], 9) == (0, 1)' },
      { id: 'pa_1_2', name: 'Handles duplicate numbers cleanly', testCode: 'assert two_sum([3, 3], 6) == (0, 1)' },
      { id: 'pa_1_3', name: 'Hidden no-solution and negative numbers', hidden: true, testCode: 'assert two_sum([-3, 4, 3, 90], 0) == (0, 2) and two_sum([1, 2, 3], 10) is None' },
    ],
  },
  {
    id: 'alg-valid-brackets',
    category: 'algorithms',
    title: 'Balanced Brackets Validator',
    difficulty: 'intermediate',
    topicTag: 'Stacks · Strings',
    description:
      'Write a function is_balanced(expr) that verifies whether all brackets (), [], and {} in expr are properly closed in the correct nested order.',
    starterCode: `def is_balanced(expr):
    # Use a list as a stack and match closing brackets to their openers
    pass

print(is_balanced("{[()]}"))`,
    hint: 'Push opening brackets onto stack; when encountering a closer, pop and confirm it matches pairs[ch].',
    xpReward: 110,
    testCases: [
      { id: 'pa_2_1', name: 'Valid nested brackets return True', testCode: 'assert is_balanced("{[()]}") is True and is_balanced("()[]{}") is True' },
      { id: 'pa_2_2', name: 'Mismatched order returns False', testCode: 'assert is_balanced("([)]") is False and is_balanced("(") is False' },
      { id: 'pa_2_3', name: 'Hidden text with embedded brackets', hidden: true, testCode: 'assert is_balanced("def f(x): return [x]") is True and is_balanced("}") is False' },
    ],
  },
  {
    id: 'alg-run-length',
    category: 'algorithms',
    title: 'Run-Length String Encoder',
    difficulty: 'advanced',
    topicTag: 'Two Pointers · Compression',
    description:
      'Write a function rle_encode(text) that compresses consecutive repeated characters into "<char><count>" tokens (e.g., "aaabbc" -> "a3b2c1"). Return "" for an empty string.',
    starterCode: `def rle_encode(text):
    pass

print(rle_encode("aaabbc"))`,
    hint: 'Walk the string tracking current char and run length; flush when the char changes or at the end.',
    xpReward: 135,
    testCases: [
      { id: 'pa_3_1', name: 'Compresses standard string', testCode: 'assert rle_encode("aaabbc") == "a3b2c1"' },
      { id: 'pa_3_2', name: 'Handles empty and single-char string', testCode: 'assert rle_encode("") == "" and rle_encode("x") == "x1"' },
      { id: 'pa_3_3', name: 'Hidden non-contiguous repeats stay separate', hidden: true, testCode: 'assert rle_encode("abaab") == "a1b1a2b1"' },
    ],
  },
  {
    id: 'dbg-mutable-loop',
    category: 'debugging',
    title: 'Fix the Off-By-One & Mutation Bug',
    difficulty: 'beginner',
    topicTag: 'Debugging · Lists',
    description:
      'The starter function remove_negatives(nums) has a classic Python bug: mutating a list while iterating over it skips elements. Fix it so it returns a new list containing only numbers >= 0 without mutating the caller’s list.',
    starterCode: `def remove_negatives(nums):
    # BUG: mutating while iterating skips adjacent negatives!
    for n in nums:
        if n < 0:
            nums.remove(n)
    return nums

print(remove_negatives([-1, -2, 3, -4, 0, 5]))`,
    hint: 'Replace the in-place remove loop with a clean list comprehension: return [n for n in nums if n >= 0].',
    xpReward: 80,
    testCases: [
      { id: 'pd_1_1', name: 'Removes adjacent negative numbers properly', testCode: 'assert remove_negatives([-1, -2, 3, -4, 0, 5]) == [3, 0, 5]' },
      { id: 'pd_1_2', name: 'Does not mutate original list', testCode: 'orig = [-5, -1, 2]\nres = remove_negatives(orig)\nassert res == [2] and orig == [-5, -1, 2]' },
      { id: 'pd_1_3', name: 'Hidden all-negative check', hidden: true, testCode: 'assert remove_negatives([-1, -2, -3]) == []' },
    ],
  },
  {
    id: 'dbg-avg-crash',
    category: 'debugging',
    title: 'Debug Division & Type Conversion Crash',
    difficulty: 'intermediate',
    topicTag: 'Debugging · Exceptions',
    description:
      'Fix average_valid_scores(raw_scores) so it ignores None/non-numeric entries, prevents ZeroDivisionError when no valid scores exist (returning 0.0), and rounds the average to 2 decimals.',
    starterCode: `def average_valid_scores(raw_scores):
    # BUGS: crashes on None, strings, and empty inputs!
    total = sum(raw_scores)
    return round(total / len(raw_scores), 2)

print(average_valid_scores([80, "90", None, "N/A", 100]))`,
    hint: 'Iterate and try float(item) (skipping bool and None), collect valid numbers, and return 0.0 if none.',
    xpReward: 100,
    testCases: [
      { id: 'pd_2_1', name: 'Parses mixed valid strings & numbers', testCode: 'assert average_valid_scores([80, "90", None, "N/A", 100]) == 90.0' },
      { id: 'pd_2_2', name: 'Handles empty or all-invalid list safely', testCode: 'assert average_valid_scores([]) == 0.0 and average_valid_scores([None, "bad"]) == 0.0' },
      { id: 'pd_2_3', name: 'Hidden fractional rounding test', hidden: true, testCode: 'assert average_valid_scores(["10", 20, "25"]) == 18.33' },
    ],
  },
  {
    id: 'cmp-slugify',
    category: 'completion',
    title: 'Complete the URL Slug Generator',
    difficulty: 'beginner',
    topicTag: 'Code Completion · Regex',
    description:
      'Complete slugify(title) so it lowercases text, replaces non-alphanumeric runs with single hyphens "-", and strips leading/trailing hyphens.',
    starterCode: `import re

def slugify(title):
    cleaned = title.strip().lower()
    # TODO: replace non-alphanumeric sequences with "-" and strip edge hyphens
    return cleaned

print(slugify("  30 Days of Python: Code Quest!  "))`,
    hint: 'Use re.sub(r"[^a-z0-9]+", "-", cleaned).strip("-").',
    xpReward: 85,
    testCases: [
      { id: 'pc_1_1', name: 'Formats title into clean URL slug', testCode: 'assert slugify("  30 Days of Python: Code Quest!  ") == "30-days-of-python-code-quest"' },
      { id: 'pc_1_2', name: 'Collapses multiple punctuation marks', testCode: 'assert slugify("Hello---World???") == "hello-world"' },
      { id: 'pc_1_3', name: 'Hidden punctuation-only string returns empty', hidden: true, testCode: 'assert slugify("!!!") == ""' },
    ],
  },
  {
    id: 'cmp-lru-memo',
    category: 'completion',
    title: 'Complete Memoized Fibonacci',
    difficulty: 'intermediate',
    topicTag: 'Code Completion · Recursion',
    description:
      'Complete fast_fib(n) using memoization (or iteration) so fast_fib(45) computes instantaneously without exponential recursion timeout.',
    starterCode: `def fast_fib(n, memo=None):
    if memo is None:
        memo = {0: 0, 1: 1}
    # TODO: return cached value or compute & store memo[n]
    pass

print(fast_fib(10), fast_fib(35))`,
    hint: 'If n in memo: return memo[n]; memo[n] = fast_fib(n - 1, memo) + fast_fib(n - 2, memo); return memo[n].',
    xpReward: 115,
    testCases: [
      { id: 'pc_2_1', name: 'Matches base and small Fibonacci values', testCode: 'assert [fast_fib(i) for i in range(8)] == [0, 1, 1, 2, 3, 5, 8, 13]' },
      { id: 'pc_2_2', name: 'Computes fast_fib(40) quickly', testCode: 'assert fast_fib(40) == 102334155' },
      { id: 'pc_2_3', name: 'Hidden fast_fib(50) check', hidden: true, testCode: 'assert fast_fib(50) == 12586269025' },
    ],
  },
];

export const MULTI_TOPIC_SPEED_QUIZ: QuizQuestion[] = [
  {
    id: 'sq1',
    type: 'code_output',
    question: 'What is printed by the following Python snippet?',
    codeSnippet: 'nums = [1, 2, 3]\nalias = nums\nalias.append(4)\nprint(len(nums))',
    options: ['3', '4', 'TypeError', 'None'],
    correctIndex: 1,
    explanation: 'Lists are mutable; alias references the exact same list object as nums.',
  },
  {
    id: 'sq2',
    type: 'true_false',
    question: 'True or False: A Python tuple containing a list inside it (e.g., (1, [2, 3])) can be used as a dictionary key.',
    options: ['True', 'False'],
    correctIndex: 1,
    explanation: 'False — a tuple is hashable only when ALL of its elements are hashable; lists are unhashable.',
  },
  {
    id: 'sq3',
    type: 'multiple_choice',
    question: 'Which average time complexity describes checking `key in my_dict` in Python?',
    options: ['O(1) constant time', 'O(log n) logarithmic time', 'O(n) linear time', 'O(n^2) quadratic time'],
    correctIndex: 0,
    explanation: 'Python dictionaries use hash tables, giving O(1) average-case membership lookup.',
  },
  {
    id: 'sq4',
    type: 'code_output',
    question: 'What does this expression evaluate to?',
    codeSnippet: 'print([x * 2 for x in range(4) if x % 2 == 1])',
    options: ['[0, 2, 4, 6]', '[2, 6]', '[1, 3]', '[2, 4]'],
    correctIndex: 1,
    explanation: 'Odd numbers in range(4) are 1 and 3; doubling them yields [2, 6].',
  },
  {
    id: 'sq5',
    type: 'multiple_choice',
    question: 'What is the safest way to check if a variable `value` is None in Python?',
    options: ['value == None', 'value is None', 'type(value) == None', 'not value'],
    correctIndex: 1,
    explanation: 'PEP 8 recommends `is None` because None is a singleton object and `not value` is also True for 0 or "".',
  },
  {
    id: 'sq6',
    type: 'true_false',
    question: 'True or False: The `else` clause of a `for` loop executes when the loop finishes WITHOUT encountering a `break`.',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'True — `for ... else` runs only if the loop completes normally without breaking.',
  },
];
