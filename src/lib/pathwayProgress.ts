import { collection, doc, getDoc, getDocs, limit, query, where } from 'firebase/firestore';
import { BEGINNER_ROADMAP_30 } from '../data/beginnerRoadmap30';
import { PRACTICE_CHALLENGES } from '../data/practiceArena';
import { ALL_PROJECT_LAB_ITEMS } from '../data/projectLab';
import { PYTHON_FROM_ZERO_LESSONS } from '../data/pythonFromZero';
import { PYTHON_MASTERY_TOPICS } from '../data/pythonMastery';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  CertificateRecord,
  FinalProjectRecord,
  LeaderboardProfile,
  ProgressStatus,
  ProjectLabItem,
  ProjectProgressRecord,
  UserProgress,
  XpTransaction,
} from '../types';

export type AcademyPathwayId = 'zero' | 'foundations' | 'max' | 'advanced' | 'projects';

export const LOCAL_ZERO_PROGRESS_STORAGE_KEY = 'cq_zero_completed_v1';
const FOUNDATIONS_DAY_COUNT = 12;
const MAX_CHALLENGE_DAY_COUNT = 30;

export interface PathwayBreakdownItem {
  label: string;
  completed: number;
  total: number;
  percentage: number;
}

export interface PathwayProgressMetrics {
  pathwayId: AcademyPathwayId;
  completedCount: number;
  totalCount: number;
  percentage: number;
  status: ProgressStatus;
  progressLabel: string;
  breakdown: PathwayBreakdownItem[];
  nextRecommendedDay?: number;
  certificateEarned?: boolean;
}

export interface AcademyProgressSummary {
  overallPercentage: number;
  overallCompletedUnits: number;
  overallTotalUnits: number;
  pathwaysStarted: number;
  pathwaysCompleted: number;
  totalPathways: number;
  totalXp: number;
  currentStreak: number;
  zeroLessonsDone: number;
  beginnerRoadmapDone: number;
  foundationsDaysDone: number;
  maxCompletedDays: number;
  masteryDone: number;
  practiceDone: number;
  projectsCompleted: number;
  totalProjects: number;
  miniProjectsCount: number;
  pblProjectsCount: number;
  beginnerMiniProjectsCount: number;
  hasCertificate: boolean;
  finalProjectStatus: 'not_started' | 'draft' | 'submitted' | 'approved';
}

export interface UnifiedAcademyProgressReport {
  byPathway: Record<AcademyPathwayId, PathwayProgressMetrics>;
  summary: AcademyProgressSummary;
}

export interface AcademyProgressInput {
  progressMap: Record<number, UserProgress>;
  projectProgressMap: Record<string, ProjectProgressRecord>;
  xpTransactions: XpTransaction[];
  projectLabItems?: ProjectLabItem[];
  finalProject?: FinalProjectRecord | null;
  certificate?: CertificateRecord | null;
  leaderboardProfile?: LeaderboardProfile | null;
  localCompletedKeys?: Iterable<string>;
}

/**
 * Reads locally saved Python From Zero / Beginner Roadmap completion keys
 * so signed-out learners still see live pathway progress alongside synced Firestore records.
 */
export function readLocalZeroCompletedKeys(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_ZERO_PROGRESS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function clampPercentage(numerator: number, denominator: number): number {
  if (denominator <= 0 || numerator <= 0) return 0;
  return Math.min(100, Math.round((numerator / denominator) * 100));
}

function resolveStatus(completedCount: number, totalCount: number, hasPartialProgress: boolean): ProgressStatus {
  if (totalCount > 0 && completedCount >= totalCount) return 'completed';
  if (completedCount > 0 || hasPartialProgress) return 'in_progress';
  return 'not_started';
}

function getDayProgressFraction(entry?: UserProgress): number {
  if (!entry) return 0;
  if (entry.status === 'completed') return 1;
  if (typeof entry.completionPercentage === 'number' && entry.completionPercentage > 0) {
    return Math.min(0.99, Math.max(0, entry.completionPercentage / 100));
  }
  let parts = 0;
  if (entry.lessonRead) parts += 1;
  if (entry.challengePassed || entry.tier1Passed || entry.tier2Passed || entry.tier3Passed) parts += 1;
  if (entry.quizPassed) parts += 1;
  return parts > 0 ? Math.min(0.99, parts / 3) : 0;
}

function getProjectProgressFraction(project: ProjectLabItem, record?: ProjectProgressRecord): number {
  if (!record) return 0;
  if (record.status === 'submitted' || record.status === 'approved') return 1;
  if (typeof record.completionPercentage === 'number' && record.completionPercentage > 0) {
    return Math.min(0.95, Math.max(0, record.completionPercentage / 100));
  }
  const milestoneTotal = project.milestones?.length || 0;
  const milestoneDone = Array.isArray(record.completedMilestones) ? record.completedMilestones.length : 0;
  if (milestoneTotal > 0 && milestoneDone > 0) {
    return Math.min(0.95, milestoneDone / milestoneTotal);
  }
  return record.status === 'in_progress' ? 0.15 : 0;
}

function findNextUncompletedDay(progressMap: Record<number, UserProgress>, maxDay: number): number {
  for (let day = 1; day <= maxDay; day += 1) {
    if (progressMap[day]?.status !== 'completed') {
      return day;
    }
  }
  return maxDay;
}

/**
 * Pure unified progress calculator for all 5 Code Quest Python Academy pathways:
 * 1. Python From Zero (8-Level Course + 30-Day Beginner Roadmap)
 * 2. Python Foundations (Core Days 1–12 + Beginner Mini Projects)
 * 3. Python 30-Day Max (All 30 Flagship Days + Capstone / Certificate)
 * 4. Python Advanced (Python Mastery Library + Practice Arena Drills)
 * 5. Python Project Lab (Project-Based Learning + Python Mini Projects)
 */
export function calculateAcademyPathwayProgress(
  input: AcademyProgressInput
): UnifiedAcademyProgressReport {
  const {
    progressMap,
    projectProgressMap,
    xpTransactions,
    projectLabItems = ALL_PROJECT_LAB_ITEMS,
    finalProject = null,
    certificate = null,
    leaderboardProfile = null,
    localCompletedKeys,
  } = input;

  // Merge Firestore xpTransaction sourceKeys with optional local completion keys
  const completedKeys = new Set<string>();
  for (const tx of xpTransactions) {
    if (tx?.sourceKey) completedKeys.add(tx.sourceKey);
  }
  if (localCompletedKeys) {
    for (const key of localCompletedKeys) {
      if (typeof key === 'string' && key) completedKeys.add(key);
    }
  }

  // -------------------------------------------------------
  // Pathway 01: Python From Zero (16 lessons + 30 roadmap days)
  // -------------------------------------------------------
  const zeroLessonsTotal = PYTHON_FROM_ZERO_LESSONS.length;
  const zeroLessonsDone = PYTHON_FROM_ZERO_LESSONS.filter(
    (l) => completedKeys.has(`zero_ex_${l.id}`) || completedKeys.has(`zero_quiz_${l.id}`)
  ).length;

  const roadmapTotal = BEGINNER_ROADMAP_30.length;
  const beginnerRoadmapDone = BEGINNER_ROADMAP_30.filter(
    (d) => completedKeys.has(`bmap_ex_${d.day}`) || completedKeys.has(`bmap_quiz_${d.day}`)
  ).length;

  const zeroTotal = zeroLessonsTotal + roadmapTotal;
  const zeroCompleted = zeroLessonsDone + beginnerRoadmapDone;
  const zeroMetrics: PathwayProgressMetrics = {
    pathwayId: 'zero',
    completedCount: zeroCompleted,
    totalCount: zeroTotal,
    percentage: clampPercentage(zeroCompleted, zeroTotal),
    status: resolveStatus(zeroCompleted, zeroTotal, false),
    progressLabel: `${zeroCompleted} / ${zeroTotal} beginner milestones`,
    breakdown: [
      {
        label: '8-Level Course Lessons',
        completed: zeroLessonsDone,
        total: zeroLessonsTotal,
        percentage: clampPercentage(zeroLessonsDone, zeroLessonsTotal),
      },
      {
        label: '30-Day Beginner Roadmap',
        completed: beginnerRoadmapDone,
        total: roadmapTotal,
        percentage: clampPercentage(beginnerRoadmapDone, roadmapTotal),
      },
    ],
  };

  // -------------------------------------------------------
  // Project Lab partitioning (needed by Foundations & Project Lab)
  // -------------------------------------------------------
  const miniProjectsList = projectLabItems.filter((p) => p.collectionType === 'mini');
  const pblProjectsList = projectLabItems.filter((p) => p.collectionType !== 'mini');
  const beginnerMiniProjectsList = miniProjectsList.filter(
    (p) => p.beginnerTier === 'absolute_beginner' || p.beginnerTier === 'beginner'
  );

  const isSubmitted = (projectId: string): boolean => {
    const status = projectProgressMap[projectId]?.status;
    return status === 'submitted' || status === 'approved';
  };

  const miniProjectsDone = miniProjectsList.filter((p) => isSubmitted(p.id)).length;
  const pblProjectsDone = pblProjectsList.filter((p) => isSubmitted(p.id)).length;
  const beginnerMiniProjectsDone = beginnerMiniProjectsList.filter((p) => isSubmitted(p.id)).length;

  const miniProjectsWeighted = miniProjectsList.reduce(
    (acc, p) => acc + getProjectProgressFraction(p, projectProgressMap[p.id]),
    0
  );
  const pblProjectsWeighted = pblProjectsList.reduce(
    (acc, p) => acc + getProjectProgressFraction(p, projectProgressMap[p.id]),
    0
  );
  const beginnerMiniWeighted = beginnerMiniProjectsList.reduce(
    (acc, p) => acc + getProjectProgressFraction(p, projectProgressMap[p.id]),
    0
  );

  // -------------------------------------------------------
  // Pathway 02: Python Foundations (Core Days 1–12 + Beginner Mini Projects)
  // -------------------------------------------------------
  let foundationsDaysDone = 0;
  let foundationsDaysWeighted = 0;
  for (let day = 1; day <= FOUNDATIONS_DAY_COUNT; day += 1) {
    const entry = progressMap[day];
    if (entry?.status === 'completed') foundationsDaysDone += 1;
    foundationsDaysWeighted += getDayProgressFraction(entry);
  }

  const foundationsTotal = FOUNDATIONS_DAY_COUNT + beginnerMiniProjectsList.length;
  const foundationsCompleted = foundationsDaysDone + beginnerMiniProjectsDone;
  const foundationsWeighted = foundationsDaysWeighted + beginnerMiniWeighted;
  const foundationsMetrics: PathwayProgressMetrics = {
    pathwayId: 'foundations',
    completedCount: foundationsCompleted,
    totalCount: foundationsTotal,
    percentage: clampPercentage(foundationsWeighted, foundationsTotal),
    status: resolveStatus(foundationsCompleted, foundationsTotal, foundationsWeighted > 0),
    progressLabel: `${foundationsCompleted} / ${foundationsTotal} foundation units`,
    nextRecommendedDay: findNextUncompletedDay(progressMap, FOUNDATIONS_DAY_COUNT),
    breakdown: [
      {
        label: 'Core Foundation Days (1–12)',
        completed: foundationsDaysDone,
        total: FOUNDATIONS_DAY_COUNT,
        percentage: clampPercentage(foundationsDaysWeighted, FOUNDATIONS_DAY_COUNT),
      },
      {
        label: 'Beginner Mini Projects',
        completed: beginnerMiniProjectsDone,
        total: beginnerMiniProjectsList.length,
        percentage: clampPercentage(beginnerMiniWeighted, beginnerMiniProjectsList.length),
      },
    ],
  };

  // -------------------------------------------------------
  // Pathway 03: Python 30-Day Max (All 30 Flagship Days)
  // -------------------------------------------------------
  let maxCompletedDays = 0;
  let maxDaysWeighted = 0;
  for (let day = 1; day <= MAX_CHALLENGE_DAY_COUNT; day += 1) {
    const entry = progressMap[day];
    if (entry?.status === 'completed') maxCompletedDays += 1;
    maxDaysWeighted += getDayProgressFraction(entry);
  }

  const maxMetrics: PathwayProgressMetrics = {
    pathwayId: 'max',
    completedCount: maxCompletedDays,
    totalCount: MAX_CHALLENGE_DAY_COUNT,
    percentage: clampPercentage(maxDaysWeighted, MAX_CHALLENGE_DAY_COUNT),
    status: resolveStatus(maxCompletedDays, MAX_CHALLENGE_DAY_COUNT, maxDaysWeighted > 0),
    progressLabel: `${maxCompletedDays} / ${MAX_CHALLENGE_DAY_COUNT} challenge days completed`,
    nextRecommendedDay: findNextUncompletedDay(progressMap, MAX_CHALLENGE_DAY_COUNT),
    certificateEarned: Boolean(certificate),
    breakdown: [
      {
        label: 'Core & Intermediate Days',
        completed: maxCompletedDays,
        total: MAX_CHALLENGE_DAY_COUNT,
        percentage: clampPercentage(maxDaysWeighted, MAX_CHALLENGE_DAY_COUNT),
      },
      {
        label: 'Capstone Unlock Target',
        completed: Math.min(maxCompletedDays, MAX_CHALLENGE_DAY_COUNT),
        total: MAX_CHALLENGE_DAY_COUNT,
        percentage: clampPercentage(maxCompletedDays, MAX_CHALLENGE_DAY_COUNT),
      },
    ],
  };

  // -------------------------------------------------------
  // Pathway 04: Python Advanced (Mastery Guides + Practice Arena Drills)
  // -------------------------------------------------------
  const masteryTotal = PYTHON_MASTERY_TOPICS.length;
  const masteryDone = PYTHON_MASTERY_TOPICS.filter((t) =>
    completedKeys.has(`mastery_${t.id}`)
  ).length;

  const practiceTotal = PRACTICE_CHALLENGES.length;
  const practiceDone = PRACTICE_CHALLENGES.filter((c) =>
    completedKeys.has(`practice_${c.id}`)
  ).length;

  const advancedTotal = masteryTotal + practiceTotal;
  const advancedCompleted = masteryDone + practiceDone;
  const advancedMetrics: PathwayProgressMetrics = {
    pathwayId: 'advanced',
    completedCount: advancedCompleted,
    totalCount: advancedTotal,
    percentage: clampPercentage(advancedCompleted, advancedTotal),
    status: resolveStatus(advancedCompleted, advancedTotal, false),
    progressLabel: `${advancedCompleted} / ${advancedTotal} advanced modules`,
    breakdown: [
      {
        label: 'Python Mastery Guides',
        completed: masteryDone,
        total: masteryTotal,
        percentage: clampPercentage(masteryDone, masteryTotal),
      },
      {
        label: 'Practice Arena Drills',
        completed: practiceDone,
        total: practiceTotal,
        percentage: clampPercentage(practiceDone, practiceTotal),
      },
    ],
  };

  // -------------------------------------------------------
  // Pathway 05: Python Project Lab (PBL Systems + Python Mini Projects)
  // -------------------------------------------------------
  const projectsTotal = projectLabItems.length;
  const projectsCompleted = pblProjectsDone + miniProjectsDone;
  const projectsWeighted = pblProjectsWeighted + miniProjectsWeighted;
  const projectsMetrics: PathwayProgressMetrics = {
    pathwayId: 'projects',
    completedCount: projectsCompleted,
    totalCount: projectsTotal,
    percentage: clampPercentage(projectsWeighted, projectsTotal),
    status: resolveStatus(projectsCompleted, projectsTotal, projectsWeighted > 0),
    progressLabel: `${projectsCompleted} / ${projectsTotal} projects submitted`,
    breakdown: [
      {
        label: 'Project-Based Systems',
        completed: pblProjectsDone,
        total: pblProjectsList.length,
        percentage: clampPercentage(pblProjectsWeighted, pblProjectsList.length),
      },
      {
        label: 'Python Mini Projects',
        completed: miniProjectsDone,
        total: miniProjectsList.length,
        percentage: clampPercentage(miniProjectsWeighted, miniProjectsList.length),
      },
    ],
  };

  const byPathway: Record<AcademyPathwayId, PathwayProgressMetrics> = {
    zero: zeroMetrics,
    foundations: foundationsMetrics,
    max: maxMetrics,
    advanced: advancedMetrics,
    projects: projectsMetrics,
  };

  const allPathways = Object.values(byPathway);
  const pathwaysStarted = allPathways.filter((p) => p.status !== 'not_started').length;
  const pathwaysCompleted = allPathways.filter((p) => p.status === 'completed').length;

  // Aggregate unique Academy units (avoids double-counting Foundations inside 30-Day Max / Project Lab)
  const overallCompletedUnits =
    zeroCompleted + maxCompletedDays + advancedCompleted + projectsCompleted;
  const overallWeightedUnits =
    zeroCompleted + maxDaysWeighted + advancedCompleted + projectsWeighted;
  const overallTotalUnits =
    zeroTotal + MAX_CHALLENGE_DAY_COUNT + advancedTotal + projectsTotal;

  const summedTxXp = xpTransactions.reduce(
    (sum, tx) => sum + (typeof tx.amount === 'number' && tx.amount > 0 ? tx.amount : 0),
    0
  );
  const totalXp =
    typeof leaderboardProfile?.totalXp === 'number'
      ? Math.max(leaderboardProfile.totalXp, summedTxXp)
      : summedTxXp;

  return {
    byPathway,
    summary: {
      overallPercentage: clampPercentage(overallWeightedUnits, overallTotalUnits),
      overallCompletedUnits,
      overallTotalUnits,
      pathwaysStarted,
      pathwaysCompleted,
      totalPathways: allPathways.length,
      totalXp,
      currentStreak: leaderboardProfile?.currentStreak ?? 0,
      zeroLessonsDone,
      beginnerRoadmapDone,
      foundationsDaysDone,
      maxCompletedDays,
      masteryDone,
      practiceDone,
      projectsCompleted,
      totalProjects: projectsTotal,
      miniProjectsCount: miniProjectsList.length,
      pblProjectsCount: pblProjectsList.length,
      beginnerMiniProjectsCount: beginnerMiniProjectsList.length,
      hasCertificate: Boolean(certificate),
      finalProjectStatus: finalProject?.status ?? 'not_started',
    },
  };
}

/**
 * Performs one-shot Firestore reads (no real-time onSnapshot listeners) to compute
 * a fresh UnifiedAcademyProgressReport directly from a user's Firestore documents.
 */
export async function fetchFirestoreAcademyProgress(
  uid: string,
  projectLabItems: ProjectLabItem[] = ALL_PROJECT_LAB_ITEMS
): Promise<UnifiedAcademyProgressReport> {
  const safeList = async <T>(path: string, run: () => Promise<T>): Promise<T> => {
    try {
      return await run();
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      throw error;
    }
  };

  const safeGet = async <T>(path: string, run: () => Promise<T>): Promise<T> => {
    try {
      return await run();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
      throw error;
    }
  };

  const [progSnap, projectProgSnap, xpSnap, lbSnap, finalSnap, certSnap] = await Promise.all([
    safeList('userProgress', () =>
      getDocs(query(collection(db, 'userProgress'), where('userId', '==', uid)))
    ),
    safeList('projectProgress', () =>
      getDocs(query(collection(db, 'projectProgress'), where('userId', '==', uid)))
    ),
    safeList('xpTransactions', () =>
      getDocs(query(collection(db, 'xpTransactions'), where('userId', '==', uid), limit(250)))
    ),
    safeGet(`leaderboard/${uid}`, () => getDoc(doc(db, 'leaderboard', uid))),
    safeGet(`finalProjects/${uid}`, () => getDoc(doc(db, 'finalProjects', uid))),
    safeGet(`certificates/${uid}_python30`, () => getDoc(doc(db, 'certificates', `${uid}_python30`))),
  ]);

  const progressMap: Record<number, UserProgress> = {};
  progSnap.docs.forEach((d) => {
    const data = d.data() as UserProgress;
    progressMap[data.dayNumber] = data;
  });

  const projectProgressMap: Record<string, ProjectProgressRecord> = {};
  projectProgSnap.docs.forEach((d) => {
    const rec = { id: d.id, ...(d.data() as ProjectProgressRecord) };
    projectProgressMap[rec.projectId] = rec;
  });

  const xpTransactions: XpTransaction[] = xpSnap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<XpTransaction, 'id'>),
  }));

  const leaderboardProfile = lbSnap.exists() ? (lbSnap.data() as LeaderboardProfile) : null;
  const finalProject = finalSnap.exists() ? (finalSnap.data() as FinalProjectRecord) : null;
  const certificate = certSnap.exists()
    ? ({ id: certSnap.id, ...(certSnap.data() as CertificateRecord) } as CertificateRecord)
    : null;

  return calculateAcademyPathwayProgress({
    progressMap,
    projectProgressMap,
    xpTransactions,
    projectLabItems,
    finalProject,
    certificate,
    leaderboardProfile,
    localCompletedKeys: readLocalZeroCompletedKeys(),
  });
}
