import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { collection, doc, limit, query, where } from 'firebase/firestore';
import { useApp } from '../context/AppContext';
import { getLevelForXp } from '../data/curriculum';
import {
  db,
  getDocOfflineAware,
  getDocsOfflineAware,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  calculateDailyStreakSummary,
  type DailyStreakSummary,
} from '../lib/dailyStreak';
import type {
  CertificateRecord,
  CodingSubmission,
  DailyActivity,
  FinalProjectRecord,
  LeaderboardProfile,
  LessonDay,
  LevelInfo,
  ProjectProgressRecord,
  QuizAttempt,
  UserAccount,
  UserAchievement,
  UserProgress,
  XpTransaction,
} from '../types';

export interface DashboardStaticSnapshot {
  account: UserAccount | null;
  leaderboard: LeaderboardProfile | null;
  progressMap: Record<number, UserProgress>;
  projectProgressMap: Record<string, ProjectProgressRecord>;
  finalProject: FinalProjectRecord | null;
  certificate: CertificateRecord | null;
  achievements: UserAchievement[];
  xpTransactions: XpTransaction[];
  quizAttempts: QuizAttempt[];
  codingSubmissions: CodingSubmission[];
  dailyActivities: DailyActivity[];
  fetchedAt: number;
}

const REFRESH_COOLDOWN_MS = 10_000;

/**
 * Extracts a numeric epoch timestamp from Firestore Timestamp, serialized { seconds }, Date, number, or ISO string.
 */
export function toEpochMs(value: unknown): number {
  if (!value) return 0;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (typeof value === 'object') {
    const maybeTs = value as { toMillis?: () => number; seconds?: number; nanoseconds?: number };
    if (typeof maybeTs.toMillis === 'function') {
      return maybeTs.toMillis();
    }
    if (typeof maybeTs.seconds === 'number') {
      return maybeTs.seconds * 1000 + Math.floor((maybeTs.nanoseconds || 0) / 1e6);
    }
  }
  return 0;
}

/**
 * Sorts dashboard activity records newest-first client-side so Firestore queries
 * require zero composite indexes and minimal read overhead.
 */
export function sortByNewest<T extends { createdAt?: unknown }>(items: T[]): T[] {
  if (items.length <= 1) return items;
  return [...items].sort((a, b) => toEpochMs(b.createdAt) - toEpochMs(a.createdAt));
}

function logPermissionFailure(
  result: PromiseSettledResult<unknown>,
  operationType: OperationType,
  path: string
): void {
  if (result.status !== 'rejected') return;
  const msg = result.reason instanceof Error ? result.reason.message : String(result.reason);
  if (msg.toLowerCase().includes('permission')) {
    try {
      handleFirestoreError(result.reason, operationType, path);
    } catch {
      // handleFirestoreError already emitted structured FirestoreErrorInfo JSON
    }
  }
}

/**
 * Performs optimized, one-shot `getDoc` and `getDocs` queries (zero `onSnapshot` listeners)
 * for static and low-churn user dashboard records with offline cache awareness.
 */
export async function fetchDashboardStaticSnapshot(uid: string): Promise<DashboardStaticSnapshot> {
  const [
    userSnap,
    lbSnap,
    progressSnap,
    projectProgressSnap,
    finalProjSnap,
    certSnap,
    achSnap,
    xpSnap,
    quizSnap,
    subSnap,
    dailySnap,
  ] = await Promise.allSettled([
    getDocOfflineAware(doc(db, 'users', uid)),
    getDocOfflineAware(doc(db, 'leaderboard', uid)),
    getDocsOfflineAware(query(collection(db, 'userProgress'), where('userId', '==', uid))),
    getDocsOfflineAware(query(collection(db, 'projectProgress'), where('userId', '==', uid))),
    getDocOfflineAware(doc(db, 'finalProjects', uid)),
    getDocOfflineAware(doc(db, 'certificates', `${uid}_python30`)),
    getDocsOfflineAware(query(collection(db, 'userAchievements'), where('userId', '==', uid))),
    getDocsOfflineAware(query(collection(db, 'xpTransactions'), where('userId', '==', uid), limit(250))),
    getDocsOfflineAware(query(collection(db, 'quizAttempts'), where('userId', '==', uid), limit(50))),
    getDocsOfflineAware(query(collection(db, 'codingSubmissions'), where('userId', '==', uid), limit(50))),
    getDocsOfflineAware(query(collection(db, 'dailyActivity'), where('userId', '==', uid), limit(366))),
  ]);

  logPermissionFailure(userSnap, OperationType.GET, `users/${uid}`);
  logPermissionFailure(lbSnap, OperationType.GET, `leaderboard/${uid}`);
  logPermissionFailure(progressSnap, OperationType.LIST, 'userProgress');
  logPermissionFailure(projectProgressSnap, OperationType.LIST, 'projectProgress');
  logPermissionFailure(finalProjSnap, OperationType.GET, `finalProjects/${uid}`);
  logPermissionFailure(certSnap, OperationType.GET, `certificates/${uid}_python30`);
  logPermissionFailure(achSnap, OperationType.LIST, 'userAchievements');
  logPermissionFailure(xpSnap, OperationType.LIST, 'xpTransactions');
  logPermissionFailure(quizSnap, OperationType.LIST, 'quizAttempts');
  logPermissionFailure(subSnap, OperationType.LIST, 'codingSubmissions');
  logPermissionFailure(dailySnap, OperationType.LIST, 'dailyActivity');

  const progressMap: Record<number, UserProgress> = {};
  if (progressSnap.status === 'fulfilled') {
    progressSnap.value.docs.forEach((d) => {
      const rec = d.data() as UserProgress;
      progressMap[rec.dayNumber] = rec;
    });
  }

  const projectProgressMap: Record<string, ProjectProgressRecord> = {};
  if (projectProgressSnap.status === 'fulfilled') {
    projectProgressSnap.value.docs.forEach((d) => {
      const rec = { id: d.id, ...(d.data() as ProjectProgressRecord) };
      projectProgressMap[rec.projectId] = rec;
    });
  }

  const achievements =
    achSnap.status === 'fulfilled'
      ? achSnap.value.docs.map((d) => d.data() as UserAchievement)
      : [];
  const xpTransactions =
    xpSnap.status === 'fulfilled'
      ? sortByNewest(xpSnap.value.docs.map((d) => ({ id: d.id, ...(d.data() as XpTransaction) })))
      : [];
  const quizAttempts =
    quizSnap.status === 'fulfilled'
      ? sortByNewest(quizSnap.value.docs.map((d) => ({ id: d.id, ...(d.data() as QuizAttempt) })))
      : [];
  const codingSubmissions =
    subSnap.status === 'fulfilled'
      ? sortByNewest(subSnap.value.docs.map((d) => ({ id: d.id, ...(d.data() as CodingSubmission) })))
      : [];
  const dailyActivities =
    dailySnap.status === 'fulfilled'
      ? dailySnap.value.docs.map((d) => d.data() as DailyActivity)
      : [];

  return {
    account:
      userSnap.status === 'fulfilled' && userSnap.value.exists()
        ? (userSnap.value.data() as UserAccount)
        : null,
    leaderboard:
      lbSnap.status === 'fulfilled' && lbSnap.value.exists()
        ? (lbSnap.value.data() as LeaderboardProfile)
        : null,
    progressMap,
    projectProgressMap,
    finalProject:
      finalProjSnap.status === 'fulfilled' && finalProjSnap.value.exists()
        ? (finalProjSnap.value.data() as FinalProjectRecord)
        : null,
    certificate:
      certSnap.status === 'fulfilled' && certSnap.value.exists()
        ? { id: certSnap.value.id, ...(certSnap.value.data() as CertificateRecord) }
        : null,
    achievements,
    xpTransactions,
    quizAttempts,
    codingSubmissions,
    dailyActivities,
    fetchedAt: Date.now(),
  };
}

export interface UseDashboardDataResult {
  totalXp: number;
  levelInfo: LevelInfo;
  levelProgressPct: number;
  dailyGoal: number;
  dailyGoalPct: number;
  completedDays: number;
  bookmarkedDays: LessonDay[];
  recommendedDay: LessonDay;
  unlockedKeySet: Set<string>;
  recentXpTransactions: XpTransaction[];
  recentQuizAttempts: QuizAttempt[];
  recentCodingSubmissions: CodingSubmission[];
  isHydratingHistory: boolean;
  lastSyncedLabel: string | null;
  streakSummary: DailyStreakSummary;
  claimStreakBonus: (sourceKey: string, reason: string, xpAmount: number) => Promise<number>;
  refreshDashboard: () => Promise<void>;
}

/**
 * Dashboard-focused data hook backed exclusively by cache-first, deduplicated
 * one-shot `getDoc`/`getDocs` queries (zero `onSnapshot` listeners).
 */
export function useDashboardData(): UseDashboardDataResult {
  const {
    firebaseUser,
    account,
    myLeaderboard,
    curriculum,
    progressMap,
    isDayUnlocked,
    achievements,
    xpTransactions,
    quizAttempts,
    codingSubmissions,
    dailyActivities,
    todayXp,
    studentSyncing,
    lastSyncedAt,
    isOnline,
    ensureDashboardHistory,
    refreshStudentData,
    awardBonusXp,
  } = useApp();

  const [historyReady, setHistoryReady] = useState(
    () =>
      achievements.length > 0 ||
      xpTransactions.length > 0 ||
      quizAttempts.length > 0 ||
      codingSubmissions.length > 0
  );
  const lastManualRefreshRef = useRef<number>(0);

  // One-shot, cache-first hydration when DashboardView mounts (no onSnapshot listener)
  useEffect(() => {
    if (!firebaseUser) {
      setHistoryReady(false);
      return;
    }
    let active = true;
    void ensureDashboardHistory(false).finally(() => {
      if (active) setHistoryReady(true);
    });
    return () => {
      active = false;
    };
  }, [firebaseUser, ensureDashboardHistory]);

  // Manual one-shot refresh guarded against offline state and rapid double-clicks
  const refreshDashboard = useCallback(async () => {
    if (!firebaseUser || !isOnline) return;
    const now = Date.now();
    if (now - lastManualRefreshRef.current < REFRESH_COOLDOWN_MS) return;
    lastManualRefreshRef.current = now;
    await refreshStudentData(true);
    setHistoryReady(true);
  }, [firebaseUser, isOnline, refreshStudentData]);

  const totalXp = myLeaderboard?.totalXp ?? 0;
  const levelInfo = useMemo(() => getLevelForXp(totalXp), [totalXp]);
  const dailyGoal = account?.dailyGoalXp || 150;
  const dailyGoalPct = Math.min(100, Math.round((todayXp / dailyGoal) * 100));
  const levelProgressPct = levelInfo.nextXp
    ? Math.min(
        100,
        Math.round(((totalXp - levelInfo.minXp) / (levelInfo.nextXp - levelInfo.minXp)) * 100)
      )
    : 100;

  const completedDays = useMemo(
    () => Object.values(progressMap).filter((p) => p.status === 'completed').length,
    [progressMap]
  );

  const bookmarkedDays = useMemo(
    () => curriculum.filter((d) => progressMap[d.dayNumber]?.bookmarked),
    [curriculum, progressMap]
  );

  const recommendedDay = useMemo(() => {
    for (const day of curriculum) {
      if (progressMap[day.dayNumber]?.status !== 'completed' && isDayUnlocked(day.dayNumber)) {
        return day;
      }
    }
    return curriculum[curriculum.length - 1];
  }, [curriculum, progressMap, isDayUnlocked]);

  const unlockedKeySet = useMemo(
    () => new Set(achievements.map((a) => a.achievementKey)),
    [achievements]
  );

  const recentXpTransactions = useMemo(
    () => sortByNewest(xpTransactions).slice(0, 8),
    [xpTransactions]
  );

  const recentQuizAttempts = useMemo(
    () => sortByNewest(quizAttempts).slice(0, 6),
    [quizAttempts]
  );

  const recentCodingSubmissions = useMemo(
    () => sortByNewest(codingSubmissions).slice(0, 6),
    [codingSubmissions]
  );

  const isHydratingHistory = Boolean(firebaseUser && !historyReady && studentSyncing);

  const lastSyncedLabel = useMemo(() => {
    if (!lastSyncedAt) return null;
    try {
      return new Date(lastSyncedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return null;
    }
  }, [lastSyncedAt]);

  const streakSummary = useMemo(
    () =>
      calculateDailyStreakSummary({
        dailyActivities,
        xpTransactions,
        progressMap,
        leaderboard: myLeaderboard,
      }),
    [dailyActivities, xpTransactions, progressMap, myLeaderboard]
  );

  const claimStreakBonus = useCallback(
    async (sourceKey: string, reason: string, xpAmount: number): Promise<number> => {
      return awardBonusXp(sourceKey, reason, xpAmount, {
        enforceSingleClaim: true,
        countAsDailyActivity: false,
      });
    },
    [awardBonusXp]
  );

  return {
    totalXp,
    levelInfo,
    levelProgressPct,
    dailyGoal,
    dailyGoalPct,
    completedDays,
    bookmarkedDays,
    recommendedDay,
    unlockedKeySet,
    recentXpTransactions,
    recentQuizAttempts,
    recentCodingSubmissions,
    isHydratingHistory,
    lastSyncedLabel,
    streakSummary,
    claimStreakBonus,
    refreshDashboard,
  };
}
