import type { AchievementDefinition, LessonDay, LevelInfo } from '../types';
import { CURRICULUM_PART_1 } from './curriculumPart1';
import { CURRICULUM_PART_2 } from './curriculumPart2';

export const SOURCE_REPOSITORY_URL = 'https://github.com/Asabeneh/30-Days-Of-Python';
export const BRAND_LOGO_URL = '/assets/aistudio/image_a422edcf.png';

export const BASE_CURRICULUM: LessonDay[] = [...CURRICULUM_PART_1, ...CURRICULUM_PART_2];

export const COURSE_MODULES = [
  { index: 1, name: 'Fundamentals', days: 'Days 1–4', focus: 'Syntax, variables, operators, and string manipulation' },
  { index: 2, name: 'Data Structures', days: 'Days 5–8', focus: 'Lists, tuples, sets, and key-value dictionaries' },
  { index: 3, name: 'Logic & Functions', days: 'Days 9–12', focus: 'Conditionals, loops, functions, and standard modules' },
  { index: 4, name: 'Intermediate Python', days: 'Days 13–17', focus: 'Comprehensions, higher-order functions, errors, dates, and exceptions' },
  { index: 5, name: 'Files & Packages', days: 'Days 18–20', focus: 'Regular expressions, file/JSON/CSV handling, and PIP' },
  { index: 6, name: 'Object-Oriented Programming', days: 'Day 21', focus: 'Classes, constructors, methods, and inheritance' },
  { index: 7, name: 'Data & Ecosystem', days: 'Days 22–25', focus: 'Web scraping, virtual environments, statistics, and Pandas workflows' },
  { index: 8, name: 'Web Development & APIs', days: 'Days 26–29', focus: 'Flask web views, database CRUD, HTTP design, and REST APIs' },
  { index: 9, name: 'Capstone & Graduation', days: 'Day 30', focus: 'Mastery synthesis, final project, and official certification' },
];

export const LEVELS: LevelInfo[] = [
  { name: 'Beginner', minXp: 0, nextXp: 350, rank: 1 },
  { name: 'Python Explorer', minXp: 350, nextXp: 900, rank: 2 },
  { name: 'Code Apprentice', minXp: 900, nextXp: 1800, rank: 3 },
  { name: 'Python Developer', minXp: 1800, nextXp: 3000, rank: 4 },
  { name: 'Advanced Coder', minXp: 3000, nextXp: 4500, rank: 5 },
  { name: 'Python Master', minXp: 4500, nextXp: null, rank: 6 },
];

export const ACHIEVEMENTS_CATALOG: AchievementDefinition[] = [
  {
    key: 'first_mission',
    name: 'First Mission',
    description: 'Complete your first full learning day on the Code Quest map.',
    xpReward: 50,
    iconName: 'flag',
  },
  {
    key: 'first_program',
    name: 'First Successful Program',
    description: 'Run and pass your very first interactive Python coding challenge.',
    xpReward: 50,
    iconName: 'terminal',
  },
  {
    key: 'python_explorer',
    name: 'Python Explorer',
    description: 'Complete all 4 Fundamentals missions (Days 1–4) and earn 350+ XP.',
    xpReward: 100,
    iconName: 'compass',
  },
  {
    key: 'seven_day_streak',
    name: 'Seven-Day Streak',
    description: 'Maintain an active Python coding streak for 7 consecutive days.',
    xpReward: 150,
    iconName: 'flame',
  },
  {
    key: 'challenge_champion',
    name: 'Challenge Champion',
    description: 'Pass 10 or more interactive Python coding challenges.',
    xpReward: 150,
    iconName: 'trophy',
  },
  {
    key: 'quiz_ace',
    name: 'Quiz Precision',
    description: 'Score 100% on any 3 daily knowledge-check quizzes.',
    xpReward: 100,
    iconName: 'sparkles',
  },
  {
    key: 'capstone_builder',
    name: 'Capstone Architect',
    description: 'Submit your Final Capstone Python Project for review.',
    xpReward: 200,
    iconName: 'award',
  },
  {
    key: 'python_master',
    name: 'Python Master',
    description: 'Complete all 30 Days of Python missions and graduate the quest.',
    xpReward: 300,
    iconName: 'crown',
  },
];

export const SANDBOX_TEMPLATES = [
  {
    id: 'hello',
    label: 'Day 1: Data Types & Math',
    code: `# Explore Python types and arithmetic
name = "Code Quest Explorer"
days = 30
pi = 3.14159
topics = ["Variables", "Lists", "Functions", "OOP", "APIs"]

print(f"Welcome, {name}!")
print("Total missions:", days, "| Type:", type(days).__name__)
print("First 3 milestones:", topics[:3])`,
  },
  {
    id: 'loops',
    label: 'Day 10: FizzBuzz & Loops',
    code: `# Classic FizzBuzz from 1 to 20
results = []
for n in range(1, 21):
    if n % 15 == 0:
        results.append("FizzBuzz")
    elif n % 3 == 0:
        results.append("Fizz")
    elif n % 5 == 0:
        results.append("Buzz")
    else:
        results.append(str(n))

print(" -> ".join(results))`,
  },
  {
    id: 'comprehensions',
    label: 'Day 13: Comprehensions & Lambdas',
    code: `# Transform & filter data in one line
scores = [62, 75, 88, 91, 49, 97, 83]
passing = [s for s in scores if s >= 70]
curved = list(map(lambda x: min(100, x + 5), passing))

print("Passing scores:", passing)
print("Curved scores:", curved)
print("Average:", round(sum(curved) / len(curved), 2))`,
  },
  {
    id: 'oop',
    label: 'Day 21: OOP Class Blueprint',
    code: `# Object-Oriented Python Player Class
class CoderHero:
    def __init__(self, handle):
        self.handle = handle
        self.xp = 0
        self.badges = []

    def complete_day(self, day, reward):
        self.xp += reward
        self.badges.append(f"Day {day}")

    def status(self):
        return f"{self.handle} | {self.xp} XP | Badges: {', '.join(self.badges)}"

hero = CoderHero("AdaPy")
hero.complete_day(1, 100)
hero.complete_day(21, 160)
print(hero.status())`,
  },
  {
    id: 'regex',
    label: 'Day 18: Regex & Statistics',
    code: `import re
import statistics

report = "Sprint XP logs: Day1=100, Day2=120, Day3=145, Day4=180, Day5=210"
values = [int(v) for v in re.findall(r"=(\\d+)", report)]

print("Extracted XP values:", values)
print("Mean:", statistics.mean(values), "| Median:", statistics.median(values))`,
  },
];

export const CAPSTONE_STARTER_CODE = `# 30 Days of Python — Final Capstone Project
# Build a modular Personal Study & Expense Analytics Engine in Python
import statistics
from datetime import date

class StudyEntry:
    def __init__(self, topic: str, minutes: int, quiz_score: int, logged_on: str):
        if minutes <= 0 or not (0 <= quiz_score <= 100):
            raise ValueError("Invalid study entry values")
        self.topic = topic
        self.minutes = minutes
        self.quiz_score = quiz_score
        self.logged_on = logged_on

class LearningAnalyticsEngine:
    def __init__(self, student_name: str):
        self.student_name = student_name
        self.entries = []

    def add_entry(self, entry: StudyEntry):
        self.entries.append(entry)

    def total_hours(self) -> float:
        return round(sum(e.minutes for e in self.entries) / 60, 2)

    def average_quiz_score(self) -> float:
        if not self.entries:
            return 0.0
        return round(statistics.mean(e.quiz_score for e in self.entries), 1)

    def top_topics(self, min_score: int = 85):
        return [e.topic for e in self.entries if e.quiz_score >= min_score]

    def generate_report(self) -> str:
        return (
            f"Learner: {self.student_name}\\n"
            f"Sessions Logged: {len(self.entries)}\\n"
            f"Total Study Hours: {self.total_hours()}h\\n"
            f"Average Quiz Score: {self.average_quiz_score()}%\\n"
            f"Mastered Topics (>=85%): {', '.join(self.top_topics())}"
        )

# Run your Capstone Demo
engine = LearningAnalyticsEngine("Code Quest Graduate")
engine.add_entry(StudyEntry("Data Structures", 95, 92, str(date.today())))
engine.add_entry(StudyEntry("Functions & Decorators", 110, 88, str(date.today())))
engine.add_entry(StudyEntry("OOP & REST APIs", 130, 96, str(date.today())))

print(engine.generate_report())
`;

export const HOMEPAGE_FAQS = [
  {
    q: 'How is this connected to the official 30 Days of Python GitHub repository?',
    a: 'Every module and daily topic mirrors the authentic 30-day curriculum created by Asabeneh Yetayeh (github.com/Asabeneh/30-Days-Of-Python, MIT License). We preserve the original educational sequence while transforming each day into interactive coding challenges, automated validation, quizzes, XP milestones, and direct links back to the source repository.',
  },
  {
    q: 'Do I need to install Python on my computer to start?',
    a: 'No installation is required. Our interactive Python code editor runs CPython securely inside an isolated browser Web Worker sandbox with execution timeouts and memory protection, so you can write, run, and validate Python code immediately on desktop, tablet, or mobile.',
  },
  {
    q: 'How does the XP, Streak, and Level progression work?',
    a: 'You earn XP once per unique milestone: completing the lesson briefing, passing the coding challenge, passing the knowledge quiz (70%+), and unlocking achievement badges. Duplicate replay farming is prevented automatically unless an administrator enables replay rewards.',
  },
  {
    q: 'How do I unlock my 30 Days of Python — Code Quest Certificate?',
    a: 'Complete your daily missions and submit the Final Capstone Python Project in the Capstone & Certificate hub. Once you complete all 30 days (or receive instructor approval on your Capstone Project), your personalized printable certificate with a unique verification number unlocks immediately.',
  },
  {
    q: 'Can instructors or administrators customize the curriculum?',
    a: 'Yes. Verified administrators have access to the Admin Console to edit lesson content, adjust XP rewards, switch between Progressive Unlocking and Open Access mode, manage user roles, grade capstone projects, and publish platform-wide announcements.',
  },
];

export function getLevelForXp(xp: number): LevelInfo {
  let current = LEVELS[0];
  for (const level of LEVELS) {
    if (xp >= level.minXp) {
      current = level;
    }
  }
  return current;
}
