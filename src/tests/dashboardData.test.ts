import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BASE_CURRICULUM } from '../data/curriculum';

const {
  mockGetDocOfflineAware,
  mockGetDocsOfflineAware,
  mockHandleFirestoreError,
  mockEnsureDashboardHistory,
  mockRefreshStudentData,
} = vi.hoisted(() => ({
  mockGetDocOfflineAware: vi.fn(),
  mockGetDocsOfflineAware: vi.fn(),
  mockHandleFirestoreError: vi.fn(),
  mockEnsureDashboardHistory: vi.fn().mockResolvedValue(undefined),
  mockRefreshStudentData: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('firebase/firestore', () => ({
  collection: (_db: unknown, name: string) => ({ __collection: name }),
  doc: (_db: unknown, col: string, id: string) => ({ __path: `${col}/${id}` }),
  limit: (n: number) => ({ __limit: n }),
  query: (ref: { __collection: string }, ...constraints: unknown[]) => ({
    __collection: ref.__collection,
    constraints,
  }),
  where: (field: string, op: string, val: unknown) => ({ field, op, val }),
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
  getDocOfflineAware: (...args: unknown[]) => mockGetDocOfflineAware(...args),
  getDocsOfflineAware: (...args: unknown[]) => mockGetDocsOfflineAware(...args),
  handleFirestoreError: (...args: unknown[]) => mockHandleFirestoreError(...args),
}));

vi.mock('../context/AppContext', () => ({
  useApp: () => ({
    firebaseUser: { uid: 'student-1', email: 'student@example.com' },
    signIn: vi.fn(),
    account: {
      uid: 'student-1',
      fullName: 'Ada Lovelace',
      email: 'student@example.com',
      avatarUrl: '',
      role: 'student',
      dailyGoalXp: 150,
    },
    myLeaderboard: {
      uid: 'student-1',
      displayName: 'Ada Lovelace',
      avatarUrl: '',
      totalXp: 480,
      currentLevel: 'Python Explorer',
      currentStreak: 4,
      longestStreak: 7,
      completedDaysCount: 3,
    },
    curriculum: BASE_CURRICULUM,
    progressMap: {
      1: {
        userId: 'student-1',
        dayNumber: 1,
        lessonRead: true,
        challengePassed: true,
        quizPassed: true,
        quizBestScore: 100,
        completionPercentage: 100,
        status: 'completed',
        bookmarked: true,
      },
    },
    isDayUnlocked: () => true,
    openDay: vi.fn(),
    setActiveView: vi.fn(),
    achievements: [{ userId: 'student-1', achievementKey: 'first_mission', unlockedAt: '2026-11-28T00:00:00Z' }],
    xpTransactions: [
      { id: 'tx-old', userId: 'student-1', sourceKey: 'd1', amount: 50, reason: 'Older Lesson', createdAt: '2026-11-20T10:00:00Z' },
      { id: 'tx-new', userId: 'student-1', sourceKey: 'd2', amount: 75, reason: 'Newest Challenge', createdAt: '2026-11-29T10:00:00Z' },
    ],
    quizAttempts: [
      { id: 'q1', userId: 'student-1', dayNumber: 1, score: 90, totalQuestions: 5, passed: true, createdAt: '2026-11-29T09:00:00Z' },
    ],
    codingSubmissions: [
      {
        id: 's1',
        userId: 'student-1',
        dayNumber: 1,
        exerciseTitle: 'Hello Python',
        submittedCode: 'print("hi")',
        executionStatus: 'passed',
        output: 'hi',
        createdAt: '2026-11-29T09:30:00Z',
      },
    ],
    dailyActivities: [],
    projectProgressMap: {},
    todayXp: 75,
    announcements: [],
    updateProfileSettings: vi.fn(),
    studentSyncing: false,
    lastSyncedAt: Date.now(),
    isOnline: true,
    ensureDashboardHistory: mockEnsureDashboardHistory,
    refreshStudentData: mockRefreshStudentData,
  }),
}));

import { fetchDashboardStaticSnapshot, sortByNewest, toEpochMs } from '../hooks/useDashboardData';
import { DashboardView } from '../views/DashboardView';

describe('DashboardView one-shot getDoc/getDocs optimization', () => {
  beforeEach(() => {
    mockGetDocOfflineAware.mockReset();
    mockGetDocsOfflineAware.mockReset();
    mockHandleFirestoreError.mockReset();
  });

  it('fetches static dashboard user data with one-shot getDoc/getDocs queries and zero onSnapshot listeners', async () => {
    mockGetDocOfflineAware.mockImplementation(async (ref: { __path: string }) => {
      if (ref.__path === 'users/u1') {
        return {
          exists: () => true,
          id: 'u1',
          data: () => ({ uid: 'u1', fullName: 'Grace Hopper', email: 'grace@example.com', role: 'student', dailyGoalXp: 200, avatarUrl: '' }),
        };
      }
      if (ref.__path === 'leaderboard/u1') {
        return {
          exists: () => true,
          id: 'u1',
          data: () => ({ uid: 'u1', displayName: 'Grace Hopper', totalXp: 600, currentStreak: 5, longestStreak: 9, completedDaysCount: 4, currentLevel: 'Python Explorer', avatarUrl: '' }),
        };
      }
      return { exists: () => false, id: 'none', data: () => undefined };
    });

    mockGetDocsOfflineAware.mockImplementation(async (q: { __collection: string }) => {
      if (q.__collection === 'userProgress') {
        return {
          docs: [
            { id: 'u1_1', data: () => ({ userId: 'u1', dayNumber: 1, status: 'completed', bookmarked: true }) },
          ],
        };
      }
      if (q.__collection === 'xpTransactions') {
        return {
          docs: [
            { id: 'tx1', data: () => ({ userId: 'u1', sourceKey: 'a', amount: 40, reason: 'First', createdAt: { seconds: 1700000000 } }) },
            { id: 'tx2', data: () => ({ userId: 'u1', sourceKey: 'b', amount: 60, reason: 'Second', createdAt: { seconds: 1700005000 } }) },
          ],
        };
      }
      return { docs: [] };
    });

    const snapshot = await fetchDashboardStaticSnapshot('u1');

    expect(mockGetDocOfflineAware).toHaveBeenCalledTimes(4);
    expect(mockGetDocsOfflineAware).toHaveBeenCalledTimes(7);
    expect(snapshot.account?.fullName).toBe('Grace Hopper');
    expect(snapshot.leaderboard?.totalXp).toBe(600);
    expect(snapshot.progressMap[1]?.status).toBe('completed');
    expect(snapshot.xpTransactions[0].reason).toBe('Second');
    expect(snapshot.xpTransactions[1].reason).toBe('First');
  });

  it('reports permission errors through structured handleFirestoreError without crashing partial dashboard loads', async () => {
    mockGetDocOfflineAware.mockRejectedValue(new Error('Missing or insufficient permissions'));
    mockGetDocsOfflineAware.mockResolvedValue({ docs: [] });

    const snapshot = await fetchDashboardStaticSnapshot('u2');

    expect(snapshot.account).toBeNull();
    expect(mockHandleFirestoreError).toHaveBeenCalled();
  });

  it('sorts heterogeneous Firestore timestamp shapes newest-first', () => {
    const items = [
      { id: 'iso-old', createdAt: '2026-01-01T00:00:00Z' },
      { id: 'ts-new', createdAt: { toMillis: () => Date.parse('2026-11-30T12:00:00Z') } },
      { id: 'sec-mid', createdAt: { seconds: Math.floor(Date.parse('2026-06-01T00:00:00Z') / 1000) } },
    ];
    const sorted = sortByNewest(items);
    expect(sorted.map((x) => x.id)).toEqual(['ts-new', 'sec-mid', 'iso-old']);
    expect(toEpochMs(undefined)).toBe(0);
  });

  it('renders DashboardView with sorted recent activity and student profile metrics', () => {
    const html = renderToStaticMarkup(React.createElement(DashboardView));
    expect(html).toContain('Ada Lovelace');
    expect(html).toContain('480 XP');
    expect(html).toContain('Newest Challenge');
    expect(html).toContain('Hello Python');
    expect(html.indexOf('Newest Challenge')).toBeLessThan(html.indexOf('Older Lesson'));
  });
});
