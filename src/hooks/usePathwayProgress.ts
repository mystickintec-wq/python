import { useCallback, useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  calculateAcademyPathwayProgress,
  fetchFirestoreAcademyProgress,
  LOCAL_ZERO_PROGRESS_STORAGE_KEY,
  readLocalZeroCompletedKeys,
  type AcademyPathwayId,
  type AcademyProgressSummary,
  type PathwayProgressMetrics,
  type UnifiedAcademyProgressReport,
} from '../lib/pathwayProgress';

export interface UsePathwayProgressOptions {
  /**
   * When true, bypasses AppContext's cached student core/history on mount and executes
   * a fresh one-shot Firestore query via fetchFirestoreAcademyProgress(uid).
   * Defaults to false so AcademyHubView reuses AppContext's cache-first Firestore state
   * with zero redundant reads and zero real-time listeners.
   */
  fetchDirectly?: boolean;
}

export interface UsePathwayProgressResult {
  byPathway: Record<AcademyPathwayId, PathwayProgressMetrics>;
  percentages: Record<AcademyPathwayId, number>;
  overallPercentage: number;
  summary: AcademyProgressSummary;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  refresh: () => Promise<void>;
}

/**
 * Custom React hook that hydrates student progress from Firestore (one-shot, cache-first)
 * and calculates live completion percentages & breakdowns across all five Code Quest pathways:
 * - zero (Python From Zero)
 * - foundations (Python Foundations)
 * - max (Python 30-Day Max)
 * - advanced (Python Advanced)
 * - projects (Python Project Lab)
 */
export function usePathwayProgress(
  options: UsePathwayProgressOptions = {}
): UsePathwayProgressResult {
  const { fetchDirectly = false } = options;
  const {
    firebaseUser,
    progressMap,
    projectProgressMap,
    projectLabItems,
    xpTransactions,
    finalProject,
    certificate,
    myLeaderboard,
    studentSyncing,
    ensureDashboardHistory,
    refreshStudentData,
  } = useApp();

  const [localKeys, setLocalKeys] = useState<string[]>(() => readLocalZeroCompletedKeys());
  const [directReport, setDirectReport] = useState<UnifiedAcademyProgressReport | null>(null);
  const [fetching, setFetching] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Keep local Python From Zero / Beginner Roadmap keys in sync across browser tabs
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === LOCAL_ZERO_PROGRESS_STORAGE_KEY) {
        setLocalKeys(readLocalZeroCompletedKeys());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Hydrate Firestore activity history (or fetch directly) when signed in — zero onSnapshot listeners
  useEffect(() => {
    let active = true;

    if (!firebaseUser) {
      setDirectReport(null);
      setError(null);
      setFetching(false);
      return;
    }

    const hydrate = async () => {
      setFetching(true);
      setError(null);
      try {
        if (fetchDirectly) {
          const fresh = await fetchFirestoreAcademyProgress(firebaseUser.uid, projectLabItems);
          if (active) setDirectReport(fresh);
        } else {
          await ensureDashboardHistory(false);
        }
      } catch (err) {
        if (active) {
          const message =
            err instanceof Error ? err.message : 'Unable to load pathway progress from Firestore.';
          setError(message);
        }
      } finally {
        if (active) setFetching(false);
      }
    };

    void hydrate();
    return () => {
      active = false;
    };
  }, [firebaseUser, fetchDirectly, projectLabItems, ensureDashboardHistory]);

  // Manual force-refresh from Firestore (one-shot getDocs/getDoc, updates caches & local keys)
  const refresh = useCallback(async () => {
    setLocalKeys(readLocalZeroCompletedKeys());
    if (!firebaseUser) return;

    setFetching(true);
    setError(null);
    try {
      if (fetchDirectly) {
        const fresh = await fetchFirestoreAcademyProgress(firebaseUser.uid, projectLabItems);
        setDirectReport(fresh);
      } else {
        await refreshStudentData(true);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to refresh pathway progress from Firestore.';
      setError(message);
    } finally {
      setFetching(false);
    }
  }, [firebaseUser, fetchDirectly, projectLabItems, refreshStudentData]);

  const contextReport = useMemo<UnifiedAcademyProgressReport>(
    () =>
      calculateAcademyPathwayProgress({
        progressMap,
        projectProgressMap,
        xpTransactions,
        projectLabItems,
        finalProject,
        certificate,
        leaderboardProfile: myLeaderboard,
        localCompletedKeys: localKeys,
      }),
    [
      progressMap,
      projectProgressMap,
      xpTransactions,
      projectLabItems,
      finalProject,
      certificate,
      myLeaderboard,
      localKeys,
    ]
  );

  const activeReport = fetchDirectly && directReport ? directReport : contextReport;

  const percentages = useMemo<Record<AcademyPathwayId, number>>(
    () => ({
      zero: activeReport.byPathway.zero.percentage,
      foundations: activeReport.byPathway.foundations.percentage,
      max: activeReport.byPathway.max.percentage,
      advanced: activeReport.byPathway.advanced.percentage,
      projects: activeReport.byPathway.projects.percentage,
    }),
    [activeReport]
  );

  return {
    byPathway: activeReport.byPathway,
    percentages,
    overallPercentage: activeReport.summary.overallPercentage,
    summary: activeReport.summary,
    loading: fetching || studentSyncing,
    error,
    isAuthenticated: Boolean(firebaseUser),
    refresh,
  };
}
