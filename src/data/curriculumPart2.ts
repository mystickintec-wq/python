import type { LessonDay } from '../types';

export const CURRICULUM_PART_2: LessonDay[] = [
  {
    dayNumber: 16,
    moduleIndex: 4,
    moduleName: 'Intermediate Python',
    title: 'Python Date & Time',
    description: 'Parse, format, and calculate durations across dates and timestamps using the datetime module.',
    difficulty: 'intermediate',
    githubPath: '16_Day_Python_date_time',
    xpReward: 140,
    objectives: [
      'Construct date, time, and datetime objects from the datetime module',
      'Format human-readable dates using strftime() directives',
      'Parse date strings into datetime objects using strptime()',
      'Compute exact elapsed durations with timedelta'
    ],
    explanation: `Real-world applications depend heavily on timestamps, deadlines, and streaks. Python's datetime module provides date, time, datetime, and timedelta classes. Use strftime() ("string format time") to turn a date object into formatted text like "%Y-%m-%d", and strptime() ("string parse time") to parse formatted text back into a datetime object.`,
    examples: [
      {
        title: 'Formatting & Time Deltas',
        description: 'Format dates and calculate days until New Year.',
        code: `from datetime import date, datetime

d1 = date(2025, 12, 5)
new_year = date(2026, 1, 1)
diff = new_year - d1

parsed = datetime.strptime("5 December, 2019", "%d %B, %Y")
print("Days to New Year:", diff.days)
print("Parsed ISO:", parsed.strftime("%Y-%m-%d"))`
      }
    ],
    practicalExercises: [
      'Get the current day, month, year, hour, minute, and Unix timestamp.',
      'Parse "5 December, 2019" into a datetime object using strptime().',
      'Calculate the exact number of days between 1970-01-01 and 2026-01-01.'
    ],
    challenge: {
      title: 'Quest Countdown Calculator',
      instructions: 'Using datetime.date, compute the number of days from date(2026, 1, 1) to date(2026, 1, 31) and print it on line 1. On line 2, format date(2026, 1, 31) using strftime("%d/%m/%Y") and print it.',
      starterCode: `# Day 16 Challenge: Date & Time
from datetime import date

start = date(2026, 1, 1)
end = date(2026, 1, 31)

days_diff = 0
formatted = ""

print(days_diff)
print(formatted)`,
      expectedOutput: '30\n31/01/2026',
      hint: 'Use days_diff = (end - start).days and formatted = end.strftime("%d/%m/%Y").',
      xpReward: 75
    },
    quiz: [
      {
        id: 'd16q1',
        question: 'Which method converts a datetime object into a formatted string?',
        options: ['strptime()', 'strftime()', 'to_date()', 'format_dt()'],
        correctIndex: 1,
        explanation: 'strftime() formats a datetime object into a string; strptime() parses a string into a datetime.'
      },
      {
        id: 'd16q2',
        question: 'What object type is returned when you subtract two date objects?',
        options: ['int', 'float', 'timedelta', 'datetime'],
        correctIndex: 2,
        explanation: 'Subtracting two date or datetime objects produces a datetime.timedelta instance.'
      },
      {
        id: 'd16q3',
        question: 'In strftime(), what does %Y represent?',
        options: ['2-digit year', '4-digit year', 'Day of year', 'Month name'],
        correctIndex: 1,
        explanation: '%Y outputs the full 4-digit year (e.g., 2026), whereas lowercase %y outputs 2 digits.'
      }
    ],
    finalMission: 'Complete the Quest Countdown Calculator and pass the Day 16 quiz.'
  },
  {
    dayNumber: 17,
    moduleIndex: 4,
    moduleName: 'Intermediate Python',
    title: 'Exception Handling & Unpacking',
    description: 'Write resilient programs using try/except/else/finally, unpacking operators, enumerate(), and zip().',
    difficulty: 'intermediate',
    githubPath: '17_Day_Exception_handling',
    xpReward: 145,
    objectives: [
      'Catch and recover from specific exceptions with try/except',
      'Use else and finally blocks for clean resource handling',
      'Unpack sequences and dictionaries using * and ** operators',
      'Iterate cleanly with enumerate() and zip()'
    ],
    explanation: `Defensive Python anticipates failures instead of crashing unexpectedly. Wrap risky operations in try/except blocks catching specific exception types (such as ZeroDivisionError or ValueError). Code in else runs only if no exception occurred, while finally always executes for cleanup. Day 17 also highlights Python's elegant unpacking (*args, **kwargs), enumerate() for indexed iteration, and zip() for pairing parallel sequences.`,
    examples: [
      {
        title: 'Safe Division & Zip/Enumerate',
        description: 'Handle errors cleanly and pair parallel lists.',
        code: `def safe_divide(a, b):
    try:
        result = a / b
    except ZeroDivisionError:
        return "Cannot divide by zero"
    else:
        return round(result, 2)

names = ["Finland", "Sweden", "Norway", "Denmark", "Iceland", "Estonia", "Russia"]
*nordic, es, ru = names
print(safe_divide(10, 0), "|", safe_divide(10, 4))
print("Nordic:", nordic, "| Extra:", es, ru)`
      }
    ],
    practicalExercises: [
      'Unpack the first five countries into nordic_countries and the last two into es and ru.',
      'Build a safe_int(value) helper that returns None instead of crashing on invalid strings.',
      'Pair a list of fruits and vegetables together using zip().'
    ],
    challenge: {
      title: 'Safe Parser & Nordic Unpacking',
      instructions: 'Implement safe_divide(a, b) returning round(a / b, 2), or -1 if ZeroDivisionError occurs. Also unpack names = ["Finland", "Sweden", "Norway", "Denmark", "Iceland", "Estonia", "Russia"] into *nordic, es, ru. Print safe_divide(9, 2), safe_divide(9, 0), and es + "," + ru on three lines.',
      starterCode: `# Day 17 Challenge: Exception Handling & Unpacking
def safe_divide(a, b):
    # Return round(a / b, 2) or -1 on ZeroDivisionError
    return 0

names = ["Finland", "Sweden", "Norway", "Denmark", "Iceland", "Estonia", "Russia"]
# Unpack into *nordic, es, ru
nordic, es, ru = [], "", ""

print(safe_divide(9, 2))
print(safe_divide(9, 0))
print(f"{es},{ru}")`,
      expectedOutput: '4.5\n-1\nEstonia,Russia',
      hint: 'Wrap a / b in try/except ZeroDivisionError: return -1. Unpack using *nordic, es, ru = names.',
      xpReward: 80
    },
    quiz: [
      {
        id: 'd17q1',
        question: 'When does the finally block execute in a try/except/finally statement?',
        options: ['Only when an exception occurs', 'Only when no exception occurs', 'Always, regardless of exceptions', 'Only on SyntaxError'],
        correctIndex: 2,
        explanation: 'finally is guaranteed to execute whether the try block succeeds or raises an exception.'
      },
      {
        id: 'd17q2',
        question: 'What does enumerate(["a", "b"]) yield?',
        options: ['("a", 0), ("b", 1)', '(0, "a"), (1, "b")', '["a", "b"]', '{0: "a", 1: "b"}'],
        correctIndex: 1,
        explanation: 'enumerate() yields (index, element) tuples starting at 0 by default.'
      },
      {
        id: 'd17q3',
        question: 'Why should you catch specific exceptions (like ValueError) instead of a bare except:?',
        options: [
          'Bare except is a syntax error',
          'Specific catches prevent silently hiding unexpected bugs',
          'Specific catches run 100x faster',
          'Bare except cannot catch ValueError'
        ],
        correctIndex: 1,
        explanation: 'Catching specific exceptions avoids masking unrelated logic or system errors.'
      }
    ],
    finalMission: 'Complete Module 4 (Intermediate Python) by solving Safe Parser & Unpacking and passing Day 17.'
  },
  {
    dayNumber: 18,
    moduleIndex: 5,
    moduleName: 'Files & Packages',
    title: 'Regular Expressions (Regex)',
    description: 'Search, extract, validate, and clean complex text patterns with Python’s re module.',
    difficulty: 'intermediate',
    githubPath: '18_Day_Regular_expressions',
    xpReward: 150,
    objectives: [
      'Differentiate re.match(), re.search(), re.findall(), re.split(), and re.sub()',
      'Write raw string patterns using character classes (\\d, \\w, [a-z], ^, $)',
      'Clean noisy text strings and count word frequencies',
      'Validate structured identifiers and variable names with regex'
    ],
    explanation: `Regular expressions are a miniature pattern-matching language powered by Python's re module. Always prefix regex patterns with r"..." (raw strings) so backslashes like \\d (digit) and \\w (word character) pass directly to the regex engine. Use re.findall() to extract all matches and re.sub() to scrub or replace matching patterns.`,
    examples: [
      {
        title: 'Extracting Numbers & Cleaning Text',
        description: 'Extract integers and sanitize noisy punctuation.',
        code: `import re

log = "Temp moved from -12 to -4, then 0, 4, and 8 degrees."
numbers = [int(n) for n in re.findall(r"-?\\d+", log)]
print("Extracted:", numbers)
print("Span:", max(numbers) - min(numbers))

dirty = "%I $am@% a %tea@cher%, &and& I lo%#ve %tea@ching%;"
clean = re.sub(r"[%$@&#;]", "", dirty)
print("Clean:", clean)`
      }
    ],
    practicalExercises: [
      'Write is_valid_variable(name) using regex r"^[A-Za-z_][A-Za-z0-9_]*$".',
      'Extract all email addresses from a paragraph using re.findall().',
      'Find the 3 most frequent words in a cleaned paragraph.'
    ],
    challenge: {
      title: 'Particle Distance & Variable Validator',
      instructions: 'Using the re module, extract all signed integers from text = "Particles at -12, -4, -3, 0, 4, 8" and print max - min on line 1. On line 2, print [bool(re.match(pattern, s)) for s in ["first_name", "first-name", "1first"]] using a valid Python identifier regex.',
      starterCode: `# Day 18 Challenge: Regular Expressions
import re

text = "Particles at -12, -4, -3, 0, 4, 8"
# Extract integers and compute max - min
distance = 0

pattern = r""
checks = [bool(re.match(pattern, s)) for s in ["first_name", "first-name", "1first"]]

print(distance)
print(checks)`,
      expectedOutput: '20\n[True, False, False]',
      hint: 'Use nums = [int(x) for x in re.findall(r"-?\\d+", text)], distance = max(nums) - min(nums), and pattern = r"^[A-Za-z_][A-Za-z0-9_]*$".',
      xpReward: 85
    },
    quiz: [
      {
        id: 'd18q1',
        question: 'How does re.match() differ from re.search()?',
        options: [
          're.match() only checks the beginning of the string; re.search() scans anywhere',
          're.search() returns all matches as a list',
          're.match() replaces text',
          'They are identical'
        ],
        correctIndex: 0,
        explanation: 're.match() anchors at index 0 of the string, whereas re.search() finds the first match anywhere.'
      },
      {
        id: 'd18q2',
        question: 'What does \\d+ match in a regular expression?',
        options: ['A single letter', 'One or more consecutive digits', 'Whitespace only', 'End of line'],
        correctIndex: 1,
        explanation: '\\d matches any digit 0-9, and + requires one or more occurrences.'
      },
      {
        id: 'd18q3',
        question: 'Which re function replaces all occurrences of a pattern with replacement text?',
        options: ['re.replace()', 're.swap()', 're.sub()', 're.clean()'],
        correctIndex: 2,
        explanation: 're.sub(pattern, replacement, text) substitutes every regex match.'
      }
    ],
    finalMission: 'Extract the particle distance and validate Python identifiers with regex to clear Day 18.'
  },
  {
    dayNumber: 19,
    moduleIndex: 5,
    moduleName: 'Files & Packages',
    title: 'File Handling, JSON & CSV',
    description: 'Read, write, and parse text, JSON, and CSV datasets cleanly using context managers and io streams.',
    difficulty: 'intermediate',
    githubPath: '19_Day_File_handling',
    xpReward: 150,
    objectives: [
      'Open and close files safely with the with context manager',
      'Count lines, words, and frequencies in structured text files',
      'Serialize and deserialize structured data with the json module',
      'Parse tabular CSV records using the csv module'
    ],
    explanation: `Programs regularly read and write external data in .txt, .json, and .csv formats. Always use with open(path, mode) as f: so Python automatically closes the file handle even if an error occurs. The built-in json module translates Python dicts and lists to/from JSON strings (json.loads / json.dumps), while csv.DictReader parses comma-separated tables cleanly into dictionaries.`,
    examples: [
      {
        title: 'Parsing JSON & CSV In-Memory',
        description: 'Process structured JSON and CSV data with standard library tools.',
        code: `import json
import csv
import io

raw_json = '[{"country": "Finland", "pop": 5500000}, {"country": "Ethiopia", "pop": 120000000}]'
records = json.loads(raw_json)
print("Top pop:", max(records, key=lambda r: r["pop"])["country"])

csv_text = "name,lang,xp\\nAda,Python,950\\nLinus,C,900"
rows = list(csv.DictReader(io.StringIO(csv_text)))
print("CSV rows:", len(rows), "| First:", rows[0]["name"])`
      }
    ],
    practicalExercises: [
      'Write a function count_lines_and_words(text) that returns a tuple (lines, words).',
      'Parse a JSON array of countries and return the top 3 most populated.',
      'Parse a CSV table and count how many rows mention "Python".'
    ],
    challenge: {
      title: 'JSON & Text Analyzer',
      instructions: 'Parse the provided JSON string of languages with json.loads(), find the language with the highest "score", and print its "name" on line 1. On line 2, print the total word count of the multi-line speech string.',
      starterCode: `# Day 19 Challenge: JSON & Text File Processing
import json

payload = '[{"name": "Rust", "score": 88}, {"name": "Python", "score": 98}, {"name": "Go", "score": 85}]'
speech = """Python is readable.
Python empowers learners.
Code every day."""

top_language = ""
word_count = 0

print(top_language)
print(word_count)`,
      expectedOutput: 'Python\n9',
      hint: 'Use data = json.loads(payload), max(data, key=lambda x: x["score"])["name"], and len(speech.split()).',
      xpReward: 85
    },
    quiz: [
      {
        id: 'd19q1',
        question: 'Why is the with open(...) as f: statement preferred over calling open() alone?',
        options: [
          'It automatically closes the file when leaving the block',
          'It encrypts the file contents',
          'It makes files read-only',
          'It skips empty lines'
        ],
        correctIndex: 0,
        explanation: 'Context managers guarantee the file descriptor is closed properly even if an exception is raised.'
      },
      {
        id: 'd19q2',
        question: 'Which function converts a JSON string into a Python dict or list?',
        options: ['json.dumps()', 'json.loads()', 'json.parse()', 'json.decode_file()'],
        correctIndex: 1,
        explanation: 'json.loads() parses a JSON string ("load string"), whereas json.dumps() serializes to a JSON string.'
      },
      {
        id: 'd19q3',
        question: 'Which open() mode appends new text to the end of a file without erasing existing content?',
        options: ['"r"', '"w"', '"a"', '"x"'],
        correctIndex: 2,
        explanation: '"a" opens for appending; "w" truncates and overwrites any existing file.'
      }
    ],
    finalMission: 'Analyze the JSON payload and text block cleanly to clear Day 19.'
  },
  {
    dayNumber: 20,
    moduleIndex: 5,
    moduleName: 'Files & Packages',
    title: 'Python Package Manager (PIP)',
    description: 'Understand PyPI, pip commands, dependency pinning, and working with ecosystem packages.',
    difficulty: 'intermediate',
    githubPath: '20_Day_Python_package_manager',
    xpReward: 145,
    objectives: [
      'Install, upgrade, inspect, and uninstall packages with pip',
      'Freeze and reproduce dependencies using requirements.txt',
      'Understand semantic versioning (major.minor.patch)',
      'Structure reusable Python packages with __init__.py'
    ],
    explanation: `PIP (Preferred Installer Program) connects your local Python environment to PyPI—the Python Package Index hosting hundreds of thousands of open-source libraries like requests, numpy, pandas, and flask.

Core workflow commands:
- pip install requests (install a library)
- pip list / pip show requests (inspect installed packages)
- pip freeze > requirements.txt (lock exact versions for teammates and deployment)
- pip install -r requirements.txt (reproduce an environment anywhere)`,
    examples: [
      {
        title: 'Parsing requirements.txt Specifications',
        description: 'Inspect package names and pinned versions programmatically.',
        code: `requirements = """
requests==2.32.3
numpy==2.1.0
flask==3.0.3
pandas==2.2.2
"""

packages = {}
for line in requirements.strip().splitlines():
    name, version = line.split("==")
    packages[name] = version

print("Pinned packages:", len(packages))
print("Flask version:", packages["flask"])`
      }
    ],
    practicalExercises: [
      'Write a script that parses a requirements.txt block and returns packages sorted alphabetically.',
      'Compare two semantic version tuples (2, 1, 0) vs (2, 0, 9).',
      'Design a package folder layout with __init__.py and arithmetic.py.'
    ],
    challenge: {
      title: 'Requirements.txt Dependency Auditor',
      instructions: 'Parse the requirements string below into a dictionary mapping package name to version string. Print the sorted list of package names on line 1, and print the count of packages whose major version is >= 2 on line 2.',
      starterCode: `# Day 20 Challenge: PIP Dependency Auditor
reqs = """flask==3.0.3
numpy==2.1.0
pytest==8.3.2
urllib3==1.26.19"""

pkg_names = []
major_v2_plus = 0

# Parse each line "name==version"

print(pkg_names)
print(major_v2_plus)`,
      expectedOutput: "['flask', 'numpy', 'pytest', 'urllib3']\n3",
      hint: 'Split lines with reqs.strip().splitlines(), split on "==", and check int(ver.split(".")[0]) >= 2.',
      xpReward: 80
    },
    quiz: [
      {
        id: 'd20q1',
        question: 'Which command exports all currently installed package versions to requirements.txt?',
        options: ['pip save requirements.txt', 'pip freeze > requirements.txt', 'pip export --all', 'pip bundle'],
        correctIndex: 1,
        explanation: 'pip freeze prints exact pinned packages in name==version format, which can be redirected to requirements.txt.'
      },
      {
        id: 'd20q2',
        question: 'Where does pip download public Python packages by default?',
        options: ['npm Registry', 'PyPI (Python Package Index)', 'Docker Hub', 'Maven Central'],
        correctIndex: 1,
        explanation: 'PyPI (pypi.org) is the official repository of Python third-party packages.'
      },
      {
        id: 'd20q3',
        question: 'Which command installs all dependencies listed inside a requirements.txt file?',
        options: ['pip install requirements.txt', 'pip install -r requirements.txt', 'pip load requirements.txt', 'pip run requirements.txt'],
        correctIndex: 1,
        explanation: 'The -r flag tells pip to read package specifiers from the specified requirements file.'
      }
    ],
    finalMission: 'Complete Module 5 by auditing the requirements.txt dependencies and passing Day 20.'
  },
  {
    dayNumber: 21,
    moduleIndex: 6,
    moduleName: 'Object-Oriented Programming',
    title: 'Classes & Objects',
    description: 'Model real-world entities with classes, __init__ constructors, methods, properties, and inheritance.',
    difficulty: 'intermediate',
    githubPath: '21_Day_Classes_and_objects',
    xpReward: 160,
    objectives: [
      'Define classes and instantiate objects with __init__ and self',
      'Implement instance methods that read and update object state',
      'Extend behavior cleanly using class inheritance and super()',
      'Build a real Statistics and PersonAccount class'
    ],
    explanation: `Object-Oriented Programming (OOP) bundles data (attributes) and behavior (methods) into reusable blueprints called classes. When you instantiate a class, Python invokes __init__(self, ...) to initialize the new object's state. Subclasses inherit methods from parent classes and can call super().__init__(...) to extend functionality without duplicating code.`,
    examples: [
      {
        title: 'Class Construction & Inheritance',
        description: 'Build a Person base class and Student subclass.',
        code: `class Person:
    def __init__(self, name, country="Finland"):
        self.name = name
        self.country = country
        self.skills = []

    def add_skill(self, skill):
        self.skills.append(skill)

class Student(Person):
    def __init__(self, name, country, track):
        super().__init__(name, country)
        self.track = track

    def summary(self):
        return f"{self.name} ({self.track}): {', '.join(self.skills)}"

s = Student("Nadia", "Ghana", "Python Quest")
s.add_skill("OOP")
s.add_skill("APIs")
print(s.summary())`
      }
    ],
    practicalExercises: [
      'Create a Statistics class with count(), sum(), min(), max(), and mean() methods.',
      'Create a PersonAccount class tracking incomes, expenses, total_income(), and account_balance().',
      'Override __str__ on a custom class for clean printable representations.'
    ],
    challenge: {
      title: 'PersonAccount OOP Class',
      instructions: 'Complete the PersonAccount class with add_income(amount), add_expense(amount), and account_balance() returning total income minus total expenses. Instantiate it, add incomes 3000 and 500, add expenses 1200 and 450, and print account_balance().',
      starterCode: `# Day 21 Challenge: Object-Oriented Programming
class PersonAccount:
    def __init__(self, firstname, lastname):
        self.firstname = firstname
        self.lastname = lastname
        self.incomes = []
        self.expenses = []

    def add_income(self, amount):
        pass

    def add_expense(self, amount):
        pass

    def account_balance(self):
        return 0

acct = PersonAccount("Maya", "Lin")
acct.add_income(3000)
acct.add_income(500)
acct.add_expense(1200)
acct.add_expense(450)
print(acct.account_balance())`,
      expectedOutput: '1850',
      hint: 'Append amount to self.incomes / self.expenses, and return sum(self.incomes) - sum(self.expenses).',
      xpReward: 90
    },
    quiz: [
      {
        id: 'd21q1',
        question: 'What is the purpose of the __init__ method in a Python class?',
        options: [
          'It deletes an object',
          'It initializes a newly created instance’s attributes',
          'It imports external modules',
          'It makes a class immutable'
        ],
        correctIndex: 1,
        explanation: '__init__ is Python’s initializer invoked automatically whenever a new instance is created.'
      },
      {
        id: 'd21q2',
        question: 'What does self represent inside an instance method?',
        options: ['The entire module', 'The specific object instance calling the method', 'The parent class only', 'A global variable'],
        correctIndex: 1,
        explanation: 'self refers to the current object instance so methods can access and update its attributes.'
      },
      {
        id: 'd21q3',
        question: 'Which built-in function delegates to a parent class method inside a subclass?',
        options: ['parent()', 'base()', 'super()', 'inherit()'],
        correctIndex: 2,
        explanation: 'super() returns a proxy object allowing you to invoke methods defined on a parent class.'
      }
    ],
    finalMission: 'Ship the PersonAccount OOP class and pass the Day 21 quiz to master OOP.'
  },
  {
    dayNumber: 22,
    moduleIndex: 7,
    moduleName: 'Data & Ecosystem',
    title: 'Web Scraping & HTML Parsing',
    description: 'Extract structured headings, links, and tables from HTML documents responsibly using parsers.',
    difficulty: 'intermediate',
    githubPath: '22_Day_Web_scraping',
    xpReward: 155,
    objectives: [
      'Understand HTML DOM hierarchy (tags, attributes, text nodes)',
      'Parse HTML reliably using Python’s html.parser or BeautifulSoup',
      'Extract structured links, headings, and tabular datasets cleanly',
      'Respect robots.txt, rate limits, and ethical scraping norms'
    ],
    explanation: `Web scraping extracts structured information from web pages—typically combining requests to fetch HTML with BeautifulSoup (or Python's built-in html.parser) to traverse tags, classes, and tables. Always respect site terms, robots.txt, and rate limits, and prefer official JSON APIs whenever available.`,
    examples: [
      {
        title: 'Structured HTML Tag Extraction',
        description: 'Use Python’s built-in HTMLParser to extract links and titles.',
        code: `from html.parser import HTMLParser

class LinkExtractor(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            attr_dict = dict(attrs)
            if "href" in attr_dict:
                self.links.append(attr_dict["href"])

html = '<div><a href="https://python.org">Python</a><a href="https://pypi.org">PyPI</a></div>'
parser = LinkExtractor()
parser.feed(html)
print("Extracted links:", parser.links)`
      }
    ],
    practicalExercises: [
      'Extract all <td> cells from a sample HTML table into a list of dictionaries.',
      'Collect all href URLs from a mock navigation bar HTML string.',
      'Strip HTML tags cleanly to measure plain text word count.'
    ],
    challenge: {
      title: 'HTML Table Row Scraper',
      instructions: 'Use HTMLParser or re.findall to extract the text inside all <li>...</li> tags from the provided HTML snippet, and print the resulting list on line 1 and its length on line 2.',
      starterCode: `# Day 22 Challenge: HTML Extraction
import re

html = """<ul>
  <li>Introduction</li>
  <li>Data Structures</li>
  <li>Functions</li>
  <li>Web Scraping</li>
</ul>"""

items = []

print(items)
print(len(items))`,
      expectedOutput: "['Introduction', 'Data Structures', 'Functions', 'Web Scraping']\n4",
      hint: 'Use items = re.findall(r"<li>(.*?)</li>", html).',
      xpReward: 85
    },
    quiz: [
      {
        id: 'd22q1',
        question: 'Which two third-party Python libraries are most commonly paired for static web scraping?',
        options: ['math and os', 'requests and BeautifulSoup', 'sqlite3 and csv', 'turtle and tkinter'],
        correctIndex: 1,
        explanation: 'requests fetches the raw HTML over HTTP and BeautifulSoup (bs4) parses and queries the DOM.'
      },
      {
        id: 'd22q2',
        question: 'What HTTP status code confirms a web page was fetched successfully?',
        options: ['404', '500', '200', '302'],
        correctIndex: 2,
        explanation: 'HTTP 200 OK indicates the request succeeded.'
      },
      {
        id: 'd22q3',
        question: 'Which file on a website communicates automated crawling permissions and rules?',
        options: ['index.html', 'robots.txt', 'package.json', 'sitemap.css'],
        correctIndex: 1,
        explanation: 'robots.txt specifies which paths crawlers and scrapers are permitted or disallowed to access.'
      }
    ],
    finalMission: 'Extract the HTML list elements cleanly and complete the Day 22 quiz.'
  },
  {
    dayNumber: 23,
    moduleIndex: 7,
    moduleName: 'Data & Ecosystem',
    title: 'Virtual Environments (venv)',
    description: 'Isolate per-project Python interpreters and dependencies cleanly to eliminate version conflicts.',
    difficulty: 'intermediate',
    githubPath: '23_Day_Virtual_environment',
    xpReward: 145,
    objectives: [
      'Explain why global package installations cause dependency conflicts',
      'Create and activate isolated environments with python -m venv venv',
      'Deactivate environments and keep venv/ out of Git via .gitignore',
      'Verify dependency compatibility across isolated project configs'
    ],
    explanation: `Imagine Project A requires Django 4.2 while Project B requires Django 5.1. Installing both globally breaks one of them! Virtual environments solve this by giving each project its own private Python binary and site-packages directory.

Standard workflow:
1. Create: python -m venv venv
2. Activate: source venv/bin/activate (macOS/Linux) or venv\\Scripts\\activate (Windows)
3. Install: pip install -r requirements.txt
4. Never commit venv/ to Git—add it to .gitignore and commit requirements.txt instead!`,
    examples: [
      {
        title: 'Detecting Version Conflicts Across Environments',
        description: 'Compare two project dependency maps to spot conflicts.',
        code: `env_a = {"flask": "2.3.0", "requests": "2.31.0"}
env_b = {"flask": "3.0.3", "requests": "2.31.0"}

conflicts = [
    pkg for pkg in env_a
    if pkg in env_b and env_a[pkg] != env_b[pkg]
]
print("Conflicting packages needing venv isolation:", conflicts)`
      }
    ],
    practicalExercises: [
      'Write a validator that checks if "venv/" and ".env" are present in a .gitignore string.',
      'Build a helper that diffs two requirements dictionaries to list added, removed, and changed packages.'
    ],
    challenge: {
      title: 'Environment Hygiene Checker',
      instructions: 'Write a check that inspects gitignore_lines and prints True if both "venv/" and ".env" are ignored (line 1). On line 2, print the sorted list of packages that have DIFFERENT versions between proj_a and proj_b.',
      starterCode: `# Day 23 Challenge: Virtual Environment Auditor
gitignore_lines = ["__pycache__/", "venv/", ".env", "dist/"]
proj_a = {"flask": "2.3.0", "numpy": "1.26.4", "pytest": "8.0.0"}
proj_b = {"flask": "3.0.3", "numpy": "1.26.4", "pytest": "8.3.0"}

is_safe_gitignore = False
conflicts = []

print(is_safe_gitignore)
print(conflicts)`,
      expectedOutput: "True\n['flask', 'pytest']",
      hint: 'Check ("venv/" in gitignore_lines) and (".env" in gitignore_lines), and sort keys where proj_a[k] != proj_b[k].',
      xpReward: 80
    },
    quiz: [
      {
        id: 'd23q1',
        question: 'Which standard command creates a virtual environment folder named venv?',
        options: ['pip create venv', 'python -m venv venv', 'python new env', 'git init venv'],
        correctIndex: 1,
        explanation: 'Python includes the venv module natively: python -m venv <folder_name>.'
      },
      {
        id: 'd23q2',
        question: 'Should you commit the venv/ folder to your Git repository?',
        options: [
          'Yes, always commit all installed binaries',
          'No, add venv/ to .gitignore and commit requirements.txt instead',
          'Only on Windows',
          'Only for Flask apps'
        ],
        correctIndex: 1,
        explanation: 'Virtual environments are huge and OS-specific; share requirements.txt instead so anyone can recreate them.'
      },
      {
        id: 'd23q3',
        question: 'Which command exits an active virtual environment in your terminal?',
        options: ['exit-venv', 'deactivate', 'pip stop', 'close'],
        correctIndex: 1,
        explanation: 'Running deactivate restores your shell PATH back to the system Python.'
      }
    ],
    finalMission: 'Audit the environment config cleanly and pass the Day 23 Virtual Environment quiz.'
  },
  {
    dayNumber: 24,
    moduleIndex: 7,
    moduleName: 'Data & Ecosystem',
    title: 'Statistics & Numerical Computing',
    description: 'Compute mean, median, variance, standard deviation, and vectorized array operations.',
    difficulty: 'advanced',
    githubPath: '24_Day_Statistics',
    xpReward: 160,
    objectives: [
      'Compute central tendency: mean, median, and mode',
      'Measure spread with range, variance, and standard deviation',
      'Understand NumPy arrays, shapes, and vectorized arithmetic',
      'Compute dot products and normalized scores (z-scores)'
    ],
    explanation: `Data science and machine learning rest on statistics and numerical arrays. Day 24 introduces statistical summaries—mean, median, mode, variance, and standard deviation—alongside NumPy's multi-dimensional arrays (ndarray) that perform vectorized math orders of magnitude faster than plain Python loops.`,
    examples: [
      {
        title: 'Descriptive Statistics & Dot Product',
        description: 'Compute spread metrics and vector math cleanly.',
        code: `import statistics as stats

scores = [72, 85, 90, 88, 95, 78, 92]
print("Mean:", round(stats.mean(scores), 2))
print("Median:", stats.median(scores))
print("Std Dev:", round(stats.stdev(scores), 2))

v1, v2 = [2, 4, 6], [1, 3, 5]
dot = sum(a * b for a, b in zip(v1, v2))
print("Dot product:", dot)`
      }
    ],
    practicalExercises: [
      'Calculate population variance and standard deviation for a dataset of heights.',
      'Normalize a list of scores to a 0.0–1.0 range using min-max scaling.',
      'Compute the dot product of two equal-length numeric vectors.'
    ],
    challenge: {
      title: 'Statistical Summary & Dot Product',
      instructions: 'Given data = [10, 20, 30, 40, 50], print the population standard deviation (statistics.pstdev(data)) rounded to 2 decimal places on line 1. On line 2, compute and print the dot product of a = [1, 2, 3] and b = [4, 5, 6].',
      starterCode: `# Day 24 Challenge: Statistics & Vectors
import statistics

data = [10, 20, 30, 40, 50]
a = [1, 2, 3]
b = [4, 5, 6]

std_dev = 0.0
dot_product = 0

print(round(std_dev, 2))
print(dot_product)`,
      expectedOutput: '14.14\n32',
      hint: 'Use statistics.pstdev(data) and sum(x * y for x, y in zip(a, b)).',
      xpReward: 90
    },
    quiz: [
      {
        id: 'd24q1',
        question: 'Which metric is less distorted by extreme outliers in a salary dataset?',
        options: ['Mean', 'Median', 'Range', 'Sum'],
        correctIndex: 1,
        explanation: 'The median is the middle value and remains stable even when extreme outliers exist.'
      },
      {
        id: 'd24q2',
        question: 'Why are NumPy arrays significantly faster than standard Python lists for numeric math?',
        options: [
          'They use contiguous typed memory and vectorized C routines',
          'They skip decimal digits',
          'They run inside the browser only',
          'They forbid negative numbers'
        ],
        correctIndex: 0,
        explanation: 'NumPy stores homogeneous elements in contiguous memory and executes vectorized operations in compiled C.'
      },
      {
        id: 'd24q3',
        question: 'Standard deviation is the square root of which statistical measure?',
        options: ['Mean', 'Median', 'Variance', 'Mode'],
        correctIndex: 2,
        explanation: 'Standard deviation equals sqrt(variance), bringing spread back to the original units.'
      }
    ],
    finalMission: 'Compute exact spread and vector dot products to clear Day 24.'
  },
  {
    dayNumber: 25,
    moduleIndex: 7,
    moduleName: 'Data & Ecosystem',
    title: 'Pandas & Tabular Data Analysis',
    description: 'Master Series, DataFrames, filtering, grouping, and data-cleaning workflows for tabular datasets.',
    difficulty: 'advanced',
    githubPath: '25_Day_Pandas',
    xpReward: 165,
    objectives: [
      'Understand Pandas Series (1D) and DataFrame (2D) abstractions',
      'Filter rows, select columns, and compute derived metrics',
      'Aggregate records with group-by summaries',
      'Clean missing values and sort tabular datasets reliably'
    ],
    explanation: `Pandas is Python's premier library for tabular data analysis. A Series represents a single labeled column, while a DataFrame represents a full 2D table of rows and columns (like a programmable spreadsheet or SQL table). Whether using Pandas directly or writing clean pure-Python table pipelines, core operations stay the same: filter rows, derive new columns (like BMI or average score), handle missing values, and group-by category.`,
    examples: [
      {
        title: 'Tabular Filtering & Group-By Aggregation',
        description: 'Filter, derive columns, and aggregate a Hacker News style dataset.',
        code: `posts = [
    {"title": "Learn Python in 30 Days", "lang": "Python", "points": 420},
    {"title": "Modern SQL Indexing", "lang": "SQL", "points": 210},
    {"title": "Python Async Deep Dive", "lang": "Python", "points": 380},
    {"title": "Rust Memory Model", "lang": "Rust", "points": 310},
]

py_posts = [p for p in posts if "python" in p["title"].lower()]
totals = {}
for p in posts:
    totals[p["lang"]] = totals.get(p["lang"], 0) + p["points"]

print("Python posts:", len(py_posts))
print("Points by lang:", totals)`
      }
    ],
    practicalExercises: [
      'Filter records whose title contains "Python" (case-insensitive).',
      'Add a derived "bmi" field weight / (height_m ** 2) to each person record.',
      'Group sales records by region and compute total revenue per region.'
    ],
    challenge: {
      title: 'Tabular Group-By & Filter Pipeline',
      instructions: 'Given rows below, compute (1) count of rows where "python" appears in title (case-insensitive), and (2) total points for category "tutorial". Print both integers on separate lines.',
      starterCode: `# Day 25 Challenge: Tabular Data Analysis
rows = [
    {"title": "30 Days of Python", "category": "tutorial", "points": 350},
    {"title": "Flask REST Guide", "category": "tutorial", "points": 180},
    {"title": "Python DataFrames", "category": "article", "points": 240},
    {"title": "Linux Basics", "category": "article", "points": 90},
]

python_count = 0
tutorial_points = 0

print(python_count)
print(tutorial_points)`,
      expectedOutput: '2\n530',
      hint: 'Count rows with "python" in r["title"].lower(), and sum r["points"] for r where r["category"] == "tutorial".',
      xpReward: 90
    },
    quiz: [
      {
        id: 'd25q1',
        question: 'In Pandas, what is a 2-dimensional labeled table structure called?',
        options: ['Matrix', 'DataFrame', 'Series', 'Sheet'],
        correctIndex: 1,
        explanation: 'A DataFrame is a 2D labeled table; each column in a DataFrame is a 1D Series.'
      },
      {
        id: 'd25q2',
        question: 'Which Pandas method displays the first 5 rows of a DataFrame by default?',
        options: ['df.top()', 'df.first()', 'df.head()', 'df.preview()'],
        correctIndex: 2,
        explanation: 'df.head(n=5) previews the first n rows, while df.tail() previews the last rows.'
      },
      {
        id: 'd25q3',
        question: 'Which Pandas method loads a comma-separated file directly into a DataFrame?',
        options: ['pd.open_csv()', 'pd.read_csv()', 'pd.load_table()', 'pd.from_csv()'],
        correctIndex: 1,
        explanation: 'pd.read_csv("file.csv") parses CSV files straight into a DataFrame.'
      }
    ],
    finalMission: 'Complete Module 7 (Data & Ecosystem) by running the Tabular Analysis pipeline and Day 25 quiz.'
  },
  {
    dayNumber: 26,
    moduleIndex: 8,
    moduleName: 'Web Development & APIs',
    title: 'Python Web Development (Flask)',
    description: 'Understand web routing, dynamic URL parameters, request/response lifecycles, and HTML templating.',
    difficulty: 'advanced',
    githubPath: '26_Day_Python_web',
    xpReward: 165,
    objectives: [
      'Explain the HTTP request-response cycle in Python web frameworks',
      'Design clean Flask-style URL routes and dynamic path handlers',
      'Process form inputs to compute live text analytics',
      'Render safe HTML templates without raw injection vulnerabilities'
    ],
    explanation: `Flask is a lightweight Python web micro-framework that maps URL routes to Python view functions using decorators like @app.route("/about"). In Day 26 of 30 Days of Python, students build a Text Analyzer web app in Flask that receives text via a form submission, analyzes words and characters on the server, and renders a clean result page.`,
    examples: [
      {
        title: 'Mini Flask-Style Router & Text Analyzer',
        description: 'Simulate route dispatching and text analytics cleanly.',
        code: `routes = {}

def route(path):
    def decorator(fn):
        routes[path] = fn
        return fn
    return decorator

@route("/analyze")
def analyze_text(text):
    words = text.split()
    return {"words": len(words), "chars": len(text)}

print("Registered routes:", list(routes.keys()))
print("Response:", routes["/analyze"]("Flask makes Python web apps simple"))`
      }
    ],
    practicalExercises: [
      'Implement a text analyzer returning word count, character count, and top frequent word.',
      'Build a simple route dispatcher mapping "/", "/about", and "/post" to handler functions.'
    ],
    challenge: {
      title: 'Flask Text Analyzer Handler',
      instructions: 'Implement analyze(text) returning a dict with "words" (total words), "unique" (unique lowercase words count), and "chars" (character count excluding spaces). Print the result for "Python web apps with Python" on line 1.',
      starterCode: `# Day 26 Challenge: Flask Text Analyzer View
def analyze(text):
    # Return {"words": ..., "unique": ..., "chars": ...}
    return {}

result = analyze("Python web apps with Python")
print(result["words"], result["unique"], result["chars"])`,
      expectedOutput: '5 4 23',
      hint: 'words = text.split(); unique = len(set(w.lower() for w in words)); chars = len(text.replace(" ", "")).',
      xpReward: 95
    },
    quiz: [
      {
        id: 'd26q1',
        question: 'Which decorator binds a URL path to a Python function in Flask?',
        options: ['@app.url()', '@app.route()', '@flask.path()', '@web.bind()'],
        correctIndex: 1,
        explanation: 'Flask uses @app.route("/path") to register view functions for incoming URLs.'
      },
      {
        id: 'd26q2',
        question: 'Which templating engine does Flask use by default to render HTML views?',
        options: ['Handlebars', 'Jinja2', 'EJS', 'Razor'],
        correctIndex: 1,
        explanation: 'Flask integrates Jinja2, which automatically HTML-escapes variables to protect against XSS.'
      },
      {
        id: 'd26q3',
        question: 'Which HTTP method is conventionally used to submit form data that creates or processes a payload?',
        options: ['GET', 'POST', 'HEAD', 'OPTIONS'],
        correctIndex: 1,
        explanation: 'POST sends request payloads in the body, ideal for form submissions and creating resources.'
      }
    ],
    finalMission: 'Implement the Flask Text Analyzer handler cleanly and pass Day 26.'
  },
  {
    dayNumber: 27,
    moduleIndex: 8,
    moduleName: 'Web Development & APIs',
    title: 'Python with Databases & CRUD',
    description: 'Model document and relational persistence with Create, Read, Update, Delete (CRUD) operations and query filters.',
    difficulty: 'advanced',
    githubPath: '27_Day_Python_with_mongodb',
    xpReward: 165,
    objectives: [
      'Compare document NoSQL databases (MongoDB/Firestore) with relational SQL tables',
      'Execute CRUD operations: insert, query/filter, update, and delete',
      'Project specific fields and sort query results cleanly',
      'Validate document schemas before persisting records'
    ],
    explanation: `Day 27 of 30 Days of Python introduces connecting Python applications to a document database (MongoDB via pymongo) to persist student records beyond memory. Whether you use MongoDB, Firestore, or PostgreSQL, every backend revolves around CRUD: Creating validated records, Reading with filtered queries and projections, Updating specific fields safely, and Deleting obsolete entries.`,
    examples: [
      {
        title: 'In-Memory Document Collection CRUD',
        description: 'Practice MongoDB-style insert, find, update, and delete semantics.',
        code: `class Collection:
    def __init__(self):
        self.docs = []

    def insert_one(self, doc):
        self.docs.append(dict(doc))

    def find(self, **query):
        return [d for d in self.docs if all(d.get(k) == v for k, v in query.items())]

students = Collection()
students.insert_one({"name": "Asabeneh", "country": "Finland"})
students.insert_one({"name": "David", "country": "UK"})
print("From Finland:", students.find(country="Finland"))`
      }
    ],
    practicalExercises: [
      'Implement update_one(query, updates) and delete_one(query) on the Collection class.',
      'Sort queried student documents alphabetically by name and limit to top 3.'
    ],
    challenge: {
      title: 'Document Store CRUD Engine',
      instructions: 'Complete the DocumentStore methods insert(doc), find_by_country(country), and update_city(name, new_city). Insert the two students, update "David" city to "Manchester", and print the count of UK students on line 1 and David’s city on line 2.',
      starterCode: `# Day 27 Challenge: Database CRUD Engine
class DocumentStore:
    def __init__(self):
        self.docs = []

    def insert(self, doc):
        pass

    def find_by_country(self, country):
        return []

    def update_city(self, name, new_city):
        pass

db = DocumentStore()
db.insert({"name": "Asabeneh", "country": "Finland", "city": "Helsinki"})
db.insert({"name": "David", "country": "UK", "city": "London"})
db.insert({"name": "Clara", "country": "UK", "city": "Leeds"})
db.update_city("David", "Manchester")

uk = db.find_by_country("UK")
david = [d for d in db.docs if d["name"] == "David"][0]
print(len(uk))
print(david["city"])`,
      expectedOutput: '2\nManchester',
      hint: 'In insert append doc; in find_by_country filter d["country"] == country; in update_city loop and set d["city"] = new_city when d["name"] == name.',
      xpReward: 95
    },
    quiz: [
      {
        id: 'd27q1',
        question: 'What does CRUD stand for in database engineering?',
        options: [
          'Compile, Run, Update, Deploy',
          'Create, Read, Update, Delete',
          'Connect, Route, Upload, Download',
          'Cache, Render, Undo, Drop'
        ],
        correctIndex: 1,
        explanation: 'CRUD represents the four fundamental persistence operations: Create, Read, Update, and Delete.'
      },
      {
        id: 'd27q2',
        question: 'In MongoDB, what is the equivalent of a relational SQL table?',
        options: ['Row', 'Collection', 'Schema', 'Trigger'],
        correctIndex: 1,
        explanation: 'A MongoDB/Firestore collection groups documents, analogous to a SQL table grouping rows.'
      },
      {
        id: 'd27q3',
        question: 'Why should database credentials never be hardcoded inside frontend source code?',
        options: [
          'They slow down CSS rendering',
          'Anyone inspecting browser bundles could steal credentials and compromise the database',
          'Python cannot read environment variables',
          'JSON does not support passwords'
        ],
        correctIndex: 1,
        explanation: 'Credentials must stay in server-side environment secrets or be enforced via proper authentication and security rules.'
      }
    ],
    finalMission: 'Build the DocumentStore CRUD engine cleanly and clear Day 27.'
  },
  {
    dayNumber: 28,
    moduleIndex: 8,
    moduleName: 'Web Development & APIs',
    title: 'API Architecture & HTTP',
    description: 'Master REST principles, HTTP verbs, status codes, headers, and JSON contract design.',
    difficulty: 'advanced',
    githubPath: '28_Day_API',
    xpReward: 165,
    objectives: [
      'Map REST operations cleanly to GET, POST, PUT, PATCH, and DELETE',
      'Choose accurate HTTP status codes (200, 201, 400, 401, 403, 404, 500)',
      'Serialize and validate structured JSON request/response envelopes',
      'Design predictable, stateless REST endpoint URLs'
    ],
    explanation: `An Application Programming Interface (API) defines the contract by which software systems exchange data. RESTful APIs expose resources at clean noun-based URLs (like /api/v1/students) and communicate intent through HTTP methods (GET to fetch, POST to create, PUT/PATCH to update, DELETE to remove) and standardized status codes.`,
    examples: [
      {
        title: 'REST Response Envelope Builder',
        description: 'Validate incoming payloads and return structured status codes.',
        code: `import json

def handle_create_student(payload):
    if not payload.get("name"):
        return 400, json.dumps({"error": "Missing required field: name"})
    return 201, json.dumps({"status": "created", "student": payload["name"]})

print(handle_create_student({}))
print(handle_create_student({"name": "Elena"}))`
      }
    ],
    practicalExercises: [
      'Write a status_category(code) helper classifying 2xx Success, 3xx Redirect, 4xx Client Error, 5xx Server Error.',
      'Validate an API payload requiring both "email" (containing "@") and "name" (non-empty).'
    ],
    challenge: {
      title: 'HTTP Status & Payload Validator',
      instructions: 'Implement validate_request(payload) returning 201 if both "name" (non-empty string) and "age" (int >= 13) are valid, otherwise returning 400. Print the list of status codes for the 3 test payloads.',
      starterCode: `# Day 28 Challenge: REST Request Validator
def validate_request(payload):
    # Return 201 if valid, else 400
    return 400

tests = [
    {"name": "Amina", "age": 22},
    {"name": "", "age": 22},
    {"name": "Ken", "age": 10},
]

print([validate_request(t) for t in tests])`,
      expectedOutput: '[201, 400, 400]',
      hint: 'Check isinstance(payload.get("name"), str) and len(payload["name"].strip()) > 0 and isinstance(payload.get("age"), int) and payload["age"] >= 13.',
      xpReward: 95
    },
    quiz: [
      {
        id: 'd28q1',
        question: 'Which HTTP status code specifically means a new resource was successfully created?',
        options: ['200', '201', '204', '301'],
        correctIndex: 1,
        explanation: '201 Created signals that a POST request created a new resource on the server.'
      },
      {
        id: 'd28q2',
        question: 'What is the difference between HTTP 401 and HTTP 403?',
        options: [
          '401 means unauthenticated (who are you?); 403 means authenticated but forbidden (no permission)',
          '403 means page not found',
          '401 is a server crash',
          'They are interchangeable'
        ],
        correctIndex: 0,
        explanation: '401 Unauthorized indicates missing/invalid authentication, while 403 Forbidden indicates insufficient permissions.'
      },
      {
        id: 'd28q3',
        question: 'Which HTTP method should be idempotent and used strictly for reading data without side effects?',
        options: ['POST', 'GET', 'DELETE', 'PATCH'],
        correctIndex: 1,
        explanation: 'GET requests must be safe and read-only without mutating server state.'
      }
    ],
    finalMission: 'Build the REST Request Validator and complete the Day 28 API quiz.'
  },
  {
    dayNumber: 29,
    moduleIndex: 8,
    moduleName: 'Web Development & APIs',
    title: 'Building a Full REST API',
    description: 'Assemble end-to-end CRUD API endpoints with validation, serialization, and clean error handling.',
    difficulty: 'advanced',
    githubPath: '29_Day_Building_API',
    xpReward: 175,
    objectives: [
      'Implement GET (list & by ID), POST, PUT, and DELETE handlers',
      'Return consistent JSON payloads and proper 404 errors on missing IDs',
      'Assign auto-incrementing or UUID identifiers cleanly',
      'Test every CRUD endpoint end-to-end'
    ],
    explanation: `In Day 29, everything from web routing, JSON serialization, OOP, and CRUD storage converges into a complete REST API! A production-grade API validates inputs on POST/PUT, returns 404 when a requested ID does not exist, avoids mutating internal references directly, and keeps responses predictable for frontend clients.`,
    examples: [
      {
        title: 'Complete In-Memory Students REST API',
        description: 'Dispatch GET, POST, and DELETE calls cleanly.',
        code: `class StudentAPI:
    def __init__(self):
        self.items = {}
        self.next_id = 1

    def post(self, name):
        sid = self.next_id
        self.next_id += 1
        self.items[sid] = {"id": sid, "name": name}
        return 201, self.items[sid]

    def get(self, sid):
        if sid not in self.items:
            return 404, {"error": "Not found"}
        return 200, self.items[sid]

api = StudentAPI()
print(api.post("Sofia"))
print(api.get(1))
print(api.get(99))`
      }
    ],
    practicalExercises: [
      'Extend StudentAPI with put(sid, name) returning 200 or 404.',
      'Add delete(sid) returning 200 and removing the record from memory.'
    ],
    challenge: {
      title: 'Full CRUD REST API Controller',
      instructions: 'Complete put(sid, name) and delete(sid) on StudentAPI. Return 200 when found and 404 when missing. Run the sequence below and print the resulting status tuple and remaining count.',
      starterCode: `# Day 29 Challenge: Full CRUD REST API
class StudentAPI:
    def __init__(self):
        self.items = {}
        self.next_id = 1

    def post(self, name):
        sid = self.next_id
        self.next_id += 1
        self.items[sid] = {"id": sid, "name": name}
        return 201

    def put(self, sid, name):
        # Update name if sid exists -> 200, else 404
        return 404

    def delete(self, sid):
        # Delete if sid exists -> 200, else 404
        return 404

api = StudentAPI()
s1 = api.post("Lina")
s2 = api.post("Omar")
s3 = api.put(1, "Lina K.")
s4 = api.delete(2)
s5 = api.delete(99)
print(s1, s3, s4, s5)
print(len(api.items), api.items[1]["name"])`,
      expectedOutput: '201 200 200 404\n1 Lina K.',
      hint: 'In put: if sid in self.items: self.items[sid]["name"] = name; return 200. In delete: if sid in self.items: del self.items[sid]; return 200.',
      xpReward: 100
    },
    quiz: [
      {
        id: 'd29q1',
        question: 'What status code should GET /api/students/999 return if student 999 does not exist?',
        options: ['200', '400', '404', '500'],
        correctIndex: 2,
        explanation: '404 Not Found clearly tells the client that no resource exists at that identifier.'
      },
      {
        id: 'd29q2',
        question: 'Which HTTP method updates an existing resource completely or replaces its fields?',
        options: ['GET', 'PUT', 'HEAD', 'TRACE'],
        correctIndex: 1,
        explanation: 'PUT (or PATCH for partial updates) updates existing resources.'
      },
      {
        id: 'd29q3',
        question: 'Which Content-Type header identifies a JSON API response?',
        options: ['text/html', 'application/json', 'multipart/form-data', 'text/plain'],
        correctIndex: 1,
        explanation: 'REST JSON APIs set Content-Type: application/json.'
      }
    ],
    finalMission: 'Complete Module 8 by implementing the full CRUD API controller and passing Day 29.'
  },
  {
    dayNumber: 30,
    moduleIndex: 9,
    moduleName: 'Capstone & Graduation',
    title: 'Conclusions & Mastery Synthesis',
    description: 'Synthesize everything from Variables to OOP and APIs, and prepare for your Final Capstone Project and Certificate.',
    difficulty: 'advanced',
    githubPath: '30_Day_Conclusions',
    xpReward: 200,
    objectives: [
      'Combine data structures, comprehensions, functions, OOP, and error handling in one program',
      'Review Pythonic clean-code practices (PEP 8, modularity, testing)',
      'Chart your next Python specialization: Backend, Data Science, Automation, or AI',
      'Launch the Final Capstone Project to earn your official Code Quest Certificate'
    ],
    explanation: `Congratulations on reaching Day 30 of 30 Days of Python! Across 9 structured modules, you progressed from your very first print() statement through data structures, control flow, functions, comprehensions, decorators, regex, file parsing, OOP, statistics, and REST APIs.

Your final mission combines these disciplines into a clean, modular Python mastery check—and unlocks your Capstone Final Project submission and printable 30 Days of Python — Code Quest Certificate!`,
    examples: [
      {
        title: 'Pythonic Capstone Synthesis',
        description: 'Combine classes, comprehensions, and safe math into a quest tracker.',
        code: `class QuestTracker:
    def __init__(self, learner):
        self.learner = learner
        self.days = {}

    def record(self, day, xp):
        if xp < 0:
            raise ValueError("XP cannot be negative")
        self.days[day] = xp

    def summary(self):
        total = sum(self.days.values())
        avg = round(total / len(self.days), 1) if self.days else 0
        return f"{self.learner}: {len(self.days)} days, {total} XP (avg {avg})"

t = QuestTracker("Python Master")
t.record(1, 100)
t.record(30, 200)
print(t.summary())`
      }
    ],
    practicalExercises: [
      'Refactor an earlier exercise using list comprehensions and a clean class.',
      'Open the Capstone Final Project tab to build and submit your graduation project!'
    ],
    challenge: {
      title: 'Day 30 Mastery Gauntlet',
      instructions: 'Implement summarize_scores(records) taking a list of {"name": str, "scores": list[int]} dicts. Return a dict mapping each name to their rounded average score (1 decimal), filtering out any student whose average is below 70. Print the resulting dict sorted by key.',
      starterCode: `# Day 30 Challenge: Final Mastery Synthesis
def summarize_scores(records):
    # Compute rounded average (1 decimal) and keep only avg >= 70
    return {}

cohort = [
    {"name": "Zara", "scores": [90, 95, 88]},
    {"name": "Leo", "scores": [60, 65, 58]},
    {"name": "Amara", "scores": [80, 82, 85]},
]

res = summarize_scores(cohort)
for k in sorted(res):
    print(f"{k}: {res[k]}")`,
      expectedOutput: 'Amara: 82.3\nZara: 91.0',
      hint: 'Use a dict comprehension or loop: avg = round(sum(r["scores"]) / len(r["scores"]), 1); if avg >= 70: out[r["name"]] = avg.',
      xpReward: 120
    },
    quiz: [
      {
        id: 'd30q1',
        question: 'Which official Python guide defines style conventions such as 4-space indentation and snake_case naming?',
        options: ['PEP 8', 'PEP 404', 'RFC 2616', 'ISO 9001'],
        correctIndex: 0,
        explanation: 'PEP 8 is Python’s canonical style guide for clean, readable code.'
      },
      {
        id: 'd30q2',
        question: 'Which combination best represents Pythonic data transformation?',
        options: [
          'Global mutable variables everywhere',
          'Pure functions, comprehensions, context managers, and clear exception handling',
          'Ignoring all exceptions with bare except: pass',
          'Duplicating code across 30 files'
        ],
        correctIndex: 1,
        explanation: 'Idiomatic Python prioritizes clarity, modularity, context managers, and explicit error handling.'
      },
      {
        id: 'd30q3',
        question: 'Which open-source repository inspired this 30-day Python curriculum?',
        options: [
          'Asabeneh/30-Days-Of-Python',
          'torvalds/linux',
          'python/cpython-docs-only',
          'pandas-dev/demo'
        ],
        correctIndex: 0,
        explanation: 'This entire 30-day curriculum follows Asabeneh Yetayeh’s open-source 30-Days-Of-Python repository.'
      }
    ],
    finalMission: 'Complete the Day 30 Mastery Gauntlet, pass the final quiz, and submit your Final Capstone Project to earn your official certificate!'
  }
];
