import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  mockGetDocs,
  mockGetDoc,
  mockHandleFirestoreError,
} = vi.hoisted(() => ({
  mockGetDocs: vi.fn(),
  mockGetDoc: vi.fn(),
  mockHandleFirestoreError: vi.fn((err: unknown) => {
    throw err;
  }),
}));

vi.mock('firebase/firestore', () => ({
  collection: (_db: unknown, name: string) => ({ __collection: name }),
  doc: (_db: unknown, name: string, id: string) => ({ __doc: `${name}/${id}` }),
  where: (field: string, op: string, value: unknown) => ({ __where: [field, op, value] }),
  limit: (n: number) => ({ __limit: n }),
  query: (col: { __collection: string }, ...constraints: unknown[]) => ({
    __collection: col.__collection,
    __constraints: constraints,
  }),
  getDocs: (...args: unknown[]) => mockGetDocs(...args),
  getDoc: (...args: unknown[]) => mockGetDoc(...args),
}));

vi.mock('../lib/firebase', () => ({
  db: {},
  OperationType: {
    CREATE: 'create',
    UPDATE: 'update',
    DELETE: 'delete',
    LIST: 'list',
    GET: 'get',
    WRITE: 'write',
  },
  handleFirestoreError: mockHandleFirestoreError,
}));

import { BEGINNER_ROADMAP_30 } from '../data/beginnerRoadmap30';
import { PRACTICE_CHALLENGES } from '../data/practiceArena';
import { ALL_PROJECT_LAB_ITEMS } from '../data/projectLab';
import { PYTHON_FROM_ZERO_LESSONS } from '../data/pythonFromZero';
import { PYTHON_MASTERY_TOPICS } from '../data/pythonMastery';
import {
  calculateAcademyPathwayProgress,
  fetchFirestoreAcademyProgress,
} from '../lib/pathwayProgress';
import type { ProjectProgressRecord, UserProgress, XpTransaction } from '../types';

function makeDayProgress(
  dayNumber: number,
  status: UserProgress['status'],
  completionPercentage: number
): UserProgress {
  return {
    userId: 'uid_test',
    dayNumber,
    lessonRead: completionPercentage > 0,
    challengePassed: status === 'completed',
    quizPassed: status === 'completed',
    quizBestScore: status === 'completed' ? 100 : 0,
    completionPercentage,
    status,
    bookmarked: false,
    notes: '',
    xpLessonAwarded: completionPercentage > 0,
    xpChallengeAwarded: status === 'completed',
    xpQuizAwarded: status === 'completed',
  };
}

function makeProjectProgress(
  projectId: string,
  status: ProjectProgressRecord['status'],
  completedMilestones: string[] = []
): ProjectProgressRecord {
  return {
    userId: 'uid_test',
    studentName: 'Ada',
    projectId,
    projectTitle: projectId,
    completedMilestones,
    submittedCode: '',
    repoUrl: '',
    notes: '',
    status,
    score: status === 'approved' ? 100 : 0,
    feedback: '',
  };
}

describe('Unified Academy Pathway Progress Utility', () => {
  it('returns clean 0% baseline metrics for a brand-new student', () => {
    const report = calculateAcademyPathwayProgress({
      progressMap: {},
      projectProgressMap: {},
      xpTransactions: [],
      projectLabItems: ALL_PROJECT_LAB_ITEMS,
    });

    expect(report.summary.overallPercentage).toBe(0);
    expect(report.summary.overallCompletedUnits).toBe(0);
    expect(report.summary.pathwaysStarted).toBe(0);
    expect(report.summary.pathwaysCompleted).toBe(0);
    expect(report.summary.totalPathways).toBe(5);

    for (const key of ['zero', 'foundations', 'max', 'advanced', 'projects'] as const) {
      expect(report.byPathway[key].percentage).toBe(0);
      expect(report.byPathway[key].status).toBe('not_started');
      expect(report.byPathway[key].breakdown.length).toBeGreaterThanOrEqual(2);
    }
    expect(report.byPathway.foundations.nextRecommendedDay).toBe(1);
    expect(report.byPathway.max.nextRecommendedDay).toBe(1);
  });

  it('tracks partial Firestore day & project progress, deduplicates local/Firestore keys, and computes accurate percentages', () => {
    const progressMap: Record<number, UserProgress> = {
      1: makeDayProgress(1, 'completed', 100),
      2: makeDayProgress(2, 'completed', 100),
      3: makeDayProgress(3, 'in_progress', 67),
    };

    const projectProgressMap: Record<string, ProjectProgressRecord> = {
      'mini-number-guessing-engine': makeProjectProgress('mini-number-guessing-engine', 'submitted', [
        'm1',
        'm2',
        'm3',
      ]),
      'proj-cli-task-manager': makeProjectProgress('proj-cli-task-manager', 'in_progress', [
        'm1',
        'm2',
      ]),
    };

    const xpTransactions: XpTransaction[] = [
      // Both exercise and quiz for same Zero lesson should count as 1 completed lesson
      { userId: 'uid_test', amount: 40, reason: 'L1 Ex', sourceKey: 'zero_ex_zero-l1-01' },
      { userId: 'uid_test', amount: 25, reason: 'L1 Quiz', sourceKey: 'zero_quiz_zero-l1-01' },
      { userId: 'uid_test', amount: 35, reason: 'Day 1', sourceKey: 'bmap_ex_1' },
      { userId: 'uid_test', amount: 60, reason: 'Mastery', sourceKey: `mastery_${PYTHON_MASTERY_TOPICS[0].id}` },
      { userId: 'uid_test', amount: 50, reason: 'Arena', sourceKey: `practice_${PRACTICE_CHALLENGES[0].id}` },
    ];

    const report = calculateAcademyPathwayProgress({
      progressMap,
      projectProgressMap,
      xpTransactions,
      projectLabItems: ALL_PROJECT_LAB_ITEMS,
      localCompletedKeys: ['zero_ex_zero-l1-01', 'bmap_ex_2'], // zero-l1-01 overlaps Firestore & must deduplicate
      leaderboardProfile: {
        uid: 'uid_test',
        displayName: 'Ada',
        avatarUrl: '',
        totalXp: 420,
        currentLevel: 'Builder',
        currentStreak: 4,
        longestStreak: 6,
        completedDaysCount: 2,
      },
    });

    // Zero: 1 unique lesson + 2 unique roadmap days = 3 / 46 -> 7%
    expect(report.byPathway.zero.completedCount).toBe(3);
    expect(report.byPathway.zero.totalCount).toBe(46);
    expect(report.byPathway.zero.percentage).toBe(Math.round((3 / 46) * 100));
    expect(report.byPathway.zero.status).toBe('in_progress');

    // Foundations: 2 completed + 0.67 partial days + 1 completed beginner mini project out of 16 -> ~23%
    expect(report.byPathway.foundations.completedCount).toBe(3);
    expect(report.byPathway.foundations.totalCount).toBe(16);
    expect(report.byPathway.foundations.percentage).toBe(Math.round((3.67 / 16) * 100));
    expect(report.byPathway.foundations.nextRecommendedDay).toBe(3);

    // 30-Day Max: 2.67 / 30 -> 9%
    expect(report.byPathway.max.completedCount).toBe(2);
    expect(report.byPathway.max.percentage).toBe(Math.round((2.67 / 30) * 100));
    expect(report.byPathway.max.nextRecommendedDay).toBe(3);

    // Advanced: 1 mastery + 1 practice = 2 / 16 -> 13%
    expect(report.byPathway.advanced.completedCount).toBe(2);
    expect(report.byPathway.advanced.percentage).toBe(
      Math.round((2 / (PYTHON_MASTERY_TOPICS.length + PRACTICE_CHALLENGES.length)) * 100)
    );

    // Project Lab: 1 submitted + 1 in-progress (2/3 milestones = 0.667) out of 17 -> ~10%
    expect(report.byPathway.projects.completedCount).toBe(1);
    expect(report.byPathway.projects.status).toBe('in_progress');
    expect(report.byPathway.projects.percentage).toBeGreaterThanOrEqual(9);

    // Summary stats
    expect(report.summary.pathwaysStarted).toBe(5);
    expect(report.summary.pathwaysCompleted).toBe(0);
    expect(report.summary.totalXp).toBe(420);
    expect(report.summary.currentStreak).toBe(4);
  });

  it('reaches exact 100% completion across all 5 pathways without double-counting units', () => {
    const progressMap: Record<number, UserProgress> = {};
    for (let d = 1; d <= 30; d += 1) {
      progressMap[d] = makeDayProgress(d, 'completed', 100);
    }

    const projectProgressMap: Record<string, ProjectProgressRecord> = {};
    for (const p of ALL_PROJECT_LAB_ITEMS) {
      projectProgressMap[p.id] = makeProjectProgress(p.id, 'approved', ['m1', 'm2', 'm3']);
    }

    const xpTransactions: XpTransaction[] = [
      ...PYTHON_FROM_ZERO_LESSONS.map((l) => ({
        userId: 'uid_test',
        amount: l.xpReward,
        reason: l.title,
        sourceKey: `zero_ex_${l.id}`,
      })),
      ...BEGINNER_ROADMAP_30.map((d) => ({
        userId: 'uid_test',
        amount: d.xpReward,
        reason: d.title,
        sourceKey: `bmap_ex_${d.day}`,
      })),
      ...PYTHON_MASTERY_TOPICS.map((t) => ({
        userId: 'uid_test',
        amount: t.xpReward,
        reason: t.title,
        sourceKey: `mastery_${t.id}`,
      })),
      ...PRACTICE_CHALLENGES.map((c) => ({
        userId: 'uid_test',
        amount: c.xpReward,
        reason: c.title,
        sourceKey: `practice_${c.id}`,
      })),
    ];

    const report = calculateAcademyPathwayProgress({
      progressMap,
      projectProgressMap,
      xpTransactions,
      projectLabItems: ALL_PROJECT_LAB_ITEMS,
      certificate: {
        userId: 'uid_test',
        studentName: 'Ada',
        courseTitle: '30 Days of Python — Code Quest',
        certificateNumber: 'PY30-ADA-2026',
      },
    });

    expect(report.summary.overallPercentage).toBe(100);
    expect(report.summary.pathwaysStarted).toBe(5);
    expect(report.summary.pathwaysCompleted).toBe(5);
    expect(report.summary.hasCertificate).toBe(true);
    expect(report.byPathway.max.certificateEarned).toBe(true);

    // Unique modules = 16 zero + 30 roadmap + 30 max + 9 mastery + 7 arena + 17 projects = 109
    expect(report.summary.overallTotalUnits).toBe(109);
    expect(report.summary.overallCompletedUnits).toBe(109);

    for (const key of ['zero', 'foundations', 'max', 'advanced', 'projects'] as const) {
      expect(report.byPathway[key].percentage).toBe(100);
      expect(report.byPathway[key].status).toBe('completed');
    }
  });
});

describe('fetchFirestoreAcademyProgress', () => {
  beforeEach(() => {
    mockGetDocs.mockReset();
    mockGetDoc.mockReset();
    mockHandleFirestoreError.mockClear();
  });

  it('fetches student progress with one-shot getDocs/getDoc queries and returns unified pathway percentages', async () => {
    mockGetDocs.mockImplementation(async (q: { __collection: string }) => {
      if (q.__collection === 'userProgress') {
        return {
          docs: [
            { id: 'u1_day_1', data: () => makeDayProgress(1, 'completed', 100) },
            { id: 'u1_day_2', data: () => makeDayProgress(2, 'completed', 100) },
          ],
        };
      }
      if (q.__collection === 'projectProgress') {
        return {
          docs: [
            {
              id: 'u1_mini-number-guessing-engine',
              data: () =>
                makeProjectProgress('mini-number-guessing-engine', 'approved', ['m1', 'm2', 'm3']),
            },
          ],
        };
      }
      if (q.__collection === 'xpTransactions') {
        return {
          docs: [
            {
              id: 'u1_zero_ex_zero-l1-01',
              data: () => ({
                userId: 'u1',
                amount: 40,
                reason: 'Lesson 1',
                sourceKey: 'zero_ex_zero-l1-01',
              }),
            },
            {
              id: 'u1_mastery_1',
              data: () => ({
                userId: 'u1',
                amount: 60,
                reason: 'Mastery',
                sourceKey: `mastery_${PYTHON_MASTERY_TOPICS[0].id}`,
              }),
            },
          ],
        };
      }
      return { docs: [] };
    });

    mockGetDoc.mockImplementation(async (ref: { __doc: string }) => {
      if (ref.__doc === 'leaderboard/u1') {
        return {
          exists: () => true,
          id: 'u1',
          data: () => ({
            uid: 'u1',
            displayName: 'Grace',
            avatarUrl: '',
            totalXp: 350,
            currentLevel: 'Builder',
            currentStreak: 5,
            longestStreak: 5,
            completedDaysCount: 2,
          }),
        };
      }
      if (ref.__doc === 'finalProjects/u1') {
        return { exists: () => false, id: 'u1', data: () => null };
      }
      if (ref.__doc === 'certificates/u1_python30') {
        return { exists: () => false, id: 'u1_python30', data: () => null };
      }
      return { exists: () => false, id: '', data: () => null };
    });

    const report = await fetchFirestoreAcademyProgress('u1', ALL_PROJECT_LAB_ITEMS);

    expect(mockGetDocs).toHaveBeenCalledTimes(3);
    expect(mockGetDoc).toHaveBeenCalledTimes(3);
    expect(report.byPathway.zero.completedCount).toBe(1);
    expect(report.byPathway.foundations.completedCount).toBe(3); // 2 days + 1 beginner mini project
    expect(report.byPathway.max.completedCount).toBe(2);
    expect(report.byPathway.advanced.completedCount).toBe(1);
    expect(report.byPathway.projects.completedCount).toBe(1);
    expect(report.summary.totalXp).toBe(350);
    expect(report.summary.currentStreak).toBe(5);
  });

  it('forwards Firestore errors through handleFirestoreError with structured operation metadata', async () => {
    const permErr = new Error('Missing or insufficient permissions.');
    mockGetDocs.mockRejectedValueOnce(permErr);
    mockGetDocs.mockResolvedValue({ docs: [] });
    mockGetDoc.mockResolvedValue({ exists: () => false, id: '', data: () => null });

    await expect(fetchFirestoreAcademyProgress('u1', ALL_PROJECT_LAB_ITEMS)).rejects.toThrow(
      'Missing or insufficient permissions.'
    );
    expect(mockHandleFirestoreError).toHaveBeenCalledWith(permErr, 'list', 'userProgress');
  });
});

