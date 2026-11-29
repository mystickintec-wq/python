import { describe, expect, it, vi } from 'vitest';

vi.mock('../lib/firebase', () => ({
  BOOTSTRAPPED_ADMIN_EMAIL: 'mystickintec@gmail.com',
  db: {},
  OperationType: {
    CREATE: 'create',
    UPDATE: 'update',
    DELETE: 'delete',
    LIST: 'list',
    GET: 'get',
    WRITE: 'write',
  },
  handleFirestoreError: (err: unknown) => {
    throw err;
  },
}));

import { BASE_CURRICULUM, getLevelForXp } from '../data/curriculum';
import { getExerciseTiersForDay } from '../data/multiTierExercises';
import { PRACTICE_CHALLENGES } from '../data/practiceArena';
import { BASE_PROJECT_LAB_ITEMS } from '../data/projectLab';
import { PYTHON_MASTERY_TOPICS } from '../data/pythonMastery';
import {
  computeCompletion,
  computePeriodXpUpdate,
  computeQuizScore,
  computeStreakUpdate,
  formatCertificateNumber,
  getIsoWeekKey,
  getMonthKey,
  sanitizeExternalUrl,
} from '../lib/gamification';
import {
  CACHE_KEYS,
  clearUserLocalCache,
  readLocalCache,
  removeLocalCache,
  writeLocalCache,
} from '../lib/localCache';
import {
  codeUsesInput,
  detectRequestedPackages,
  normalizePythonOutput,
} from '../lib/pythonSandbox';
import type { LeaderboardProfile, MasteryCategoryKey, ProjectCategory } from '../types';

describe('Gamification & Progression Engine', () => {
  it('assigns accurate rank tiers across all 6 XP progression thresholds', () => {
    expect(getLevelForXp(0).name).toBe('Beginner');
    expect(getLevelForXp(450).name).toBe('Python Explorer');
    expect(getLevelForXp(1000).name).toBe('Code Apprentice');
    expect(getLevelForXp(1800).name).toBe('Python Developer');
    expect(getLevelForXp(3000).name).toBe('Advanced Coder');
    expect(getLevelForXp(5000).name).toBe('Python Master');
  });

  it('calculates daily completion percentage and status accurately', () => {
    expect(computeCompletion(false, false, false)).toEqual({ pct: 0, status: 'not_started' });
    expect(computeCompletion(true, false, false)).toEqual({ pct: 30, status: 'in_progress' });
    expect(computeCompletion(true, true, false)).toEqual({ pct: 70, status: 'in_progress' });
    expect(computeCompletion(true, true, true)).toEqual({ pct: 100, status: 'completed' });
  });

  it('increments, preserves, and resets study streaks deterministically', () => {
    // First activity ever
    expect(
      computeStreakUpdate({
        previousStreak: 0,
        previousLongest: 0,
        hadActivityToday: false,
        hadActivityYesterday: false,
      })
    ).toEqual({ currentStreak: 1, longestStreak: 1 });

    // Consecutive day increments streak and updates longest
    expect(
      computeStreakUpdate({
        previousStreak: 4,
        previousLongest: 4,
        hadActivityToday: false,
        hadActivityYesterday: true,
      })
    ).toEqual({ currentStreak: 5, longestStreak: 5 });

    // Second activity on the same day does not double-increment
    expect(
      computeStreakUpdate({
        previousStreak: 5,
        previousLongest: 7,
        hadActivityToday: true,
        hadActivityYesterday: true,
      })
    ).toEqual({ currentStreak: 5, longestStreak: 7 });

    // Missed yesterday resets current streak to 1 while preserving longestStreak
    expect(
      computeStreakUpdate({
        previousStreak: 6,
        previousLongest: 10,
        hadActivityToday: false,
        hadActivityYesterday: false,
      })
    ).toEqual({ currentStreak: 1, longestStreak: 10 });
  });

  it('computes quiz scores and enforces passing thresholds safely', () => {
    expect(computeQuizScore(0, 0)).toEqual({ percentage: 0, passed: false });
    expect(computeQuizScore(2, 3, 60)).toEqual({ percentage: 67, passed: true });
    expect(computeQuizScore(2, 4, 70)).toEqual({ percentage: 50, passed: false });
    expect(computeQuizScore(10, 5, 80)).toEqual({ percentage: 100, passed: true });
  });

  it('rolls over weekly and monthly leaderboard XP on ISO week and calendar month boundaries', () => {
    const marchDate = new Date(2026, 2, 16); // Mon 2026-03-16
    const sameWeekKey = getIsoWeekKey(marchDate);
    const sameMonthKey = getMonthKey(marchDate);

    const existing: LeaderboardProfile = {
      uid: 'u1',
      displayName: 'Ada',
      avatarUrl: '',
      totalXp: 500,
      weeklyXp: 120,
      monthlyXp: 300,
      periodWeek: sameWeekKey,
      periodMonth: sameMonthKey,
      currentLevel: 'Python Explorer',
      currentStreak: 3,
      longestStreak: 5,
      completedDaysCount: 4,
      updatedAt: null,
    };

    // Same week and month accumulates
    expect(computePeriodXpUpdate(existing, 80, marchDate)).toEqual({
      weeklyXp: 200,
      monthlyXp: 380,
      periodWeek: sameWeekKey,
      periodMonth: sameMonthKey,
    });

    // Next week in same month resets weeklyXp but retains monthlyXp
    const nextWeekSameMonth = new Date(2026, 2, 24);
    const nextWeekUpdate = computePeriodXpUpdate(existing, 50, nextWeekSameMonth);
    expect(nextWeekUpdate.weeklyXp).toBe(50);
    expect(nextWeekUpdate.monthlyXp).toBe(350);

    // Next month resets both
    const nextMonth = new Date(2026, 3, 10);
    const nextMonthUpdate = computePeriodXpUpdate(existing, 60, nextMonth);
    expect(nextMonthUpdate.weeklyXp).toBe(60);
    expect(nextMonthUpdate.monthlyXp).toBe(60);
  });

  it('sanitizes external URLs and rejects unsafe schemes', () => {
    expect(sanitizeExternalUrl('https://github.com/Asabeneh/30-Days-Of-Python')).toBe(
      'https://github.com/Asabeneh/30-Days-Of-Python'
    );
    expect(sanitizeExternalUrl('http://example.com/demo')).toBe('http://example.com/demo');
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>')).toBe('');
    expect(sanitizeExternalUrl('   ')).toBe('');
  });

  it('formats deterministic public certificate numbers', () => {
    expect(formatCertificateNumber('abc-123-xyz', 2026)).toBe('PY30-ABC123-2026');
    expect(formatCertificateNumber('a1', 2026)).toBe('PY30-A1XXXX-2026');
  });
});

describe('Python Sandbox Helpers', () => {
  it('detects scientific packages requested via import or from statements', () => {
    expect(detectRequestedPackages('import math\nprint(math.pi)')).toEqual([]);
    expect(detectRequestedPackages('import numpy as np\nprint(np.array([1,2]))')).toEqual(['numpy']);
    expect(detectRequestedPackages('from pandas import DataFrame\nimport numpy as np')).toEqual([
      'numpy',
      'pandas',
    ]);
  });

  it('detects interactive input() usage without false positives on custom identifiers', () => {
    expect(codeUsesInput('name = input("Enter name: ")')).toBe(true);
    expect(codeUsesInput('def parse_input(x):\n    return x')).toBe(false);
  });

  it('normalizes Windows CRLF and trailing whitespace for output checks', () => {
    expect(normalizePythonOutput('hello   \r\nworld  \r\n')).toBe('hello\nworld');
  });
});

describe('Curriculum, Multi-Tier Exercises, Project Lab & Mastery Content Integrity', () => {
  it('provides all 30 authentic learning days with 3 unit-tested exercise tiers each', () => {
    expect(BASE_CURRICULUM).toHaveLength(30);
    const dayNumbers = BASE_CURRICULUM.map((d) => d.dayNumber);
    expect(dayNumbers).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));

    for (const day of BASE_CURRICULUM) {
      const tiers = getExerciseTiersForDay(day);
      expect(tiers).toHaveLength(3);
      expect(tiers.map((t) => t.tier)).toEqual(['tier1', 'tier2', 'tier3']);
      for (const tier of tiers) {
        expect(tier.testCases.length).toBeGreaterThanOrEqual(2);
        expect(tier.testCases.some((tc) => !tc.hidden)).toBe(true);
        expect(tier.testCases.some((tc) => tc.hidden)).toBe(true);
      }
    }
  });

  it('covers all 9 required Project Lab categories with MIT repository attribution', () => {
    const requiredCategories: ProjectCategory[] = [
      'beginner',
      'intermediate',
      'advanced',
      'automation',
      'web',
      'data_science',
      'api',
      'database',
      'portfolio',
    ];
    const present = new Set(BASE_PROJECT_LAB_ITEMS.map((p) => p.category));
    for (const cat of requiredCategories) {
      expect(present.has(cat)).toBe(true);
    }
    for (const proj of BASE_PROJECT_LAB_ITEMS) {
      expect(proj.sourceAttribution.repoUrl).toContain('practical-tutorials/project-based-learning');
      expect(proj.sourceAttribution.license).toContain('MIT');
      expect(proj.testCases.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('covers all 9 trekhleb/learn-python Mastery categories with executable tests', () => {
    const requiredMastery: MasteryCategoryKey[] = [
      'getting_started',
      'operators',
      'data_types',
      'control_flow',
      'functions',
      'classes',
      'modules',
      'files',
      'standard_libraries',
    ];
    const present = new Set(PYTHON_MASTERY_TOPICS.map((t) => t.category));
    for (const cat of requiredMastery) {
      expect(present.has(cat)).toBe(true);
    }
    for (const topic of PYTHON_MASTERY_TOPICS) {
      expect(topic.sourceUrl).toContain('trekhleb/learn-python');
      expect(topic.testCases.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('provides Practice Arena challenges across algorithms, debugging, and completion drills', () => {
    const categories = new Set(PRACTICE_CHALLENGES.map((c) => c.category));
    expect(categories.has('algorithms')).toBe(true);
    expect(categories.has('debugging')).toBe(true);
    expect(categories.has('completion')).toBe(true);
    for (const ch of PRACTICE_CHALLENGES) {
      expect(ch.testCases.length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('Local TTL Cache Helper (Firestore Read Reduction)', () => {
  const createMemoryStorage = () => {
    const map = new Map<string, string>();
    return {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
      removeItem: (k: string) => {
        map.delete(k);
      },
    };
  };

  it('stores, reads fresh entries, detects expired entries, and clears per-user cache cleanly', () => {
    const storage = createMemoryStorage();
    const originalWindow = globalThis.window;
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage: storage },
      configurable: true,
      writable: true,
    });

    try {
      const coreKey = CACHE_KEYS.studentCore('uid-42');
      const historyKey = CACHE_KEYS.studentHistory('uid-42');

      writeLocalCache(coreKey, { totalXp: 350 }, 60_000);
      const fresh = readLocalCache<{ totalXp: number }>(coreKey);
      expect(fresh).not.toBeNull();
      expect(fresh?.isFresh).toBe(true);
      expect(fresh?.data.totalXp).toBe(350);

      // Expired TTL still returns stale data with isFresh = false for optimistic paint
      writeLocalCache(historyKey, { count: 7 }, -10);
      const stale = readLocalCache<{ count: number }>(historyKey);
      expect(stale).not.toBeNull();
      expect(stale?.isFresh).toBe(false);
      expect(stale?.data.count).toBe(7);

      // Corrupted JSON degrades gracefully to null
      storage.setItem('corrupt_key', '{not valid json');
      expect(readLocalCache('corrupt_key')).toBeNull();

      // clearUserLocalCache wipes both core and history for that user
      clearUserLocalCache('uid-42');
      expect(readLocalCache(coreKey)).toBeNull();
      expect(readLocalCache(historyKey)).toBeNull();

      // removeLocalCache deletes individual keys
      writeLocalCache(CACHE_KEYS.missionMapPrefs(), { difficultyFilter: 'beginner', onlyBookmarked: true }, 60_000);
      expect(readLocalCache(CACHE_KEYS.missionMapPrefs())?.isFresh).toBe(true);
      removeLocalCache(CACHE_KEYS.missionMapPrefs());
      expect(readLocalCache(CACHE_KEYS.missionMapPrefs())).toBeNull();
    } finally {
      Object.defineProperty(globalThis, 'window', {
        value: originalWindow,
        configurable: true,
        writable: true,
      });
    }
  });
});

