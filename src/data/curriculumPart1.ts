import type { LessonDay } from '../types';

export const CURRICULUM_PART_1: LessonDay[] = [
  {
    dayNumber: 1,
    moduleIndex: 1,
    moduleName: 'Fundamentals',
    title: 'Introduction to Python',
    description: 'Explore Python syntax, comments, primitive data types, and type inspection to launch your 30-day journey.',
    difficulty: 'beginner',
    githubPath: '01_Day_Introduction',
    xpReward: 100,
    objectives: [
      'Write clean Python statements using print() and comments',
      'Identify core data types: int, float, str, bool, list, tuple, set, dict',
      'Inspect value types dynamically with the built-in type() function',
      'Perform basic arithmetic directly in Python'
    ],
    explanation: `Python is a high-level, readable, general-purpose programming language created by Guido van Rossum. Because it emphasizes indentation and clear syntax over heavy punctuation, you can focus on solving real problems right away.

In Day 1 of 30 Days of Python, we inspect Python's foundational building blocks: printing output to the console, annotating intent with # comments, computing arithmetic (+, -, *, /, **, //, %), and recognizing Python's core built-in data types. Every value in Python is an object with a type that you can inspect using type(value).`,
    examples: [
      {
        title: 'Arithmetic & Console Output',
        description: 'Run basic mathematical operations and print results.',
        code: `# Basic Python arithmetic
print("Addition:", 3 + 4)
print("Exponentiation:", 3 ** 2)
print("Floor Division:", 7 // 2)
print("Modulus:", 7 % 2)`
      },
      {
        title: 'Inspecting Core Data Types',
        description: 'Use type() to verify numbers, strings, booleans, and collections.',
        code: `print(type(10))                  # int
print(type(3.14))                # float
print(type("Code Quest"))        # str
print(type(True))                # bool
print(type([1, 2, 3]))           # list
print(type({"lang": "Python"}))  # dict`
      }
    ],
    practicalExercises: [
      'Compute the Euclidean distance between points (2, 3) and (10, 8) using ** 0.5.',
      'Print your name, country, and the string "I am enjoying 30 Days of Python".',
      'Check the data type of 9.8, 4 - 4j, and ["Finland", "Ethiopia", "Kenya"].'
    ],
    challenge: {
      title: 'Euclidean Distance & Type Check',
      instructions: 'Calculate the Euclidean distance between (2, 3) and (10, 8), round it to 2 decimal places using round(), and print the result on the first line. On the second line, print the type name of the result as a string using type(dist).__name__.',
      starterCode: `# Day 1 Challenge: Euclidean Distance
x1, y1 = 2, 3
x2, y2 = 10, 8

# Compute distance = ((x2 - x1)**2 + (y2 - y1)**2) ** 0.5
dist = 0.0

print(round(dist, 2))
print(type(dist).__name__)`,
      expectedOutput: '9.43\nfloat',
      hint: 'Use dist = ((x2 - x1) ** 2 + (y2 - y1) ** 2) ** 0.5 so dist equals roughly 9.43398.',
      xpReward: 50
    },
    quiz: [
      {
        id: 'd1q1',
        question: 'Which built-in function returns the data type of any Python value?',
        options: ['typeof()', 'type()', 'datatype()', 'check()'],
        correctIndex: 1,
        explanation: 'Python provides the built-in type() function to inspect the class/type of any object.'
      },
      {
        id: 'd1q2',
        question: 'What is the result of the floor division expression 7 // 2 in Python?',
        options: ['3.5', '3', '4', '1'],
        correctIndex: 1,
        explanation: 'The // operator divides and rounds down to the nearest whole integer (3).'
      },
      {
        id: 'd1q3',
        question: 'Which symbol starts a single-line comment in Python?',
        options: ['//', '/*', '#', '--'],
        correctIndex: 2,
        explanation: 'Python uses the hash symbol (#) to begin single-line comments.'
      }
    ],
    finalMission: 'Complete the lesson briefing, pass the Euclidean Distance challenge, and score at least 70% on the Day 1 knowledge check to unlock Day 2.'
  },
  {
    dayNumber: 2,
    moduleIndex: 1,
    moduleName: 'Fundamentals',
    title: 'Variables & Built-in Functions',
    description: 'Store data cleanly with snake_case variables, type casting, and essential Python built-in functions.',
    difficulty: 'beginner',
    githubPath: '02_Day_Variables_builtin_functions',
    xpReward: 100,
    objectives: [
      'Declare valid snake_case variables following PEP 8 naming conventions',
      'Assign multiple variables on a single line',
      'Convert values safely between str, int, and float using type casting',
      'Apply built-in functions including len(), min(), max(), sum(), and abs()'
    ],
    explanation: `Variables are named containers that reference data stored in memory. In Python, variables are dynamically typed—you do not declare types explicitly—and idiomatic Python uses lowercase snake_case names such as first_name or total_score.

Python ships with dozens of built-in functions ready without imports: len() measures sequence length, int()/float()/str() cast between types, and min()/max()/sum() summarize numeric iterables.`,
    examples: [
      {
        title: 'Declaring & Unpacking Variables',
        description: 'Assign single and multiple values cleanly.',
        code: `first_name = "Ada"
last_name = "Lovelace"
country, year, is_coder = "UK", 1843, True

print(first_name, last_name)
print("Name length:", len(first_name))
print("Country:", country, "| Coder:", is_coder)`
      },
      {
        title: 'Type Casting & Built-ins',
        description: 'Convert strings to numbers and aggregate values.',
        code: `raw_score = "95"
bonus = 5
total = int(raw_score) + bonus
scores = [82, 91, total, 78]

print("Total:", total)
print("Highest:", max(scores), "Lowest:", min(scores))`
      }
    ],
    practicalExercises: [
      'Declare variables num_one = 5 and num_two = 4, then compute total, diff, product, and division.',
      'Calculate the area and circumference of a circle with radius = 30 using pi = 3.14159.',
      'Convert the float 9.81 to an integer and observe how truncation works.'
    ],
    challenge: {
      title: 'Circle Metrics Calculator',
      instructions: 'Given radius = 30 and pi = 3.14159, compute area_of_circle = pi * radius ** 2 and circum_of_circle = 2 * pi * radius. Print both values rounded to 2 decimal places on separate lines.',
      starterCode: `# Day 2 Challenge: Circle Metrics
radius = 30
pi = 3.14159

area_of_circle = 0
circum_of_circle = 0

print(round(area_of_circle, 2))
print(round(circum_of_circle, 2))`,
      expectedOutput: '2827.43\n188.5',
      hint: 'Set area_of_circle = pi * (radius ** 2) and circum_of_circle = 2 * pi * radius.',
      xpReward: 50
    },
    quiz: [
      {
        id: 'd2q1',
        question: 'Which of the following is an INVALID Python variable name?',
        options: ['_user_id', 'first_name_2', '2nd_place', 'totalScore'],
        correctIndex: 2,
        explanation: 'Variable names cannot begin with a numeric digit; they must start with a letter or underscore.'
      },
      {
        id: 'd2q2',
        question: 'What does len("Python") return?',
        options: ['5', '6', '7', '"6"'],
        correctIndex: 1,
        explanation: 'len() returns the integer count of characters in the string—6 for "Python".'
      },
      {
        id: 'd2q3',
        question: 'What is the output of int(9.99)?',
        options: ['10', '9', '9.9', 'ValueError'],
        correctIndex: 1,
        explanation: 'int() truncates the decimal fraction toward zero, returning 9 rather than rounding up.'
      }
    ],
    finalMission: 'Master variable naming and built-in math casting by completing the Circle Metrics Calculator and quiz.'
  },
  {
    dayNumber: 3,
    moduleIndex: 1,
    moduleName: 'Fundamentals',
    title: 'Operators & Boolean Logic',
    description: 'Combine arithmetic, comparison, membership, identity, and logical operators to drive program decisions.',
    difficulty: 'beginner',
    githubPath: '03_Day_Operators',
    xpReward: 100,
    objectives: [
      'Apply compound assignment operators (+=, -=, *=, /=)',
      'Evaluate comparisons (==, !=, <, >, <=, >=) returning booleans',
      'Combine conditions with and, or, and not',
      'Use membership (in, not in) and identity (is, is not) operators'
    ],
    explanation: `Operators let Python transform numbers and evaluate logical expressions. Beyond arithmetic, comparison operators test relationships and return True or False. Logical operators (and, or, not) chain multiple conditions together, while membership operators (in, not in) check if an item exists inside a string or collection.`,
    examples: [
      {
        title: 'Comparison & Logical Expressions',
        description: 'Combine multiple checks into readable boolean expressions.',
        code: `age = 21
has_ticket = True

can_enter = age >= 18 and has_ticket
print("Can enter:", can_enter)
print("Same length?", len("python") == len("dragon"))
print("'on' in both:", ("on" in "python") and ("on" in "dragon"))`
      }
    ],
    practicalExercises: [
      'Write a script that checks if a number is even using num % 2 == 0.',
      'Check if int("9.8") raises an error versus int(float("9.8")) == 10.',
      'Calculate weekly pay given hours = 40 and rate_per_hour = 28.'
    ],
    challenge: {
      title: 'Triangle Area & Parity Check',
      instructions: 'Given base = 20 and height = 10, compute area = int(0.5 * base * height). Print the area on line 1, and print True or False on line 2 indicating whether area is both greater than 50 and an even number.',
      starterCode: `# Day 3 Challenge: Operators & Logic
base = 20
height = 10

area = 0
is_large_even = False

print(area)
print(is_large_even)`,
      expectedOutput: '100\nTrue',
      hint: 'area = int(0.5 * base * height) and is_large_even = (area > 50) and (area % 2 == 0).',
      xpReward: 55
    },
    quiz: [
      {
        id: 'd3q1',
        question: 'What does 3 > 2 and 4 < 3 evaluate to?',
        options: ['True', 'False', '3', 'None'],
        correctIndex: 1,
        explanation: 'With the and operator, both sides must be True. Because 4 < 3 is False, the entire expression is False.'
      },
      {
        id: 'd3q2',
        question: 'Which operator tests whether a substring exists inside another string?',
        options: ['has', 'contains', 'in', 'within'],
        correctIndex: 2,
        explanation: 'The membership operator in checks if a substring or element is contained in a sequence.'
      },
      {
        id: 'd3q3',
        question: 'What is the result of not (5 == 5)?',
        options: ['True', 'False', '0', 'SyntaxError'],
        correctIndex: 1,
        explanation: '5 == 5 is True, and not negates True into False.'
      }
    ],
    finalMission: 'Prove your mastery of Python operators by solving the Triangle Area & Parity Check and passing the Day 3 quiz.'
  },
  {
    dayNumber: 4,
    moduleIndex: 1,
    moduleName: 'Fundamentals',
    title: 'Strings & Text Manipulation',
    description: 'Slice, format, search, and transform text using f-strings and Python string methods.',
    difficulty: 'beginner',
    githubPath: '04_Day_Strings',
    xpReward: 110,
    objectives: [
      'Create single-line and multi-line strings with escape sequences',
      'Format dynamic output using modern f-strings',
      'Index and slice substrings with positive and negative indices',
      'Transform text with split(), join(), strip(), replace(), upper(), and title()'
    ],
    explanation: `Text in Python is represented by immutable str objects. Because strings are sequences of Unicode characters, you can index individual characters (s[0], s[-1]), extract ranges with slicing (s[start:stop:step]), and reverse a string concisely with s[::-1].

Modern Python favors f-strings (f"Hello {name}") for readable interpolation, paired with rich built-in methods like .strip(), .replace(), .split(), and .join().`,
    examples: [
      {
        title: 'Slicing, Reversing & Methods',
        description: 'Manipulate the classic 30 Days of Python string.',
        code: `course = "Thirty Days Of Python"
print("First word:", course[:6])
print("Reversed:", course[::-1])
print("Acronym:", "".join(word[0] for word in course.split()))
print("Replaced:", course.replace("Python", "Code Quest"))`
      }
    ],
    practicalExercises: [
      'Join the list ["Django", "Flask", "Bottle", "Pyramid", "Falcon"] with " # ".',
      'Create an acronym for "Coding For All" using .split() and indexing.',
      'Use .find() and .count() to analyze word frequency in a sentence.'
    ],
    challenge: {
      title: 'Acronym & Formatter Forge',
      instructions: 'Given phrase = "  thirty days of python  ", clean leading/trailing whitespace, convert it to Title Case, and print it on line 1. On line 2, print its uppercase acronym (first letter of each word joined together).',
      starterCode: `# Day 4 Challenge: String Forge
phrase = "  thirty days of python  "

cleaned = ""
acronym = ""

print(cleaned)
print(acronym)`,
      expectedOutput: 'Thirty Days Of Python\nTDOP',
      hint: 'Use cleaned = phrase.strip().title() and acronym = "".join(w[0] for w in cleaned.split()).',
      xpReward: 60
    },
    quiz: [
      {
        id: 'd4q1',
        question: 'What does "Python"[1:4] return?',
        options: ['Pyt', 'yth', 'ytho', 'tho'],
        correctIndex: 1,
        explanation: 'Slicing is start-inclusive and stop-exclusive: indices 1, 2, and 3 produce "yth".'
      },
      {
        id: 'd4q2',
        question: 'Which method removes whitespace from both the start and end of a string?',
        options: ['trim()', 'clean()', 'strip()', 'slice()'],
        correctIndex: 2,
        explanation: 'str.strip() removes leading and trailing whitespace characters.'
      },
      {
        id: 'd4q3',
        question: 'Are Python strings mutable (changeable in-place)?',
        options: ['Yes, via index assignment', 'No, strings are immutable', 'Only f-strings are mutable', 'Only multi-line strings are immutable'],
        correctIndex: 1,
        explanation: 'Strings in Python are immutable; methods like replace() return a brand new string.'
      }
    ],
    finalMission: 'Forge the acronym string cleanly and ace the String Manipulation quiz.'
  },
  {
    dayNumber: 5,
    moduleIndex: 2,
    moduleName: 'Data Structures',
    title: 'Lists & Sequence Operations',
    description: 'Build ordered, mutable collections and master indexing, slicing, appending, and sorting lists.',
    difficulty: 'beginner',
    githubPath: '05_Day_Lists',
    xpReward: 110,
    objectives: [
      'Create and index ordered mutable lists',
      'Add and remove items with append(), insert(), pop(), and remove()',
      'Slice, copy, join, and unpack list elements cleanly',
      'Sort lists with sort() vs sorted() without unintended side effects'
    ],
    explanation: `A list is an ordered, changeable collection capable of holding heterogeneous items. Lists are Python's workhorse sequence structure—you can inspect items by index, slice sub-ranges, unpack elements with the *rest syntax, and mutate contents using methods like append(), extend(), pop(), and sort().`,
    examples: [
      {
        title: 'List Mutation & Unpacking',
        description: 'Modify, unpack, and sort a collection of ages.',
        code: `ages = [19, 22, 19, 24, 20, 25, 26, 24, 25, 24]
ages.sort()
youngest, *middle, oldest = ages

print("Sorted:", ages)
print("Youngest:", youngest, "Oldest:", oldest)
print("Average:", sum(ages) / len(ages))`
      }
    ],
    practicalExercises: [
      'Find the middle item(s) of a list of countries.',
      'Unpack ["China", "Russia", "USA", "Finland", "Sweden", "Norway", "Denmark"] into three individual variables and a scandic_countries list.',
      'Reverse a list without mutating the original using slicing [::-1].'
    ],
    challenge: {
      title: 'Student Ages Analytics',
      instructions: 'Given ages = [19, 22, 19, 24, 20, 25, 26, 24, 25, 24], sort the list ascending, compute the min age, max age, and average age (rounded to 1 decimal place). Print min, max, and average on three separate lines.',
      starterCode: `# Day 5 Challenge: List Analytics
ages = [19, 22, 19, 24, 20, 25, 26, 24, 25, 24]

# Sort and compute min, max, average
min_age = 0
max_age = 0
avg_age = 0.0

print(min_age)
print(max_age)
print(round(avg_age, 1))`,
      expectedOutput: '19\n26\n22.8',
      hint: 'Use ages.sort(), then ages[0], ages[-1], and sum(ages) / len(ages).',
      xpReward: 60
    },
    quiz: [
      {
        id: 'd5q1',
        question: 'Which list method adds a single element to the end of a list?',
        options: ['push()', 'add()', 'append()', 'insert_end()'],
        correctIndex: 2,
        explanation: 'list.append(item) adds a single element to the end of a list in-place.'
      },
      {
        id: 'd5q2',
        question: 'What is the difference between list.sort() and sorted(list)?',
        options: [
          'They are identical',
          'sort() mutates the list in-place and returns None; sorted() returns a new sorted list',
          'sorted() only works on strings',
          'sort() sorts descending by default'
        ],
        correctIndex: 1,
        explanation: 'list.sort() modifies the existing list in-place, whereas sorted() leaves the original untouched and returns a new list.'
      },
      {
        id: 'd5q3',
        question: 'What index accesses the last element of any non-empty Python list?',
        options: ['list[last]', 'list[-1]', 'list[len]', 'list[0]'],
        correctIndex: 1,
        explanation: 'Negative index -1 always references the final element of a sequence.'
      }
    ],
    finalMission: 'Analyze the student ages list accurately and complete the Day 5 quiz.'
  },
  {
    dayNumber: 6,
    moduleIndex: 2,
    moduleName: 'Data Structures',
    title: 'Tuples & Immutability',
    description: 'Use immutable tuples for fixed records, safe unpacking, and read-only sequences.',
    difficulty: 'beginner',
    githubPath: '06_Day_Tuples',
    xpReward: 110,
    objectives: [
      'Create tuples (including single-element trailing-comma tuples)',
      'Understand why tuple immutability protects fixed coordinates and records',
      'Slice, join, and unpack tuples cleanly',
      'Convert between tuples and lists when transformation is required'
    ],
    explanation: `A tuple is an ordered, unchangeable (immutable) collection defined with parentheses (). Once created, you cannot add, replace, or remove elements from a tuple. This makes tuples faster, safer for fixed records like (latitude, longitude), and valid as dictionary keys. Note that a single-item tuple requires a trailing comma: ("Python",).`,
    examples: [
      {
        title: 'Tuple Joining & Unpacking',
        description: 'Combine food categories and unpack cleanly.',
        code: `fruits = ("apple", "banana", "mango")
veggies = ("carrot", "spinach")
food_stuff = fruits + veggies

first_item, *middle_items, last_item = food_stuff
print("All foods:", food_stuff)
print("Count:", len(food_stuff), "| First:", first_item, "| Last:", last_item)`
      }
    ],
    practicalExercises: [
      'Create brothers and sisters tuples, join them into siblings, and count total siblings.',
      'Check if "Estonia" or "Iceland" is in nordic_countries = ("Denmark", "Finland", "Iceland", "Norway", "Sweden").',
      'Convert a tuple to a list, modify an item, and convert back to a tuple.'
    ],
    challenge: {
      title: 'Nordic Tuple Inspector',
      instructions: 'Given nordic = ("Denmark", "Finland", "Iceland", "Norway", "Sweden"), print the total count on line 1, whether "Iceland" is in nordic on line 2, and the middle 3 items sliced as a tuple on line 3.',
      starterCode: `# Day 6 Challenge: Tuple Inspector
nordic = ("Denmark", "Finland", "Iceland", "Norway", "Sweden")

count = 0
has_iceland = False
middle_three = ()

print(count)
print(has_iceland)
print(middle_three)`,
      expectedOutput: "5\nTrue\n('Finland', 'Iceland', 'Norway')",
      hint: 'Use len(nordic), "Iceland" in nordic, and nordic[1:4].',
      xpReward: 60
    },
    quiz: [
      {
        id: 'd6q1',
        question: 'How do you create a tuple containing only the single string "Python"?',
        options: ['("Python")', '("Python",)', 'tuple["Python"]', '{"Python"}'],
        correctIndex: 1,
        explanation: 'Without a trailing comma, ("Python") is just a parenthesized string. The comma makes it a 1-element tuple.'
      },
      {
        id: 'd6q2',
        question: 'What happens if you try to run my_tuple[0] = "new"?',
        options: ['It replaces index 0', 'It appends "new"', 'It raises a TypeError', 'It converts to a list'],
        correctIndex: 2,
        explanation: 'Tuples are immutable, so item assignment raises a TypeError.'
      },
      {
        id: 'd6q3',
        question: 'Which operator concatenates two tuples into a new tuple?',
        options: ['&', '+', '*', '->'],
        correctIndex: 1,
        explanation: 'The + operator joins two tuples and produces a brand new combined tuple.'
      }
    ],
    finalMission: 'Complete the Nordic Tuple Inspector challenge and pass the Day 6 quiz.'
  },
  {
    dayNumber: 7,
    moduleIndex: 2,
    moduleName: 'Data Structures',
    title: 'Sets & Mathematical Operations',
    description: 'Eliminate duplicates automatically and perform fast set union, intersection, and difference.',
    difficulty: 'beginner',
    githubPath: '07_Day_Sets',
    xpReward: 115,
    objectives: [
      'Create sets and understand unordered uniqueness',
      'Add and discard items safely with add(), update(), and discard()',
      'Compute union, intersection, difference, and symmetric difference',
      'Test subset, superset, and disjoint relationships'
    ],
    explanation: `A set is an unordered collection of unique, hashable elements enclosed in curly braces {}. Sets automatically deduplicate items and provide ultra-fast O(1) membership checks. They also directly model mathematical set theory with .union() (|), .intersection() (&), .difference() (-), and .symmetric_difference() (^). Note: an empty set must be created with set(), since {} creates an empty dictionary.`,
    examples: [
      {
        title: 'Set Theory Operations',
        description: 'Compare skill sets across two developer cohorts.',
        code: `backend = {"Python", "SQL", "Docker", "Git"}
data_sci = {"Python", "NumPy", "Pandas", "SQL"}

print("Shared skills:", sorted(backend.intersection(data_sci)))
print("All skills count:", len(backend.union(data_sci)))
print("Backend only:", sorted(backend.difference(data_sci)))`
      }
    ],
    practicalExercises: [
      'Deduplicate a list of ages by converting it to a set and compare lengths.',
      'Count unique words in "I am a teacher and I love to inspire and teach people".',
      'Check if set A is a subset of set B using .issubset().'
    ],
    challenge: {
      title: 'Unique Words & Intersection',
      instructions: 'Given A = {19, 22, 24, 20, 25, 26} and B = {19, 22, 20, 25, 26, 24, 28, 27}, print the sorted list of their intersection on line 1, and print the sorted list of items in B that are NOT in A on line 2.',
      starterCode: `# Day 7 Challenge: Set Operations
A = {19, 22, 24, 20, 25, 26}
B = {19, 22, 20, 25, 26, 24, 28, 27}

shared = []
only_in_b = []

print(shared)
print(only_in_b)`,
      expectedOutput: '[19, 20, 22, 24, 25, 26]\n[27, 28]',
      hint: 'Use sorted(A.intersection(B)) and sorted(B.difference(A)).',
      xpReward: 65
    },
    quiz: [
      {
        id: 'd7q1',
        question: 'How do you create an empty set in Python?',
        options: ['{}', 'set()', '[]', 'empty_set()'],
        correctIndex: 1,
        explanation: '{} creates an empty dictionary; set() creates an empty set.'
      },
      {
        id: 'd7q2',
        question: 'What is the difference between remove(x) and discard(x) on a set?',
        options: [
          'remove() raises KeyError if x is missing; discard() does not',
          'discard() removes all items',
          'remove() returns the removed item',
          'There is no difference'
        ],
        correctIndex: 0,
        explanation: 'discard() safely does nothing when the item is absent, while remove() raises a KeyError.'
      },
      {
        id: 'd7q3',
        question: 'What is len({1, 2, 2, 3, 3, 3})?',
        options: ['6', '3', '2', '1'],
        correctIndex: 1,
        explanation: 'Sets store only unique elements, so duplicates collapse to {1, 2, 3}, length 3.'
      }
    ],
    finalMission: 'Solve the Set Intersection challenge and complete the Day 7 knowledge check.'
  },
  {
    dayNumber: 8,
    moduleIndex: 2,
    moduleName: 'Data Structures',
    title: 'Dictionaries & Key-Value Maps',
    description: 'Model structured entities with Python dictionaries, safe .get() lookups, and key/value iteration.',
    difficulty: 'beginner',
    githubPath: '08_Day_Dictionaries',
    xpReward: 120,
    objectives: [
      'Construct dictionaries mapping keys to values of any type',
      'Safely retrieve keys using .get() with fallback defaults',
      'Add, update, and remove key-value pairs cleanly',
      'Inspect entries via .keys(), .values(), and .items()'
    ],
    explanation: `Dictionaries store data as key: value pairs inside curly braces {}. They preserve insertion order (Python 3.7+), allow instant key lookups, and are the native backbone for JSON records, profiles, and configuration maps. Using dict.get(key, default) prevents KeyError crashes when a key might be absent.`,
    examples: [
      {
        title: 'Student Profile Dictionary',
        description: 'Build, inspect, and update a structured record.',
        code: `student = {
    "name": "Maya",
    "country": "Kenya",
    "skills": ["Python", "SQL"]
}
student["skills"].append("Flask")
print("Name:", student["name"])
print("City:", student.get("city", "Not specified"))
print("Keys:", list(student.keys()))`
      }
    ],
    practicalExercises: [
      'Create a dog dictionary with name, color, breed, legs, and age.',
      'Build a student dictionary, retrieve the skills list, and append two new skills.',
      'Convert dictionary items into a list of tuples using .items().'
    ],
    challenge: {
      title: 'Profile Registry Update',
      instructions: 'Given the student dictionary below, add "Git" to the "skills" list, set "level" to "Explorer", and print the total number of keys on line 1 and the sorted skills list on line 2.',
      starterCode: `# Day 8 Challenge: Dictionary Registry
student = {
    "first_name": "Lina",
    "skills": ["Python", "HTML"]
}

# Add "Git" to student["skills"] and add key "level": "Explorer"

print(len(student))
print(sorted(student["skills"]))`,
      expectedOutput: "3\n['Git', 'HTML', 'Python']",
      hint: 'Call student["skills"].append("Git") and set student["level"] = "Explorer".',
      xpReward: 65
    },
    quiz: [
      {
        id: 'd8q1',
        question: 'Which method retrieves a dictionary value without raising KeyError if the key is missing?',
        options: ['dict.fetch()', 'dict.get()', 'dict.find()', 'dict.safe()'],
        correctIndex: 1,
        explanation: 'dict.get(key, default) returns None or your default value instead of throwing KeyError.'
      },
      {
        id: 'd8q2',
        question: 'What does dict.items() return?',
        options: ['Only keys', 'Only values', 'A view of (key, value) tuples', 'A JSON string'],
        correctIndex: 2,
        explanation: 'dict.items() yields (key, value) pairs, ideal for looping with for k, v in d.items():.'
      },
      {
        id: 'd8q3',
        question: 'Can a Python list be used directly as a dictionary key?',
        options: ['Yes always', 'No, because lists are mutable and unhashable', 'Only if the list has integers', 'Only in Python 3.12'],
        correctIndex: 1,
        explanation: 'Dictionary keys must be immutable/hashable (like str, int, or tuples of hashables), never lists.'
      }
    ],
    finalMission: 'Complete Module 2 (Data Structures) by updating the Profile Registry and passing Day 8.'
  },
  {
    dayNumber: 9,
    moduleIndex: 3,
    moduleName: 'Logic & Functions',
    title: 'Conditionals & Branching',
    description: 'Control execution paths with if, elif, else, nested logic, and concise conditional expressions.',
    difficulty: 'beginner',
    githubPath: '09_Day_Conditionals',
    xpReward: 120,
    objectives: [
      'Direct program execution with if, elif, and else blocks',
      'Write clean guard clauses and nested conditional logic',
      'Combine logical operators (and, or, not) inside branches',
      'Use single-line ternary expressions where readability improves'
    ],
    explanation: `Conditionals allow your Python program to adapt dynamically based on inputs and state. Python uses indentation (4 spaces) to define each branch block cleanly. When checking multiple mutually exclusive conditions, chain elif branches from most specific (or highest threshold) downward so the first matching rule executes.`,
    examples: [
      {
        title: 'Grade Classification Engine',
        description: 'Map numeric scores to letter grades cleanly.',
        code: `def get_grade(score):
    if score >= 80:
        return "A"
    elif score >= 70:
        return "B"
    elif score >= 60:
        return "C"
    elif score >= 50:
        return "D"
    return "F"

for s in [92, 74, 58, 41]:
    print(f"Score {s} -> Grade {get_grade(s)}")`
      }
    ],
    practicalExercises: [
      'Classify a month string ("September", "March", etc.) into Autumn, Winter, Spring, or Summer.',
      'Check if a fruit is in a list; if missing, append it and print the updated list.',
      'Inspect a person dictionary to classify them as Front-end, Back-end, or Fullstack developer.'
    ],
    challenge: {
      title: 'Score-to-Grade Classifier',
      instructions: 'Write logic that prints the letter grade for each score in scores = [88, 72, 65, 45] using the rubric: 80-100 = A, 70-79 = B, 60-69 = C, 50-59 = D, 0-49 = F. Print all four grades separated by spaces on one line.',
      starterCode: `# Day 9 Challenge: Grade Classifier
scores = [88, 72, 65, 45]
grades = []

for score in scores:
    # Append the right letter grade for score
    pass

print(" ".join(grades))`,
      expectedOutput: 'A B C F',
      hint: 'Check if score >= 80: grades.append("A") elif score >= 70: ... else: grades.append("F").',
      xpReward: 70
    },
    quiz: [
      {
        id: 'd9q1',
        question: 'Which keyword handles additional conditions after an initial if statement?',
        options: ['else if', 'elseif', 'elif', 'when'],
        correctIndex: 2,
        explanation: 'Python shortens "else if" into the keyword elif.'
      },
      {
        id: 'd9q2',
        question: 'In an if / elif / else chain, how many blocks can execute in a single pass?',
        options: ['All matching blocks', 'At most one block', 'Always two blocks', 'None if else is present'],
        correctIndex: 1,
        explanation: 'Python stops evaluating the chain as soon as the first truthy condition matches.'
      },
      {
        id: 'd9q3',
        question: 'Which value is considered "falsy" in a Python if condition?',
        options: ['"False"', '[0]', '"" (empty string)', '-1'],
        correctIndex: 2,
        explanation: 'Empty sequences ("", [], {}), 0, 0.0, None, and False are falsy. Non-empty strings like "False" and lists like [0] are truthy.'
      }
    ],
    finalMission: 'Build the Score-to-Grade Classifier and pass the Day 9 Conditionals quiz.'
  },
  {
    dayNumber: 10,
    moduleIndex: 3,
    moduleName: 'Logic & Functions',
    title: 'Loops & Iteration',
    description: 'Automate repetitive tasks using while loops, for loops, range(), break, continue, and nested loops.',
    difficulty: 'beginner',
    githubPath: '10_Day_Loops',
    xpReward: 125,
    objectives: [
      'Iterate over lists, strings, dictionaries, and range() with for loops',
      'Repeat until a condition changes using while loops safely',
      'Control loop flow with break and continue',
      'Construct nested loops for patterns and grids'
    ],
    explanation: `Loops let computers do repetitive work effortlessly. Use a for loop when iterating over a known sequence or range(start, stop, step), and use a while loop when repeating until a condition becomes False. Use continue to skip the rest of the current iteration, and break to exit the loop early.`,
    examples: [
      {
        title: 'Range, Break & Continue',
        description: 'Sum even numbers and stop early on a threshold.',
        code: `even_sum = 0
for n in range(0, 21, 2):
    even_sum += n
print("Sum of evens 0..20:", even_sum)

for i in range(1, 6):
    print("#" * i)`
      }
    ],
    practicalExercises: [
      'Print the multiplication table for 0x0 through 10x10.',
      'Loop through 0 to 100 and calculate separate sums for even and odd numbers.',
      'Reverse a fruit list manually using a loop without .reverse().'
    ],
    challenge: {
      title: 'Even & Odd Accumulator (0 to 100)',
      instructions: 'Iterate over all integers from 0 to 100 inclusive using range(101). Compute sum_evens and sum_odds, then print sum_evens on line 1 and sum_odds on line 2.',
      starterCode: `# Day 10 Challenge: Even & Odd Sums (0..100)
sum_evens = 0
sum_odds = 0

# Loop from 0 to 100 inclusive

print(sum_evens)
print(sum_odds)`,
      expectedOutput: '2550\n2500',
      hint: 'For n in range(101): if n % 2 == 0: sum_evens += n else: sum_odds += n.',
      xpReward: 70
    },
    quiz: [
      {
        id: 'd10q1',
        question: 'Which numbers does range(2, 8, 2) produce?',
        options: ['2, 4, 6, 8', '2, 4, 6', '2, 3, 4, 5, 6, 7', '0, 2, 4, 6'],
        correctIndex: 1,
        explanation: 'range(start, stop, step) excludes stop, producing 2, 4, and 6.'
      },
      {
        id: 'd10q2',
        question: 'What does the continue statement do inside a loop?',
        options: ['Exits the entire loop immediately', 'Skips to the next iteration', 'Restarts the program', 'Pauses execution'],
        correctIndex: 1,
        explanation: 'continue jumps straight to the next iteration, while break exits the loop completely.'
      },
      {
        id: 'd10q3',
        question: 'When does a while loop risk becoming an infinite loop?',
        options: ['When using range()', 'When its terminating condition never becomes False', 'When it contains an if statement', 'When iterating over a string'],
        correctIndex: 1,
        explanation: 'If the loop variable is never updated toward breaking the condition, the while loop runs forever.'
      }
    ],
    finalMission: 'Compute the exact even and odd sums from 0 to 100 and pass the Day 10 quiz.'
  },
  {
    dayNumber: 11,
    moduleIndex: 3,
    moduleName: 'Logic & Functions',
    title: 'Functions & Reusable Logic',
    description: 'Encapsulate clean, testable behavior with def, parameters, return values, defaults, and *args.',
    difficulty: 'intermediate',
    githubPath: '11_Day_Functions',
    xpReward: 130,
    objectives: [
      'Define reusable functions with def and return statements',
      'Pass positional, keyword, and default parameter values',
      'Accept variable numbers of arguments with *args and **kwargs',
      'Compose pure functions that avoid hidden side effects'
    ],
    explanation: `Functions organize programs into modular, reusable units. A function receives inputs (parameters), computes a result, and sends it back with return. Using default parameters (def greet(name="Coder"):) makes functions ergonomic, while *args collects arbitrary positional arguments into a tuple.`,
    examples: [
      {
        title: 'Flexible Functions with *args & Defaults',
        description: 'Build reusable math utilities.',
        code: `def add_all_nums(*args):
    total = 0
    for item in args:
        if isinstance(item, (int, float)):
            total += item
    return total

def celsius_to_fahrenheit(c):
    return (c * 9 / 5) + 32

print("Sum:", add_all_nums(10, 20, 30, 5))
print("25C in F:", celsius_to_fahrenheit(25))`
      }
    ],
    practicalExercises: [
      'Write a function is_prime(n) that checks if a number is prime.',
      'Write a function evens_and_odds(n) that counts even and odd numbers up to n.',
      'Write a function factorial(n) that returns the factorial of a non-negative integer.'
    ],
    challenge: {
      title: 'Prime & Factorial Toolkit',
      instructions: 'Implement is_prime(n) returning True if n is prime (False for n < 2) and factorial(n) returning n!. Then print [is_prime(2), is_prime(15), is_prime(29)] on line 1 and factorial(6) on line 2.',
      starterCode: `# Day 11 Challenge: Reusable Functions
def is_prime(n):
    # Return True if n is a prime number, else False
    return False

def factorial(n):
    # Return n! (e.g. factorial(5) == 120)
    return 1

print([is_prime(2), is_prime(15), is_prime(29)])
print(factorial(6))`,
      expectedOutput: '[True, False, True]\n720',
      hint: 'In is_prime(n), return False if n < 2; check divisors i from 2 to int(n**0.5) + 1. In factorial(n), multiply result by each i in range(1, n + 1).',
      xpReward: 75
    },
    quiz: [
      {
        id: 'd11q1',
        question: 'What does a Python function return if it has no return statement?',
        options: ['0', 'False', 'None', 'Empty string'],
        correctIndex: 2,
        explanation: 'Functions without an explicit return value implicitly return None.'
      },
      {
        id: 'd11q2',
        question: 'Inside a function def total(*nums):, what data type is nums?',
        options: ['list', 'tuple', 'dict', 'set'],
        correctIndex: 1,
        explanation: '*args packs arbitrary positional arguments into a tuple.'
      },
      {
        id: 'd11q3',
        question: 'Where must parameters with default values appear in a function signature?',
        options: ['Before non-default parameters', 'After non-default parameters', 'Anywhere', 'Only inside classes'],
        correctIndex: 1,
        explanation: 'Non-default (required) parameters must always come before parameters with default values.'
      }
    ],
    finalMission: 'Ship both is_prime and factorial cleanly and ace the Day 11 Functions quiz.'
  },
  {
    dayNumber: 12,
    moduleIndex: 3,
    moduleName: 'Logic & Functions',
    title: 'Modules & Standard Library',
    description: 'Leverage Python’s rich standard library including math, statistics, random, and string.',
    difficulty: 'intermediate',
    githubPath: '12_Day_Modules',
    xpReward: 130,
    objectives: [
      'Import whole modules, aliased modules, and specific functions',
      'Use math for square roots, ceiling, floor, and trigonometry',
      'Compute averages and spread with the statistics module',
      'Generate deterministic or random IDs using random and string'
    ],
    explanation: `A module is simply a Python file containing functions, classes, or constants you can reuse with import. Python follows a "batteries included" philosophy: modules like math, random, statistics, string, and collections come built right in. Use import math as m for aliasing or from math import sqrt, pi to import exact names.`,
    examples: [
      {
        title: 'Using math, statistics & random',
        description: 'Tap into standard library powerhouses.',
        code: `import math
import statistics as stats
import random

random.seed(42)
sample = [12, 18, 25, 31, 40]
print("Mean:", stats.mean(sample), "Median:", stats.median(sample))
print("Sqrt(144):", math.sqrt(144), "Pi:", round(math.pi, 4))
print("Seeded pick:", random.choice(["Alpha", "Beta", "Gamma"]))`
      }
    ],
    practicalExercises: [
      'Write a function random_user_id() generating a 6-character alphanumeric ID.',
      'Write rgb_color_gen() returning an "rgb(r, g, b)" color string.',
      'Write shuffle_list(items) using random.sample() without mutating the original.'
    ],
    challenge: {
      title: 'Seeded ID & Statistics Engine',
      instructions: 'Import statistics and math. Given nums = [10, 20, 20, 30, 40, 50], print statistics.mean(nums) rounded to 2 decimals on line 1, statistics.median(nums) on line 2, and math.ceil(math.sqrt(50)) on line 3.',
      starterCode: `# Day 12 Challenge: Standard Library Modules
import math
import statistics

nums = [10, 20, 20, 30, 40, 50]

mean_val = 0
median_val = 0
ceil_root = 0

print(round(mean_val, 2))
print(median_val)
print(ceil_root)`,
      expectedOutput: '28.33\n25.0\n8',
      hint: 'Use statistics.mean(nums), statistics.median(nums), and math.ceil(math.sqrt(50)).',
      xpReward: 75
    },
    quiz: [
      {
        id: 'd12q1',
        question: 'Which syntax imports only pi from the math module under the alias PI?',
        options: ['import math.pi as PI', 'from math import pi as PI', 'using math.pi as PI', 'require pi from math'],
        correctIndex: 1,
        explanation: 'from <module> import <name> as <alias> imports a specific symbol with a custom local alias.'
      },
      {
        id: 'd12q2',
        question: 'What does random.seed(42) accomplish?',
        options: ['Encrypts random numbers', 'Makes pseudo-random outputs reproducible', 'Limits numbers to 42', 'Speeds up math.sqrt'],
        correctIndex: 1,
        explanation: 'Setting a fixed seed makes pseudo-random sequences completely repeatable for tests and demos.'
      },
      {
        id: 'd12q3',
        question: 'Which built-in module provides ascii_letters and digits constants?',
        options: ['text', 'chars', 'string', 'alphabet'],
        correctIndex: 2,
        explanation: 'The string module exposes handy constants like string.ascii_letters and string.digits.'
      }
    ],
    finalMission: 'Complete Module 3 by mastering the Python standard library challenge and Day 12 quiz.'
  },
  {
    dayNumber: 13,
    moduleIndex: 4,
    moduleName: 'Intermediate Python',
    title: 'List Comprehension & Lambdas',
    description: 'Write expressive one-line list transformations, conditional filters, and anonymous lambda functions.',
    difficulty: 'intermediate',
    githubPath: '13_Day_List_comprehension',
    xpReward: 135,
    objectives: [
      'Replace verbose append loops with crisp list comprehensions',
      'Filter items conditionally inside comprehensions',
      'Flatten nested 2D lists with multi-clause comprehensions',
      'Write concise inline lambda functions for sorting and callbacks'
    ],
    explanation: `List comprehension is one of Python's most beloved idioms: [expression for item in iterable if condition]. It builds new lists concisely and executes faster than manual .append() loops. Paired with anonymous lambda functions (lambda x: x * 2), you can transform and sort complex structures in a single readable line.`,
    examples: [
      {
        title: 'Filtering, Flattening & Lambdas',
        description: 'Transform nested lists and sort with a lambda key.',
        code: `nums = [-4, -3, -2, -1, 0, 2, 4, 6]
non_positive = [n for n in nums if n <= 0]
matrix = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
flat = [val for row in matrix for val in row]

square = lambda x: x ** 2
print("Non-positive:", non_positive)
print("Flattened:", flat)
print("Square of 9:", square(9))`
      }
    ],
    practicalExercises: [
      'Filter only negative and zero values from [-4, -3, -2, -1, 0, 2, 4, 6].',
      'Flatten [[[1, 2, 3]], [[4, 5, 6]], [[7, 8, 9]]] into a 1D list.',
      'Write a lambda function that computes the slope (y2 - y1) / (x2 - x1).'
    ],
    challenge: {
      title: 'Matrix Flattener & Even Squares',
      instructions: 'Given nested = [[1, 2, 3], [4, 5, 6], [7, 8, 9]], use list comprehension to flatten it into flat (line 1) and build even_squares containing x**2 for every even x in flat (line 2).',
      starterCode: `# Day 13 Challenge: List Comprehension
nested = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]

flat = []
even_squares = []

print(flat)
print(even_squares)`,
      expectedOutput: '[1, 2, 3, 4, 5, 6, 7, 8, 9]\n[4, 16, 36, 64]',
      hint: 'flat = [n for row in nested for n in row] and even_squares = [n**2 for n in flat if n % 2 == 0].',
      xpReward: 75
    },
    quiz: [
      {
        id: 'd13q1',
        question: 'What does [x * 2 for x in range(4)] evaluate to?',
        options: ['[0, 2, 4, 6]', '[2, 4, 6, 8]', '[0, 1, 2, 3]', '(0, 2, 4, 6)'],
        correctIndex: 0,
        explanation: 'range(4) yields 0, 1, 2, 3; multiplying each by 2 yields [0, 2, 4, 6].'
      },
      {
        id: 'd13q2',
        question: 'How many expressions can a Python lambda body contain?',
        options: ['Unlimited statements', 'A single expression', 'Up to three lines', 'Only arithmetic'],
        correctIndex: 1,
        explanation: 'A lambda is restricted to a single expression whose value is automatically returned.'
      },
      {
        id: 'd13q3',
        question: 'Where does the filtering if clause go in a basic list comprehension?',
        options: ['Before the square bracket', 'After the for clause', 'Inside the iterable', 'It is not allowed'],
        correctIndex: 1,
        explanation: 'The syntax for filtering is [expr for item in iterable if condition].'
      }
    ],
    finalMission: 'Write clean list comprehensions to pass the Matrix Flattener challenge and Day 13 quiz.'
  },
  {
    dayNumber: 14,
    moduleIndex: 4,
    moduleName: 'Intermediate Python',
    title: 'Higher Order Functions & Decorators',
    description: 'Treat functions as first-class citizens using map(), filter(), reduce(), closures, and decorators.',
    difficulty: 'intermediate',
    githubPath: '14_Day_Higher_order_functions',
    xpReward: 140,
    objectives: [
      'Pass functions as arguments and return functions from closures',
      'Build reusable function decorators using @decorator syntax',
      'Transform iterables declaratively with map(), filter(), and functools.reduce()',
      'Chain functional pipelines cleanly'
    ],
    explanation: `In Python, functions are first-class objects: you can assign them to variables, pass them into other functions, and return them from outer functions (closures). Decorators wrap an existing function to add cross-cutting behavior—like logging, timing, or uppercasing—without modifying the original function body. Built-ins like map(), filter(), and functools.reduce() power functional data pipelines.`,
    examples: [
      {
        title: 'map, filter, reduce & Decorators',
        description: 'Apply functional tools and a clean decorator.',
        code: `from functools import reduce

def shout(fn):
    def wrapper(*args, **kwargs):
        return fn(*args, **kwargs).upper()
    return wrapper

@shout
def greet(name):
    return f"welcome {name}"

nums = [1, 2, 3, 4, 5]
doubled = list(map(lambda x: x * 2, nums))
evens = list(filter(lambda x: x % 2 == 0, nums))
total = reduce(lambda a, b: a + b, nums)

print(greet("pythonista"))
print(doubled, evens, total)`
      }
    ],
    practicalExercises: [
      'Use map() to convert a list of countries to uppercase.',
      'Use filter() to keep only countries containing the word "land".',
      'Use functools.reduce() to concatenate countries into a comma-separated sentence.'
    ],
    challenge: {
      title: 'Functional Pipeline Challenge',
      instructions: 'Given countries = ["Estonia", "Finland", "Sweden", "Denmark", "Norway", "Iceland"], use filter() and map() to produce upper_land: uppercase names of countries containing "land". Print upper_land on line 1 and the sum of [10, 20, 30, 40] using functools.reduce on line 2.',
      starterCode: `# Day 14 Challenge: Higher Order Functions
from functools import reduce

countries = ["Estonia", "Finland", "Sweden", "Denmark", "Norway", "Iceland"]
numbers = [10, 20, 30, 40]

upper_land = []
total_sum = 0

print(upper_land)
print(total_sum)`,
      expectedOutput: "['FINLAND', 'ICELAND']\n100",
      hint: 'upper_land = list(map(str.upper, filter(lambda c: "land" in c.lower(), countries))) and total_sum = reduce(lambda a, b: a + b, numbers).',
      xpReward: 80
    },
    quiz: [
      {
        id: 'd14q1',
        question: 'What does map(fn, iterable) return in Python 3?',
        options: ['A list directly', 'A lazy map iterator object', 'A tuple', 'A dictionary'],
        correctIndex: 1,
        explanation: 'In Python 3, map() and filter() return lazy iterators; wrap them with list() when you need a materialized list.'
      },
      {
        id: 'd14q2',
        question: 'Which standard library module provides reduce()?',
        options: ['itertools', 'functools', 'math', 'operator'],
        correctIndex: 1,
        explanation: 'reduce() lives in functools: from functools import reduce.'
      },
      {
        id: 'd14q3',
        question: 'What is a Python decorator?',
        options: [
          'A CSS style class',
          'A function that wraps another function to extend its behavior',
          'A special comment syntax',
          'A type of loop'
        ],
        correctIndex: 1,
        explanation: 'Decorators are higher-order functions applied with @name to wrap and enhance functions or methods.'
      }
    ],
    finalMission: 'Master map, filter, and reduce to complete Day 14.'
  },
  {
    dayNumber: 15,
    moduleIndex: 4,
    moduleName: 'Intermediate Python',
    title: 'Python Type Errors & Debugging',
    description: 'Diagnose SyntaxError, NameError, IndexError, KeyError, TypeError, ValueError, and ZeroDivisionError with confidence.',
    difficulty: 'intermediate',
    githubPath: '15_Day_Python_type_errors',
    xpReward: 135,
    objectives: [
      'Read Python tracebacks from bottom to top to pinpoint root causes',
      'Distinguish SyntaxError from runtime exceptions',
      'Recognize NameError, IndexError, KeyError, TypeError, ValueError, and ZeroDivisionError',
      'Fix buggy code cleanly by validating inputs and types'
    ],
    explanation: `Every programmer encounters errors daily—the difference between a beginner and an experienced Python engineer is how fast they read a traceback. Python's error names tell you exactly what went wrong: NameError means an undefined variable, IndexError means an out-of-range list index, KeyError means a missing dictionary key, TypeError means incompatible types (like 4 + "3"), and ValueError means the right type but an invalid value (like int("abc")).`,
    examples: [
      {
        title: 'Diagnosing Common Exceptions',
        description: 'Inspect how Python reports specific error classes.',
        code: `cases = [
    ("int('abc')", lambda: int("abc")),
    ("10 / 0", lambda: 10 / 0),
    ("'a' + 5", lambda: "a" + 5),
    ("[1, 2][5]", lambda: [1, 2][5]),
]

for label, fn in cases:
    try:
        fn()
    except Exception as e:
        print(f"{label} -> {type(e).__name__}: {e}")`
      }
    ],
    practicalExercises: [
      'Trigger and identify NameError, AttributeError, and KeyError in the sandbox.',
      'Fix a mixed-type addition bug ("10" + 5) using explicit casting.',
      'Guard a division routine against ZeroDivisionError.'
    ],
    challenge: {
      title: 'Bug Squasher Diagnostic',
      instructions: 'Fix all 3 bugs in the starter code (a TypeError in addition, an IndexError on languages, and a KeyError on user) so it prints 15 on line 1, "Python" on line 2, and "Unknown" on line 3.',
      starterCode: `# Day 15 Challenge: Fix the 3 Bugs!
# Bug 1: TypeError (fix casting)
total = int("10") + 5

# Bug 2: IndexError (fix index to get "Python")
languages = ["JavaScript", "Python", "Go"]
fav_lang = languages[5]

# Bug 3: KeyError (use safe .get() fallback "Unknown")
user = {"name": "Sam"}
city = user["city"]

print(total)
print(fav_lang)
print(city)`,
      expectedOutput: '15\nPython\nUnknown',
      hint: 'Change languages[5] to languages[1] and user["city"] to user.get("city", "Unknown").',
      xpReward: 75
    },
    quiz: [
      {
        id: 'd15q1',
        question: 'Which exception is raised by int("hello")?',
        options: ['TypeError', 'ValueError', 'SyntaxError', 'NameError'],
        correctIndex: 1,
        explanation: 'int() accepts a string type, so the type is valid, but "hello" is not a numeric value -> ValueError.'
      },
      {
        id: 'd15q2',
        question: 'Accessing my_dict["missing_key"] raises which error?',
        options: ['IndexError', 'AttributeError', 'KeyError', 'NameError'],
        correctIndex: 2,
        explanation: 'Missing dictionary keys raise KeyError; out-of-bounds list indices raise IndexError.'
      },
      {
        id: 'd15q3',
        question: 'What causes a TypeError in 4 + "3"?',
        options: [
          'The numbers are too small',
          'Python does not implicitly add an int and a str',
          'Missing parentheses',
          'Invalid variable name'
        ],
        correctIndex: 1,
        explanation: 'Python is strongly typed and refuses to implicitly coerce "3" to an int during addition.'
      }
    ],
    finalMission: 'Squash all three runtime errors cleanly and pass the Day 15 Debugging quiz.'
  }
];
