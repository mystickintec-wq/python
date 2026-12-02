import { inferLearningLevel, LEARNING_LEVEL_OPTIONS, type TutorLearningLevel } from './tutorMarkdown';
import type { PersonalizedLearningPlan } from './geminiTutor';
import type {
  CodingSubmission,
  DailyActivity,
  LessonDay,
  ProjectProgressRecord,
  QuizAttempt,
  UserProgress,
} from '../types';

export interface WeeklyXpPoint {
  dateKey: string;
  label: string;
  xp: number;
}

export interface LearnerAnalyticsSummary {
  completedDaysCount: number;
  remainingLessons: number;
  level: TutorLearningLevel;
  levelLabel: string;
  avgQuizScore: number | null;
  codingPassRate: number | null;
  strugglingTopics: string[];
  recentPassedTopics: string[];
  completedProjectCount: number;
  weeklySeries: WeeklyXpPoint[];
  weeklyTotalXp: number;
  maxDayXp: number;
  nextIncompleteDays: LessonDay[];
}

export interface LearningCoachPlan extends PersonalizedLearningPlan {
  planSource: 'backend-api' | 'firebase-ai-logic' | 'local-analytics';
  fallbackNotice?: string;
}

export function getLast7Days(referenceDate = new Date()): { dateKey: string; label: string }[] {
  const days: { dateKey: string; label: string }[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(referenceDate);
    d.setDate(referenceDate.getDate() - i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    days.push({
      dateKey: `${yyyy}-${mm}-${dd}`,
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
    });
  }
  return days;
}

export function computeLearnerAnalytics(params: {
  curriculum: LessonDay[];
  progressMap: Record<number, UserProgress>;
  projectProgressMap: Record<string, ProjectProgressRecord>;
  quizAttempts: QuizAttempt[];
  codingSubmissions: CodingSubmission[];
  dailyActivities: DailyActivity[];
  totalXp: number;
  referenceDate?: Date;
}): LearnerAnalyticsSummary {
  const {
    curriculum,
    progressMap,
    projectProgressMap,
    quizAttempts,
    codingSubmissions,
    dailyActivities,
    totalXp,
    referenceDate,
  } = params;

  const completedDaysCount = Object.values(progressMap).filter((p) => p.status === 'completed').length;
  const remainingLessons = Math.max(0, 30 - completedDaysCount);
  const level = inferLearningLevel(completedDaysCount, totalXp);
  const levelLabel = LEARNING_LEVEL_OPTIONS.find((o) => o.value === level)?.label || 'Beginner';

  const avgQuizScore =
    quizAttempts.length > 0
      ? Math.round(quizAttempts.reduce((sum, q) => sum + (q.score || 0), 0) / quizAttempts.length)
      : null;

  const passedCoding = codingSubmissions.filter((s) => s.executionStatus === 'passed').length;
  const codingPassRate =
    codingSubmissions.length > 0
      ? Math.round((passedCoding / codingSubmissions.length) * 100)
      : null;

  const dayTitleMap = new Map(curriculum.map((d) => [d.dayNumber, d.title]));
  const weakSet = new Set<string>();
  const strongSet = new Set<string>();

  for (const q of quizAttempts) {
    const title = dayTitleMap.get(q.dayNumber) || `Day ${q.dayNumber}`;
    if (!q.passed || q.score < 75) weakSet.add(title);
    else strongSet.add(title);
  }
  for (const sub of codingSubmissions) {
    const title = dayTitleMap.get(sub.dayNumber) || sub.exerciseTitle;
    if (sub.executionStatus !== 'passed') weakSet.add(title);
    else strongSet.add(title);
  }

  const activityByDate = new Map(dailyActivities.map((a) => [a.activityDate, a.xpEarned || 0]));
  const weeklySeries = getLast7Days(referenceDate).map((d) => ({
    ...d,
    xp: activityByDate.get(d.dateKey) || 0,
  }));
  const weeklyTotalXp = weeklySeries.reduce((sum, d) => sum + d.xp, 0);
  const maxDayXp = Math.max(50, ...weeklySeries.map((d) => d.xp));

  const nextIncompleteDays = curriculum
    .filter((day) => progressMap[day.dayNumber]?.status !== 'completed')
    .sort((a, b) => a.dayNumber - b.dayNumber)
    .slice(0, 3);

  return {
    completedDaysCount,
    remainingLessons,
    level,
    levelLabel,
    avgQuizScore,
    codingPassRate,
    strugglingTopics: Array.from(weakSet).slice(0, 6),
    recentPassedTopics: Array.from(strongSet).slice(0, 6),
    completedProjectCount: Object.values(projectProgressMap).filter(
      (p) => p.status === 'submitted' || p.status === 'approved'
    ).length,
    weeklySeries,
    weeklyTotalXp,
    maxDayXp,
    nextIncompleteDays,
  };
}

const LOCAL_REVISION_DRILLS: Record<
  TutorLearningLevel,
  PersonalizedLearningPlan['revisionExercise']
> = {
  absolute_beginner: {
    title: 'Greeting & Total Calculator',
    topic: 'Variables & Print Output',
    difficulty: 'absolute_beginner',
    prompt:
      'Store a learner name and two quiz scores in variables, calculate their total, and print a single formatted summary line.',
    starterCode:
      'learner_name = "Python Explorer"\nscore_1 = 42\nscore_2 = 48\n# Compute total_score and print: "<name> scored <total>"\n',
    hint: 'Add score_1 + score_2 and use an f-string: print(f"{learner_name} scored {total_score}").',
  },
  beginner: {
    title: 'Filter Passing Scores',
    topic: 'Loops & Conditionals',
    difficulty: 'beginner',
    prompt:
      'Write a function count_passing(scores, threshold=70) that loops over a list of numbers and returns how many scores are >= threshold.',
    starterCode:
      'def count_passing(scores, threshold=70):\n    # Loop through scores and count values >= threshold\n    pass\n\nprint(count_passing([55, 70, 88, 92, 64]))\n',
    hint: 'Initialize count = 0 before the for loop and increment count += 1 whenever score >= threshold.',
  },
  elementary: {
    title: 'Safe Topic Counter',
    topic: 'Dictionaries & Strings',
    difficulty: 'elementary',
    prompt:
      'Write a function count_topics(tags) that normalizes each tag to lowercase and returns a dictionary mapping each tag to its frequency.',
    starterCode:
      'def count_topics(tags):\n    # Return lowercase frequency dictionary\n    pass\n\nprint(count_topics(["Lists", "loops", "LISTS", "dicts"]))\n',
    hint: 'Use tag.strip().lower() and counts[clean] = counts.get(clean, 0) + 1.',
  },
  intermediate: {
    title: 'Clean Comprehension Pipeline',
    topic: 'Comprehensions & Functions',
    difficulty: 'intermediate',
    prompt:
      'Write a function active_squares(nums) that returns the squares of all positive even numbers from nums using a single list comprehension.',
    starterCode:
      'def active_squares(nums):\n    # Return squares of positive even integers\n    pass\n\nprint(active_squares([-4, -2, 0, 1, 2, 3, 4, 6]))\n',
    hint: 'Combine conditions inside the comprehension: [n * n for n in nums if n > 0 and n % 2 == 0].',
  },
  advanced: {
    title: 'Memoized Step Counter',
    topic: 'Algorithms & Closures',
    difficulty: 'advanced',
    prompt:
      'Implement climb_ways(n) returning the number of distinct ways to climb n steps taking 1 or 2 steps at a time in O(n) time.',
    starterCode:
      'def climb_ways(n):\n    # Compute ways iteratively or with memoization in O(n)\n    pass\n\nprint(climb_ways(6))\n',
    hint: 'Track the previous two counts (a, b = 1, 1) and iterate n - 1 times updating a, b = b, a + b.',
  },
  professional: {
    title: 'Defensive Interval Merger',
    topic: 'Data Modeling & Edge Cases',
    difficulty: 'professional',
    prompt:
      'Implement normalize_ranges(ranges) that validates each (start, end) pair (raising ValueError if start > end) and merges overlapping intervals.',
    starterCode:
      'def normalize_ranges(ranges):\n    # Validate and merge overlapping (start, end) tuples\n    pass\n\nprint(normalize_ranges([(5, 8), (1, 4), (3, 6)]))\n',
    hint: 'Validate every pair first, sort by start, then extend the last merged tuple whenever start <= last_end.',
  },
};

const LOCAL_PROJECT_RECOMMENDATIONS: Record<
  TutorLearningLevel,
  PersonalizedLearningPlan['recommendedProject']
> = {
  absolute_beginner: {
    title: 'Interactive Quiz & Score Tracker CLI',
    difficulty: 'beginner',
    reason: 'Reinforces variables, user input, conditionals, and clear console formatting.',
  },
  beginner: {
    title: 'Expense & Budget Analyzer CLI',
    difficulty: 'beginner',
    reason: 'Builds fluency with loops, lists, functions, and summary calculations.',
  },
  elementary: {
    title: 'Word Frequency & Text Cleaner Tool',
    difficulty: 'intermediate',
    reason: 'Strengthens dictionaries, string parsing, and defensive error handling.',
  },
  intermediate: {
    title: 'Modular Task Manager (OOP)',
    difficulty: 'intermediate',
    reason: 'Applies classes, comprehensions, and structured validation in a portfolio build.',
  },
  advanced: {
    title: 'JSON Pipeline & Analytics Engine',
    difficulty: 'advanced',
    reason: 'Practices algorithmic efficiency, clean modules, and automated edge-case testing.',
  },
  professional: {
    title: 'Day 30 Capstone Analytics Suite',
    difficulty: 'advanced',
    reason: 'Combines OOP architecture, validation, statistics, and production-grade clarity.',
  },
};

/**
 * Deterministic frontend-only fallback plan computed strictly from local Firestore progress.
 * Always labeled transparently as a rule-based local plan when AI services are unavailable.
 */
export function buildLocalRuleBasedLearningPlan(
  analytics: LearnerAnalyticsSummary,
  aiErrorMessage?: string
): LearningCoachPlan {
  const recommendedLessons = analytics.nextIncompleteDays.map((day) => ({
    dayNumber: day.dayNumber,
    title: day.title,
    reason: analytics.strugglingTopics.includes(day.title)
      ? 'Flagged for extra practice based on your recent quiz or code submissions.'
      : `Next milestone in your ${day.moduleName} track (+${day.xpReward} XP).`,
  }));

  if (recommendedLessons.length === 0) {
    recommendedLessons.push({
      dayNumber: 30,
      title: 'Capstone Review & Mastery',
      reason: 'All 30 days completed — refine your capstone and attempt higher-level Smart Exams.',
    });
  }

  const focusTopics =
    analytics.strugglingTopics.length > 0
      ? analytics.strugglingTopics.slice(0, 4)
      : recommendedLessons.map((l) => l.title).slice(0, 3);

  const summaryParts = [
    `You have completed ${analytics.completedDaysCount}/30 curriculum days at the ${analytics.levelLabel} level`,
    analytics.avgQuizScore !== null ? `with a ${analytics.avgQuizScore}% quiz average` : '',
    analytics.codingPassRate !== null ? `and a ${analytics.codingPassRate}% coding pass rate` : '',
  ].filter(Boolean);

  return {
    learnerSummary: `${summaryParts.join(' ')}. Focus next on ${focusTopics[0] || 'your next Python lesson'} to build steady momentum.`,
    recommendedDifficulty: analytics.level,
    focusTopics,
    recommendedLessons,
    recommendedProject: LOCAL_PROJECT_RECOMMENDATIONS[analytics.level],
    revisionExercise: LOCAL_REVISION_DRILLS[analytics.level],
    model: 'local-rule-based-coach',
    planSource: 'local-analytics',
    fallbackNotice: aiErrorMessage
      ? `AI Coach could not reach Gemini (${aiErrorMessage}). Showing a rule-based study plan generated locally from your Firestore progress.`
      : 'AI Coach is currently offline. Showing a rule-based study plan generated locally from your Firestore progress.',
  };
}
