import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockUseApp } = vi.hoisted(() => ({
  mockUseApp: vi.fn(),
}));

vi.mock('../context/AppContext', () => ({
  useApp: mockUseApp,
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
  handleFirestoreError: (err: unknown) => {
    throw err;
  },
}));

import { PRACTICE_CHALLENGES } from '../data/practiceArena';
import { ALL_PROJECT_LAB_ITEMS } from '../data/projectLab';
import { PYTHON_MASTERY_TOPICS } from '../data/pythonMastery';
import { usePathwayProgress, type UsePathwayProgressResult } from '../hooks/usePathwayProgress';
import { AcademyHubView } from '../views/AcademyHubView';

describe('usePathwayProgress custom React hook', () => {
  beforeEach(() => {
    mockUseApp.mockReset();
  });

  it('computes accurate completion percentages across all 5 pathways from Firestore-backed AppContext state', () => {
    mockUseApp.mockReturnValue({
      firebaseUser: { uid: 'uid_hook_1' },
      progressMap: {
        1: {
          userId: 'uid_hook_1',
          dayNumber: 1,
          lessonRead: true,
          challengePassed: true,
          quizPassed: true,
          quizBestScore: 100,
          completionPercentage: 100,
          status: 'completed',
          bookmarked: false,
          notes: '',
          xpLessonAwarded: true,
          xpChallengeAwarded: true,
          xpQuizAwarded: true,
        },
        2: {
          userId: 'uid_hook_1',
          dayNumber: 2,
          lessonRead: true,
          challengePassed: true,
          quizPassed: true,
          quizBestScore: 100,
          completionPercentage: 100,
          status: 'completed',
          bookmarked: false,
          notes: '',
          xpLessonAwarded: true,
          xpChallengeAwarded: true,
          xpQuizAwarded: true,
        },
        3: {
          userId: 'uid_hook_1',
          dayNumber: 3,
          lessonRead: true,
          challengePassed: true,
          quizPassed: true,
          quizBestScore: 90,
          completionPercentage: 100,
          status: 'completed',
          bookmarked: false,
          notes: '',
          xpLessonAwarded: true,
          xpChallengeAwarded: true,
          xpQuizAwarded: true,
        },
      },
      projectProgressMap: {
        'mini-number-guessing-engine': {
          userId: 'uid_hook_1',
          studentName: 'Ada',
          projectId: 'mini-number-guessing-engine',
          projectTitle: 'Number Guessing Engine',
          completedMilestones: ['m1', 'm2', 'm3'],
          submittedCode: '',
          repoUrl: '',
          notes: '',
          status: 'approved',
          score: 100,
          feedback: '',
        },
      },
      projectLabItems: ALL_PROJECT_LAB_ITEMS,
      xpTransactions: [
        { userId: 'uid_hook_1', amount: 40, reason: 'Zero L1', sourceKey: 'zero_ex_zero-l1-01' },
        { userId: 'uid_hook_1', amount: 35, reason: 'Roadmap D1', sourceKey: 'bmap_ex_1' },
        {
          userId: 'uid_hook_1',
          amount: 60,
          reason: 'Mastery 1',
          sourceKey: `mastery_${PYTHON_MASTERY_TOPICS[0].id}`,
        },
        {
          userId: 'uid_hook_1',
          amount: 50,
          reason: 'Practice 1',
          sourceKey: `practice_${PRACTICE_CHALLENGES[0].id}`,
        },
      ],
      finalProject: null,
      certificate: null,
      myLeaderboard: {
        uid: 'uid_hook_1',
        displayName: 'Ada',
        avatarUrl: '',
        totalXp: 510,
        currentLevel: 'Builder',
        currentStreak: 3,
        longestStreak: 5,
        completedDaysCount: 3,
      },
      studentSyncing: false,
      ensureDashboardHistory: vi.fn().mockResolvedValue(undefined),
      refreshStudentData: vi.fn().mockResolvedValue(undefined),
    });

    let captured: UsePathwayProgressResult | null = null;
    const Probe: React.FC = () => {
      captured = usePathwayProgress();
      return React.createElement('div', null, `${captured.summary.overallPercentage}%`);
    };

    const html = renderToStaticMarkup(React.createElement(Probe));
    expect(html).toContain('%');
    expect(captured).not.toBeNull();

    const result = captured!;
    expect(result.isAuthenticated).toBe(true);
    expect(result.loading).toBe(false);
    expect(result.error).toBeNull();
    expect(typeof result.refresh).toBe('function');

    // Verify all 5 pathway percentages
    expect(result.percentages.zero).toBe(Math.round((2 / 46) * 100)); // 4%
    expect(result.percentages.foundations).toBe(Math.round((4 / 16) * 100)); // 25% (3 days + 1 beginner mini project)
    expect(result.percentages.max).toBe(Math.round((3 / 30) * 100)); // 10%
    expect(result.percentages.advanced).toBe(
      Math.round((2 / (PYTHON_MASTERY_TOPICS.length + PRACTICE_CHALLENGES.length)) * 100)
    ); // 13%
    expect(result.percentages.projects).toBe(Math.round((1 / ALL_PROJECT_LAB_ITEMS.length) * 100)); // 6%

    expect(result.byPathway.max.nextRecommendedDay).toBe(4);
    expect(result.summary.totalXp).toBe(510);
    expect(result.summary.currentStreak).toBe(3);
  });

  it('returns clean 0% baseline percentages when signed out', () => {
    mockUseApp.mockReturnValue({
      firebaseUser: null,
      progressMap: {},
      projectProgressMap: {},
      projectLabItems: ALL_PROJECT_LAB_ITEMS,
      xpTransactions: [],
      finalProject: null,
      certificate: null,
      myLeaderboard: null,
      studentSyncing: false,
      ensureDashboardHistory: vi.fn().mockResolvedValue(undefined),
      refreshStudentData: vi.fn().mockResolvedValue(undefined),
    });

    let captured: UsePathwayProgressResult | null = null;
    const Probe: React.FC = () => {
      captured = usePathwayProgress();
      return React.createElement('div', null, `${captured.summary.overallPercentage}%`);
    };

    renderToStaticMarkup(React.createElement(Probe));
    const result = captured!;
    expect(result.isAuthenticated).toBe(false);
    expect(result.percentages).toEqual({
      zero: 0,
      foundations: 0,
      max: 0,
      advanced: 0,
      projects: 0,
    });
  });

  it('renders AcademyHubView responsive grid with all 5 pathways, difficulty badges, and progress bars', () => {
    mockUseApp.mockReturnValue({
      firebaseUser: null,
      setActiveView: vi.fn(),
      openDay: vi.fn(),
      progressMap: {},
      projectProgressMap: {},
      projectLabItems: ALL_PROJECT_LAB_ITEMS,
      xpTransactions: [],
      finalProject: null,
      certificate: null,
      myLeaderboard: null,
      studentSyncing: false,
      ensureDashboardHistory: vi.fn().mockResolvedValue(undefined),
      refreshStudentData: vi.fn().mockResolvedValue(undefined),
    });

    const html = renderToStaticMarkup(React.createElement(AcademyHubView));

    // All five distinct learning pathways present
    expect(html).toContain('Python From Zero');
    expect(html).toContain('Python Foundations');
    expect(html).toContain('Python 30-Day Max');
    expect(html).toContain('Python Advanced');
    expect(html).toContain('Python Project Lab');

    // Difficulty badges present for all tiers
    expect(html).toContain('Tier 1 · Absolute Beginner');
    expect(html).toContain('Tier 2 · Beginner');
    expect(html).toContain('Tier 3 · Intermediate');
    expect(html).toContain('Tier 4 · Advanced');
    expect(html).toContain('All Tiers · Beginner to Advanced');

    // Responsive grid container & 6 progress bars (1 overall + 5 pathway cards)
    expect(html).toContain('grid-cols-1 md:grid-cols-2 xl:grid-cols-6');
    const progressBarMatches = html.match(/role="progressbar"/g) || [];
    expect(progressBarMatches.length).toBe(6);
  });

  it('renders dynamic non-zero progress bar percentages in AcademyHubView for signed-in learners', () => {
    mockUseApp.mockReturnValue({
      firebaseUser: { uid: 'uid_signed_in' },
      setActiveView: vi.fn(),
      openDay: vi.fn(),
      progressMap: {
        1: {
          userId: 'uid_signed_in',
          dayNumber: 1,
          lessonRead: true,
          challengePassed: true,
          quizPassed: true,
          quizBestScore: 100,
          completionPercentage: 100,
          status: 'completed',
          bookmarked: false,
          notes: '',
          xpLessonAwarded: true,
          xpChallengeAwarded: true,
          xpQuizAwarded: true,
        },
        2: {
          userId: 'uid_signed_in',
          dayNumber: 2,
          lessonRead: true,
          challengePassed: true,
          quizPassed: true,
          quizBestScore: 100,
          completionPercentage: 100,
          status: 'completed',
          bookmarked: false,
          notes: '',
          xpLessonAwarded: true,
          xpChallengeAwarded: true,
          xpQuizAwarded: true,
        },
        3: {
          userId: 'uid_signed_in',
          dayNumber: 3,
          lessonRead: true,
          challengePassed: true,
          quizPassed: true,
          quizBestScore: 100,
          completionPercentage: 100,
          status: 'completed',
          bookmarked: false,
          notes: '',
          xpLessonAwarded: true,
          xpChallengeAwarded: true,
          xpQuizAwarded: true,
        },
      },
      projectProgressMap: {
        'mini-number-guessing-engine': {
          userId: 'uid_signed_in',
          studentName: 'Ada',
          projectId: 'mini-number-guessing-engine',
          projectTitle: 'Number Guessing Engine',
          completedMilestones: ['m1', 'm2', 'm3'],
          submittedCode: '',
          repoUrl: '',
          notes: '',
          status: 'approved',
          score: 100,
          feedback: '',
        },
      },
      projectLabItems: ALL_PROJECT_LAB_ITEMS,
      xpTransactions: [
        { userId: 'uid_signed_in', amount: 40, reason: 'Zero L1', sourceKey: 'zero_ex_zero-l1-01' },
      ],
      finalProject: null,
      certificate: null,
      myLeaderboard: {
        uid: 'uid_signed_in',
        displayName: 'Ada',
        avatarUrl: '',
        totalXp: 400,
        currentLevel: 'Builder',
        currentStreak: 3,
        longestStreak: 3,
        completedDaysCount: 3,
      },
      studentSyncing: false,
      ensureDashboardHistory: vi.fn().mockResolvedValue(undefined),
      refreshStudentData: vi.fn().mockResolvedValue(undefined),
    });

    const html = renderToStaticMarkup(React.createElement(AcademyHubView));
    // Foundations = 4/16 = 25%, 30-Day Max = 3/30 = 10%
    expect(html).toContain('aria-valuenow="25"');
    expect(html).toContain('aria-valuenow="10"');
    expect(html).toContain('width:25%');
    expect(html).toContain('width:10%');
  });
});
