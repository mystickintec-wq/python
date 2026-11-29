import type { ProjectLabItem } from '../types';

export const PYTHON_MINI_PROJECTS_SOURCE_URL = 'https://github.com/Python-World/python-mini-projects';
export const PBL_PYTHON_SECTION_URL = 'https://github.com/practical-tutorials/project-based-learning#python';

/**
 * 6 Python Mini Projects referencing verified MIT-licensed entries in
 * https://github.com/Python-World/python-mini-projects (Copyright (c) 2020 Ravishankar Chavare)
 * PLUS 2 new Project-Based Learning builds referencing
 * https://github.com/practical-tutorials/project-based-learning#python (MIT License).
 *
 * Zero duplication with the existing 9 Project Lab projects. Every starter template,
 * step-by-step guide, challenge extension, and unit test suite is original Code Quest material.
 */
export const EXPANDED_PROJECT_LAB_ITEMS: ProjectLabItem[] = [
  // 1. ABSOLUTE BEGINNER — Python Mini Projects
  {
    id: 'mini-number-guessing-engine',
    slug: 'smart-number-guessing-game',
    title: 'Smart Number Guessing Game Engine',
    summary:
      'Build the interactive core of a classic number guessing game with bounded range checks, directional hints, and a best-score attempt counter.',
    category: 'beginner',
    difficulty: 'beginner',
    beginnerTier: 'absolute_beginner',
    collectionType: 'mini',
    estimatedHours: 1,
    xpReward: 110,
    objectives: [
      'Validate numeric guesses against allowed min/max bounds cleanly',
      'Give immediate "Too low", "Too high", "Out of range", or "Correct" hints',
      'Track attempt history and stop scoring once the player wins',
    ],
    concepts: ['Variables', 'Conditionals (if/elif/else)', 'Loops', 'Lists', 'Functions'],
    prerequisites: ['Python From Zero Levels 1–3 (Variables, Operators, and Decisions)'],
    steps: [
      'Inspect the evaluate_guess(secret, guess, low=1, high=100) helper signature.',
      'Check out-of-bounds guesses first (guess < low or guess > high) and return "Out of range".',
      'Return "Too low", "Too high", or "Correct" based on comparing guess with secret.',
      'In run_game(secret, guesses), track valid attempts, record each hint, and stop immediately once "Correct" is returned.',
    ],
    challenges: [
      'Add a "Warm!" hint when the player is within 3 of the secret number.',
      'Extend the engine to support custom difficulty presets (Easy: 1–20, Hard: 1–500).',
    ],
    improvements: [
      'Persist the player’s fewest-attempts high score across multiple rounds.',
      'Add a binary-search solver function that guesses any number between 1 and 100 in at most 7 tries.',
    ],
    expectedOutput:
      'evaluate_guess(42, 30) -> "Too low" | run_game(42, [30, 50, 42]) -> {"won": True, "attempts": 3, "hints": ["Too low", "Too high", "Correct"]}',
    realWorldConnection:
      'Separating pure game rules from console input/output is the exact architecture used in real game engines, automated QA tests, and web APIs.',
    milestones: [
      { id: 'm1', title: 'Range Guard', description: 'Reject guesses outside [low, high] cleanly.' },
      { id: 'm2', title: 'Directional Hints', description: 'Return Too low, Too high, or Correct accurately.' },
      { id: 'm3', title: 'Round Runner', description: 'Track attempts and stop immediately on victory.' },
    ],
    starterCode: `def evaluate_guess(secret, guess, low=1, high=100):
    # Return "Out of range", "Too low", "Too high", or "Correct"
    pass

def run_game(secret, guesses, low=1, high=100):
    hints = []
    won = False
    # Evaluate each guess, append hint, stop immediately when "Correct"
    return {"won": won, "attempts": len(hints), "hints": hints}

print(run_game(42, [30, 50, 42, 99]))`,
    hint: 'In evaluate_guess: check guess < low or guess > high first. In run_game: loop g in guesses, call evaluate_guess, append hint, and if hint == "Correct": won = True; break.',
    testCases: [
      {
        id: 'mp1_t1',
        name: 'Classifies out-of-range, low, high, and exact guesses',
        testCode: 'assert evaluate_guess(42, 0) == "Out of range"\nassert evaluate_guess(42, 30) == "Too low"\nassert evaluate_guess(42, 80) == "Too high"\nassert evaluate_guess(42, 42) == "Correct"',
      },
      {
        id: 'mp1_t2',
        name: 'Stops round immediately upon winning guess',
        testCode: 'assert run_game(42, [30, 50, 42, 99]) == {"won": True, "attempts": 3, "hints": ["Too low", "Too high", "Correct"]}',
      },
      {
        id: 'mp1_t3',
        name: 'Hidden loss scenario check',
        hidden: true,
        testCode: 'assert run_game(15, [1, 200, 10], 1, 50) == {"won": False, "attempts": 3, "hints": ["Too low", "Out of range", "Too low"]}',
      },
    ],
    sourceAttribution: {
      repoName: 'Python-World/python-mini-projects',
      repoUrl: `${PYTHON_MINI_PROJECTS_SOURCE_URL}/tree/master/projects/Number_guessing_game`,
      license: 'MIT License (Copyright © 2020 Ravishankar Chavare)',
      referenceTitle: 'Number Guessing Game',
      contentNote: 'Original browser-testable engine, step-by-step instructions, and unit test suite created for Code Quest.',
    },
    published: true,
  },

  // 2. ABSOLUTE BEGINNER — Python Mini Projects
  {
    id: 'mini-leap-year-calendar',
    slug: 'leap-year-and-age-milestone-calculator',
    title: 'Leap Year & Calendar Days Utility',
    summary:
      'Implement Gregorian leap-year rules accurately (including century edge cases like 1900 vs. 2000) and compute exact days in any month.',
    category: 'beginner',
    difficulty: 'beginner',
    beginnerTier: 'absolute_beginner',
    collectionType: 'mini',
    estimatedHours: 1,
    xpReward: 115,
    objectives: [
      'Translate multi-rule calendar logic into clean boolean expressions',
      'Handle Gregorian century exceptions (divisible by 100 vs. 400)',
      'Map months to exact day counts using dictionaries or tuples',
    ],
    concepts: ['Modulo Operator (%)', 'Logical Operators (and/or)', 'Dictionaries', 'Validation'],
    prerequisites: ['Python From Zero Levels 1–3 (Arithmetic & Boolean Logic)'],
    steps: [
      'Implement is_leap_year(year): True if divisible by 400, OR (divisible by 4 AND NOT divisible by 100).',
      'Implement days_in_month(year, month): validate 1 <= month <= 12 (raise ValueError otherwise).',
      'Return 29 for February in leap years, 28 in non-leap years, 30 for Apr/Jun/Sep/Nov, and 31 for the rest.',
    ],
    challenges: [
      'Write a helper next_leap_years(start_year, count) returning the next N leap years.',
      'Calculate total days lived between two (year, month, day) dates using datetime.date.',
    ],
    improvements: [
      'Support validating whether an arbitrary (year, month, day) triple is a real calendar date.',
      'Format a visual 7-column calendar table for any month.',
    ],
    expectedOutput: 'is_leap_year(2000) -> True | is_leap_year(1900) -> False | days_in_month(2024, 2) -> 29',
    realWorldConnection:
      'Accurate calendar arithmetic prevents costly bugs in payroll systems, airline booking engines, billing renewals, and scientific time series.',
    milestones: [
      { id: 'm1', title: 'Gregorian Leap Rule', description: 'Handle 4, 100, and 400 divisibility accurately.' },
      { id: 'm2', title: 'Month Lookup', description: 'Return exact day count for months 1 through 12.' },
      { id: 'm3', title: 'Input Guard', description: 'Raise ValueError on invalid month numbers.' },
    ],
    starterCode: `def is_leap_year(year):
    # Divisible by 400, or (divisible by 4 and not divisible by 100)
    pass

def days_in_month(year, month):
    # Raise ValueError if month not in 1..12; return 28/29/30/31 accurately
    pass

print(is_leap_year(2024), is_leap_year(1900), days_in_month(2024, 2))`,
    hint: 'is_leap_year: return (year % 400 == 0) or (year % 4 == 0 and year % 100 != 0). For days_in_month: use a lookup list [31, 29 if is_leap_year(year) else 28, 31, 30, ...].',
    testCases: [
      {
        id: 'mp2_t1',
        name: 'Handles standard leap years and century edge cases (1900 vs 2000)',
        testCode: 'assert is_leap_year(2024) is True and is_leap_year(2000) is True and is_leap_year(1900) is False and is_leap_year(2025) is False',
      },
      {
        id: 'mp2_t2',
        name: 'Returns exact days for February, 30-day, and 31-day months',
        testCode: 'assert days_in_month(2024, 2) == 29 and days_in_month(2025, 2) == 28 and days_in_month(2026, 4) == 30 and days_in_month(2026, 12) == 31',
      },
      {
        id: 'mp2_t3',
        name: 'Hidden invalid month validation check',
        hidden: true,
        testCode: 'try:\n    days_in_month(2026, 13)\n    assert False\nexcept ValueError:\n    assert True',
      },
    ],
    sourceAttribution: {
      repoName: 'Python-World/python-mini-projects',
      repoUrl: `${PYTHON_MINI_PROJECTS_SOURCE_URL}/tree/master/projects/Leap_Year_Checker`,
      license: 'MIT License (Copyright © 2020 Ravishankar Chavare)',
      referenceTitle: 'Check Leap Year & Age Calculator',
      contentNote: 'Original structured implementation guide and test harness authored for Code Quest.',
    },
    published: true,
  },

  // 3. BEGINNER — Python Mini Projects
  {
    id: 'mini-rock-paper-scissors',
    slug: 'rock-paper-scissors-match-judge',
    title: 'Rock, Paper, Scissors Match Judge',
    summary:
      'Replace tangled if/elif pyramids with a clean dictionary win-table that judges rounds and scores full multi-round tournaments.',
    category: 'beginner',
    difficulty: 'beginner',
    beginnerTier: 'beginner',
    collectionType: 'mini',
    estimatedHours: 1.5,
    xpReward: 135,
    objectives: [
      'Model game rules concisely using a dictionary lookup table (`BEATS`)',
      'Normalize and validate player move strings cleanly',
      'Aggregate tournament wins, losses, and ties across multiple rounds',
    ],
    concepts: ['Dictionaries', 'Input Normalization', 'Loops', 'Error Handling'],
    prerequisites: ['Python From Zero Levels 1–5 (Conditionals, Loops, Dictionaries)'],
    steps: [
      'Define BEATS = {"rock": "scissors", "paper": "rock", "scissors": "paper"}.',
      'In judge_round(p1, p2), normalize both strings (.strip().lower()) and raise ValueError if either is invalid.',
      'Return "tie" when equal, "p1" if BEATS[p1] == p2, else "p2".',
      'In score_match(rounds), count p1, p2, and tie outcomes and return the summary dictionary.',
    ],
    challenges: [
      'Expand the lookup table to Rock-Paper-Scissors-Lizard-Spock (5 moves).',
      'Determine the overall match winner ("p1", "p2", or "draw") in a helper function.',
    ],
    improvements: [
      'Add a computer opponent that tracks the player’s most frequent move and counters it.',
      'Format a round-by-round tournament scoreboard table.',
    ],
    expectedOutput:
      'judge_round("Rock", "scissors") -> "p1" | score_match([("rock", "paper"), ("rock", "rock")]) -> {"p1": 0, "p2": 1, "tie": 1}',
    realWorldConnection:
      'Table-driven design (replacing repetitive if/else chains with dictionaries) is a hallmark of clean, maintainable production Python.',
    milestones: [
      { id: 'm1', title: 'Rule Lookup Table', description: 'Encode winning pairs cleanly in a dictionary.' },
      { id: 'm2', title: 'Round Validator', description: 'Normalize casing and reject invalid moves.' },
      { id: 'm3', title: 'Match Tally', description: 'Count p1, p2, and tie scores across a series.' },
    ],
    starterCode: `BEATS = {
    "rock": "scissors",
    "paper": "rock",
    "scissors": "paper",
}

def judge_round(p1, p2):
    # Normalize inputs, raise ValueError if invalid, return "p1", "p2", or "tie"
    pass

def score_match(rounds):
    # rounds is a list of (p1_move, p2_move) pairs
    # Return {"p1": int, "p2": int, "tie": int}
    pass

print(judge_round("Rock", "scissors"))
print(score_match([("rock", "scissors"), ("paper", "paper"), ("rock", "paper")]))`,
    hint: 'a, b = p1.strip().lower(), p2.strip().lower(). If a not in BEATS or b not in BEATS: raise ValueError("Invalid move").',
    testCases: [
      {
        id: 'mp3_t1',
        name: 'Judges wins, losses, ties, and mixed case accurately',
        testCode: 'assert judge_round("Rock", "scissors") == "p1" and judge_round("rock", "PAPER") == "p2" and judge_round("paper", "paper") == "tie"',
      },
      {
        id: 'mp3_t2',
        name: 'Tallies multi-round tournaments cleanly',
        testCode: 'assert score_match([("rock", "scissors"), ("paper", "paper"), ("rock", "paper")]) == {"p1": 1, "p2": 1, "tie": 1}',
      },
      {
        id: 'mp3_t3',
        name: 'Hidden invalid move validation check',
        hidden: true,
        testCode: 'try:\n    judge_round("laser", "rock")\n    assert False\nexcept ValueError:\n    assert True',
      },
    ],
    sourceAttribution: {
      repoName: 'Python-World/python-mini-projects',
      repoUrl: `${PYTHON_MINI_PROJECTS_SOURCE_URL}/tree/master/projects/Rock_paper_scissor`,
      license: 'MIT License (Copyright © 2020 Ravishankar Chavare)',
      referenceTitle: 'Rock Paper Scissors Game',
      contentNote: 'Original table-driven architecture, milestones, and unit tests authored for Code Quest.',
    },
    published: true,
  },

  // 4. BEGINNER — Python Mini Projects
  {
    id: 'mini-password-generator',
    slug: 'secure-password-policy-generator',
    title: 'Secure Password Policy Generator & Auditor',
    summary:
      'Use Python’s cryptographic `secrets` module (not plain `random`) to generate guaranteed strong passwords and audit password compliance.',
    category: 'automation',
    difficulty: 'beginner',
    beginnerTier: 'beginner',
    collectionType: 'mini',
    estimatedHours: 2,
    xpReward: 155,
    objectives: [
      'Understand why `secrets` must be used instead of `random` for security tokens',
      'Guarantee at least one uppercase, lowercase, digit, and symbol in generated passwords',
      'Build a policy validator checking length and character-class diversity',
    ],
    concepts: ['secrets module', 'string constants', 'Lists & Shuffling', 'any() checks'],
    prerequisites: ['Python From Zero Levels 1–6 (Strings, Lists, Functions, Standard Modules)'],
    steps: [
      'Use string.ascii_lowercase, string.ascii_uppercase, string.digits, and "!@#$%&*?" as your 4 character pools.',
      'In generate_password(length=12), reject length < 8 with ValueError.',
      'Pick 1 guaranteed character from each of the 4 pools with secrets.choice(), fill the remainder from the combined pool, and shuffle securely using secrets.SystemRandom().shuffle().',
      'In check_strength(pw), return True only if len(pw) >= 8 and all 4 character classes are present.',
    ],
    challenges: [
      'Add an option exclude_ambiguous=True that avoids visually similar characters (0, O, l, 1, I).',
      'Generate Diceware-style memorable 4-word passphrases from a word list.',
    ],
    improvements: [
      'Compute approximate password entropy in bits: length * log2(alphabet_size).',
      'Reject common leaked passwords from a denylist set.',
    ],
    expectedOutput: 'len(generate_password(14)) == 14 and check_strength(generate_password(14)) is True',
    realWorldConnection:
      'Cryptographically secure token generation using Python’s `secrets` module is standard practice for password resets, API keys, and session IDs.',
    milestones: [
      { id: 'm1', title: 'Cryptographic Character Selection', description: 'Use secrets.choice across all 4 required pools.' },
      { id: 'm2', title: 'Secure Shuffle', description: 'Randomize character positions so class order is unpredictable.' },
      { id: 'm3', title: 'Policy Strength Auditor', description: 'Verify length >= 8 and all 4 character types.' },
    ],
    starterCode: `import secrets
import string

SYMBOLS = "!@#$%&*?"

def generate_password(length=12):
    if length < 8:
        raise ValueError("Password length must be at least 8")
    # Guarantee at least 1 lower, 1 upper, 1 digit, 1 symbol, fill rest, shuffle with SystemRandom
    pass

def check_strength(pw):
    # Return True if len(pw) >= 8 and has lower, upper, digit, and symbol in SYMBOLS
    pass

sample = generate_password(12)
print(sample, "Strong?", check_strength(sample))`,
    hint: 'chars = [secrets.choice(string.ascii_lowercase), secrets.choice(string.ascii_uppercase), secrets.choice(string.digits), secrets.choice(SYMBOLS)]; fill with combined pool; secrets.SystemRandom().shuffle(chars); return "".join(chars).',
    testCases: [
      {
        id: 'mp4_t1',
        name: 'Generates compliant passwords across repeated runs',
        testCode: 'for _ in range(10):\n    pw = generate_password(14)\n    assert len(pw) == 14 and check_strength(pw) is True',
      },
      {
        id: 'mp4_t2',
        name: 'Rejects weak passwords and lengths under 8',
        testCode: 'assert check_strength("short1!") is False and check_strength("alllowercase1!") is False and check_strength("NoDigits!!") is False\ntry:\n    generate_password(6)\n    assert False\nexcept ValueError:\n    assert True',
      },
      {
        id: 'mp4_t3',
        name: 'Hidden uniqueness randomness check',
        hidden: true,
        testCode: 'generated = {generate_password(12) for _ in range(5)}\nassert len(generated) == 5',
      },
    ],
    sourceAttribution: {
      repoName: 'Python-World/python-mini-projects',
      repoUrl: `${PYTHON_MINI_PROJECTS_SOURCE_URL}/tree/master/projects/Random_password_generator`,
      license: 'MIT License (Copyright © 2020 Ravishankar Chavare)',
      referenceTitle: 'Random Password Generator',
      contentNote: 'Security-hardened with Python secrets module and original test harness authored for Code Quest.',
    },
    published: true,
  },

  // 5. INTERMEDIATE — Python Mini Projects
  {
    id: 'mini-json-csv-converter',
    slug: 'json-to-csv-data-converter',
    title: 'JSON-to-CSV Data Pipeline Converter',
    summary:
      'Convert real nested or sparse JSON record arrays into clean, RFC-compliant CSV tables with sorted union headers and proper escaping.',
    category: 'data_science',
    difficulty: 'intermediate',
    beginnerTier: 'intermediate',
    collectionType: 'mini',
    estimatedHours: 2,
    xpReward: 195,
    objectives: [
      'Parse JSON arrays safely with validation for malformed input',
      'Collect the union of all keys across sparse JSON objects into stable CSV headers',
      'Write properly escaped CSV text in-memory using csv.DictWriter and io.StringIO',
    ],
    concepts: ['json module', 'csv.DictWriter', 'io.StringIO', 'Sets & Sorting', 'Exceptions'],
    prerequisites: ['Python From Zero Levels 1–7 (Dictionaries, JSON, Exceptions)'],
    steps: [
      'Parse raw_json using json.loads() and confirm it is a list of dictionaries.',
      'Return "" when the JSON list is empty.',
      'Collect all unique keys across every dictionary in sorted order for predictable column headers.',
      'Use io.StringIO() + csv.DictWriter(buf, fieldnames=headers, restval="", lineterminator="\\n") to emit clean CSV output.',
    ],
    challenges: [
      'Support flattening one level of nested dicts (e.g., {"user": {"name": "Ada"}} -> column "user.name").',
      'Build the reverse helper csv_to_json(csv_text) that round-trips cleanly.',
    ],
    improvements: [
      'Preserve the insertion order of first-seen columns as an optional flag.',
      'Stream huge JSONL (newline-delimited JSON) files row by row using a generator.',
    ],
    expectedOutput:
      'json_to_csv(\'[{"name": "Ada", "xp": 100}, {"name": "Ben"}]\') -> "name,xp\\nAda,100\\nBen,\\n"',
    realWorldConnection:
      'ETL (Extract-Transform-Load) scripts converting JSON API responses into CSV spreadsheets run daily inside data engineering and analytics teams.',
    milestones: [
      { id: 'm1', title: 'JSON Validator', description: 'Parse JSON and handle empty lists cleanly.' },
      { id: 'm2', title: 'Dynamic Header Union', description: 'Discover all keys across sparse rows.' },
      { id: 'm3', title: 'RFC CSV Escaping', description: 'Escape commas and quotes automatically with csv.DictWriter.' },
    ],
    starterCode: `import csv
import io
import json

def json_to_csv(raw_json):
    # Parse raw_json (list of dicts), gather sorted union of keys, and return CSV string
    pass

sample = '[{"name": "Ada, Lovelace", "xp": 200}, {"name": "Ben", "track": "Zero"}]'
print(json_to_csv(sample))`,
    hint: 'data = json.loads(raw_json); if not data: return "". headers = sorted({k for row in data for k in row.keys()}). Use csv.DictWriter(buf, fieldnames=headers, restval="", lineterminator="\\n").',
    testCases: [
      {
        id: 'mp5_t1',
        name: 'Converts sparse JSON objects with sorted headers and blank missing cells',
        testCode: 'out = json_to_csv(\'[{"name": "Ada", "xp": 100}, {"name": "Ben"}]\')\nassert out.strip().splitlines() == ["name,xp", "Ada,100", "Ben,"]',
      },
      {
        id: 'mp5_t2',
        name: 'Properly quotes values containing commas',
        testCode: 'out = json_to_csv(\'[{"city": "Austin, TX", "rank": 1}]\')\nassert out.strip().splitlines() == ["city,rank", \'"Austin, TX",1\']',
      },
      {
        id: 'mp5_t3',
        name: 'Hidden empty list check',
        hidden: true,
        testCode: 'assert json_to_csv("[]") == ""',
      },
    ],
    sourceAttribution: {
      repoName: 'Python-World/python-mini-projects',
      repoUrl: `${PYTHON_MINI_PROJECTS_SOURCE_URL}/tree/master/projects/Convert_JSON_to_CSV`,
      license: 'MIT License (Copyright © 2020 Ravishankar Chavare)',
      referenceTitle: 'JSON to CSV Converter',
      contentNote: 'Original in-memory browser-compatible ETL implementation and tests authored for Code Quest.',
    },
    published: true,
  },

  // 6. ADVANCED — Python Mini Projects
  {
    id: 'mini-tictactoe-minimax',
    slug: 'tic-tac-toe-board-and-ai-engine',
    title: 'Tic-Tac-Toe Board & Smart AI Move Engine',
    summary:
      'Build a complete Tic-Tac-Toe win detector and unbeatable Minimax AI opponent that selects optimal moves on any 3×3 board state.',
    category: 'advanced',
    difficulty: 'advanced',
    beginnerTier: 'advanced',
    collectionType: 'mini',
    estimatedHours: 3.5,
    xpReward: 280,
    objectives: [
      'Represent a 3×3 game board cleanly and evaluate all 8 winning lines',
      'Implement recursive Minimax search to score future board states',
      'Guarantee the AI takes immediate winning moves and blocks opponent forks',
    ],
    concepts: ['Recursion', 'Game Trees (Minimax)', 'Tuples & Slices', 'Backtracking'],
    prerequisites: ['Lists, Functions, Recursion, and Intermediate Python (Levels 1–8)'],
    steps: [
      'Define WIN_LINES covering the 3 rows, 3 columns, and 2 diagonals of a 9-cell list (`"X"`, `"O"`, or `""`).',
      'Implement check_winner(board) returning `"X"`, `"O"`, `"draw"` (if no empty cells), or `None` (game ongoing).',
      'Implement minimax(board, is_ai_turn, ai_mark, human_mark) returning +10 (AI win), -10 (human win), or 0 (draw).',
      'Implement choose_best_move(board, ai_mark="O") testing every empty square and returning the highest-scoring index (0–8).',
    ],
    challenges: [
      'Add depth weighting (`10 - depth` for wins) so the AI prefers faster victories.',
      'Add memoization (`@functools.lru_cache` on tuple(board)) to speed up search by 10x.',
    ],
    improvements: [
      'Extend to alpha-beta pruning for larger Connect-4 or 4×4 boards.',
      'Add a difficulty parameter that occasionally picks suboptimal moves for Easy mode.',
    ],
    expectedOutput:
      'choose_best_move(["X", "X", "", "", "O", "", "", "", ""], "O") -> 2 (blocks X from winning!)',
    realWorldConnection:
      'Minimax search and game-tree evaluation form the conceptual foundation of board-game AI, automated planning, and adversarial decision algorithms.',
    milestones: [
      { id: 'm1', title: 'Win & Draw Detector', description: 'Inspect all 8 winning triples and draw conditions.' },
      { id: 'm2', title: 'Recursive Minimax', description: 'Evaluate optimal play recursively without mutating caller board.' },
      { id: 'm3', title: 'Optimal AI Move', description: 'Always win when possible and block immediate opponent threats.' },
    ],
    starterCode: `WIN_LINES = [
    (0, 1, 2), (3, 4, 5), (6, 7, 8),
    (0, 3, 6), (1, 4, 7), (2, 5, 8),
    (0, 4, 8), (2, 4, 6),
]

def check_winner(board):
    # Return "X", "O", "draw", or None
    pass

def choose_best_move(board, ai_mark="O"):
    # Return best empty square index (0..8) using minimax (or None if board full)
    pass

sample = ["X", "X", "", "", "O", "", "", "", ""]
print("Best move to block X:", choose_best_move(sample, "O"))`,
    hint: 'In check_winner: for a,b,c in WIN_LINES check board[a] and board[a]==board[b]==board[c]. In choose_best_move: write a recursive minimax(b, is_max) helper; copy board or undo moves cleanly.',
    testCases: [
      {
        id: 'mp6_t1',
        name: 'Detects row/diagonal wins, draws, and ongoing boards',
        testCode: 'assert check_winner(["X","X","X","","","","","",""]) == "X"\nassert check_winner(["X","O","X","X","O","O","O","X","X"]) == "draw"\nassert check_winner(["X","","","","","","","",""]) is None',
      },
      {
        id: 'mp6_t2',
        name: 'Blocks an immediate opponent threat on index 2',
        testCode: 'assert choose_best_move(["X", "X", "", "", "O", "", "", "", ""], "O") == 2',
      },
      {
        id: 'mp6_t3',
        name: 'Hidden immediate winning move priority check',
        hidden: true,
        testCode: 'assert choose_best_move(["O", "O", "", "X", "X", "", "", "", ""], "O") == 2',
      },
    ],
    sourceAttribution: {
      repoName: 'Python-World/python-mini-projects',
      repoUrl: `${PYTHON_MINI_PROJECTS_SOURCE_URL}/tree/master/projects/Tic_tac_toe_with_ai`,
      license: 'MIT License (Copyright © 2020 Ravishankar Chavare)',
      referenceTitle: 'Tic Tac Toe with AI',
      contentNote: 'Original deterministic Minimax lab and automated verification suite authored for Code Quest.',
    },
    published: true,
  },

  // 7. INTERMEDIATE — Project-Based Learning (practical-tutorials)
  {
    id: 'pbl-conway-game-of-life',
    slug: 'conways-game-of-life-simulator',
    title: "Conway's Game of Life Cellular Simulator",
    summary:
      'Simulate John Conway’s famous zero-player cellular automaton on a 2D grid, computing exact next-generation state transitions cleanly.',
    category: 'intermediate',
    difficulty: 'intermediate',
    beginnerTier: 'intermediate',
    collectionType: 'pbl',
    estimatedHours: 2.5,
    xpReward: 225,
    objectives: [
      'Inspect 8 surrounding neighbors safely on a bounded 2D grid',
      'Compute the next generation without corrupting current-generation reads',
      'Verify classic still-life (Block) and oscillator (Blinker) patterns automatically',
    ],
    concepts: ['2D Lists (Matrices)', 'Nested Loops', 'Boundary Checks', 'Immutability'],
    prerequisites: ['Lists, Nested Loops, and Functions (Levels 1–6)'],
    steps: [
      'Implement count_neighbors(grid, r, c) checking all 8 offsets (-1, 0, +1) excluding (0, 0) while staying inside grid bounds.',
      'Implement next_generation(grid) allocating a brand-new 2D grid of 0s and 1s.',
      'Apply Conway’s 3 rules: live cell with 2 or 3 neighbors survives; dead cell with exactly 3 neighbors becomes alive; all other cells become 0.',
    ],
    challenges: [
      'Add a wrap=True toroidal mode where edges wrap around to the opposite side.',
      'Detect whether a pattern repeats (oscillator) or stabilizes (still life) within N steps.',
    ],
    improvements: [
      'Switch from a dense 2D list to a sparse set of live `(row, col)` coordinates for infinite grids.',
      'Render generations cleanly with Unicode block characters in the terminal.',
    ],
    expectedOutput: 'Blinker vertical bar rotates 90° to horizontal bar on step 1, then back on step 2.',
    realWorldConnection:
      'Double-buffered grid updates (reading state T while writing state T+1) are used throughout physics engines, weather simulations, image filters, and GPU shaders.',
    milestones: [
      { id: 'm1', title: 'Neighbor Counter', description: 'Safely count live cells among the 8 adjacent squares.' },
      { id: 'm2', title: 'Double-Buffered Step', description: 'Compute next_generation without mutating the input grid.' },
      { id: 'm3', title: 'Pattern Verification', description: 'Verify Blinker oscillation and Block stability.' },
    ],
    starterCode: `def count_neighbors(grid, r, c):
    # Count live (1) neighbors around cell (r, c) within grid bounds
    pass

def next_generation(grid):
    # Return a NEW 2D list representing the next Game of Life step
    pass

blinker = [
    [0, 1, 0],
    [0, 1, 0],
    [0, 1, 0],
]
print(next_generation(blinker))`,
    hint: 'Loop dr in (-1,0,1) and dc in (-1,0,1) skipping dr==0 and dc==0. Check 0 <= r+dr < rows and 0 <= c+dc < cols. Live survives on 2 or 3; dead revives on 3.',
    testCases: [
      {
        id: 'pbl1_t1',
        name: 'Blinker oscillates from vertical to horizontal and back',
        testCode: 'b = [[0,1,0],[0,1,0],[0,1,0]]\ng1 = next_generation(b)\nassert g1 == [[0,0,0],[1,1,1],[0,0,0]]\nassert next_generation(g1) == b',
      },
      {
        id: 'pbl1_t2',
        name: '2x2 Block still-life stays completely unchanged',
        testCode: 'blk = [[1,1,0],[1,1,0],[0,0,0]]\nassert next_generation(blk) == blk',
      },
      {
        id: 'pbl1_t3',
        name: 'Hidden input-immutability check',
        hidden: true,
        testCode: 'orig = [[0,1,0],[0,1,0],[0,1,0]]\nnext_generation(orig)\nassert orig == [[0,1,0],[0,1,0],[0,1,0]]',
      },
    ],
    sourceAttribution: {
      repoName: 'practical-tutorials/project-based-learning',
      repoUrl: PBL_PYTHON_SECTION_URL,
      license: 'MIT License (Copyright © 2021 practical-tutorials)',
      referenceTitle: "Python Simulations — Conway's Game of Life",
      contentNote: 'Original pure-Python cellular simulation lab and unit tests authored for Code Quest.',
    },
    published: true,
  },

  // 8. ADVANCED — Project-Based Learning (practical-tutorials)
  {
    id: 'pbl-mini-blockchain',
    slug: 'sha256-mini-blockchain-ledger',
    title: 'SHA-256 Mini Blockchain & Tamper Verifier',
    summary:
      'Build a cryptographic hash-chained ledger using Python’s built-in `hashlib` to understand how block hashes detect even a single-character tamper.',
    category: 'advanced',
    difficulty: 'advanced',
    beginnerTier: 'advanced',
    collectionType: 'pbl',
    estimatedHours: 3.5,
    xpReward: 300,
    objectives: [
      'Compute deterministic SHA-256 digests from structured JSON block data',
      'Link each block to the previous block’s cryptographic hash',
      'Verify full chain integrity and immediately detect tampered data or broken links',
    ],
    concepts: ['hashlib (SHA-256)', 'Canonical JSON', 'OOP Classes', 'Integrity Verification'],
    prerequisites: ['OOP Classes, JSON, and Intermediate Python (Levels 1–8)'],
    steps: [
      'Implement compute_hash(index, data, prev_hash) using hashlib.sha256 on canonical JSON (`sort_keys=True`).',
      'In MiniBlockchain.__init__(), create the Genesis block (index 0, data="Genesis", prev_hash="0").',
      'Implement add_block(data) linking prev_hash to self.chain[-1]["hash"] and storing the newly computed hash.',
      'Implement is_valid() checking every block’s stored hash matches recomputation AND every block’s prev_hash matches the prior block’s hash.',
    ],
    challenges: [
      'Add a lightweight proof-of-work nonce loop requiring hashes to start with "00".',
      'Write a helper find_first_tampered_index() reporting exactly which block was altered.',
    ],
    improvements: [
      'Sign transactions with HMAC or Ed25519 signatures before adding them to blocks.',
      'Implement Merkle-tree root hashing for batches of transactions.',
    ],
    expectedOutput:
      'Valid 3-block chain -> is_valid() == True | Altering block 1 data -> is_valid() == False',
    realWorldConnection:
      'Hash-chained append-only logs power Git commit histories, certificate transparency logs, secure audit trails, and distributed ledgers.',
    milestones: [
      { id: 'm1', title: 'Deterministic SHA-256 Hash', description: 'Hash index, data, and prev_hash deterministically.' },
      { id: 'm2', title: 'Genesis & Block Chaining', description: 'Link each new block to the previous block hash.' },
      { id: 'm3', title: 'Tamper Detection', description: 'Detect altered payloads or forged hashes immediately.' },
    ],
    starterCode: `import hashlib
import json

def compute_hash(index, data, prev_hash):
    payload = json.dumps({"index": index, "data": data, "prev_hash": prev_hash}, sort_keys=True)
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()

class MiniBlockchain:
    def __init__(self):
        self.chain = []
        # Create Genesis block with index=0, data="Genesis", prev_hash="0"
        pass

    def add_block(self, data):
        # Append new block linked to previous block's hash and return the block dict
        pass

    def is_valid(self):
        # Verify every block's hash and prev_hash link
        pass

bc = MiniBlockchain()
bc.add_block({"from": "Ada", "to": "Grace", "xp": 50})
print("Blocks:", len(bc.chain), "| Valid:", bc.is_valid())`,
    hint: 'Each block is {"index": idx, "data": data, "prev_hash": prev, "hash": compute_hash(idx, data, prev)}. In is_valid(), recompute hash for every block and check i > 0 => block["prev_hash"] == self.chain[i-1]["hash"].',
    testCases: [
      {
        id: 'pbl2_t1',
        name: 'Initializes Genesis block, chains new blocks, and validates clean chain',
        testCode: 'bc = MiniBlockchain()\nbc.add_block("tx1")\nbc.add_block("tx2")\nassert len(bc.chain) == 3 and bc.chain[0]["prev_hash"] == "0" and bc.is_valid() is True',
      },
      {
        id: 'pbl2_t2',
        name: 'Detects single-character data tampering immediately',
        testCode: 'bc = MiniBlockchain()\nbc.add_block("pay 10")\nbc.add_block("pay 20")\nbc.chain[1]["data"] = "pay 999"\nassert bc.is_valid() is False',
      },
      {
        id: 'pbl2_t3',
        name: 'Hidden broken-link tamper test (even if block hash is recalculated)',
        hidden: true,
        testCode: 'bc = MiniBlockchain()\nbc.add_block("a")\nbc.add_block("b")\nbc.chain[1]["data"] = "tampered"\nbc.chain[1]["hash"] = compute_hash(1, "tampered", bc.chain[1]["prev_hash"])\nassert bc.is_valid() is False',
      },
    ],
    sourceAttribution: {
      repoName: 'practical-tutorials/project-based-learning',
      repoUrl: PBL_PYTHON_SECTION_URL,
      license: 'MIT License (Copyright © 2021 practical-tutorials)',
      referenceTitle: 'Learn Blockchains by Building One (Python Section)',
      contentNote: 'Original hashlib integrity-verification lab and unit tests authored for Code Quest.',
    },
    published: true,
  },
];
