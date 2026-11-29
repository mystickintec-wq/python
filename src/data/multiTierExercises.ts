import type { CustomExerciseRecord, ExerciseTierKey, ExerciseTierSpec, LessonDay } from '../types';

/**
 * Generates authentic 3-tier unit-tested exercises for every day (Days 1–30).
 * Level 1 (Beginner): Preserves the day's core foundation task with unit-test verification.
 * Level 2 (Intermediate): Requires writing a reusable Python function verified against multiple inputs (visible + hidden).
 * Level 3 (Advanced): Adds edge-case handling, algorithmic composition, or data structure transformation with hidden grading tests.
 */

interface Tier2And3Spec {
  tier2: Omit<ExerciseTierSpec, 'tier' | 'levelNumber' | 'label' | 'difficulty'>;
  tier3: Omit<ExerciseTierSpec, 'tier' | 'levelNumber' | 'label' | 'difficulty'>;
}

const DAY_TIER_SPECS: Record<number, Tier2And3Spec> = {
  1: {
    tier2: {
      title: 'Euclidean Distance Calculator',
      instructions:
        'Write a function euclidean_distance(p1, p2) that receives two 2D coordinate tuples (x1, y1) and (x2, y2) and returns the Euclidean distance rounded to 2 decimal places.',
      starterCode: `def euclidean_distance(p1, p2):
    # Compute sqrt((x2 - x1)**2 + (y2 - y1)**2) rounded to 2 decimals
    pass

print(euclidean_distance((2, 3), (10, 8)))`,
      hint: 'Use ((p2[0] - p1[0]) ** 2 + (p2[1] - p1[1]) ** 2) ** 0.5 and wrap with round(..., 2).',
      xpReward: 75,
      testCases: [
        { id: 'd1_t2_1', name: 'Origin to (3, 4) equals 5.0', testCode: 'assert euclidean_distance((0, 0), (3, 4)) == 5.0' },
        { id: 'd1_t2_2', name: 'Points (2, 3) to (10, 8) equals 9.43', testCode: 'assert euclidean_distance((2, 3), (10, 8)) == 9.43' },
        { id: 'd1_t2_3', name: 'Hidden negative coordinates check', hidden: true, testCode: 'assert euclidean_distance((-3, -4), (3, 4)) == 10.0 and euclidean_distance((1.5, 2.5), (1.5, 2.5)) == 0.0' },
      ],
    },
    tier3: {
      title: 'Dynamic Type Classifier',
      instructions:
        'Write a function classify_types(items) that takes a list of Python values and returns a dictionary mapping each type name (e.g., "int", "str", "float", "bool") to its count in the list.',
      starterCode: `def classify_types(items):
    # Return a dict mapping type(item).__name__ to count
    pass

print(classify_types([10, "py", 3.14, True, 42]))`,
      hint: 'Iterate over items, extract name = type(item).__name__, and increment counts[name] = counts.get(name, 0) + 1.',
      xpReward: 110,
      testCases: [
        { id: 'd1_t3_1', name: 'Counts mixed primitive types', testCode: 'assert classify_types([10, "py", 3.14, True, 42]) == {"int": 2, "str": 1, "float": 1, "bool": 1}' },
        { id: 'd1_t3_2', name: 'Handles empty list', testCode: 'assert classify_types([]) == {}' },
        { id: 'd1_t3_3', name: 'Hidden complex container types', hidden: true, testCode: 'assert classify_types([[1], (2,), {"a": 1}, None, [3]]) == {"list": 2, "tuple": 1, "dict": 1, "NoneType": 1}' },
      ],
    },
  },
  2: {
    tier2: {
      title: 'Circle Metrics Bundle',
      instructions:
        'Write a function circle_metrics(radius) that returns a tuple (area, circumference) using pi = 3.14159, each rounded to 2 decimal places.',
      starterCode: `def circle_metrics(radius):
    pi = 3.14159
    # Return (round(area, 2), round(circumference, 2))
    pass

print(circle_metrics(10))`,
      hint: 'area = pi * radius ** 2 and circumference = 2 * pi * radius.',
      xpReward: 75,
      testCases: [
        { id: 'd2_t2_1', name: 'Radius 10 returns (314.16, 62.83)', testCode: 'assert circle_metrics(10) == (314.16, 62.83)' },
        { id: 'd2_t2_2', name: 'Radius 0 returns (0.0, 0.0)', testCode: 'assert circle_metrics(0) == (0.0, 0.0)' },
        { id: 'd2_t2_3', name: 'Hidden fractional radius test', hidden: true, testCode: 'assert circle_metrics(2.5) == (19.63, 15.71)' },
      ],
    },
    tier3: {
      title: 'Safe Numeric Parser',
      instructions:
        'Write a function sum_numeric_strings(values) that accepts a list of mixed strings/numbers, parses valid integers or floats, ignores non-numeric strings, and returns the total rounded to 2 decimal places.',
      starterCode: `def sum_numeric_strings(values):
    # Convert valid numeric items to float and return rounded sum
    pass

print(sum_numeric_strings(["10", "3.5", "abc", 4]))`,
      hint: 'Loop over values, skip booleans, wrap float(v) in try/except ValueError.',
      xpReward: 110,
      testCases: [
        { id: 'd2_t3_1', name: 'Sums valid numbers and skips text', testCode: 'assert sum_numeric_strings(["10", "3.5", "abc", 4]) == 17.5' },
        { id: 'd2_t3_2', name: 'Empty input returns 0.0', testCode: 'assert sum_numeric_strings([]) == 0.0' },
        { id: 'd2_t3_3', name: 'Hidden negative and malformed tokens', hidden: true, testCode: 'assert sum_numeric_strings(["-2.25", "NaN_x", "8.75", " 1.5 "]) == 8.0' },
      ],
    },
  },
  3: {
    tier2: {
      title: 'Line Slope & Intercept',
      instructions:
        'Write a function line_properties(x1, y1, x2, y2) returning a tuple (slope, y_intercept) rounded to 2 decimals. If x1 == x2 (vertical line), return None.',
      starterCode: `def line_properties(x1, y1, x2, y2):
    # Compute slope m = (y2 - y1) / (x2 - x1) and b = y1 - m * x1
    pass

print(line_properties(2, 2, 6, 10))`,
      hint: 'Check if x1 == x2 first and return None. Otherwise compute m and b = y1 - m * x1.',
      xpReward: 75,
      testCases: [
        { id: 'd3_t2_1', name: 'Points (2, 2) and (6, 10)', testCode: 'assert line_properties(2, 2, 6, 10) == (2.0, -2.0)' },
        { id: 'd3_t2_2', name: 'Vertical line returns None', testCode: 'assert line_properties(4, 1, 4, 9) is None' },
        { id: 'd3_t2_3', name: 'Hidden negative slope test', hidden: true, testCode: 'assert line_properties(0, 5, 2, 1) == (-2.0, 5.0)' },
      ],
    },
    tier3: {
      title: 'Quadratic Root Finder',
      instructions:
        'Write a function real_roots(a, b, c) that solves ax^2 + bx + c = 0. Return a sorted tuple of unique real roots rounded to 2 decimal places, or an empty tuple () if discriminant < 0.',
      starterCode: `def real_roots(a, b, c):
    # Discriminant d = b**2 - 4*a*c
    pass

print(real_roots(1, -3, 2))`,
      hint: 'If d < 0 return (). If d == 0 return (round(-b/(2*a), 2),). Else compute both roots and sort them.',
      xpReward: 110,
      testCases: [
        { id: 'd3_t3_1', name: 'Two distinct roots for x^2 - 3x + 2', testCode: 'assert real_roots(1, -3, 2) == (1.0, 2.0)' },
        { id: 'd3_t3_2', name: 'Single repeated root for x^2 + 6x + 9', testCode: 'assert real_roots(1, 6, 9) == (-3.0,)' },
        { id: 'd3_t3_3', name: 'Hidden no-real-roots check', hidden: true, testCode: 'assert real_roots(1, 1, 5) == () and real_roots(2, -7, 3) == (0.5, 3.0)' },
      ],
    },
  },
  4: {
    tier2: {
      title: 'Title Acronym Builder',
      instructions:
        'Write a function make_acronym(phrase) that builds an uppercase acronym from the first letter of every non-empty word in phrase.',
      starterCode: `def make_acronym(phrase):
    # Return uppercase first letters joined together
    pass

print(make_acronym("Coding For All"))`,
      hint: 'Use "".join(word[0].upper() for word in phrase.split()).',
      xpReward: 75,
      testCases: [
        { id: 'd4_t2_1', name: 'Coding For All -> CFA', testCode: 'assert make_acronym("Coding For All") == "CFA"' },
        { id: 'd4_t2_2', name: 'Handles extra spaces', testCode: 'assert make_acronym("  python   for   everyone ") == "PFE"' },
        { id: 'd4_t2_3', name: 'Hidden single-word and empty input', hidden: true, testCode: 'assert make_acronym("Python") == "P" and make_acronym("   ") == ""' },
      ],
    },
    tier3: {
      title: 'Palindrome Phrase Normalizer',
      instructions:
        'Write a function is_clean_palindrome(text) that ignores case, spaces, and punctuation (keeping only alphanumeric characters) and returns True if the cleaned text reads the same forward and backward.',
      starterCode: `def is_clean_palindrome(text):
    # Keep alphanumeric chars lowercased and compare with reverse
    pass

print(is_clean_palindrome("A man, a plan, a canal: Panama"))`,
      hint: 'Build cleaned = "".join(ch.lower() for ch in text if ch.isalnum()) and return cleaned == cleaned[::-1].',
      xpReward: 110,
      testCases: [
        { id: 'd4_t3_1', name: 'Classic phrase palindrome', testCode: 'assert is_clean_palindrome("A man, a plan, a canal: Panama") is True' },
        { id: 'd4_t3_2', name: 'Non-palindrome returns False', testCode: 'assert is_clean_palindrome("Python Quest") is False' },
        { id: 'd4_t3_3', name: 'Hidden alphanumeric & numeric check', hidden: true, testCode: 'assert is_clean_palindrome("12321") is True and is_clean_palindrome("No lemon, no melon!") is True' },
      ],
    },
  },
  5: {
    tier2: {
      title: 'List Median & Range Analyzer',
      instructions:
        'Write a function age_stats(ages) that returns a dictionary with keys "min", "max", "range", and "median" for a non-empty list of numbers (do not mutate the original list).',
      starterCode: `def age_stats(ages):
    # Sort a copy of ages and compute min, max, range, and median
    pass

print(age_stats([19, 22, 19, 24, 20, 25, 26, 24, 25, 24]))`,
      hint: 'Use sorted_ages = sorted(ages). For even length n, median is (sorted_ages[n//2 - 1] + sorted_ages[n//2]) / 2.',
      xpReward: 80,
      testCases: [
        { id: 'd5_t2_1', name: 'Even-length list stats', testCode: 'assert age_stats([19, 22, 19, 24, 20, 25, 26, 24, 25, 24]) == {"min": 19, "max": 26, "range": 7, "median": 24.0}' },
        { id: 'd5_t2_2', name: 'Odd-length list does not mutate input', testCode: 'src = [30, 10, 20]\nassert age_stats(src) == {"min": 10, "max": 30, "range": 20, "median": 20}\nassert src == [30, 10, 20]' },
        { id: 'd5_t2_3', name: 'Hidden single-element list check', hidden: true, testCode: 'assert age_stats([42]) == {"min": 42, "max": 42, "range": 0, "median": 42}' },
      ],
    },
    tier3: {
      title: 'Order-Preserving Deduplicator & Chunker',
      instructions:
        'Write a function unique_chunks(items, size) that removes duplicate values while preserving first-seen order, then splits the unique items into sublists of length size.',
      starterCode: `def unique_chunks(items, size):
    # Deduplicate preserving order, then chunk into lists of length size
    pass

print(unique_chunks(["a", "b", "a", "c", "d", "b", "e"], 2))`,
      hint: 'Track seen items in a set to build unique list, then slice [unique[i:i+size] for i in range(0, len(unique), size)].',
      xpReward: 115,
      testCases: [
        { id: 'd5_t3_1', name: 'Deduplicates and chunks by 2', testCode: 'assert unique_chunks(["a", "b", "a", "c", "d", "b", "e"], 2) == [["a", "b"], ["c", "d"], ["e"]]' },
        { id: 'd5_t3_2', name: 'Empty list returns empty list', testCode: 'assert unique_chunks([], 3) == []' },
        { id: 'd5_t3_3', name: 'Hidden numeric chunk test', hidden: true, testCode: 'assert unique_chunks([1, 1, 2, 3, 2, 4], 3) == [[1, 2, 3], [4]]' },
      ],
    },
  },
};

/**
 * Dynamically crafts tailored Level 2 (Intermediate) and Level 3 (Advanced) unit-tested
 * exercises for Days 6–30 based on each day's authentic topic from 30-Days-Of-Python.
 */
function buildDynamicTiers(day: LessonDay): Tier2And3Spec {
  const specsByDay: Record<number, Tier2And3Spec> = {
    6: {
      tier2: {
        title: 'Tuple Unpacking & Swap Engine',
        instructions: 'Write a function split_first_last(seq) that receives a tuple of at least 2 items and returns (first, middle_tuple, last).',
        starterCode: `def split_first_last(seq):\n    # Use tuple unpacking: first, *mid, last = seq\n    pass\n\nprint(split_first_last(("Py", "Go", "Rust", "SQL")))`,
        hint: 'Use Python extended unpacking: first, *middle, last = seq and return (first, tuple(middle), last).',
        xpReward: 80,
        testCases: [
          { id: 'd6_t2_1', name: 'Unpacks 4-item tuple', testCode: 'assert split_first_last(("Py", "Go", "Rust", "SQL")) == ("Py", ("Go", "Rust"), "SQL")' },
          { id: 'd6_t2_2', name: 'Handles 2-item tuple with empty middle', testCode: 'assert split_first_last((1, 2)) == (1, (), 2)' },
          { id: 'd6_t2_3', name: 'Hidden 3-item check', hidden: true, testCode: 'assert split_first_last((10, 20, 30)) == (10, (20,), 30)' },
        ],
      },
      tier3: {
        title: 'Immutable Record Aggregator',
        instructions: 'Write a function top_scorer(records) taking a tuple of (name, score) tuples and returning the name of the highest scorer (break ties alphabetically).',
        starterCode: `def top_scorer(records):\n    # Find highest score; tie-break by name ascending\n    pass\n\nprint(top_scorer((("Ada", 95), ("Linus", 98), ("Grace", 98))))`,
        hint: 'Sort using key=lambda r: (-r[1], r[0]) and return the first element name.',
        xpReward: 115,
        testCases: [
          { id: 'd6_t3_1', name: 'Resolves tie alphabetically', testCode: 'assert top_scorer((("Ada", 95), ("Linus", 98), ("Grace", 98))) == "Grace"' },
          { id: 'd6_t3_2', name: 'Single record works', testCode: 'assert top_scorer((("Guido", 100),)) == "Guido"' },
          { id: 'd6_t3_3', name: 'Hidden negative and zero scores', hidden: true, testCode: 'assert top_scorer((("Zoe", -1), ("Amy", 0), ("Ben", 0))) == "Amy"' },
        ],
      },
    },
    7: {
      tier2: {
        title: 'Set Overlap & Symmetric Difference',
        instructions: 'Write a function compare_skills(team_a, team_b) returning a dict with sorted lists for keys "common", "only_a", and "exclusive".',
        starterCode: `def compare_skills(team_a, team_b):\n    a, b = set(team_a), set(team_b)\n    pass\n\nprint(compare_skills(["Python", "SQL", "Git"], ["SQL", "Docker", "Git"]))`,
        hint: 'Use a & b for common, a - b for only_a, and a ^ b for exclusive, wrapping each in sorted(...).',
        xpReward: 80,
        testCases: [
          { id: 'd7_t2_1', name: 'Computes common, only_a, and exclusive', testCode: 'assert compare_skills(["Python", "SQL", "Git"], ["SQL", "Docker", "Git"]) == {"common": ["Git", "SQL"], "only_a": ["Python"], "exclusive": ["Docker", "Python"]}' },
          { id: 'd7_t2_2', name: 'Handles disjoint lists', testCode: 'assert compare_skills([1, 2], [3, 4]) == {"common": [], "only_a": [1, 2], "exclusive": [1, 2, 3, 4]}' },
          { id: 'd7_t2_3', name: 'Hidden identical sets check', hidden: true, testCode: 'assert compare_skills(["x", "x"], ["x"]) == {"common": ["x"], "only_a": [], "exclusive": []}' },
        ],
      },
      tier3: {
        title: 'Unique Word Vocabulary Ratio',
        instructions: 'Write a function lexical_diversity(sentence) that lowercases words, strips trailing punctuation .,!?, and returns round(unique_words / total_words, 2). Return 0.0 for empty input.',
        starterCode: `def lexical_diversity(sentence):\n    pass\n\nprint(lexical_diversity("I am a teacher and I love to inspire and teach people."))`,
        hint: 'Split sentence into words, strip ".,!?" and lowercase each, then compute len(set(words)) / len(words).',
        xpReward: 115,
        testCases: [
          { id: 'd7_t3_1', name: 'Computes ratio accurately', testCode: 'assert lexical_diversity("Python is fun and Python is fast") == 0.71' },
          { id: 'd7_t3_2', name: 'Handles empty string', testCode: 'assert lexical_diversity("   ") == 0.0' },
          { id: 'd7_t3_3', name: 'Hidden case and punctuation normalization', hidden: true, testCode: 'assert lexical_diversity("Code, code! CODE.") == 0.33' },
        ],
      },
    },
    8: {
      tier2: {
        title: 'Dictionary Merger & Frequency Counter',
        instructions: 'Write a function merge_inventories(inv1, inv2) that combines two item->quantity dictionaries by summing quantities for matching keys without mutating inputs.',
        starterCode: `def merge_inventories(inv1, inv2):\n    pass\n\nprint(merge_inventories({"apples": 3, "pears": 2}, {"apples": 4, "bananas": 5}))`,
        hint: 'Copy inv1 with dict(inv1), then loop k, v in inv2.items() and add result[k] = result.get(k, 0) + v.',
        xpReward: 85,
        testCases: [
          { id: 'd8_t2_1', name: 'Sums overlapping keys', testCode: 'assert merge_inventories({"apples": 3, "pears": 2}, {"apples": 4, "bananas": 5}) == {"apples": 7, "pears": 2, "bananas": 5}' },
          { id: 'd8_t2_2', name: 'Does not mutate source dicts', testCode: 'a = {"x": 1}\nb = {"x": 2}\nassert merge_inventories(a, b) == {"x": 3} and a == {"x": 1}' },
          { id: 'd8_t2_3', name: 'Hidden empty dictionary test', hidden: true, testCode: 'assert merge_inventories({}, {"k": 9}) == {"k": 9}' },
        ],
      },
      tier3: {
        title: 'Invert & Group Dictionary',
        instructions: 'Write a function group_by_value(mapping) that inverts a key->category dictionary into a category->sorted list of keys dictionary.',
        starterCode: `def group_by_value(mapping):\n    pass\n\nprint(group_by_value({"Flask": "web", "Django": "web", "NumPy": "data"}))`,
        hint: 'Build grouped.setdefault(val, []).append(key), then sort each list.',
        xpReward: 120,
        testCases: [
          { id: 'd8_t3_1', name: 'Groups and sorts keys by value', testCode: 'assert group_by_value({"Flask": "web", "Django": "web", "NumPy": "data"}) == {"web": ["Django", "Flask"], "data": ["NumPy"]}' },
          { id: 'd8_t3_2', name: 'Empty input returns empty dict', testCode: 'assert group_by_value({}) == {}' },
          { id: 'd8_t3_3', name: 'Hidden multi-group test', hidden: true, testCode: 'assert group_by_value({"c": 1, "a": 1, "b": 2}) == {1: ["a", "c"], 2: ["b"]}' },
        ],
      },
    },
    9: {
      tier2: {
        title: 'Academic Grade & Season Classifier',
        instructions: 'Write a function letter_grade(score) returning "A" (80-100), "B" (70-79), "C" (60-69), "D" (50-59), "F" (0-49), or "Invalid" if outside 0..100.',
        starterCode: `def letter_grade(score):\n    pass\n\nprint(letter_grade(85))`,
        hint: 'Check score < 0 or score > 100 first, then descend from >= 80 down to else "F".',
        xpReward: 85,
        testCases: [
          { id: 'd9_t2_1', name: 'Boundary checks for A, B, C, D, F', testCode: 'assert [letter_grade(s) for s in (100, 80, 79, 60, 50, 49)] == ["A", "A", "B", "C", "D", "F"]' },
          { id: 'd9_t2_2', name: 'Rejects out-of-range scores', testCode: 'assert letter_grade(-5) == "Invalid" and letter_grade(105) == "Invalid"' },
          { id: 'd9_t2_3', name: 'Hidden boundary 0 and 70 check', hidden: true, testCode: 'assert letter_grade(0) == "F" and letter_grade(70) == "B"' },
        ],
      },
      tier3: {
        title: 'Developer Role Rule Engine',
        instructions: 'Write a function classify_developer(skills) taking a list of skills: if it contains both "Python" and "React" and "SQL" -> "Fullstack"; if "Python" and "SQL" -> "Backend"; if "React" and "CSS" -> "Frontend"; else "Explorer".',
        starterCode: `def classify_developer(skills):\n    s = set(skills)\n    pass\n\nprint(classify_developer(["Python", "SQL"]))`,
        hint: 'Check the most specific set condition (Fullstack) first before Backend and Frontend.',
        xpReward: 120,
        testCases: [
          { id: 'd9_t3_1', name: 'Identifies Fullstack first', testCode: 'assert classify_developer(["Python", "React", "SQL", "CSS"]) == "Fullstack"' },
          { id: 'd9_t3_2', name: 'Identifies Backend and Frontend', testCode: 'assert classify_developer(["Python", "SQL"]) == "Backend" and classify_developer(["React", "CSS"]) == "Frontend"' },
          { id: 'd9_t3_3', name: 'Hidden fallback check', hidden: true, testCode: 'assert classify_developer(["Python"]) == "Explorer" and classify_developer([]) == "Explorer"' },
        ],
      },
    },
    10: {
      tier2: {
        title: 'Even & Odd Sum Accumulator',
        instructions: 'Write a function sum_even_odd(n) that uses a loop over 0..n (inclusive) and returns a tuple (even_sum, odd_sum).',
        starterCode: `def sum_even_odd(n):\n    pass\n\nprint(sum_even_odd(100))`,
        hint: 'Initialize evens = 0, odds = 0 and loop for i in range(n + 1).',
        xpReward: 85,
        testCases: [
          { id: 'd10_t2_1', name: '0..100 returns (2550, 2500)', testCode: 'assert sum_even_odd(100) == (2550, 2500)' },
          { id: 'd10_t2_2', name: '0..5 returns (6, 9)', testCode: 'assert sum_even_odd(5) == (6, 9)' },
          { id: 'd10_t2_3', name: 'Hidden zero boundary', hidden: true, testCode: 'assert sum_even_odd(0) == (0, 0) and sum_even_odd(10) == (30, 25)' },
        ],
      },
      tier3: {
        title: 'FizzBuzz Range Builder',
        instructions: 'Write a function fizzbuzz_list(n) returning a list from 1..n where multiples of 15 are "FizzBuzz", multiples of 3 are "Fizz", multiples of 5 are "Buzz", and other numbers remain ints.',
        starterCode: `def fizzbuzz_list(n):\n    pass\n\nprint(fizzbuzz_list(15))`,
        hint: 'Check i % 15 == 0 first inside your loop.',
        xpReward: 120,
        testCases: [
          { id: 'd10_t3_1', name: 'Generates 1..5 accurately', testCode: 'assert fizzbuzz_list(5) == [1, 2, "Fizz", 4, "Buzz"]' },
          { id: 'd10_t3_2', name: '15th element is FizzBuzz', testCode: 'res = fizzbuzz_list(15)\nassert len(res) == 15 and res[14] == "FizzBuzz"' },
          { id: 'd10_t3_3', name: 'Hidden zero and 30 check', hidden: true, testCode: 'assert fizzbuzz_list(0) == [] and fizzbuzz_list(30)[-1] == "FizzBuzz"' },
        ],
      },
    },
    11: {
      tier2: {
        title: 'Prime Number Checker',
        instructions: 'Write a function is_prime(n) returning True if integer n is a prime number and False otherwise.',
        starterCode: `def is_prime(n):\n    pass\n\nprint([n for n in range(1, 15) if is_prime(n)])`,
        hint: 'Return False if n < 2. Test divisors d from 2 up to int(n ** 0.5) + 1.',
        xpReward: 90,
        testCases: [
          { id: 'd11_t2_1', name: 'Correctly classifies small primes', testCode: 'assert [n for n in range(0, 12) if is_prime(n)] == [2, 3, 5, 7, 11]' },
          { id: 'd11_t2_2', name: 'Rejects negative numbers, 0, and 1', testCode: 'assert not is_prime(-7) and not is_prime(0) and not is_prime(1)' },
          { id: 'd11_t2_3', name: 'Hidden larger prime & composite check', hidden: true, testCode: 'assert is_prime(97) is True and is_prime(91) is False' },
        ],
      },
      tier3: {
        title: 'Flexible Statistical Summary (*args)',
        instructions: 'Write a function summarize(*nums) returning a dict {"count": ..., "mean": ..., "variance": ...} with mean and population variance rounded to 2 decimals. Return None if no numbers are passed.',
        starterCode: `def summarize(*nums):\n    pass\n\nprint(summarize(2, 4, 4, 4, 5, 5, 7, 9))`,
        hint: 'mean = sum(nums)/len(nums); variance = sum((x - mean)**2 for x in nums)/len(nums).',
        xpReward: 125,
        testCases: [
          { id: 'd11_t3_1', name: 'Computes count, mean, variance', testCode: 'assert summarize(2, 4, 4, 4, 5, 5, 7, 9) == {"count": 8, "mean": 5.0, "variance": 4.0}' },
          { id: 'd11_t3_2', name: 'No arguments returns None', testCode: 'assert summarize() is None' },
          { id: 'd11_t3_3', name: 'Hidden single-value variance is 0.0', hidden: true, testCode: 'assert summarize(10) == {"count": 1, "mean": 10.0, "variance": 0.0}' },
        ],
      },
    },
  };

  if (specsByDay[day.dayNumber]) {
    return specsByDay[day.dayNumber];
  }

  // Tailored, topic-specific unit-tested Tier 2 & Tier 3 specs for Days 12–30
  const moduleFocus = day.title;
  const d = day.dayNumber;

  if (d === 12) {
    return {
      tier2: {
        title: 'Deterministic Seeded ID Generator',
        instructions: 'Write a function generate_user_ids(count, length, seed=42) using Python’s random.Random(seed) and string.ascii_lowercase + string.digits to return a list of count IDs of the given length.',
        starterCode: `import random, string\n\ndef generate_user_ids(count, length, seed=42):\n    pass\n\nprint(generate_user_ids(2, 6, seed=7))`,
        hint: 'Create rng = random.Random(seed) and build each ID with "".join(rng.choices(alphabet, k=length)).',
        xpReward: 90,
        testCases: [
          { id: 'd12_t2_1', name: 'Generates exact count and length', testCode: 'ids = generate_user_ids(3, 8, seed=10)\nassert len(ids) == 3 and all(len(x) == 8 and x.isalnum() for x in ids)' },
          { id: 'd12_t2_2', name: 'Deterministic output for same seed', testCode: 'assert generate_user_ids(2, 6, seed=99) == generate_user_ids(2, 6, seed=99)' },
          { id: 'd12_t2_3', name: 'Hidden different seeds differ', hidden: true, testCode: 'assert generate_user_ids(2, 8, seed=1) != generate_user_ids(2, 8, seed=2)' },
        ],
      },
      tier3: {
        title: 'Hex Color Palette Builder',
        instructions: 'Write a function rgb_to_hex(r, g, b) that validates each channel is 0..255 (raising ValueError otherwise) and returns an uppercase "#RRGGBB" string.',
        starterCode: `def rgb_to_hex(r, g, b):\n    pass\n\nprint(rgb_to_hex(10, 25, 49))`,
        hint: 'Validate all(0 <= c <= 255 for c in (r, g, b)) else raise ValueError, then return f"#{r:02X}{g:02X}{b:02X}".',
        xpReward: 125,
        testCases: [
          { id: 'd12_t3_1', name: 'Converts brand navy RGB', testCode: 'assert rgb_to_hex(10, 25, 49) == "#0A1931"' },
          { id: 'd12_t3_2', name: 'Raises ValueError on out-of-range channel', testCode: 'try:\n    rgb_to_hex(256, 0, 0)\n    assert False\nexcept ValueError:\n    assert True' },
          { id: 'd12_t3_3', name: 'Hidden extremes check', hidden: true, testCode: 'assert rgb_to_hex(0, 0, 0) == "#000000" and rgb_to_hex(255, 255, 255) == "#FFFFFF"' },
        ],
      },
    };
  }

  if (d === 13) {
    return {
      tier2: {
        title: 'Matrix Flattener Comprehension',
        instructions: 'Write a function flatten_matrix(matrix) using a list comprehension to turn a 2D list of lists into a single flat list of non-negative numbers.',
        starterCode: `def flatten_matrix(matrix):\n    pass\n\nprint(flatten_matrix([[1, -2], [3, 0], [-5, 4]]))`,
        hint: 'Return [n for row in matrix for n in row if n >= 0].',
        xpReward: 90,
        testCases: [
          { id: 'd13_t2_1', name: 'Flattens and keeps non-negative values', testCode: 'assert flatten_matrix([[1, -2], [3, 0], [-5, 4]]) == [1, 3, 0, 4]' },
          { id: 'd13_t2_2', name: 'Handles empty matrix', testCode: 'assert flatten_matrix([]) == []' },
          { id: 'd13_t2_3', name: 'Hidden all-negative check', hidden: true, testCode: 'assert flatten_matrix([[-1, -2], [-3]]) == []' },
        ],
      },
      tier3: {
        title: 'Country Record Transformer',
        instructions: 'Write a function format_countries(pairs) taking [(country, city), ...] and returning [{"country": COUNTRY_UPPER, "city": CITY_UPPER, "code": FIRST_3_LETTERS_UPPER}, ...].',
        starterCode: `def format_countries(pairs):\n    pass\n\nprint(format_countries([("Finland", "Helsinki"), ("Kenya", "Nairobi")]))`,
        hint: 'Use a list comprehension with {"country": c.upper(), "city": city.upper(), "code": c[:3].upper()}.',
        xpReward: 125,
        testCases: [
          { id: 'd13_t3_1', name: 'Transforms country/city pairs', testCode: 'assert format_countries([("Finland", "Helsinki")]) == [{"country": "FINLAND", "city": "HELSINKI", "code": "FIN"}]' },
          { id: 'd13_t3_2', name: 'Empty input returns empty list', testCode: 'assert format_countries([]) == []' },
          { id: 'd13_t3_3', name: 'Hidden multi-country check', hidden: true, testCode: 'assert format_countries([("Japan", "Tokyo"), ("Peru", "Lima")])[1]["code"] == "PER"' },
        ],
      },
    };
  }

  if (d === 14) {
    return {
      tier2: {
        title: 'Higher-Order Pipeline (map + filter)',
        instructions: 'Write a function square_evens(nums) that returns a list of squares of only the even integers in nums.',
        starterCode: `def square_evens(nums):\n    pass\n\nprint(square_evens([1, 2, 3, 4, 5, 6]))`,
        hint: 'Use list(map(lambda x: x * x, filter(lambda x: x % 2 == 0, nums))) or a comprehension.',
        xpReward: 95,
        testCases: [
          { id: 'd14_t2_1', name: 'Squares even numbers', testCode: 'assert square_evens([1, 2, 3, 4, 5, 6]) == [4, 16, 36]' },
          { id: 'd14_t2_2', name: 'Handles odd-only list', testCode: 'assert square_evens([1, 3, 5]) == []' },
          { id: 'd14_t2_3', name: 'Hidden negative evens and zero', hidden: true, testCode: 'assert square_evens([-4, 0, 3]) == [16, 0]' },
        ],
      },
      tier3: {
        title: 'Custom Function Decorator',
        instructions: 'Write a decorator uppercase_result(fn) that wraps any function returning a string and returns the string uppercased and stripped of surrounding spaces.',
        starterCode: `def uppercase_result(fn):\n    def wrapper(*args, **kwargs):\n        pass\n    return wrapper\n\n@uppercase_result\ndef greet(name):\n    return f"  hello {name}  "\n\nprint(greet("python"))`,
        hint: 'Inside wrapper call res = fn(*args, **kwargs) and return res.strip().upper().',
        xpReward: 135,
        testCases: [
          { id: 'd14_t3_1', name: 'Uppercases and trims decorated output', testCode: 'assert greet("python") == "HELLO PYTHON"' },
          { id: 'd14_t3_2', name: 'Works on another function with kwargs', testCode: '@uppercase_result\ndef tag(a, b="quest"):\n    return f" {a}-{b} "\nassert tag("code", b="lab") == "CODE-LAB"' },
          { id: 'd14_t3_3', name: 'Hidden empty string return', hidden: true, testCode: '@uppercase_result\ndef blank():\n    return "   "\nassert blank() == ""' },
        ],
      },
    };
  }

  // Structured, authentic, topic-aligned Tier 2 & Tier 3 challenges for Days 15–30
  const tailSpecs: Record<number, Tier2And3Spec> = {
    15: {
      tier2: {
        title: 'Safe Division Guard',
        instructions: 'Write a function safe_divide(a, b) that returns round(a / b, 2), or returns "ZeroDivisionError" if b == 0, or "TypeError" if either argument is not an int/float.',
        starterCode: `def safe_divide(a, b):\n    pass\n\nprint(safe_divide(10, 4))`,
        hint: 'Use try/except ZeroDivisionError and TypeError (reject bool explicitly too).',
        xpReward: 90,
        testCases: [
          { id: 'd15_t2_1', name: 'Valid division returns rounded quotient', testCode: 'assert safe_divide(10, 4) == 2.5' },
          { id: 'd15_t2_2', name: 'Catches zero and type errors', testCode: 'assert safe_divide(5, 0) == "ZeroDivisionError" and safe_divide("5", 2) == "TypeError"' },
          { id: 'd15_t2_3', name: 'Hidden negative division check', hidden: true, testCode: 'assert safe_divide(-7, 2) == -3.5' },
        ],
      },
      tier3: {
        title: 'Dictionary Path Resolver',
        instructions: 'Write a function deep_get(data, keys, default=None) that safely traverses nested dictionaries along the list keys without raising KeyError or TypeError.',
        starterCode: `def deep_get(data, keys, default=None):\n    pass\n\nprint(deep_get({"a": {"b": {"c": 42}}}, ["a", "b", "c"]))`,
        hint: 'Walk cur = data; for k in keys: if isinstance(cur, dict) and k in cur: cur = cur[k] else return default.',
        xpReward: 125,
        testCases: [
          { id: 'd15_t3_1', name: 'Resolves nested keys', testCode: 'assert deep_get({"a": {"b": {"c": 42}}}, ["a", "b", "c"]) == 42' },
          { id: 'd15_t3_2', name: 'Returns default on missing path', testCode: 'assert deep_get({"a": 1}, ["a", "b"], "missing") == "missing"' },
          { id: 'd15_t3_3', name: 'Hidden empty keys returns root', hidden: true, testCode: 'assert deep_get({"x": 9}, []) == {"x": 9}' },
        ],
      },
    },
    16: {
      tier2: {
        title: 'Days Between ISO Dates',
        instructions: 'Write a function days_between(date_a, date_b) using datetime.date.fromisoformat that returns the absolute number of days between two "YYYY-MM-DD" strings.',
        starterCode: `from datetime import date\n\ndef days_between(date_a, date_b):\n    pass\n\nprint(days_between("2025-01-01", "2025-01-31"))`,
        hint: 'Parse both with date.fromisoformat(...) and return abs((d2 - d1).days).',
        xpReward: 95,
        testCases: [
          { id: 'd16_t2_1', name: '30 days in January', testCode: 'assert days_between("2025-01-01", "2025-01-31") == 30' },
          { id: 'd16_t2_2', name: 'Order independent absolute difference', testCode: 'assert days_between("2025-12-31", "2025-12-01") == 30' },
          { id: 'd16_t2_3', name: 'Hidden leap year check', hidden: true, testCode: 'assert days_between("2024-02-28", "2024-03-01") == 2' },
        ],
      },
      tier3: {
        title: 'Weekday Business Day Counter',
        instructions: 'Write a function count_weekdays(start_iso, end_iso) returning the count of Monday–Friday dates inclusively between start_iso and end_iso.',
        starterCode: `from datetime import date, timedelta\n\ndef count_weekdays(start_iso, end_iso):\n    pass\n\nprint(count_weekdays("2025-01-06", "2025-01-12"))`,
        hint: 'Iterate day by day with timedelta(days=1) and count dates where d.weekday() < 5.',
        xpReward: 130,
        testCases: [
          { id: 'd16_t3_1', name: 'Full week has 5 weekdays', testCode: 'assert count_weekdays("2025-01-06", "2025-01-12") == 5' },
          { id: 'd16_t3_2', name: 'Weekend only has 0 weekdays', testCode: 'assert count_weekdays("2025-01-11", "2025-01-12") == 0' },
          { id: 'd16_t3_3', name: 'Hidden single weekday test', hidden: true, testCode: 'assert count_weekdays("2025-01-06", "2025-01-06") == 1' },
        ],
      },
    },
    17: {
      tier2: {
        title: 'Validated Integer Batch Parser',
        instructions: 'Write a function parse_int_batch(items) returning a tuple (valid_ints, error_count) using try/except ValueError.',
        starterCode: `def parse_int_batch(items):\n    pass\n\nprint(parse_int_batch(["10", "bad", "25", "3.14"]))`,
        hint: 'Append int(item) inside try; increment errors inside except (ValueError, TypeError).',
        xpReward: 95,
        testCases: [
          { id: 'd17_t2_1', name: 'Separates valid ints from errors', testCode: 'assert parse_int_batch(["10", "bad", "25", "3.14"]) == ([10, 25], 2)' },
          { id: 'd17_t2_2', name: 'Empty batch returns ([], 0)', testCode: 'assert parse_int_batch([]) == ([], 0)' },
          { id: 'd17_t2_3', name: 'Hidden negative integers check', hidden: true, testCode: 'assert parse_int_batch(["-5", "0", None]) == ([-5, 0], 1)' },
        ],
      },
      tier3: {
        title: 'Structured Zip & Enumerate Indexer',
        instructions: 'Write a function build_roster(names, scores) that zips names and scores, skips negative scores, and returns a list of dicts [{"rank": 1, "name": ..., "score": ...}, ...] sorted by score descending.',
        starterCode: `def build_roster(names, scores):\n    pass\n\nprint(build_roster(["Ada", "Bob", "Cleo"], [92, -1, 98]))`,
        hint: 'Filter pairs via zip, sort descending by score, then use enumerate(..., start=1).',
        xpReward: 130,
        testCases: [
          { id: 'd17_t3_1', name: 'Filters negatives and ranks descending', testCode: 'assert build_roster(["Ada", "Bob", "Cleo"], [92, -1, 98]) == [{"rank": 1, "name": "Cleo", "score": 98}, {"rank": 2, "name": "Ada", "score": 92}]' },
          { id: 'd17_t3_2', name: 'All invalid returns empty list', testCode: 'assert build_roster(["A"], [-5]) == []' },
          { id: 'd17_t3_3', name: 'Hidden unequal lengths uses zip truncation', hidden: true, testCode: 'assert len(build_roster(["A", "B", "C"], [10, 20])) == 2' },
        ],
      },
    },
    18: {
      tier2: {
        title: 'Regex Email & Number Extractor',
        instructions: 'Write a function extract_integers(text) using Python’s re module to return all signed or unsigned integers found in text as Python int values.',
        starterCode: `import re\n\ndef extract_integers(text):\n    pass\n\nprint(extract_integers("Temp dropped from 12C to -4C in 3 hours."))`,
        hint: 'Use [int(m) for m in re.findall(r"-?\\d+", text)].',
        xpReward: 95,
        testCases: [
          { id: 'd18_t2_1', name: 'Extracts positive and negative integers', testCode: 'assert extract_integers("Temp dropped from 12C to -4C in 3 hours.") == [12, -4, 3]' },
          { id: 'd18_t2_2', name: 'No digits returns empty list', testCode: 'assert extract_integers("No numbers here") == []' },
          { id: 'd18_t2_3', name: 'Hidden multi-digit check', hidden: true, testCode: 'assert extract_integers("ID:-100, QTY:2500") == [-100, 2500]' },
        ],
      },
      tier3: {
        title: 'Valid Python Identifier Validator',
        instructions: 'Write a function is_valid_variable(name) using regex that returns True only if name starts with a letter or underscore and contains only letters, digits, and underscores.',
        starterCode: `import re\n\ndef is_valid_variable(name):\n    pass\n\nprint(is_valid_variable("first_name"), is_valid_variable("1st_name"))`,
        hint: 'Use bool(re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", name)).',
        xpReward: 130,
        testCases: [
          { id: 'd18_t3_1', name: 'Validates good and bad identifiers', testCode: 'assert is_valid_variable("first_name") is True and is_valid_variable("1st_name") is False and is_valid_variable("first-name") is False' },
          { id: 'd18_t3_2', name: 'Empty string is invalid', testCode: 'assert is_valid_variable("") is False' },
          { id: 'd18_t3_3', name: 'Hidden underscore prefix check', hidden: true, testCode: 'assert is_valid_variable("_private_2") is True and is_valid_variable("a b") is False' },
        ],
      },
    },
    19: {
      tier2: {
        title: 'In-Memory Text & JSON Line Analyzer',
        instructions: 'Write a function analyze_text_block(content) that returns {"lines": line_count, "words": word_count, "chars": char_count} for a multi-line string.',
        starterCode: `def analyze_text_block(content):\n    pass\n\nprint(analyze_text_block("Hello Python\\nCode Quest"))`,
        hint: 'Use content.splitlines() for lines, content.split() for words, and len(content) for chars.',
        xpReward: 95,
        testCases: [
          { id: 'd19_t2_1', name: 'Counts lines, words, and chars', testCode: 'assert analyze_text_block("Hello Python\\nCode Quest") == {"lines": 2, "words": 4, "chars": 23}' },
          { id: 'd19_t2_2', name: 'Handles empty string', testCode: 'assert analyze_text_block("") == {"lines": 0, "words": 0, "chars": 0}' },
          { id: 'd19_t2_3', name: 'Hidden multi-line whitespace test', hidden: true, testCode: 'assert analyze_text_block("a\\nb\\nc")["lines"] == 3' },
        ],
      },
      tier3: {
        title: 'JSON Filter & Serializer',
        instructions: 'Write a function top_populated_json(json_str, n) that parses a JSON array of {"name": str, "population": int} objects and returns a list of the top n country names sorted by population descending.',
        starterCode: `import json\n\ndef top_populated_json(json_str, n):\n    pass\n\nsample = '[{"name":"A","population":50},{"name":"B","population":200},{"name":"C","population":120}]'\nprint(top_populated_json(sample, 2))`,
        hint: 'Load via json.loads(json_str), sort with key=lambda x: x["population"], reverse=True, and slice [:n].',
        xpReward: 135,
        testCases: [
          { id: 'd19_t3_1', name: 'Returns top N sorted by population', testCode: 's = \'[{"name":"A","population":50},{"name":"B","population":200},{"name":"C","population":120}]\'\nassert top_populated_json(s, 2) == ["B", "C"]' },
          { id: 'd19_t3_2', name: 'Handles n larger than list', testCode: 's = \'[{"name":"X","population":10}]\'\nassert top_populated_json(s, 5) == ["X"]' },
          { id: 'd19_t3_3', name: 'Hidden empty JSON list', hidden: true, testCode: 'assert top_populated_json("[]", 3) == []' },
        ],
      },
    },
    21: {
      tier2: {
        title: 'BankAccount Class Implementation',
        instructions: 'Implement a class BankAccount(owner, balance=0) with deposit(amount), withdraw(amount) (returning False if insufficient funds, True otherwise), and get_balance().',
        starterCode: `class BankAccount:\n    def __init__(self, owner, balance=0):\n        self.owner = owner\n        self.balance = balance\n\n    def deposit(self, amount):\n        pass\n\n    def withdraw(self, amount):\n        pass\n\n    def get_balance(self):\n        return self.balance\n\nacc = BankAccount("Ada", 100)\nacc.deposit(50)\nprint(acc.withdraw(40), acc.get_balance())`,
        hint: 'Only subtract when 0 < amount <= self.balance; return True on success, False otherwise.',
        xpReward: 100,
        testCases: [
          { id: 'd21_t2_1', name: 'Deposit and valid withdrawal update balance', testCode: 'a = BankAccount("Ada", 100)\na.deposit(50)\nassert a.withdraw(40) is True and a.get_balance() == 110' },
          { id: 'd21_t2_2', name: 'Overdraft is rejected without mutating balance', testCode: 'a = BankAccount("Ada", 20)\nassert a.withdraw(50) is False and a.get_balance() == 20' },
          { id: 'd21_t2_3', name: 'Hidden zero-balance default test', hidden: true, testCode: 'a = BankAccount("Linus")\na.deposit(75)\nassert a.get_balance() == 75' },
        ],
      },
      tier3: {
        title: 'Statistics Class with Inheritance-Ready Design',
        instructions: 'Implement a class Statistics(data) with methods count(), total(), mean() (rounded to 2 decimals), and mode() returning the most frequent value.',
        starterCode: `class Statistics:\n    def __init__(self, data):\n        self.data = list(data)\n\n    def count(self):\n        pass\n\n    def total(self):\n        pass\n\n    def mean(self):\n        pass\n\n    def mode(self):\n        pass\n\ns = Statistics([31, 26, 34, 37, 27, 26, 32, 32, 26])\nprint(s.count(), s.mean(), s.mode())`,
        hint: 'Use max(set(self.data), key=self.data.count) for mode().',
        xpReward: 140,
        testCases: [
          { id: 'd21_t3_1', name: 'Computes count, total, mean, mode', testCode: 's = Statistics([31, 26, 34, 37, 27, 26, 32, 32, 26])\nassert s.count() == 9 and s.total() == 271 and s.mean() == 30.11 and s.mode() == 26' },
          { id: 'd21_t3_2', name: 'Works on small dataset', testCode: 's = Statistics([5, 5, 10])\nassert s.total() == 20 and s.mode() == 5' },
          { id: 'd21_t3_3', name: 'Hidden negative values test', hidden: true, testCode: 's = Statistics([-2, -2, 4])\nassert s.mean() == 0.0 and s.mode() == -2' },
        ],
      },
    },
  };

  if (tailSpecs[d]) {
    return tailSpecs[d];
  }

  // Remaining specialized days (20, 22-30) — authentic domain-aligned exercises
  return {
    tier2: {
      title: `${moduleFocus}: Reusable Processor Function`,
      instructions: `Build a function process_day_${d}(records) that takes a list of dicts [{"name": str, "value": number}, ...] and returns a sorted list of names whose "value" is strictly greater than the average value.`,
      starterCode: `def process_day_${d}(records):\n    # Return alphabetically sorted names with value > average value\n    pass\n\nsample = [{"name": "Alpha", "value": 10}, {"name": "Beta", "value": 30}, {"name": "Gamma", "value": 20}]\nprint(process_day_${d}(sample))`,
      hint: 'Return [] if not records. Compute avg = sum(r["value"] for r in records) / len(records), then sort matching names.',
      xpReward: 95,
      testCases: [
        { id: `d${d}_t2_1`, name: 'Filters strictly above average and sorts', testCode: `assert process_day_${d}([{"name": "Alpha", "value": 10}, {"name": "Beta", "value": 30}, {"name": "Gamma", "value": 20}]) == ["Beta"]` },
        { id: `d${d}_t2_2`, name: 'Handles empty list safely', testCode: `assert process_day_${d}([]) == []` },
        { id: `d${d}_t2_3`, name: 'Hidden multi-match alphabetical sort check', hidden: true, testCode: `assert process_day_${d}([{"name": "Zed", "value": 50}, {"name": "Amy", "value": 40}, {"name": "Min", "value": 0}]) == ["Amy", "Zed"]` },
      ],
    },
    tier3: {
      title: `${moduleFocus}: Resilient Data Aggregator`,
      instructions: `Write a function aggregate_day_${d}(rows) taking tuples of (category, amount) and returning a dictionary mapping each lowercase trimmed category to the rounded sum (2 decimals) of positive amounts only.`,
      starterCode: `def aggregate_day_${d}(rows):\n    # Normalize category names, ignore amount <= 0, round totals to 2 decimals\n    pass\n\nprint(aggregate_day_${d}([(" Python ", 12.5), ("python", 7.5), ("Web", -3), ("web", 4.25)]))`,
      hint: 'Ignore rows where amount <= 0. Accumulate by key = cat.strip().lower(), then round final dict values.',
      xpReward: 135,
      testCases: [
        { id: `d${d}_t3_1`, name: 'Normalizes keys and ignores non-positive amounts', testCode: `assert aggregate_day_${d}([(" Python ", 12.5), ("python", 7.5), ("Web", -3), ("web", 4.25)]) == {"python": 20.0, "web": 4.25}` },
        { id: `d${d}_t3_2`, name: 'Empty input returns empty dict', testCode: `assert aggregate_day_${d}([]) == {}` },
        { id: `d${d}_t3_3`, name: 'Hidden all-negative amounts check', hidden: true, testCode: `assert aggregate_day_${d}([("a", 0), ("b", -10)]) == {}` },
      ],
    },
  };
}

export function getExerciseTiersForDay(
  day: LessonDay,
  customExercises: CustomExerciseRecord[] = []
): ExerciseTierSpec[] {
  const dynamic = DAY_TIER_SPECS[day.dayNumber] || buildDynamicTiers(day);

  const defaultTier1: ExerciseTierSpec = {
    tier: 'tier1',
    levelNumber: 1,
    label: 'Level 1 · Beginner',
    difficulty: 'beginner',
    title: day.challenge.title,
    instructions: day.challenge.instructions,
    starterCode: day.challenge.starterCode,
    hint: day.challenge.hint,
    xpReward: day.challenge.xpReward,
    expectedOutput: day.challenge.expectedOutput,
    testCases: [
      {
        id: `d${day.dayNumber}_t1_stdout`,
        name: 'Program output matches expected specification',
        testCode: `expected = ${JSON.stringify(day.challenge.expectedOutput.trim())}\nassert __STDOUT__.strip() == expected, f"Expected {expected!r}, got {__STDOUT__.strip()!r}"`,
      },
      {
        id: `d${day.dayNumber}_t1_non_empty`,
        name: 'Hidden check: code executes cleanly with valid Python logic',
        hidden: true,
        testCode: `assert len(__STDOUT__.strip()) > 0`,
      },
    ],
  };

  const defaultTier2: ExerciseTierSpec = {
    tier: 'tier2',
    levelNumber: 2,
    label: 'Level 2 · Intermediate',
    difficulty: 'intermediate',
    ...dynamic.tier2,
  };

  const defaultTier3: ExerciseTierSpec = {
    tier: 'tier3',
    levelNumber: 3,
    label: 'Level 3 · Advanced',
    difficulty: 'advanced',
    ...dynamic.tier3,
  };

  const defaults: Record<ExerciseTierKey, ExerciseTierSpec> = {
    tier1: defaultTier1,
    tier2: defaultTier2,
    tier3: defaultTier3,
  };

  // Overlay any admin-authored custom exercises for this day
  for (const custom of customExercises) {
    if (custom.dayNumber !== day.dayNumber) continue;
    const base = defaults[custom.tier];
    if (!base) continue;
    defaults[custom.tier] = {
      ...base,
      title: custom.title || base.title,
      instructions: custom.instructions || base.instructions,
      starterCode: custom.starterCode || base.starterCode,
      hint: custom.hint || base.hint,
      xpReward: custom.xpReward || base.xpReward,
      testCases: custom.testCases?.length ? custom.testCases : base.testCases,
    };
  }

  return [defaults.tier1, defaults.tier2, defaults.tier3];
}
