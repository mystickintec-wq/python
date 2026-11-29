import type { ZeroCourseLesson } from '../types';

export interface ZeroCourseLevelSummary {
  levelNumber: number;
  title: string;
  subtitle: string;
  targetOutcome: string;
}

export const PYTHON_FROM_ZERO_LEVELS: ZeroCourseLevelSummary[] = [
  {
    levelNumber: 1,
    title: 'Introduction to Programming',
    subtitle: 'Absolute Zero · No Coding Background Needed',
    targetOutcome: 'Understand how code works, run your first Python program, and read error messages calmly.',
  },
  {
    levelNumber: 2,
    title: 'Python Fundamentals',
    subtitle: 'Printing, Variables, Types, Input & Math',
    targetOutcome: 'Store information in variables, convert types safely, and compute real results.',
  },
  {
    levelNumber: 3,
    title: 'Making Decisions',
    subtitle: 'Comparisons, Logical Rules & Branching',
    targetOutcome: 'Write programs that evaluate conditions with if, elif, else, and nested checks.',
  },
  {
    levelNumber: 4,
    title: 'Repetition and Loops',
    subtitle: 'Automating Repeated Work Safely',
    targetOutcome: 'Use for loops, range(), while loops, break, continue, and nested loops.',
  },
  {
    levelNumber: 5,
    title: 'Data Structures',
    subtitle: 'Lists, Tuples, Sets & Dictionaries',
    targetOutcome: 'Organize, slice, and transform groups of related values cleanly.',
  },
  {
    levelNumber: 6,
    title: 'Functions and Code Organization',
    subtitle: 'Reusable Building Blocks & Modules',
    targetOutcome: 'Design functions with parameters, return values, scope awareness, lambdas, and modules.',
  },
  {
    levelNumber: 7,
    title: 'Intermediate Python',
    subtitle: 'Files, JSON, Error Handling & OOP',
    targetOutcome: 'Handle files and JSON safely, catch exceptions, and model real objects with classes.',
  },
  {
    levelNumber: 8,
    title: 'Advanced Foundations',
    subtitle: 'Generators, Decorators, APIs & Clean Code',
    targetOutcome: 'Apply idiomatic Python patterns, package workflows, HTTP APIs, and systematic debugging.',
  },
];

export const PYTHON_FROM_ZERO_LESSONS: ZeroCourseLesson[] = [
  // =========================================================
  // LEVEL 1 — INTRODUCTION TO PROGRAMMING
  // =========================================================
  {
    id: 'zero-l1-01',
    levelNumber: 1,
    levelTitle: 'Introduction to Programming',
    lessonNumber: 1,
    title: 'What Is Programming & Why Learn Python?',
    estimatedMinutes: 15,
    xpReward: 40,
    summary:
      'Discover what computer programming actually means in plain English, what a programming language does, and where Python is used across the real world.',
    analogy:
      'Think of a computer program like a step-by-step cooking recipe written for a super-fast kitchen helper who follows instructions literally, one line at a time, from top to bottom.',
    objectives: [
      'Explain in plain words what programming and a programming language are',
      'Identify why Python is trusted by both first-time learners and professional engineers',
      'Recognize real-world industries powered by Python',
    ],
    topicsCovered: [
      'What is programming?',
      'What is a programming language?',
      'What is Python?',
      'Why should students learn Python?',
      'Where is Python used in the real world?',
    ],
    explanation: [
      'Programming is simply the skill of breaking a problem into clear, ordered instructions that a computer can carry out. Computers are extraordinarily fast at math and repetition, but they cannot guess what you mean—every step must be stated clearly.',
      'A programming language is the bridge between human thinking and computer hardware. Instead of typing raw 1s and 0s (binary machine code), programmers write readable words and symbols that a translator turns into machine actions.',
      'Python is a general-purpose programming language created by Guido van Rossum and first released in 1991. It was specifically designed to read close to everyday English, using clean indentation instead of cluttered curly braces or semicolons.',
      'Because Python is easy to read and comes with thousands of open-source libraries, it is used everywhere: powering web backends (Django, FastAPI, Flask), analyzing data (Pandas, NumPy), training AI models (PyTorch, scikit-learn), automating office workflows, and teaching computer science worldwide.',
    ],
    examples: [
      {
        title: 'Your Very First Readable Instructions',
        description: 'Notice how Python reads from top to bottom—each print() line shows one message on screen.',
        code: `print("Step 1: Open the Python workspace")
print("Step 2: Write clear instructions")
print("Step 3: Let Python execute them in order!")`,
      },
      {
        title: 'Python as a Pocket Calculator',
        description: 'Python understands standard arithmetic right out of the box.',
        code: `print("Minutes in a day:", 24 * 60)
print("Hours in a week:", 7 * 24)`,
      },
    ],
    exerciseTitle: 'Write Your First Greeting Function',
    exercisePrompt:
      'Complete the function welcome_learner(name) so it returns the exact greeting string "Welcome to Python, <name>!" using the name given to it.',
    starterCode: `def welcome_learner(name):
    # Return "Welcome to Python, " followed by name and "!"
    pass

print(welcome_learner("Sam"))`,
    hint: 'Use an f-string or + concatenation: return f"Welcome to Python, {name}!"',
    testCases: [
      {
        id: 'z1_1_t1',
        name: 'Returns exact greeting for Sam',
        testCode: 'assert welcome_learner("Sam") == "Welcome to Python, Sam!"',
      },
      {
        id: 'z1_1_t2',
        name: 'Works dynamically for any student name',
        testCode: 'assert welcome_learner("Amina") == "Welcome to Python, Amina!"',
      },
    ],
    quiz: [
      {
        id: 'zq_1_1_1',
        question: 'In simple terms, what is computer programming?',
        options: [
          'Building physical computer chips from silicon',
          'Writing clear, step-by-step instructions for a computer to follow',
          'Memorizing binary 1s and 0s by heart',
          'Installing apps from an app store',
        ],
        correctIndex: 1,
        explanation: 'Programming is writing clear, ordered instructions that solve a problem or automate a task.',
      },
      {
        id: 'zq_1_1_2',
        question: 'Why is Python widely recommended as a first programming language?',
        options: [
          'It only works for simple school projects and never in industry',
          'Its syntax reads close to plain English and scales to real-world fields like web, data, and AI',
          'It requires writing manual memory addresses for every variable',
          'It only runs on one brand of computer',
        ],
        correctIndex: 1,
        explanation: 'Python combines clean, beginner-friendly syntax with a massive ecosystem used across professional engineering.',
      },
      {
        id: 'zq_1_1_3',
        question: 'In what order does Python normally execute lines in a simple script?',
        options: ['From bottom to top', 'In random order', 'From top to bottom, one statement at a time', 'Longest lines first'],
        correctIndex: 2,
        explanation: 'Unless control flow (like loops or functions) redirects it, Python executes statements top to bottom.',
      },
    ],
    bridgeToMaxDay: 1,
  },
  {
    id: 'zero-l1-02',
    levelNumber: 1,
    levelTitle: 'Introduction to Programming',
    lessonNumber: 2,
    title: 'Setup, The Python Interpreter & Reading Errors Calmly',
    estimatedMinutes: 18,
    xpReward: 45,
    summary:
      'Learn how to run Python both in your browser and locally, how the Python interpreter executes code, and how to decode your first error messages like a detective.',
    analogy:
      'The Python interpreter is like a live translator reading your script sentence by sentence. When a sentence breaks grammar rules, it stops and points directly to the line number so you can fix it.',
    objectives: [
      'Understand the difference between Code Quest’s built-in browser IDE and local Python installation',
      'Explain what the Python interpreter does when you click Run',
      'Distinguish SyntaxError, NameError, and TypeError and fix broken starter code',
    ],
    topicsCovered: [
      'Installing Python and setting up an environment',
      'Understanding the Python interpreter',
      'Writing the first Python program',
      'Understanding errors and debugging',
    ],
    explanation: [
      'You do not need to install anything today—Code Quest embeds a real Python 3 interpreter right in your browser. When you are ready to code offline on your laptop, download Python 3 from python.org (checking "Add Python to PATH" on Windows) and pair it with a free editor like VS Code.',
      'The Python interpreter is the program that reads your `.py` text file, checks its grammar (syntax), and executes each instruction immediately. Unlike compiled languages where you must run a separate build step first, Python gives you fast, immediate feedback.',
      'Every single programmer—even senior engineers with 20 years of experience—sees error messages every day. An error message (called a Traceback) is NOT a failure; it is a helpful clue telling you three things: (1) which line had the problem, (2) the error category, and (3) what went wrong.',
      'The three most common beginner errors are: SyntaxError (a missing quote, parenthesis, or colon), NameError (using a variable name you haven’t created or misspelled), and TypeError (mixing incompatible types like adding text and a number directly).',
    ],
    examples: [
      {
        title: 'How to Read & Fix a Common Bug',
        description: 'Mixing a string and integer with + causes a TypeError unless converted with str() or formatted with an f-string.',
        code: `# Fixed version using an f-string (clean and readable):
level = 1
print(f"You are on Level {level}!")

# Also works by converting the number to text:
print("You are on Level " + str(level) + "!")`,
      },
      {
        title: 'Debug Printing Strategy',
        description: 'Printing intermediate values helps you see what Python is actually holding at each step.',
        code: `apples = 4
oranges = 6
total_fruit = apples + oranges
print("Debug -> apples:", apples, "oranges:", oranges)
print("Total fruit:", total_fruit)`,
      },
    ],
    exerciseTitle: 'Debug the Broken Greeting Script',
    exercisePrompt:
      'Fix the bug inside format_badge(username, score) so it safely combines the text username and integer score into "<username>: <score> pts" without raising a TypeError.',
    starterCode: `def format_badge(username, score):
    # Bug: adding str + int raises TypeError! Fix this line:
    return username + ": " + score + " pts"

print(format_badge("Maya", 50))`,
    hint: 'Convert score using str(score), or even cleaner: return f"{username}: {score} pts"',
    testCases: [
      {
        id: 'z1_2_t1',
        name: 'Formats badge cleanly without TypeError',
        testCode: 'assert format_badge("Maya", 50) == "Maya: 50 pts"',
      },
      {
        id: 'z1_2_t2',
        name: 'Works with zero score',
        testCode: 'assert format_badge("Leo", 0) == "Leo: 0 pts"',
      },
    ],
    quiz: [
      {
        id: 'zq_1_2_1',
        question: 'Which error occurs if you forget to close a quotation mark in print("Hello)?',
        options: ['ZeroDivisionError', 'SyntaxError', 'KeyError', 'IndexError'],
        correctIndex: 1,
        explanation: 'Missing quotes, colons, or parentheses violate Python grammar and raise a SyntaxError.',
      },
      {
        id: 'zq_1_2_2',
        question: 'What does a NameError usually tell you?',
        options: [
          'Your computer ran out of disk space',
          'You tried to use a variable or function name that was misspelled or not yet defined',
          'You divided a number by zero',
          'Your internet connection dropped',
        ],
        correctIndex: 1,
        explanation: 'NameError means Python looked for an identifier name and could not find it in scope.',
      },
      {
        id: 'zq_1_2_3',
        question: 'What is the role of the Python interpreter?',
        options: [
          'It designs website color palettes',
          'It reads and executes Python instructions line by line',
          'It replaces your operating system',
          'It automatically deletes bugs without telling you',
        ],
        correctIndex: 1,
        explanation: 'The Python interpreter parses and executes your Python source code.',
      },
    ],
    bridgeToMaxDay: 15,
  },

  // =========================================================
  // LEVEL 2 — PYTHON FUNDAMENTALS
  // =========================================================
  {
    id: 'zero-l2-01',
    levelNumber: 2,
    levelTitle: 'Python Fundamentals',
    lessonNumber: 3,
    title: 'Print Statements, Comments, Variables & Core Data Types',
    estimatedMinutes: 20,
    xpReward: 50,
    summary:
      'Master how Python displays output, ignores human notes (comments), labels values with variables, and distinguishes text, whole numbers, decimals, and True/False booleans.',
    analogy:
      'A variable is a labeled storage jar. You can stick a name like `student_age` on the jar, place the number `19` inside, and open or refill that jar later whenever your program needs it.',
    objectives: [
      'Write clean comments with # to document code for humans',
      'Create descriptive snake_case variables following Python naming rules',
      'Identify and inspect the four foundational data types: str, int, float, and bool',
    ],
    topicsCovered: [
      'Print statements',
      'Comments',
      'Variables',
      'Data types',
      'Strings',
      'Integers and floats',
      'Boolean values',
    ],
    explanation: [
      'The `print()` function sends text or numbers to the output console so humans can read what the program produced. Any text starting with `#` is a comment—Python completely ignores comments when running, making them perfect for leaving short notes to yourself or teammates.',
      'Variables store data under readable names using the assignment operator `=`. In Python, we use lowercase words separated by underscores (called `snake_case`), such as `favorite_color = "emerald"` or `lessons_done = 3`.',
      'Every value in Python has a data type that determines what operations make sense on it: Strings (`str`) hold text inside quotes like `"Python"`; Integers (`int`) hold whole numbers like `42` or `-7`; Floats (`float`) hold numbers with decimals like `3.14`; and Booleans (`bool`) hold strictly `True` or `False` (always capitalized).',
      'You can check any value’s type at any moment with `type(value)`. Notice that `"42"` (with quotes) is a string of characters, while `42` (without quotes) is an integer you can do math with!',
    ],
    examples: [
      {
        title: 'Four Core Data Types in Action',
        description: 'Inspect how Python categorizes strings, ints, floats, and booleans.',
        code: `# Student profile variables
learner_name = "Nadia"      # str (text)
completed_lessons = 3       # int (whole number)
study_hours = 1.5           # float (decimal)
is_enrolled = True          # bool (True or False)

print(learner_name, "->", type(learner_name).__name__)
print(completed_lessons, "->", type(completed_lessons).__name__)
print(study_hours, "->", type(study_hours).__name__)
print(is_enrolled, "->", type(is_enrolled).__name__)`,
      },
      {
        title: 'Updating a Variable Over Time',
        description: 'Variables can be reassigned as your program runs.',
        code: `points = 10
print("Start:", points)
points = points + 25
print("After quest:", points)`,
      },
    ],
    exerciseTitle: 'Build a Typed Learner Profile Dictionary',
    exercisePrompt:
      'Complete build_profile() so it returns a dictionary with exact keys: "name" (str, non-empty), "age" (int > 0), "gpa" (float), and "is_beginner" (bool True).',
    starterCode: `def build_profile():
    # Return a dict with keys: "name" (str), "age" (int), "gpa" (float), "is_beginner" (bool True)
    return {
        "name": "",
        "age": 0,
        "gpa": 0,
        "is_beginner": False,
    }

print(build_profile())`,
    hint: 'Fill in a non-empty string for "name", a positive integer for "age", a decimal like 3.8 for "gpa", and True for "is_beginner".',
    testCases: [
      {
        id: 'z2_1_t1',
        name: 'Has valid str name and positive int age',
        testCode: 'p = build_profile()\nassert isinstance(p["name"], str) and len(p["name"].strip()) > 0\nassert type(p["age"]) is int and p["age"] > 0',
      },
      {
        id: 'z2_1_t2',
        name: 'Has float gpa and True boolean is_beginner',
        testCode: 'p = build_profile()\nassert type(p["gpa"]) is float and p["is_beginner"] is True',
      },
    ],
    quiz: [
      {
        id: 'zq_2_1_1',
        question: 'What is the data type of "100" (inside quotation marks)?',
        options: ['int', 'float', 'str', 'bool'],
        correctIndex: 2,
        explanation: 'Anything wrapped in quotes is a string (str), even if the characters are digits.',
      },
      {
        id: 'zq_2_1_2',
        question: 'Which symbol begins a single-line comment in Python?',
        options: ['//', '#', '--', '/*'],
        correctIndex: 1,
        explanation: 'Python uses # for comments; everything after # on that line is ignored by the interpreter.',
      },
      {
        id: 'zq_2_1_3',
        question: 'Which of these is a valid Python boolean value?',
        options: ['true', '"True"', 'True', 'YES'],
        correctIndex: 2,
        explanation: 'Python booleans are strictly True and False with capital first letters and no quotes.',
      },
    ],
    bridgeToMaxDay: 2,
  },
  {
    id: 'zero-l2-02',
    levelNumber: 2,
    levelTitle: 'Python Fundamentals',
    lessonNumber: 4,
    title: 'User Input, Type Conversion & Basic Operators',
    estimatedMinutes: 20,
    xpReward: 50,
    summary:
      'Learn how programs receive text from users via input(), convert text into numbers safely, and perform arithmetic with +, -, *, /, //, %, and **.',
    analogy:
      'Think of `input()` as a mailbox that always delivers paper envelopes (strings). Even if someone writes "25" on the paper, you must convert it with `int()` before doing math with it.',
    objectives: [
      'Understand why input() always returns a string (str)',
      'Convert values between str, int, and float using type casting',
      'Use arithmetic operators including integer division (//), remainder (%), and exponents (**)',
    ],
    topicsCovered: [
      'User input',
      'Type conversion',
      'Basic operators (+, -, *, /, //, %, **)',
    ],
    explanation: [
      'Interactive programs ask the user for information with `input("Prompt: ")`. One crucial beginner rule: `input()` ALWAYS returns a string—even when the user types digits like `12`.',
      'To calculate with numbers entered as text, convert them explicitly using `int("12")` (for whole numbers) or `float("12.5")` (for decimals). Going the opposite direction, `str(42)` turns a number into text.',
      'Python provides seven core arithmetic operators: `+` (add), `-` (subtract), `*` (multiply), `/` (true division, always returning a float like `5 / 2 == 2.5`), `//` (floor/integer division, `5 // 2 == 2`), `%` (modulo remainder, `5 % 2 == 1`), and `**` (exponent power, `2 ** 3 == 8`).',
      'The modulo operator `%` is especially handy in everyday coding: checking `n % 2 == 0` instantly tells you whether any whole number is even!',
    ],
    examples: [
      {
        title: 'Type Conversion & Arithmetic Operators',
        description: 'Convert string inputs into numbers and split a bill cleanly.',
        code: `raw_price = "45.50"
raw_people = "2"

total = float(raw_price)
people = int(raw_people)
per_person = total / people

print(f"Each person pays: \${per_person:.2f}")
print("10 // 3 =", 10 // 3, "| remainder 10 % 3 =", 10 % 3)
print("3 squared (3 ** 2) =", 3 ** 2)`,
      },
      {
        title: 'Converting Minutes into Hours and Remaining Minutes',
        description: 'Combine // and % to format durations like a real app.',
        code: `total_minutes = 135
hours = total_minutes // 60
remaining = total_minutes % 60
print(f"{total_minutes} mins = {hours}h {remaining}m")`,
      },
    ],
    exerciseTitle: 'Tip & Split Bill Calculator',
    exercisePrompt:
      'Write split_bill(bill_text, tip_percent_text, diners_text) that receives three string inputs, converts them to numbers, adds the tip percentage to the bill, divides evenly among diners, and returns the result rounded to 2 decimal places.',
    starterCode: `def split_bill(bill_text, tip_percent_text, diners_text):
    # Convert bill_text (float), tip_percent_text (float), diners_text (int)
    # Return round((bill * (1 + tip_percent / 100)) / diners, 2)
    pass

print(split_bill("80.00", "15", "4"))`,
    hint: 'bill = float(bill_text); tip = float(tip_percent_text); diners = int(diners_text); return round((bill * (1 + tip / 100)) / diners, 2)',
    testCases: [
      {
        id: 'z2_2_t1',
        name: 'Calculates $80 + 15% tip split 4 ways = 23.0',
        testCode: 'assert split_bill("80.00", "15", "4") == 23.0',
      },
      {
        id: 'z2_2_t2',
        name: 'Handles decimals and rounds to 2 places',
        testCode: 'assert split_bill("55.50", "10", "3") == 20.35',
      },
    ],
    quiz: [
      {
        id: 'zq_2_2_1',
        question: 'What data type does Python’s input() function always return?',
        options: ['int', 'float', 'str', 'Whatever looks closest'],
        correctIndex: 2,
        explanation: 'input() always returns a string (str); you must cast it with int() or float() before arithmetic.',
      },
      {
        id: 'zq_2_2_2',
        question: 'What is the value of 17 % 5 in Python?',
        options: ['3', '2', '3.4', '12'],
        correctIndex: 1,
        explanation: '5 fits into 17 three times (15) with a remainder of 2.',
      },
      {
        id: 'zq_2_2_3',
        question: 'What is the difference between 7 / 2 and 7 // 2?',
        options: [
          'They return the exact same value',
          '7 / 2 returns 3.5 (float), while 7 // 2 returns 3 (floor integer division)',
          '7 // 2 raises a SyntaxError',
          '7 / 2 rounds up to 4',
        ],
        correctIndex: 1,
        explanation: '/ performs standard decimal division while // discards the fractional remainder.',
      },
    ],
    bridgeToMaxDay: 3,
  },

  // =========================================================
  // LEVEL 3 — MAKING DECISIONS
  // =========================================================
  {
    id: 'zero-l3-01',
    levelNumber: 3,
    levelTitle: 'Making Decisions',
    lessonNumber: 5,
    title: 'Comparison Operators, Logical Operators & if / if-else',
    estimatedMinutes: 20,
    xpReward: 55,
    summary:
      'Give your programs the ability to think and branch by comparing values and combining rules with and, or, and not.',
    analogy:
      'An `if-else` statement is a fork in a hiking trail with a signpost: if the condition on the sign is True, walk left; otherwise, walk right.',
    objectives: [
      'Compare values using ==, !=, <, <=, >, and >=',
      'Combine multiple checks with logical and, or, and not',
      'Write cleanly indented if and if-else decision blocks',
    ],
    topicsCovered: [
      'Comparison operators',
      'Logical operators',
      'If statements',
      'If-else statements',
    ],
    explanation: [
      'Comparison operators ask yes-or-no questions that always evaluate to `True` or `False`: `==` checks equality (notice two equals signs, unlike `=` which assigns a variable), `!=` checks "not equal", and `<`, `<=`, `>`, `>=` compare magnitude.',
      'Logical operators combine boolean answers: `and` is True only when BOTH sides are True; `or` is True when AT LEAST ONE side is True; `not` flips True to False and False to True.',
      'In an `if` statement, end the condition line with a colon `:` and indent the lines beneath it by 4 spaces. Python uses indentation to know which instructions belong inside the decision branch.',
      'Adding `else:` gives Python a fallback path whenever the `if` condition evaluates to `False`.',
    ],
    examples: [
      {
        title: 'Access Check Using Comparison + Logical Operators',
        description: 'Require both a minimum age and a valid ticket.',
        code: `age = 16
has_ticket = True

if age >= 13 and has_ticket:
    print("Welcome inside the cinema!")
else:
    print("Entry requirements not met.")`,
      },
      {
        title: 'Using or and not',
        description: 'Grant free shipping for orders over $50 OR club members.',
        code: `order_total = 32
is_member = True

if order_total >= 50 or is_member:
    print("Free shipping unlocked!")
if not is_member:
    print("Join free to earn perks.")`,
      },
    ],
    exerciseTitle: 'Roller Coaster Safety Gate',
    exercisePrompt:
      'Complete can_ride(height_cm, has_adult) so it returns True if height_cm >= 120, OR if height_cm >= 100 and has_adult is True; otherwise return False.',
    starterCode: `def can_ride(height_cm, has_adult):
    # Return True if height_cm >= 120 or (height_cm >= 100 and has_adult)
    pass

print(can_ride(125, False))
print(can_ride(105, True))
print(can_ride(105, False))`,
    hint: 'Write: if height_cm >= 120 or (height_cm >= 100 and has_adult): return True else: return False',
    testCases: [
      {
        id: 'z3_1_t1',
        name: 'Allows riders 120cm+ without adult',
        testCode: 'assert can_ride(120, False) is True and can_ride(145, False) is True',
      },
      {
        id: 'z3_1_t2',
        name: 'Requires adult between 100cm and 119cm, blocks under 100cm',
        testCode: 'assert can_ride(105, True) is True and can_ride(105, False) is False and can_ride(95, True) is False',
      },
    ],
    quiz: [
      {
        id: 'zq_3_1_1',
        question: 'What is the difference between = and == in Python?',
        options: [
          'They are interchangeable',
          '= assigns a value to a variable; == checks whether two values are equal',
          '== assigns a value; = compares values',
          '== only works on strings',
        ],
        correctIndex: 1,
        explanation: 'Single = stores data into a variable; double == evaluates to True or False.',
      },
      {
        id: 'zq_3_1_2',
        question: 'What does (5 > 3) and (2 > 10) evaluate to?',
        options: ['True', 'False', 'None', 'SyntaxError'],
        correctIndex: 1,
        explanation: 'With `and`, both conditions must be True; since 2 > 10 is False, the whole expression is False.',
      },
      {
        id: 'zq_3_1_3',
        question: 'How does Python know which lines belong inside an if block?',
        options: ['Curly braces { }', 'Indentation (typically 4 spaces) after a colon :', 'END IF keywords', 'Line numbers'],
        correctIndex: 1,
        explanation: 'Python uses consistent indentation after the colon `:` to group statements in a block.',
      },
    ],
    bridgeToMaxDay: 9,
  },
  {
    id: 'zero-l3-02',
    levelNumber: 3,
    levelTitle: 'Making Decisions',
    lessonNumber: 6,
    title: 'elif Chains, Nested Conditions & Practical Decisions',
    estimatedMinutes: 20,
    xpReward: 55,
    summary:
      'Handle three or more mutually exclusive outcomes cleanly with elif, and structure nested checks without getting lost.',
    analogy:
      'An `if / elif / else` chain works like a coin sorter: a coin drops through slots from top to bottom and stops at the VERY FIRST slot that fits.',
    objectives: [
      'Chain multiple conditions cleanly with if / elif / else',
      'Order threshold conditions properly so earlier branches do not shadow later ones',
      'Use nested conditions thoughtfully for two-step decisions',
    ],
    topicsCovered: [
      'Elif',
      'Nested conditions',
      'Practical decision-making exercises',
    ],
    explanation: [
      'When there are more than two possibilities—such as categorizing temperatures, movie ticket prices, or shipping tiers—use `elif` (short for "else if") between `if` and `else`.',
      'Python checks conditions from top to bottom and executes ONLY the first branch whose condition is True, skipping every remaining `elif` and `else`. That means ordering matters: check stricter or higher thresholds before broader ones.',
      'Sometimes a decision depends on a follow-up question—for example, first checking if a user is logged in, and if so, checking whether they are an admin. Putting one `if` inside another is called a nested condition.',
      'To keep nested conditions readable, avoid nesting deeper than two levels; whenever possible, combine checks with `and` or return early from a function.',
    ],
    examples: [
      {
        title: 'Multi-Tier Weather Clothing Advisor',
        description: 'Python stops at the first matching temperature band.',
        code: `temp_c = 18

if temp_c >= 28:
    advice = "Wear light clothes and drink water"
elif temp_c >= 16:
    advice = "Comfortable weather — a light jacket is enough"
elif temp_c >= 5:
    advice = "Chilly — wear a warm sweater"
else:
    advice = "Freezing — wear a heavy winter coat"

print(advice)`,
      },
      {
        title: 'Nested Ticket Discount Check',
        description: 'Check age group first, then student ID status.',
        code: `age = 20
has_student_id = True

if age < 12:
    price = 5
else:
    if has_student_id:
        price = 8
    else:
        price = 12

print("Ticket price: $", price)`,
      },
    ],
    exerciseTitle: 'Smart Shipping Cost Calculator',
    exercisePrompt:
      'Write shipping_cost(weight_kg, is_express) with these rules: if weight_kg <= 0 return 0; if weight_kg <= 2 base is 5; if weight_kg <= 10 base is 12; otherwise base is 25. If is_express is True (and weight_kg > 0), add 10 to the base cost.',
    starterCode: `def shipping_cost(weight_kg, is_express=False):
    # Implement elif tiers + express surcharge
    pass

print(shipping_cost(1.5, False))
print(shipping_cost(6, True))`,
    hint: 'Return 0 first if weight_kg <= 0. Then compute base with if/elif/else, and add 10 if is_express.',
    testCases: [
      {
        id: 'z3_2_t1',
        name: 'Computes standard weight tiers accurately',
        testCode: 'assert shipping_cost(0) == 0 and shipping_cost(2) == 5 and shipping_cost(8) == 12 and shipping_cost(15) == 25',
      },
      {
        id: 'z3_2_t2',
        name: 'Applies express surcharge only for positive weights',
        testCode: 'assert shipping_cost(1.5, True) == 15 and shipping_cost(12, True) == 35 and shipping_cost(0, True) == 0',
      },
    ],
    quiz: [
      {
        id: 'zq_3_2_1',
        question: 'In an if / elif / else chain, how many branches can execute during a single run?',
        options: ['All branches that are True', 'At most ONE branch (the first True one)', 'Always two branches', 'Only the else branch'],
        correctIndex: 1,
        explanation: 'Once a branch matches, Python skips all subsequent elif/else blocks in that chain.',
      },
      {
        id: 'zq_3_2_2',
        question: 'Why does `if score >= 60: ... elif score >= 90: ...` have a logic bug?',
        options: [
          'Python does not allow >= with elif',
          'A score of 95 matches >= 60 first, so the >= 90 branch can never run',
          'elif cannot compare numbers',
          'There is no bug',
        ],
        correctIndex: 1,
        explanation: 'Always place narrower/higher thresholds (>= 90) before broader thresholds (>= 60).',
      },
      {
        id: 'zq_3_2_3',
        question: 'What is a good practice when using nested if statements?',
        options: [
          'Nest at least 6 levels deep for security',
          'Keep nesting shallow (1–2 levels) or return early to keep code readable',
          'Never use indentation inside nested blocks',
          'Avoid using else with nested conditions',
        ],
        correctIndex: 1,
        explanation: 'Shallow nesting and early returns prevent hard-to-read "arrow" code.',
      },
    ],
    bridgeToMaxDay: 9,
  },

  // =========================================================
  // LEVEL 4 — REPETITION AND LOOPS
  // =========================================================
  {
    id: 'zero-l4-01',
    levelNumber: 4,
    levelTitle: 'Repetition and Loops',
    lessonNumber: 7,
    title: 'Understanding Loops, for Loops & range()',
    estimatedMinutes: 20,
    xpReward: 55,
    summary:
      'Stop copying and pasting repetitive lines—teach Python to repeat actions cleanly over sequences and number ranges.',
    analogy:
      'A `for` loop is like a teacher calling attendance down a class roster: for each student name on the list, perform the exact same greeting automatically.',
    objectives: [
      'Explain why loops eliminate repetition and make code adaptable to any data size',
      'Iterate over strings, lists, and numeric sequences using for loops',
      'Use range(stop), range(start, stop), and range(start, stop, step) accurately',
    ],
    topicsCovered: [
      'Understanding loops',
      'For loops',
      'Range()',
    ],
    explanation: [
      'If you need to print a countdown from 10 or sum 1,000 daily study logs, writing 1,000 lines by hand is impossible. Loops let you write the logic ONCE and tell Python how many times to repeat it.',
      'A `for` loop visits every item in a collection (like every character in a word, every item in a list, or every number produced by `range()`).',
      'The built-in `range()` function generates integers on demand: `range(5)` produces `0, 1, 2, 3, 4` (stopping BEFORE 5); `range(1, 6)` produces `1, 2, 3, 4, 5`; and `range(0, 10, 2)` steps by 2 to produce `0, 2, 4, 6, 8`.',
      'A classic loop pattern is the **accumulator**: start a variable like `total = 0` before the loop, and update it (`total += item`) on every pass.',
    ],
    examples: [
      {
        title: 'Using range() With Start, Stop & Step',
        description: 'Remember that range stops one step before the upper bound.',
        code: `for day in range(1, 4):
    print(f"Day {day}: Practicing Python!")

evens = list(range(2, 11, 2))
print("Even numbers:", evens)`,
      },
      {
        title: 'Accumulator Pattern: Summing Study Minutes',
        description: 'Accumulate a running total over a list of daily minutes.',
        code: `minutes_per_day = [20, 35, 15, 40]
total = 0
for mins in minutes_per_day:
    total += mins
print("Total minutes studied:", total)`,
      },
    ],
    exerciseTitle: 'Multiples Sum Builder',
    exercisePrompt:
      'Write sum_multiples(limit, factor) that uses a for loop with range() to return the sum of all positive integers from 1 up to limit (inclusive) that are evenly divisible by factor.',
    starterCode: `def sum_multiples(limit, factor):
    # Loop from 1 to limit inclusive and sum numbers where n % factor == 0
    pass

print(sum_multiples(10, 3))`,
    hint: 'Start total = 0. Loop for n in range(1, limit + 1): if n % factor == 0: total += n. Return total.',
    testCases: [
      {
        id: 'z4_1_t1',
        name: 'Sums multiples of 3 up to 10 (3+6+9 = 18)',
        testCode: 'assert sum_multiples(10, 3) == 18',
      },
      {
        id: 'z4_1_t2',
        name: 'Includes limit when evenly divisible (5+10+15 = 30)',
        testCode: 'assert sum_multiples(15, 5) == 30 and sum_multiples(4, 5) == 0',
      },
    ],
    quiz: [
      {
        id: 'zq_4_1_1',
        question: 'Which numbers does range(1, 5) produce?',
        options: ['1, 2, 3, 4, 5', '0, 1, 2, 3, 4', '1, 2, 3, 4', '2, 3, 4, 5'],
        correctIndex: 2,
        explanation: 'range(start, stop) includes start (1) and stops right before stop (5).',
      },
      {
        id: 'zq_4_1_2',
        question: 'What does `total += 5` mean in Python?',
        options: ['Check if total equals 5', 'Replace total with 5', 'Add 5 to the current value of total', 'Multiply total by 5'],
        correctIndex: 2,
        explanation: '+= is shorthand for total = total + 5.',
      },
      {
        id: 'zq_4_1_3',
        question: 'What does range(10, 0, -2) produce?',
        options: ['10, 8, 6, 4, 2', '10, 8, 6, 4, 2, 0', '0, 2, 4, 6, 8, 10', 'An empty range'],
        correctIndex: 0,
        explanation: 'A negative step counts downward from 10 toward 0, stopping before 0.',
      },
    ],
    bridgeToMaxDay: 10,
  },
  {
    id: 'zero-l4-02',
    levelNumber: 4,
    levelTitle: 'Repetition and Loops',
    lessonNumber: 8,
    title: 'while Loops, break, continue & Nested Loops',
    estimatedMinutes: 22,
    xpReward: 60,
    summary:
      'Repeat code while a condition remains true, exit early or skip items cleanly with break and continue, and build 2D grids with nested loops.',
    analogy:
      'A `while` loop is like waiting for rain to stop before going outside: you keep checking the condition until it becomes False. `break` is grabbing an umbrella and leaving early; `continue` is skipping one puddle and moving to the next step.',
    objectives: [
      'Use while loops safely without creating accidental infinite loops',
      'Control loop execution with break (stop completely) and continue (skip current step)',
      'Trace simple nested loops to generate grids or multiplication tables',
    ],
    topicsCovered: [
      'While loops',
      'Break and continue',
      'Nested loops',
      'Practical loop challenges',
    ],
    explanation: [
      'Use a `for` loop when you know the items or count ahead of time. Use a `while` loop when you want to keep repeating UNTIL a condition changes (like halving a number until it is smaller than 1, or reading steps until a stop word appears).',
      'Golden rule of `while` loops: always make sure something inside the loop moves the condition closer to `False`, otherwise the loop runs forever (an infinite loop)!',
      'Inside any loop, `break` exits the loop immediately, while `continue` skips the rest of the current iteration and jumps straight to the next cycle.',
      'A nested loop places one loop inside another—for every single step of the outer loop, the inner loop runs all the way through. This is how programmers build rows and columns, game boards, and coordinate pairs.',
    ],
    examples: [
      {
        title: 'Using break and continue Cleanly',
        description: 'Skip negative readings, stop immediately if "STOP" appears.',
        code: `readings = [12, -3, 18, "STOP", 25]
valid_sum = 0

for item in readings:
    if item == "STOP":
        break
    if item < 0:
        continue
    valid_sum += item

print("Valid readings sum:", valid_sum)`,
      },
      {
        title: 'Nested Loop: Mini 3x3 Multiplication Grid',
        description: 'Outer loop controls rows; inner loop controls columns.',
        code: `for row in range(1, 4):
    line = []
    for col in range(1, 4):
        line.append(str(row * col))
    print(" ".join(line))`,
      },
    ],
    exerciseTitle: 'First Target Finder & Grid Builder',
    exercisePrompt:
      'Write collect_until_stop(items) that iterates through items, skips any negative numbers using continue, stops immediately if it encounters 0 using break, and returns the list of collected positive numbers.',
    starterCode: `def collect_until_stop(items):
    result = []
    # Skip negative numbers (< 0), break on 0, collect positive numbers
    return result

print(collect_until_stop([4, -2, 7, 0, 9, 12]))`,
    hint: 'For x in items: if x == 0: break; if x < 0: continue; result.append(x).',
    testCases: [
      {
        id: 'z4_2_t1',
        name: 'Skips negatives and stops at 0',
        testCode: 'assert collect_until_stop([4, -2, 7, 0, 9, 12]) == [4, 7]',
      },
      {
        id: 'z4_2_t2',
        name: 'Handles lists with no zero or starting with zero',
        testCode: 'assert collect_until_stop([-1, 3, 5]) == [3, 5] and collect_until_stop([0, 5]) == []',
      },
    ],
    quiz: [
      {
        id: 'zq_4_2_1',
        question: 'What is the difference between break and continue?',
        options: [
          'break pauses for 1 second; continue restarts the whole program',
          'break exits the loop immediately; continue skips only the current iteration and continues looping',
          'They do the exact same thing',
          'continue only works inside while loops',
        ],
        correctIndex: 1,
        explanation: 'break terminates the enclosing loop, whereas continue advances to the next iteration.',
      },
      {
        id: 'zq_4_2_2',
        question: 'If an outer loop runs 3 times and an inner loop runs 4 times, how many total inner steps run?',
        options: ['7', '12', '3', '4'],
        correctIndex: 1,
        explanation: '3 outer iterations × 4 inner iterations = 12 total executions of the inner body.',
      },
      {
        id: 'zq_4_2_3',
        question: 'What causes an infinite while loop?',
        options: [
          'Using a list inside the loop',
          'The loop condition never becomes False',
          'Putting a print() call inside the loop',
          'Using numbers bigger than 100',
        ],
        correctIndex: 1,
        explanation: 'If the loop variable is never updated toward stopping (and there is no break), the while condition stays True forever.',
      },
    ],
    bridgeToMaxDay: 10,
  },

  // =========================================================
  // LEVEL 5 — DATA STRUCTURES
  // =========================================================
  {
    id: 'zero-l5-01',
    levelNumber: 5,
    levelTitle: 'Data Structures',
    lessonNumber: 9,
    title: 'Lists, Indexing, Slicing, List Methods & Tuples',
    estimatedMinutes: 22,
    xpReward: 60,
    summary:
      'Store ordered collections of items with lists, grab exact slices with zero-based indexes, modify lists with built-in methods, and lock fixed coordinates with tuples.',
    analogy:
      'A list is a numbered row of lockers starting at Locker 0—you can add, swap, or remove items inside. A tuple is a sealed display case: once packed, its items cannot be swapped.',
    objectives: [
      'Access elements with positive (0-based) and negative (-1 for last) indexing',
      'Extract sub-sequences cleanly using slice notation list[start:stop]',
      'Modify lists with append(), insert(), remove(), pop(), and sort()',
      'Choose tuples when data should stay fixed and immutable',
    ],
    topicsCovered: [
      'Lists',
      'Tuples',
      'Indexing and slicing',
      'List methods',
    ],
    explanation: [
      'A Python list holds an ordered sequence of items inside square brackets `[ ]`, such as `fruits = ["mango", "apple", "banana"]`. Python starts counting positions (indexes) at `0`: `fruits[0]` is `"mango"`, and `fruits[-1]` gives you the last item `"banana"`.',
      'Slicing extracts a piece of a list using `items[start:stop]`, including `start` and stopping before `stop`. For example, `nums[:3]` takes the first three items, and `nums[-2:]` takes the last two.',
      'Lists are **mutable** (changeable). Common list methods include `.append(x)` to add to the end, `.pop()` to remove and return the last item, `.remove(x)` to delete the first match, and `.sort()` to order elements in place.',
      'Tuples use parentheses `( )`, like `point = (10, 20)`. Tuples are **immutable**—you can read and unpack them (`x, y = point`), but you cannot accidentally overwrite their contents later.',
    ],
    examples: [
      {
        title: 'Indexing, Slicing & List Methods',
        description: 'Build a playlist, slice the top tracks, and inspect tuple unpacking.',
        code: `tracks = ["Intro", "Variables", "Loops"]
tracks.append("Functions")
print("First:", tracks[0], "| Last:", tracks[-1])
print("Middle two:", tracks[1:3])

# Tuple unpacking for fixed coordinates
origin = (0, 0)
x, y = origin
print(f"Origin coordinates: x={x}, y={y}")`,
      },
      {
        title: 'Sorting Without Mutating the Original',
        description: 'sorted() returns a brand-new list; .sort() changes the list in place.',
        code: `scores = [84, 92, 76, 95]
ranked = sorted(scores, reverse=True)
print("Original:", scores)
print("Top 2:", ranked[:2])`,
      },
    ],
    exerciseTitle: 'Top-Three Scoreboard Trimmer',
    exercisePrompt:
      'Write top_three(scores) that returns a NEW tuple containing the 3 highest numbers from scores sorted from highest to lowest (without mutating the input list). If fewer than 3 scores exist, return all sorted scores as a tuple.',
    starterCode: `def top_three(scores):
    # Sort descending without mutating scores, slice first 3, and return as a tuple
    pass

sample = [45, 90, 72, 99, 81]
print(top_three(sample), "| original intact:", sample)`,
    hint: 'Use tuple(sorted(scores, reverse=True)[:3]).',
    testCases: [
      {
        id: 'z5_1_t1',
        name: 'Returns top 3 scores as tuple descending without mutating original',
        testCode: 'orig = [45, 90, 72, 99, 81]\nassert top_three(orig) == (99, 90, 81) and orig == [45, 90, 72, 99, 81]',
      },
      {
        id: 'z5_1_t2',
        name: 'Handles lists shorter than 3 items',
        testCode: 'assert top_three([12, 30]) == (30, 12) and top_three([]) == ()',
      },
    ],
    quiz: [
      {
        id: 'zq_5_1_1',
        question: 'Given colors = ["red", "gold", "green"], what is colors[-1]?',
        options: ['"red"', '"gold"', '"green"', 'IndexError'],
        correctIndex: 2,
        explanation: 'Index -1 always refers to the final element in a Python sequence.',
      },
      {
        id: 'zq_5_1_2',
        question: 'What is the key difference between a list and a tuple?',
        options: [
          'Lists can only hold numbers',
          'Lists are mutable (can be modified); tuples are immutable (cannot be changed after creation)',
          'Tuples cannot be indexed',
          'Lists are always faster than tuples',
        ],
        correctIndex: 1,
        explanation: 'Mutability is the primary distinction: lists allow append/pop/assignment, while tuples stay fixed.',
      },
      {
        id: 'zq_5_1_3',
        question: 'What does [10, 20, 30, 40][1:3] evaluate to?',
        options: ['[10, 20, 30]', '[20, 30]', '[20, 30, 40]', '[10, 20]'],
        correctIndex: 1,
        explanation: 'Slicing [1:3] starts at index 1 (20) and stops before index 3 (40), returning [20, 30].',
      },
    ],
    bridgeToMaxDay: 5,
  },
  {
    id: 'zero-l5-02',
    levelNumber: 5,
    levelTitle: 'Data Structures',
    lessonNumber: 10,
    title: 'Sets, Dictionaries, Dictionary Methods & Collections',
    estimatedMinutes: 22,
    xpReward: 60,
    summary:
      'Eliminate duplicates effortlessly with sets, map keys to values with dictionaries, and choose the right collection for every problem.',
    analogy:
      'A dictionary is a real-world phonebook: instead of remembering "Entry #47", you look up `"Amina"` directly to find her details instantly. A set is a guest check-in sheet where every name can appear only once.',
    objectives: [
      'Remove duplicate items and test membership quickly with sets',
      'Create, read, update, and iterate over dictionaries using keys, values, and items()',
      'Use .get(key, default) safely to avoid KeyError crashes',
    ],
    topicsCovered: [
      'Sets',
      'Dictionaries',
      'Dictionary methods',
      'Working with collections',
    ],
    explanation: [
      'A **set** stores unique, unordered elements inside curly braces `{1, 2, 3}` (or `set()` for an empty set). Converting a list with `set(my_list)` instantly strips duplicates, and sets support mathematical union (`|`), intersection (`&`), and difference (`-`).',
      'A **dictionary** (`dict`) stores `key: value` pairs, like `{"name": "Omar", "xp": 180}`. Keys must be unique and immutable (usually strings or numbers), while values can be any Python object—even lists or other dictionaries.',
      'Reading a missing key with `user["nickname"]` raises a `KeyError`. Using `user.get("nickname", "Explorer")` safely returns a fallback default instead of crashing your program.',
      'Loop over both keys and values together cleanly using `for key, value in my_dict.items():`.',
    ],
    examples: [
      {
        title: 'Counting Word Frequencies With dict.get()',
        description: 'A core pattern used across analytics, search engines, and NLP.',
        code: `words = ["python", "code", "python", "quest", "code", "python"]
counts = {}

for w in words:
    counts[w] = counts.get(w, 0) + 1

print("Counts:", counts)
print("Unique words:", sorted(set(words)))`,
      },
      {
        title: 'Inspecting Dictionary Views',
        description: 'Use .keys(), .values(), and .items() to work cleanly with maps.',
        code: `inventory = {"notebooks": 4, "pens": 10}
for item, qty in inventory.items():
    print(f"{item}: {qty}")`,
      },
    ],
    exerciseTitle: 'Inventory Merger & Unique Tags',
    exercisePrompt:
      'Write merge_stock(warehouse_a, warehouse_b) that takes two dictionaries mapping item names to integer quantities and returns a new dictionary summing quantities for items present in either warehouse.',
    starterCode: `def merge_stock(warehouse_a, warehouse_b):
    merged = dict(warehouse_a)
    # Add quantities from warehouse_b using merged.get(item, 0)
    return merged

print(merge_stock({"apples": 5, "pears": 2}, {"apples": 3, "mangoes": 4}))`,
    hint: 'Loop for item, qty in warehouse_b.items(): merged[item] = merged.get(item, 0) + qty.',
    testCases: [
      {
        id: 'z5_2_t1',
        name: 'Merges overlapping and unique items cleanly',
        testCode: 'assert merge_stock({"apples": 5, "pears": 2}, {"apples": 3, "mangoes": 4}) == {"apples": 8, "pears": 2, "mangoes": 4}',
      },
      {
        id: 'z5_2_t2',
        name: 'Does not mutate inputs and handles empty dicts',
        testCode: 'a = {"x": 1}\nb = {"y": 2}\nassert merge_stock(a, b) == {"x": 1, "y": 2} and a == {"x": 1} and merge_stock({}, {}) == {}',
      },
    ],
    quiz: [
      {
        id: 'zq_5_2_1',
        question: 'How do you create an EMPTY set in Python?',
        options: ['{}', '[]', 'set()', 'empty_set()'],
        correctIndex: 2,
        explanation: '{} creates an empty dictionary; use set() to create an empty set.',
      },
      {
        id: 'zq_5_2_2',
        question: 'Why is profile.get("city", "Unknown") safer than profile["city"]?',
        options: [
          'It deletes the key automatically',
          'It returns "Unknown" instead of raising a KeyError if "city" is missing',
          'It converts the value to a list',
          'It sorts the dictionary alphabetically',
        ],
        correctIndex: 1,
        explanation: '.get(key, default) gracefully supplies a fallback value when a key does not exist.',
      },
      {
        id: 'zq_5_2_3',
        question: 'What does len(set(["a", "b", "a", "c", "b"])) return?',
        options: ['5', '3', '2', '1'],
        correctIndex: 1,
        explanation: 'Sets keep only unique items: {"a", "b", "c"} has length 3.',
      },
    ],
    bridgeToMaxDay: 8,
  },

  // =========================================================
  // LEVEL 6 — FUNCTIONS AND CODE ORGANIZATION
  // =========================================================
  {
    id: 'zero-l6-01',
    levelNumber: 6,
    levelTitle: 'Functions and Code Organization',
    lessonNumber: 11,
    title: 'Functions, Parameters, Arguments & Return Values',
    estimatedMinutes: 22,
    xpReward: 65,
    summary:
      'Package reusable logic into named functions with parameters, default values, and clear return statements.',
    analogy:
      'A function is like a coffee machine: you feed in inputs (parameters like beans and water), press Start (call the function), and it hands back a finished result (`return` value).',
    objectives: [
      'Define reusable functions using def, parameters, and docstrings',
      'Distinguish clearly between print() (showing text) and return (handing back a value)',
      'Provide sensible default parameter values and keyword arguments',
    ],
    topicsCovered: [
      'What are functions?',
      'Creating functions',
      'Parameters and arguments',
      'Return values',
    ],
    explanation: [
      'A function is a named, reusable block of code defined with `def function_name(parameters):`. Defining a function teaches Python a new skill; **calling** it (`function_name(arguments)`) actually runs it.',
      '**Parameters** are the placeholder variable names listed in the `def` line; **arguments** are the real values you pass in when calling the function. You can give parameters default values like `def greet(name="Explorer"):`.',
      'One of the biggest beginner lightbulb moments is the difference between `print()` and `return`: `print()` only displays text on screen and leaves the function returning `None`, whereas `return` sends a real value back to the caller so other code can store, calculate with, or test it!',
      'Well-designed functions do one focused job cleanly, making programs far easier to read, test, and reuse.',
    ],
    examples: [
      {
        title: 'Parameters, Defaults & Return Values',
        description: 'Return a calculated value so callers can reuse it.',
        code: `def celsius_to_fahrenheit(celsius, decimals=1):
    """Convert Celsius temperature to Fahrenheit."""
    fahrenheit = (celsius * 9 / 5) + 32
    return round(fahrenheit, decimals)

boiling = celsius_to_fahrenheit(100)
room = celsius_to_fahrenheit(22.5, decimals=2)
print("Boiling:", boiling, "| Room:", room)`,
      },
      {
        title: 'Keyword Arguments for Clarity',
        description: 'Naming arguments makes calls self-documenting.',
        code: `def create_tag(label, prefix="PY"):
    return f"{prefix}-{label.upper()}"

print(create_tag(label="zero", prefix="CQ"))`,
      },
    ],
    exerciseTitle: 'Reusable Discount Pricing Helper',
    exercisePrompt:
      'Write apply_discount(price, discount_pct=10) that returns the final price rounded to 2 decimal places after applying discount_pct (clamped so discount_pct < 0 behaves like 0 and > 100 behaves like 100).',
    starterCode: `def apply_discount(price, discount_pct=10):
    # Clamp discount_pct between 0 and 100, then return discounted price rounded to 2 decimals
    pass

print(apply_discount(100))
print(apply_discount(80, 25))`,
    hint: 'pct = max(0, min(100, discount_pct)); return round(price * (1 - pct / 100), 2)',
    testCases: [
      {
        id: 'z6_1_t1',
        name: 'Uses default 10% discount and custom discounts',
        testCode: 'assert apply_discount(100) == 90.0 and apply_discount(80, 25) == 60.0',
      },
      {
        id: 'z6_1_t2',
        name: 'Clamps out-of-range discounts safely',
        testCode: 'assert apply_discount(50, -10) == 50.0 and apply_discount(50, 150) == 0.0',
      },
    ],
    quiz: [
      {
        id: 'zq_6_1_1',
        question: 'What does a Python function return if it has no return statement?',
        options: ['0', '""', 'None', 'False'],
        correctIndex: 2,
        explanation: 'Every Python function implicitly returns None when no explicit return value is executed.',
      },
      {
        id: 'zq_6_1_2',
        question: 'In `def add(a, b): return a + b`, when we call `add(3, 5)`, what are 3 and 5 called?',
        options: ['Keywords', 'Arguments', 'Imports', 'Loops'],
        correctIndex: 1,
        explanation: 'a and b are parameters in the definition; 3 and 5 are the arguments supplied at call time.',
      },
      {
        id: 'zq_6_1_3',
        question: 'Why should functions usually return values instead of only calling print()?',
        options: [
          'print() does not work inside functions',
          'Returned values can be stored, combined with other functions, and verified by automated tests',
          'return makes the font bigger',
          'print() uses more memory than return',
        ],
        correctIndex: 1,
        explanation: 'Returning values decouples calculation from display so your function is genuinely reusable.',
      },
    ],
    bridgeToMaxDay: 11,
  },
  {
    id: 'zero-l6-02',
    levelNumber: 6,
    levelTitle: 'Functions and Code Organization',
    lessonNumber: 12,
    title: 'Scope, Lambda Functions & Importing Standard Modules',
    estimatedMinutes: 22,
    xpReward: 65,
    summary:
      'Understand local vs. global variable scope, write concise inline lambda functions for sorting, and harness Python’s built-in standard library modules.',
    analogy:
      'Local scope is like a private whiteboard inside a classroom—notes written there stay inside that room. Importing a module is like borrowing a ready-made toolbox from the school library instead of forging every wrench yourself.',
    objectives: [
      'Distinguish local variables inside functions from global module variables',
      'Write clean one-line lambda expressions for sorting keys',
      'Import and use standard modules like math, statistics, and datetime',
    ],
    topicsCovered: [
      'Scope',
      'Lambda functions',
      'Importing modules',
      'Creating reusable code',
    ],
    explanation: [
      '**Scope** defines where a variable can be seen. A variable created inside a function is **local**—it exists only while that function runs and does not accidentally overwrite variables with the same name outside.',
      'A **lambda function** is a compact, single-expression anonymous function written `lambda x: expression`. Lambdas shine as short key functions inside `sorted()`—for example, `sorted(students, key=lambda s: s["score"], reverse=True)`. For multi-step logic, always prefer a regular `def` function.',
      'Python ships with a rich standard library of **modules** you can load with `import math`, `from statistics import mean`, or `import datetime as dt`. Reusing tested standard modules saves hours and prevents bugs.',
    ],
    examples: [
      {
        title: 'Sorting Records With a Lambda Key',
        description: 'Rank students by XP cleanly without modifying the original list.',
        code: `learners = [
    {"name": "Kai", "xp": 240},
    {"name": "Zara", "xp": 410},
    {"name": "Devon", "xp": 315},
]
ranked = sorted(learners, key=lambda item: item["xp"], reverse=True)
print([p["name"] for p in ranked])`,
      },
      {
        title: 'Importing Standard Library Modules',
        description: 'Leverage math and statistics right out of the box.',
        code: `import math
from statistics import mean

scores = [78, 85, 92, 88]
print("Average:", mean(scores))
print("Hypotenuse of 3-4 triangle:", math.hypot(3, 4))`,
      },
    ],
    exerciseTitle: 'Module-Powered Leaderboard Sorter',
    exercisePrompt:
      'Write rank_and_average(records) where records is a list of {"name": str, "score": number} dicts. Use sorted() with a lambda key (descending score, ties broken alphabetically by name) and statistics.mean to return {"ranking": [names...], "average": round(avg, 2)}.',
    starterCode: `from statistics import mean

def rank_and_average(records):
    if not records:
        return {"ranking": [], "average": 0.0}
    # Sort descending by score, ascending by name, and compute mean score
    pass

sample = [{"name": "Ben", "score": 80}, {"name": "Ada", "score": 95}, {"name": "Cleo", "score": 80}]
print(rank_and_average(sample))`,
    hint: 'ordered = sorted(records, key=lambda r: (-r["score"], r["name"])); avg = round(mean(r["score"] for r in records), 2).',
    testCases: [
      {
        id: 'z6_2_t1',
        name: 'Ranks by score descending with alphabetical tie-breaker',
        testCode: 'res = rank_and_average([{"name": "Ben", "score": 80}, {"name": "Ada", "score": 95}, {"name": "Cleo", "score": 80}])\nassert res == {"ranking": ["Ada", "Ben", "Cleo"], "average": 85.0}',
      },
      {
        id: 'z6_2_t2',
        name: 'Handles empty records safely',
        testCode: 'assert rank_and_average([]) == {"ranking": [], "average": 0.0}',
      },
    ],
    quiz: [
      {
        id: 'zq_6_2_1',
        question: 'Where can a variable created inside a function be accessed?',
        options: [
          'Anywhere in the entire computer',
          'Only inside that function (local scope)',
          'Only inside imported modules',
          'Only in comments',
        ],
        correctIndex: 1,
        explanation: 'Variables assigned inside a function live in its local scope and disappear when the function returns.',
      },
      {
        id: 'zq_6_2_2',
        question: 'When is a lambda function most idiomatic in Python?',
        options: [
          'For 40-line business logic workflows',
          'As a short inline callback such as a key= function in sorted()',
          'Instead of every def function in a project',
          'Only for reading files',
        ],
        correctIndex: 1,
        explanation: 'Lambdas are meant for small, single-expression inline helpers; use def for named reusable functions.',
      },
      {
        id: 'zq_6_2_3',
        question: 'What does `from math import sqrt` do?',
        options: [
          'Installs a paid library from the internet',
          'Imports only the sqrt function from Python’s built-in math module into your namespace',
          'Deletes the rest of the math module',
          'Converts strings into integers',
        ],
        correctIndex: 1,
        explanation: 'Selective imports bring specific functions cleanly into your script.',
      },
    ],
    bridgeToMaxDay: 12,
  },

  // =========================================================
  // LEVEL 7 — INTERMEDIATE PYTHON
  // =========================================================
  {
    id: 'zero-l7-01',
    levelNumber: 7,
    levelTitle: 'Intermediate Python',
    lessonNumber: 13,
    title: 'File Handling, Exception Handling & Working With JSON',
    estimatedMinutes: 25,
    xpReward: 75,
    summary:
      'Protect programs from unexpected input with try/except, read and write structured text streams cleanly with context managers, and exchange real data using JSON.',
    analogy:
      'A `try / except` block is a safety net beneath a tightrope walker—if bad input causes a slip, the net catches it gracefully instead of letting the entire program crash.',
    objectives: [
      'Handle runtime errors gracefully using try, except, else, and finally',
      'Use `with` context managers to open and automatically close text/file streams',
      'Serialize Python dicts/lists to JSON (`json.dumps`) and parse JSON safely (`json.loads`)',
    ],
    topicsCovered: [
      'File handling',
      'Exception handling',
      'Working with JSON',
    ],
    explanation: [
      'Real-world programs work with external data—text files, user input, and JSON responses—that can be malformed or missing. Wrapping risky steps in `try:` and catching specific exceptions like `except ValueError:` or `except json.JSONDecodeError:` keeps your app resilient.',
      'Always use the `with` context manager when reading or writing files (`with open("notes.txt", "r", encoding="utf-8") as f:`), or `io.StringIO` for in-memory text streams in browser sandboxes. `with` guarantees the resource closes automatically even if an error occurs.',
      'JSON (JavaScript Object Notation) is the universal data format of web APIs and configuration files. Python’s built-in `json` module converts dictionaries and lists to JSON strings (`json.dumps(obj)`) and parses JSON text back into Python objects (`json.loads(text)`).',
    ],
    examples: [
      {
        title: 'Safe JSON Parsing With try / except',
        description: 'Return a safe default when incoming JSON text is invalid.',
        code: `import json

def parse_config(raw_json):
    try:
        return json.loads(raw_json)
    except json.JSONDecodeError:
        return {"theme": "dark", "valid": False}

print(parse_config('{"theme": "light", "valid": true}'))
print(parse_config('{broken json'))`,
      },
      {
        title: 'Context Manager With In-Memory File Stream',
        description: 'Practice file reading/writing patterns safely inside the browser IDE.',
        code: `import io

with io.StringIO("Day 1\\nDay 2\\nDay 3\\n") as stream:
    lines = [line.strip() for line in stream]
print("Read lines:", lines)`,
      },
    ],
    exerciseTitle: 'Resilient JSON Expense Totalizer',
    exercisePrompt:
      'Write sum_json_expenses(json_text) that parses json_text (expected to be a JSON list of {"item": str, "amount": number} dicts) and returns the rounded total amount. If json_text is invalid JSON or not a list, return 0.0 safely without crashing.',
    starterCode: `import json

def sum_json_expenses(json_text):
    # Use try/except json.JSONDecodeError, validate list, sum valid numeric amounts
    pass

print(sum_json_expenses('[{"item": "Book", "amount": 12.5}, {"item": "Tea", "amount": 3.5}]'))
print(sum_json_expenses("not-json"))`,
    hint: 'Parse with json.loads inside try/except (json.JSONDecodeError, TypeError). If not isinstance(data, list): return 0.0. Sum float(entry["amount"]) for dict entries with numeric amounts.',
    testCases: [
      {
        id: 'z7_1_t1',
        name: 'Sums valid JSON expense list accurately',
        testCode: 'assert sum_json_expenses(\'[{"item": "Book", "amount": 12.5}, {"item": "Tea", "amount": 3.5}]\') == 16.0',
      },
      {
        id: 'z7_1_t2',
        name: 'Returns 0.0 safely on broken JSON or non-list JSON',
        testCode: 'assert sum_json_expenses("{broken") == 0.0 and sum_json_expenses(\'{"a": 1}\') == 0.0',
      },
    ],
    quiz: [
      {
        id: 'zq_7_1_1',
        question: 'Why should you open files with `with open(...) as f:`?',
        options: [
          'It automatically closes the file when leaving the block, even if an error happens',
          'It encrypts the file with a password',
          'It makes the file read-only forever',
          'It converts text into images',
        ],
        correctIndex: 0,
        explanation: 'Context managers guarantee deterministic cleanup of open file handles.',
      },
      {
        id: 'zq_7_1_2',
        question: 'Which json function converts a JSON string into a Python dictionary or list?',
        options: ['json.dumps()', 'json.loads()', 'json.save()', 'json.encode()'],
        correctIndex: 1,
        explanation: 'json.loads() ("load string") parses JSON text into Python objects; json.dumps() serializes Python objects to JSON text.',
      },
      {
        id: 'zq_7_1_3',
        question: 'Why is catching a specific exception like `except ValueError:` better than bare `except:`?',
        options: [
          'Bare except is slower by 100x',
          'Specific catches avoid silently hiding unrelated bugs or keyboard interrupts',
          'Python forbids catching ValueError',
          'There is no difference',
        ],
        correctIndex: 1,
        explanation: 'Catching specific exceptions handles expected failures cleanly while letting real bugs surface.',
      },
    ],
    bridgeToMaxDay: 19,
  },
  {
    id: 'zero-l7-02',
    levelNumber: 7,
    levelTitle: 'Intermediate Python',
    lessonNumber: 14,
    title: 'Object-Oriented Programming & External Libraries',
    estimatedMinutes: 25,
    xpReward: 75,
    summary:
      'Model real-world entities using classes and objects, protect internal state with encapsulation, share behavior through inheritance, and understand Python’s third-party library ecosystem.',
    analogy:
      'A `class` is an architectural blueprint for a house; each `object` you create from it is a real house built from that blueprint, with its own paint color and residents.',
    objectives: [
      'Create classes with __init__ constructors, attributes, and methods',
      'Apply encapsulation by validating state changes through dedicated methods',
      'Extend a parent class cleanly using inheritance and super()',
      'Understand how external libraries (PyPI packages) extend Python beyond the standard library',
    ],
    topicsCovered: [
      'Object-oriented programming',
      'Classes and objects',
      'Inheritance',
      'Encapsulation',
      'Working with external libraries',
    ],
    explanation: [
      'Object-Oriented Programming (OOP) bundles related data (**attributes**) and behavior (**methods**) into clean blueprints called **classes**. The special `__init__(self, ...)` method initializes every new object instance.',
      '**Encapsulation** means protecting an object’s internal data from invalid states—for example, keeping `_balance` private by convention (leading underscore) and only changing it through `deposit()` and `withdraw()` methods that reject negative amounts.',
      '**Inheritance** lets a specialized child class reuse and extend a base class—for example, `class SavingsAccount(BankAccount):` inherits `deposit()` and `withdraw()` while adding `apply_interest()`. Call `super().__init__(...)` to run the parent setup cleanly.',
      'Beyond Python’s built-in standard library, developers install vetted external libraries from PyPI (such as `requests`, `pandas`, `fastapi`, or `pytest`) into project environments so they can build sophisticated software rapidly.',
    ],
    examples: [
      {
        title: 'Classes, Encapsulation & Inheritance',
        description: 'A parent BankAccount class extended by SavingsAccount.',
        code: `class BankAccount:
    def __init__(self, owner, balance=0.0):
        self.owner = owner
        self._balance = float(balance)

    def deposit(self, amount):
        if amount <= 0:
            raise ValueError("Deposit must be positive")
        self._balance += amount

    @property
    def balance(self):
        return round(self._balance, 2)

class SavingsAccount(BankAccount):
    def __init__(self, owner, balance=0.0, rate=0.05):
        super().__init__(owner, balance)
        self.rate = rate

    def add_interest(self):
        self._balance *= (1 + self.rate)

acct = SavingsAccount("Lina", 100, rate=0.10)
acct.add_interest()
print(acct.owner, "balance:", acct.balance)`,
      },
      {
        title: 'Clean String Representation (__repr__)',
        description: 'Make custom objects print clearly when debugging.',
        code: `class Book:
    def __init__(self, title, pages):
        self.title = title
        self.pages = pages

    def __repr__(self):
        return f"Book({self.title!r}, {self.pages}p)"

print(Book("Python From Zero", 220))`,
      },
    ],
    exerciseTitle: 'Course & HonorsStudent OOP Hierarchy',
    exercisePrompt:
      'Create a Student class with __init__(self, name) storing self.name and private self._scores = [], a method add_score(self, score) that raises ValueError if score < 0 or score > 100, and average(self) returning rounded average (0.0 if empty). Create subclass HonorsStudent(Student) adding is_honors(self) returning True when average() >= 90.',
    starterCode: `class Student:
    def __init__(self, name):
        self.name = name
        self._scores = []

    def add_score(self, score):
        # Validate 0 <= score <= 100 else raise ValueError
        pass

    def average(self):
        # Return rounded average (1 decimal) or 0.0 if no scores
        pass

class HonorsStudent(Student):
    def is_honors(self):
        # Return True if self.average() >= 90 else False
        pass

s = HonorsStudent("Tariq")
s.add_score(92)
s.add_score(96)
print(s.name, s.average(), s.is_honors())`,
    hint: 'In add_score: if score < 0 or score > 100: raise ValueError("Invalid score"); self._scores.append(score). In average: return round(sum(self._scores) / len(self._scores), 1) if self._scores else 0.0.',
    testCases: [
      {
        id: 'z7_2_t1',
        name: 'Tracks scores, computes average, and inherits HonorsStudent behavior',
        testCode: 'h = HonorsStudent("Tariq")\nh.add_score(92)\nh.add_score(96)\nassert h.average() == 94.0 and h.is_honors() is True',
      },
      {
        id: 'z7_2_t2',
        name: 'Enforces encapsulation validation on invalid scores',
        testCode: 's = HonorsStudent("Mira")\nassert s.average() == 0.0 and s.is_honors() is False\ntry:\n    s.add_score(120)\n    assert False\nexcept ValueError:\n    assert True',
      },
    ],
    quiz: [
      {
        id: 'zq_7_2_1',
        question: 'What does `self` refer to inside a Python class method?',
        options: [
          'The Python interpreter itself',
          'The specific object instance on which the method was called',
          'A global list of all variables',
          'The parent file path',
        ],
        correctIndex: 1,
        explanation: 'self binds the method to the particular instance so each object maintains its own attributes.',
      },
      {
        id: 'zq_7_2_2',
        question: 'What is encapsulation in OOP?',
        options: [
          'Putting all code into one 2,000-line file',
          'Keeping internal object state protected and controlling updates through clean methods',
          'Deleting comments before running code',
          'Using only global variables',
        ],
        correctIndex: 1,
        explanation: 'Encapsulation hides internal details and validates changes so objects stay in valid states.',
      },
      {
        id: 'zq_7_2_3',
        question: 'Why do child classes call super().__init__(...)?',
        options: [
          'To skip creating an object',
          'To run the parent class initializer without duplicating setup code',
          'To uninstall external packages',
          'To turn a class into a dictionary',
        ],
        correctIndex: 1,
        explanation: 'super() delegates initialization cleanly to the base class.',
      },
    ],
    bridgeToMaxDay: 21,
  },

  // =========================================================
  // LEVEL 8 — ADVANCED FOUNDATIONS
  // =========================================================
  {
    id: 'zero-l8-01',
    levelNumber: 8,
    levelTitle: 'Advanced Foundations',
    lessonNumber: 15,
    title: 'List Comprehensions, Iterators, Generators & Decorators',
    estimatedMinutes: 25,
    xpReward: 85,
    summary:
      'Write concise, memory-efficient Python using comprehensions, lazy yield generators, and reusable function decorators.',
    analogy:
      'A list builds an entire buffet table up front, while a generator (`yield`) is a chef preparing one fresh plate only when the next guest asks for it—saving huge memory on large datasets.',
    objectives: [
      'Transform and filter collections cleanly with list comprehensions',
      'Create lazy iterators with generator functions using yield',
      'Wrap and enhance existing functions cleanly with decorators',
    ],
    topicsCovered: [
      'Iterators and generators',
      'Decorators',
      'List comprehensions',
    ],
    explanation: [
      '**List comprehensions** express transform-and-filter loops in one readable line: `[n * n for n in nums if n > 0]`. Keep comprehensions concise—if a comprehension needs complex nesting, a regular `for` loop is cleaner.',
      'An **iterator** yields one element at a time via `next()`. Writing a **generator function** with `yield` instead of `return` automatically creates a memory-friendly iterator that pauses between items—ideal for streaming logs or large sequences.',
      'A **decorator** (`@decorator_name`) is a function that takes another function, wraps it with extra reusable behavior (such as logging, input trimming, or timing), and returns the wrapped function without altering the original source.',
    ],
    examples: [
      {
        title: 'Lazy Generator With yield',
        description: 'Generate even numbers one at a time without storing a huge list in memory.',
        code: `def even_countdown(start):
    n = start if start % 2 == 0 else start - 1
    while n >= 0:
        yield n
        n -= 2

print(list(even_countdown(10)))`,
      },
      {
        title: 'Simple Uppercase Output Decorator',
        description: 'Wrap any string-returning function cleanly using @shout.',
        code: `def shout(fn):
    def wrapper(*args, **kwargs):
        return fn(*args, **kwargs).upper()
    return wrapper

@shout
def greet(name):
    return f"hello, {name}"

print(greet("pythonista"))`,
      },
    ],
    exerciseTitle: 'Generator & Input-Trimming Decorator',
    exercisePrompt:
      '1) Write a generator function `squares_up_to(n)` that yields `i * i` for `i` from 1 to `n` inclusive. 2) Write a decorator `strip_result(fn)` that calls `fn(*args, **kwargs)` and returns `.strip()` on its string result.',
    starterCode: `def squares_up_to(n):
    # Yield i * i for i in range(1, n + 1)
    pass

def strip_result(fn):
    # Return a wrapper that strips leading/trailing whitespace from fn's return string
    pass

@strip_result
def raw_label(text):
    return f"  {text}  "

print(list(squares_up_to(4)), "|", repr(raw_label("Code Quest")))`,
    hint: 'In squares_up_to: for i in range(1, n + 1): yield i * i. In strip_result: def wrapper(*a, **kw): return fn(*a, **kw).strip(); return wrapper.',
    testCases: [
      {
        id: 'z8_1_t1',
        name: 'squares_up_to yields lazy square values (is a generator)',
        testCode: 'import types\ng = squares_up_to(4)\nassert isinstance(g, types.GeneratorType) and list(g) == [1, 4, 9, 16]',
      },
      {
        id: 'z8_1_t2',
        name: 'strip_result decorator trims returned strings cleanly',
        testCode: '@strip_result\ndef echo(s): return "  " + s + "\\n"\nassert echo("hello") == "hello"',
      },
    ],
    quiz: [
      {
        id: 'zq_8_1_1',
        question: 'What keyword turns a regular Python function into a lazy generator?',
        options: ['generate', 'yield', 'async', 'stream'],
        correctIndex: 1,
        explanation: 'Any function containing yield returns a generator iterator that pauses and resumes on demand.',
      },
      {
        id: 'zq_8_1_2',
        question: 'What does `[x * 2 for x in [1, 2, 3] if x > 1]` evaluate to?',
        options: ['[2, 4, 6]', '[4, 6]', '[1, 2, 3]', '[2, 3]'],
        correctIndex: 1,
        explanation: 'Only x = 2 and x = 3 pass `if x > 1`, yielding [4, 6].',
      },
      {
        id: 'zq_8_1_3',
        question: 'What does a Python decorator do?',
        options: [
          'Changes terminal background colors',
          'Wraps a function to add reusable behavior before or after it runs',
          'Compiles Python to C automatically',
          'Deletes unused variables',
        ],
        correctIndex: 1,
        explanation: 'Decorators wrap functions cleanly using higher-order functions (e.g., Flask routes, caching, logging).',
      },
    ],
    bridgeToMaxDay: 13,
  },
  {
    id: 'zero-l8-02',
    levelNumber: 8,
    levelTitle: 'Advanced Foundations',
    lessonNumber: 16,
    title: 'Virtual Environments, Packages, APIs, Debugging & Clean Python',
    estimatedMinutes: 25,
    xpReward: 85,
    summary:
      'Bridge from beginner scripts to professional Python engineering: isolate dependencies with venv/pip, structure HTTP API payloads, debug systematically, and follow PEP 8 clean code habits.',
    analogy:
      'A virtual environment (`venv`) is a dedicated workbench for each project—Project A can use one toolset version without accidentally breaking Project B’s tools.',
    objectives: [
      'Explain why virtual environments (`python -m venv .venv`) and `requirements.txt` prevent dependency conflicts',
      'Understand HTTP methods (GET, POST), status codes (200, 201, 400, 404), and JSON API payloads',
      'Apply systematic debugging habits and PEP 8 readability principles',
    ],
    topicsCovered: [
      'Virtual environments',
      'Package management',
      'APIs and HTTP requests',
      'Debugging techniques',
      'Writing clean and maintainable Python',
    ],
    explanation: [
      'When you build multiple Python projects locally, each project may need a different version of a library. Creating an isolated virtual environment (`python -m venv .venv`), activating it, and pinning libraries in `requirements.txt` (`pip install -r requirements.txt`) keeps every project reproducible.',
      'Modern apps communicate over **HTTP APIs**: clients send requests using methods like `GET` (read data) or `POST` (create data) to URLs (endpoints), and servers reply with status codes (`200 OK`, `201 Created`, `400 Bad Request`, `404 Not Found`) plus JSON payloads.',
      'Effective **debugging** follows a calm scientific method: (1) reproduce the bug with the smallest possible input, (2) read the full traceback from the bottom line up, (3) inspect variable values or assertions at the midpoint, and (4) write a unit test so the bug never returns.',
      'Clean, maintainable Python follows **PEP 8**: meaningful names (`total_price` instead of `tp`), small focused functions, clear docstrings, explicit error handling, and unit tests that prove your code works.',
    ],
    examples: [
      {
        title: 'Clean HTTP Response Builder Pattern',
        description: 'Structure API responses consistently with status codes and JSON bodies.',
        code: `def api_response(status_code, data=None, error=None):
    return {
        "ok": 200 <= status_code < 300,
        "status": status_code,
        "data": data,
        "error": error,
    }

print(api_response(200, data={"course": "Python From Zero"}))
print(api_response(404, error="Lesson not found"))`,
      },
      {
        title: 'Parsing a requirements.txt Manifest',
        description: 'Inspect pinned package names and versions cleanly.',
        code: `manifest = """
# Core dependencies
fastapi==0.115.0
pydantic==2.9.2
pytest==8.3.3
"""
packages = [
    line.split("==")[0].strip()
    for line in manifest.splitlines()
    if line.strip() and not line.strip().startswith("#")
]
print("Packages:", packages)`,
      },
    ],
    exerciseTitle: 'API Request Validator & Package Auditor',
    exercisePrompt:
      'Write validate_api_payload(method, payload) that validates a simulated API request: accept only "GET" or "POST" (case-insensitive, else return (405, {"error": "Method not allowed"})). For "POST", require payload to be a dict with non-empty string "title" (else return (400, {"error": "title required"})). On success return (200, {"ok": True}) for GET or (201, {"ok": True, "title": title}) for POST.',
    starterCode: `def validate_api_payload(method, payload=None):
    verb = str(method).upper().strip()
    # Handle GET -> (200, {"ok": True}), POST -> validate dict + non-empty title -> 201 or 400
    # Otherwise -> (405, {"error": "Method not allowed"})
    pass

print(validate_api_payload("get"))
print(validate_api_payload("POST", {"title": "My First API"}))`,
    hint: 'Check verb == "GET" first. For "POST", verify isinstance(payload, dict) and isinstance(payload.get("title"), str) and payload["title"].strip().',
    testCases: [
      {
        id: 'z8_2_t1',
        name: 'Validates GET and valid POST payloads with proper HTTP status codes',
        testCode: 'assert validate_api_payload("get") == (200, {"ok": True})\nassert validate_api_payload("POST", {"title": "  Hello API  "}) == (201, {"ok": True, "title": "Hello API"})',
      },
      {
        id: 'z8_2_t2',
        name: 'Rejects invalid methods (405) and missing POST title (400)',
        testCode: 'assert validate_api_payload("DELETE")[0] == 405 and validate_api_payload("POST", {})[0] == 400',
      },
    ],
    quiz: [
      {
        id: 'zq_8_2_1',
        question: 'Why do Python developers create a separate virtual environment (venv) per project?',
        options: [
          'To prevent package version conflicts between different projects',
          'Because Python cannot run without internet access',
          'To hide source code from Git',
          'To increase CPU clock speed',
        ],
        correctIndex: 0,
        explanation: 'Virtual environments isolate each project’s installed packages cleanly.',
      },
      {
        id: 'zq_8_2_2',
        question: 'Which HTTP status code indicates a client sent invalid or incomplete request data?',
        options: ['200 OK', '201 Created', '400 Bad Request', '301 Moved Permanently'],
        correctIndex: 2,
        explanation: '400 Bad Request signals a client-side validation error in the request payload.',
      },
      {
        id: 'zq_8_2_3',
        question: 'What is PEP 8?',
        options: [
          'A Python web framework',
          'The official style guide for writing clean, readable Python code',
          'A database engine',
          'A version of Linux',
        ],
        correctIndex: 1,
        explanation: 'PEP 8 establishes Python’s naming, indentation, and formatting conventions for readable teams.',
      },
    ],
    bridgeToMaxDay: 28,
  },
];
