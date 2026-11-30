import type { User as FirebaseUser } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { ACHIEVEMENTS_CATALOG, getLevelForXp } from '../data/curriculum';
import type {
  AccountType,
  CourseConfig,
  DailyActivity,
  ExerciseTierKey,
  FinalProjectRecord,
  LeaderboardProfile,
  ProjectProgressRecord,
  PublicCertificateRecord,
  UserAccount,
  UserProgress,
} from '../types';
import { BOOTSTRAPPED_ADMIN_EMAIL, db, handleFirestoreError, OperationType } from './firebase';
import { requestVerifiedXpReceipt } from './serverGraderClient';

// ── Pure Deterministic Helpers (exported for Vitest unit tests) ──────────────

export function getTodayDateString(baseDate = new Date()): string {
  const y = baseDate.getFullYear();
  const m = String(baseDate.getMonth() + 1).padStart(2, '0');
  const d = String(baseDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateString(baseDate = new Date()): string {
  const d = new Date(baseDate);
  d.setDate(d.getDate() - 1);
  return getTodayDateString(d);
}

export function getIsoWeekKey(date = new Date()): string {
  const tmp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getMonthKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function sanitizeExternalUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (!/^https?:\/\//i.test(trimmed)) return '';
  return trimmed.slice(0, 400);
}

export function formatCertificateNumber(uid: string, year = new Date().getFullYear()): string {
  const clean = uid.replace(/[^A-Za-z0-9]/g, '').slice(0, 6).toUpperCase().padEnd(6, 'X');
  return `PY30-${clean}-${year}`;
}

export function computeCompletion(lessonRead: boolean, challengePassed: boolean, quizPassed: boolean) {
  let pct = 0;
  if (lessonRead) pct += 30;
  if (challengePassed) pct += 40;
  if (quizPassed) pct += 30;
  const status = pct >= 100 ? 'completed' : pct > 0 ? 'in_progress' : 'not_started';
  return { pct, status } as const;
}

export function computeStreakUpdate(params: {
  previousStreak: number;
  previousLongest: number;
  hadActivityToday: boolean;
  hadActivityYesterday: boolean;
}): { currentStreak: number; longestStreak: number } {
  let currentStreak = params.previousStreak;
  if (!params.hadActivityToday) {
    currentStreak = params.hadActivityYesterday ? Math.max(1, currentStreak + 1) : 1;
  } else if (currentStreak === 0) {
    currentStreak = 1;
  }
  const longestStreak = Math.max(params.previousLongest, currentStreak);
  return { currentStreak, longestStreak };
}

export function computeQuizScore(correctCount: number, totalQuestions: number, passingScore = 60) {
  if (totalQuestions <= 0) return { percentage: 0, passed: false };
  const boundedCorrect = Math.max(0, Math.min(totalQuestions, correctCount));
  const percentage = Math.round((boundedCorrect / totalQuestions) * 100);
  return { percentage, passed: percentage >= passingScore };
}

export function computePeriodXpUpdate(
  prevLb: LeaderboardProfile | null,
  xpDelta: number,
  now = new Date()
) {
  const currentWeek = getIsoWeekKey(now);
  const currentMonth = getMonthKey(now);
  const baseWeekly = prevLb?.periodWeek === currentWeek ? prevLb.weeklyXp ?? 0 : 0;
  const baseMonthly = prevLb?.periodMonth === currentMonth ? prevLb.monthlyXp ?? 0 : 0;

  return {
    weeklyXp: Math.min(25000, baseWeekly + xpDelta),
    monthlyXp: Math.min(50000, baseMonthly + xpDelta),
    periodWeek: currentWeek,
    periodMonth: currentMonth,
  };
}

// ── User Bootstrap ───────────────────────────────────────────────────────────

export async function ensureUserBootstrap(
  firebaseUser: FirebaseUser,
  options?: { accountType?: AccountType; cohortTag?: string }
): Promise<UserAccount> {
  const uid = firebaseUser.uid;
  const userRef = doc(db, 'users', uid);
  const lbRef = doc(db, 'leaderboard', uid);

  const isBootstrappedAdmin =
    firebaseUser.emailVerified && firebaseUser.email === BOOTSTRAPPED_ADMIN_EMAIL;
  const displayName = (
    firebaseUser.displayName ||
    firebaseUser.email?.split('@')[0] ||
    'Python Explorer'
  ).slice(0, 120);
  const avatarUrl = (firebaseUser.photoURL || '').slice(0, 500);
  const email = (firebaseUser.email || '').slice(0, 200);
  const resolvedAccountType: AccountType | undefined = options?.accountType;
  const resolvedCohortTag = options?.cohortTag ? options.cohortTag.slice(0, 60) : undefined;

  try {
    const userSnap = await getDoc(userRef);
    let account: UserAccount;

    if (!userSnap.exists()) {
      account = {
        uid,
        fullName: displayName,
        email,
        avatarUrl,
        role: isBootstrappedAdmin ? 'admin' : 'student',
        dailyGoalXp: 150,
        ...(resolvedAccountType ? { accountType: resolvedAccountType } : {}),
        ...(resolvedCohortTag ? { cohortTag: resolvedCohortTag } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, account);
    } else {
      account = userSnap.data() as UserAccount;
      if (isBootstrappedAdmin && account.role !== 'admin') {
        await updateDoc(userRef, { role: 'admin', updatedAt: serverTimestamp() });
        account = { ...account, role: 'admin' };
      }
    }

    const lbSnap = await getDoc(lbRef);
    if (!lbSnap.exists()) {
      const lbDoc: LeaderboardProfile = {
        uid,
        displayName: account.fullName.slice(0, 120),
        avatarUrl: account.avatarUrl.slice(0, 500),
        totalXp: 0,
        weeklyXp: 0,
        monthlyXp: 0,
        periodWeek: getIsoWeekKey(),
        periodMonth: getMonthKey(),
        currentLevel: 'Beginner',
        currentStreak: 0,
        longestStreak: 0,
        completedDaysCount: 0,
        ...(account.accountType ? { accountType: account.accountType } : {}),
        ...(account.cohortTag ? { cohortTag: account.cohortTag } : {}),
        updatedAt: serverTimestamp(),
      };
      await setDoc(lbRef, lbDoc);
    }

    return account;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }
}

export function buildDefaultProgress(userId: string, dayNumber: number): UserProgress {
  return {
    userId,
    dayNumber,
    lessonRead: false,
    challengePassed: false,
    tier1Passed: false,
    tier2Passed: false,
    tier3Passed: false,
    quizPassed: false,
    quizBestScore: 0,
    completionPercentage: 0,
    status: 'not_started',
    bookmarked: false,
    notes: '',
    xpLessonAwarded: false,
    xpChallengeAwarded: false,
    xpQuizAwarded: false,
    updatedAt: serverTimestamp(),
  };
}

export interface ProgressMutationResult {
  xpAwarded: number;
  dayJustCompleted: boolean;
  newTotalXp: number;
  newLevel: string;
}

/**
 * Atomic transactional progress + XP award engine for 30-day Learning Path.
 * Supports multi-tier challenges (tier1, tier2, tier3) and prevents duplicate XP farming.
 */
export async function recordMissionActivity(params: {
  uid: string;
  dayNumber: number;
  activity: 'lesson' | 'challenge' | 'quiz' | ExerciseTierKey;
  xpAmount: number;
  quizScore?: number;
  courseConfig: CourseConfig;
  allProgressMap: Record<number, UserProgress>;
  dailyActivities: DailyActivity[];
}): Promise<ProgressMutationResult> {
  const { uid, dayNumber, activity, xpAmount, quizScore, courseConfig, allProgressMap, dailyActivities } = params;
  const progressId = `${uid}_day_${dayNumber}`;
  const today = getTodayDateString();
  const yesterday = getYesterdayDateString();
  const activityId = `${uid}_${today}`;

  const progressRef = doc(db, 'userProgress', progressId);
  const lbRef = doc(db, 'leaderboard', uid);
  const dailyRef = doc(db, 'dailyActivity', activityId);

  const sourceKey = `day_${dayNumber}_${activity}`;
  const requestedBoundedXp = Math.max(1, Math.min(500, Math.round(xpAmount)));
  const serverReceipt = await requestVerifiedXpReceipt({
    sourceKey,
    requestedXp: requestedBoundedXp,
    allowReplay: false,
  });
  const boundedXp = serverReceipt.amount ? Math.min(requestedBoundedXp, serverReceipt.amount) : requestedBoundedXp;
  const deterministicTxId = `${uid}_${sourceKey}`;
  const txRef = doc(db, 'xpTransactions', deterministicTxId);

  try {
    return await runTransaction(db, async (tx) => {
      const [progSnap, lbSnap, dailySnap, existingTxSnap] = await Promise.all([
        tx.get(progressRef),
        tx.get(lbRef),
        tx.get(dailyRef),
        tx.get(txRef),
      ]);

      const prevProg: UserProgress = progSnap.exists()
        ? (progSnap.data() as UserProgress)
        : buildDefaultProgress(uid, dayNumber);

      const wasCompleted = prevProg.status === 'completed';

      const alreadyAwarded =
        (activity === 'lesson' && prevProg.xpLessonAwarded) ||
        (activity === 'challenge' && prevProg.xpChallengeAwarded) ||
        (activity === 'quiz' && prevProg.xpQuizAwarded) ||
        (activity === 'tier1' && Boolean(prevProg.tier1Passed)) ||
        (activity === 'tier2' && Boolean(prevProg.tier2Passed)) ||
        (activity === 'tier3' && Boolean(prevProg.tier3Passed)) ||
        existingTxSnap.exists() ||
        Boolean(serverReceipt.duplicate);

      const shouldAwardXp = !alreadyAwarded && serverReceipt.approved;
      const xpToAward = shouldAwardXp ? boundedXp : 0;

      const isAnyChallenge =
        activity === 'challenge' || activity === 'tier1' || activity === 'tier2' || activity === 'tier3';

      const nextLessonRead = prevProg.lessonRead || activity === 'lesson';
      const nextChallengePassed = prevProg.challengePassed || isAnyChallenge;
      const nextQuizPassed = prevProg.quizPassed || activity === 'quiz';
      const nextBestScore =
        typeof quizScore === 'number'
          ? Math.max(prevProg.quizBestScore || 0, Math.min(100, Math.round(quizScore)))
          : prevProg.quizBestScore || 0;

      const { pct, status } = computeCompletion(nextLessonRead, nextChallengePassed, nextQuizPassed);
      const dayJustCompleted = !wasCompleted && status === 'completed';

      const nextProg: UserProgress = {
        userId: uid,
        dayNumber,
        lessonRead: nextLessonRead,
        challengePassed: nextChallengePassed,
        tier1Passed: Boolean(prevProg.tier1Passed) || activity === 'tier1' || activity === 'challenge',
        tier2Passed: Boolean(prevProg.tier2Passed) || activity === 'tier2',
        tier3Passed: Boolean(prevProg.tier3Passed) || activity === 'tier3',
        quizPassed: nextQuizPassed,
        quizBestScore: nextBestScore,
        completionPercentage: pct,
        status,
        bookmarked: prevProg.bookmarked || false,
        notes: (prevProg.notes || '').slice(0, 5000),
        xpLessonAwarded: prevProg.xpLessonAwarded || activity === 'lesson',
        xpChallengeAwarded: prevProg.xpChallengeAwarded || isAnyChallenge,
        xpQuizAwarded: prevProg.xpQuizAwarded || activity === 'quiz',
        updatedAt: serverTimestamp(),
      };

      tx.set(progressRef, nextProg);

      let completedDaysCount = Object.values(allProgressMap).filter(
        (p) => p.dayNumber !== dayNumber && p.status === 'completed'
      ).length;
      if (status === 'completed') completedDaysCount += 1;
      completedDaysCount = Math.min(30, completedDaysCount);

      const prevLb = lbSnap.exists() ? (lbSnap.data() as LeaderboardProfile) : null;
      const prevXp = prevLb?.totalXp ?? 0;
      const newTotalXp = Math.min(100000, prevXp + xpToAward);
      const newLevel = getLevelForXp(newTotalXp).name;
      const periodUpdate = computePeriodXpUpdate(prevLb, xpToAward);

      const hadActivityToday = dailySnap.exists();
      const hadActivityYesterday = dailyActivities.some(
        (a) => a.activityDate === yesterday && a.activitiesCompleted > 0
      );
      const { currentStreak, longestStreak } = computeStreakUpdate({
        previousStreak: prevLb?.currentStreak ?? 0,
        previousLongest: prevLb?.longestStreak ?? 0,
        hadActivityToday,
        hadActivityYesterday,
      });

      if (lbSnap.exists()) {
        tx.update(lbRef, {
          totalXp: newTotalXp,
          ...periodUpdate,
          currentLevel: newLevel,
          currentStreak,
          longestStreak,
          completedDaysCount,
          ...(shouldAwardXp ? { lastTxId: deterministicTxId } : {}),
          updatedAt: serverTimestamp(),
        });
      }

      if (shouldAwardXp) {
        const reasonMap: Record<typeof activity, string> = {
          lesson: `Completed Day ${dayNumber} Lesson Briefing`,
          challenge: `Solved Day ${dayNumber} Python Challenge`,
          tier1: `Solved Day ${dayNumber} · Level 1 Beginner Challenge`,
          tier2: `Solved Day ${dayNumber} · Level 2 Intermediate Challenge`,
          tier3: `Solved Day ${dayNumber} · Level 3 Advanced Challenge`,
          quiz: `Passed Day ${dayNumber} Knowledge Quiz`,
        };

        tx.set(txRef, {
          userId: uid,
          amount: xpToAward,
          reason: reasonMap[activity].slice(0, 240),
          sourceKey,
          ...(serverReceipt.verificationHash ? { verificationHash: serverReceipt.verificationHash } : {}),
          verifiedByServer: Boolean(serverReceipt.verifiedByServer),
          createdAt: serverTimestamp(),
        });
      }

      const prevDaily = dailySnap.exists() ? (dailySnap.data() as DailyActivity) : null;
      tx.set(dailyRef, {
        userId: uid,
        activityDate: today,
        xpEarned: Math.min(5000, (prevDaily?.xpEarned ?? 0) + xpToAward),
        activitiesCompleted: Math.min(200, (prevDaily?.activitiesCompleted ?? 0) + 1),
        updatedAt: serverTimestamp(),
      });

      return {
        xpAwarded: xpToAward,
        dayJustCompleted,
        newTotalXp,
        newLevel,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `userProgress/${progressId}`);
  }
}

/**
 * Atomic standalone XP award for Practice Arena, Project Lab, and Python Mastery tasks.
 * Uses deterministic transaction ID to guarantee idempotent single-claim XP.
 */
export async function awardStandaloneXp(params: {
  uid: string;
  sourceKey: string;
  reason: string;
  xpAmount: number;
  dailyActivities: DailyActivity[];
  allowReplay?: boolean;
  countAsDailyActivity?: boolean;
}): Promise<{ xpAwarded: number; newTotalXp: number; newLevel: string }> {
  const {
    uid,
    sourceKey,
    reason,
    xpAmount,
    dailyActivities,
    allowReplay = false,
    countAsDailyActivity = true,
  } = params;
  const cleanKey = sourceKey.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
  const txId = `${uid}_${cleanKey}`;
  const today = getTodayDateString();
  const yesterday = getYesterdayDateString();

  const txRef = doc(db, 'xpTransactions', txId);
  const lbRef = doc(db, 'leaderboard', uid);
  const dailyRef = doc(db, 'dailyActivity', `${uid}_${today}`);
  const requestedBoundedXp = Math.max(1, Math.min(500, Math.round(xpAmount)));
  const serverReceipt = await requestVerifiedXpReceipt({
    sourceKey: cleanKey,
    requestedXp: requestedBoundedXp,
    allowReplay: false,
  });
  const boundedXp = serverReceipt.amount ? Math.min(requestedBoundedXp, serverReceipt.amount) : requestedBoundedXp;

  try {
    return await runTransaction(db, async (tx) => {
      const [txSnap, lbSnap, dailySnap] = await Promise.all([
        tx.get(txRef),
        tx.get(lbRef),
        tx.get(dailyRef),
      ]);

      const prevLb = lbSnap.exists() ? (lbSnap.data() as LeaderboardProfile) : null;
      const prevXp = prevLb?.totalXp ?? 0;

      if (txSnap.exists() || serverReceipt.duplicate || !serverReceipt.approved) {
        return {
          xpAwarded: 0,
          newTotalXp: prevXp,
          newLevel: getLevelForXp(prevXp).name,
        };
      }

      const newTotalXp = Math.min(100000, prevXp + boundedXp);
      const newLevel = getLevelForXp(newTotalXp).name;
      const periodUpdate = computePeriodXpUpdate(prevLb, boundedXp);

      const hadActivityToday = dailySnap.exists();
      const hadActivityYesterday = dailyActivities.some(
        (a) => a.activityDate === yesterday && a.activitiesCompleted > 0
      );
      const { currentStreak, longestStreak } = countAsDailyActivity
        ? computeStreakUpdate({
            previousStreak: prevLb?.currentStreak ?? 0,
            previousLongest: prevLb?.longestStreak ?? 0,
            hadActivityToday,
            hadActivityYesterday,
          })
        : {
            currentStreak: prevLb?.currentStreak ?? 0,
            longestStreak: prevLb?.longestStreak ?? 0,
          };

      tx.set(txRef, {
        userId: uid,
        amount: boundedXp,
        reason: reason.slice(0, 240),
        sourceKey: cleanKey,
        ...(serverReceipt.verificationHash ? { verificationHash: serverReceipt.verificationHash } : {}),
        verifiedByServer: Boolean(serverReceipt.verifiedByServer),
        createdAt: serverTimestamp(),
      });

      if (lbSnap.exists()) {
        tx.update(lbRef, {
          totalXp: newTotalXp,
          ...periodUpdate,
          currentLevel: newLevel,
          currentStreak,
          longestStreak,
          lastTxId: txId,
          updatedAt: serverTimestamp(),
        });
      }

      if (countAsDailyActivity) {
        const prevDaily = dailySnap.exists() ? (dailySnap.data() as DailyActivity) : null;
        tx.set(dailyRef, {
          userId: uid,
          activityDate: today,
          xpEarned: Math.min(5000, (prevDaily?.xpEarned ?? 0) + boundedXp),
          activitiesCompleted: Math.min(200, (prevDaily?.activitiesCompleted ?? 0) + 1),
          updatedAt: serverTimestamp(),
        });
      }

      return { xpAwarded: boundedXp, newTotalXp, newLevel };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `xpTransactions/${txId}`);
  }
}

export async function checkAndUnlockAchievements(params: {
  uid: string;
  progressMap: Record<number, UserProgress>;
  unlockedKeys: Set<string>;
  currentStreak: number;
  totalXp: number;
  hasSubmittedCapstone: boolean;
}): Promise<string[]> {
  const { uid, progressMap, unlockedKeys, currentStreak, totalXp, hasSubmittedCapstone } = params;
  const list = Object.values(progressMap);
  const completedCount = list.filter((p) => p.status === 'completed').length;
  const challengesPassed = list.filter((p) => p.challengePassed).length;
  const perfectQuizzes = list.filter((p) => p.quizBestScore === 100).length;
  const fundamentalsDone = [1, 2, 3, 4].every((d) => progressMap[d]?.status === 'completed');

  const eligible: Record<string, boolean> = {
    first_mission: completedCount >= 1,
    first_program: challengesPassed >= 1,
    python_explorer: fundamentalsDone || totalXp >= 350,
    seven_day_streak: currentStreak >= 7,
    challenge_champion: challengesPassed >= 10,
    quiz_ace: perfectQuizzes >= 3,
    capstone_builder: hasSubmittedCapstone,
    python_master: completedCount >= 30,
  };

  const newlyUnlocked: string[] = [];

  for (const def of ACHIEVEMENTS_CATALOG) {
    if (!eligible[def.key] || unlockedKeys.has(def.key)) continue;

    const uaId = `${uid}_${def.key}`;
    const uaRef = doc(db, 'userAchievements', uaId);
    const achTxId = `${uid}_ach_${def.key}`;
    const txRef = doc(db, 'xpTransactions', achTxId);
    const lbRef = doc(db, 'leaderboard', uid);

    try {
      const achReceipt =
        def.xpReward > 0
          ? await requestVerifiedXpReceipt({ sourceKey: `ach_${def.key}`, requestedXp: def.xpReward })
          : { approved: true, verifiedByServer: false };

      await runTransaction(db, async (tx) => {
        const [uaSnap, lbSnap, existingTxSnap] = await Promise.all([tx.get(uaRef), tx.get(lbRef), tx.get(txRef)]);
        if (uaSnap.exists()) return;

        tx.set(uaRef, {
          userId: uid,
          achievementKey: def.key,
          name: def.name,
          description: def.description,
          xpReward: def.xpReward,
          unlockedAt: serverTimestamp(),
        });

        if (def.xpReward > 0 && !existingTxSnap.exists() && achReceipt.approved && !achReceipt.duplicate) {
          tx.set(txRef, {
            userId: uid,
            amount: def.xpReward,
            reason: `Unlocked Achievement: ${def.name}`,
            sourceKey: `ach_${def.key}`,
            ...(achReceipt.verificationHash ? { verificationHash: achReceipt.verificationHash } : {}),
            verifiedByServer: Boolean(achReceipt.verifiedByServer),
            createdAt: serverTimestamp(),
          });

          if (lbSnap.exists()) {
            const lb = lbSnap.data() as LeaderboardProfile;
            const updatedXp = Math.min(100000, (lb.totalXp ?? 0) + def.xpReward);
            const periodUpdate = computePeriodXpUpdate(lb, def.xpReward);
            tx.update(lbRef, {
              totalXp: updatedXp,
              ...periodUpdate,
              currentLevel: getLevelForXp(updatedXp).name,
              lastTxId: achTxId,
              updatedAt: serverTimestamp(),
            });
          }
        }
      });
      newlyUnlocked.push(def.name);
    } catch (err) {
      console.error(`Failed unlocking achievement ${def.key}:`, err);
    }
  }

  return newlyUnlocked;
}

export async function toggleLessonBookmark(
  uid: string,
  dayNumber: number,
  currentProgress?: UserProgress
): Promise<boolean> {
  const progressId = `${uid}_day_${dayNumber}`;
  const ref = doc(db, 'userProgress', progressId);
  const nextBookmarked = !(currentProgress?.bookmarked ?? false);
  try {
    if (!currentProgress) {
      await setDoc(ref, {
        ...buildDefaultProgress(uid, dayNumber),
        bookmarked: nextBookmarked,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        bookmarked: nextBookmarked,
        updatedAt: serverTimestamp(),
      });
    }
    return nextBookmarked;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `userProgress/${progressId}`);
  }
}

export async function saveLessonNotes(
  uid: string,
  dayNumber: number,
  notes: string,
  currentProgress?: UserProgress
): Promise<void> {
  const progressId = `${uid}_day_${dayNumber}`;
  const ref = doc(db, 'userProgress', progressId);
  const sanitized = notes.slice(0, 5000);
  try {
    if (!currentProgress) {
      await setDoc(ref, {
        ...buildDefaultProgress(uid, dayNumber),
        notes: sanitized,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        notes: sanitized,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `userProgress/${progressId}`);
  }
}

export async function saveCodeDraft(uid: string, scopeKey: string, code: string): Promise<void> {
  const cleanScope = scopeKey.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
  const draftId = `${uid}_${cleanScope}`;
  try {
    await setDoc(doc(db, 'codeDrafts', draftId), {
      userId: uid,
      scopeKey: cleanScope,
      code: code.slice(0, 25000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Could not sync draft to Firestore:', err);
  }
}

export async function loadCodeDraft(uid: string, scopeKey: string): Promise<string | null> {
  const cleanScope = scopeKey.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
  const draftId = `${uid}_${cleanScope}`;
  try {
    const snap = await getDoc(doc(db, 'codeDrafts', draftId));
    if (snap.exists()) {
      const data = snap.data();
      if (typeof data.code === 'string') return data.code;
    }
  } catch {
    // Fallback to localStorage draft handled by editor
  }
  return null;
}

export async function saveQuizAttemptRecord(params: {
  uid: string;
  dayNumber: number;
  score: number;
  totalQuestions: number;
  passed: boolean;
}) {
  try {
    await addDoc(collection(db, 'quizAttempts'), {
      userId: params.uid,
      dayNumber: params.dayNumber,
      score: Math.max(0, Math.min(100, Math.round(params.score))),
      totalQuestions: params.totalQuestions,
      passed: params.passed,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'quizAttempts');
  }
}

export async function saveCodingSubmissionRecord(params: {
  uid: string;
  dayNumber: number;
  exerciseTitle: string;
  submittedCode: string;
  executionStatus: 'passed' | 'failed' | 'error';
  output: string;
}) {
  try {
    await addDoc(collection(db, 'codingSubmissions'), {
      userId: params.uid,
      dayNumber: params.dayNumber,
      exerciseTitle: params.exerciseTitle.slice(0, 200),
      submittedCode: params.submittedCode.slice(0, 12000),
      executionStatus: params.executionStatus,
      output: params.output.slice(0, 6000),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'codingSubmissions');
  }
}

export async function saveFinalProjectSubmission(params: {
  uid: string;
  studentName: string;
  projectTitle: string;
  submittedCode: string;
  repoUrl: string;
  notes: string;
  status: 'draft' | 'submitted';
  existing?: FinalProjectRecord | null;
}) {
  const ref = doc(db, 'finalProjects', params.uid);
  const safeRepoUrl = sanitizeExternalUrl(params.repoUrl);
  try {
    if (!params.existing) {
      await setDoc(ref, {
        userId: params.uid,
        studentName: params.studentName.slice(0, 120),
        projectTitle: params.projectTitle.slice(0, 180),
        submittedCode: params.submittedCode.slice(0, 20000),
        repoUrl: safeRepoUrl,
        notes: params.notes.slice(0, 4000),
        status: params.status,
        score: 0,
        feedback: '',
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        studentName: params.studentName.slice(0, 120),
        projectTitle: params.projectTitle.slice(0, 180),
        submittedCode: params.submittedCode.slice(0, 20000),
        repoUrl: safeRepoUrl,
        notes: params.notes.slice(0, 4000),
        status: params.status,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `finalProjects/${params.uid}`);
  }
}

export async function saveProjectLabProgress(params: {
  uid: string;
  studentName: string;
  projectId: string;
  projectTitle: string;
  completedMilestones: string[];
  totalMilestones?: number;
  submittedCode: string;
  repoUrl: string;
  notes: string;
  status: 'in_progress' | 'submitted';
  existing?: ProjectProgressRecord | null;
}) {
  const docId = `${params.uid}_${params.projectId}`;
  const ref = doc(db, 'projectProgress', docId);
  const safeRepoUrl = sanitizeExternalUrl(params.repoUrl);
  const safeMilestones = params.completedMilestones.slice(0, 20);
  const totalMs = Math.max(1, params.totalMilestones ?? Math.max(3, safeMilestones.length));
  const completionPercentage =
    params.status === 'submitted'
      ? 100
      : Math.min(100, Math.round((safeMilestones.length / totalMs) * 100));

  try {
    if (!params.existing) {
      await setDoc(ref, {
        userId: params.uid,
        studentName: params.studentName.slice(0, 120),
        projectId: params.projectId.slice(0, 100),
        projectTitle: params.projectTitle.slice(0, 180),
        completedMilestones: safeMilestones,
        completionPercentage,
        submittedCode: params.submittedCode.slice(0, 20000),
        repoUrl: safeRepoUrl,
        notes: params.notes.slice(0, 3000),
        status: params.status,
        score: 0,
        feedback: '',
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        studentName: params.studentName.slice(0, 120),
        projectTitle: params.projectTitle.slice(0, 180),
        completedMilestones: safeMilestones,
        completionPercentage,
        submittedCode: params.submittedCode.slice(0, 20000),
        repoUrl: safeRepoUrl,
        notes: params.notes.slice(0, 3000),
        status: params.existing.status === 'approved' ? 'approved' : params.status,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `projectProgress/${docId}`);
  }
}

export async function issueCourseCertificate(
  uid: string,
  studentName: string,
  serverSeal?: { verificationHash: string; verifiedByServer: boolean } | null
) {
  const certId = `${uid}_python30`;
  const ref = doc(db, 'certificates', certId);
  const cleanName = studentName.slice(0, 120);
  const courseTitle = '30 Days of Python — Code Quest';
  const issuedDateLabel = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const existing = await getDoc(ref);
  if (existing.exists()) {
    const data = existing.data();
    // Backfill public verification entry if missing
    if (data.certificateNumber) {
      const pubRef = doc(db, 'publicCertificates', data.certificateNumber);
      const pubSnap = await getDoc(pubRef).catch(() => null);
      if (pubSnap && !pubSnap.exists()) {
        await setDoc(pubRef, {
          certificateNumber: data.certificateNumber,
          userId: uid,
          studentName: String(data.studentName || cleanName).slice(0, 120),
          courseTitle: String(data.courseTitle || courseTitle).slice(0, 180),
          issuedDateLabel,
          verificationHash: String(data.verificationHash || serverSeal?.verificationHash || '').slice(0, 128),
          verifiedByServer: Boolean(data.verifiedByServer || serverSeal?.verifiedByServer),
          issuedAt: serverTimestamp(),
          status: 'valid',
        }).catch(() => undefined);
      }
    }
    return data;
  }

  const certNum = formatCertificateNumber(uid);
  const verificationHash = (serverSeal?.verificationHash || '').slice(0, 128);
  const verifiedByServer = Boolean(serverSeal?.verifiedByServer && verificationHash.length >= 16);

  const record = {
    userId: uid,
    studentName: cleanName,
    courseTitle,
    certificateNumber: certNum,
    verificationHash,
    verifiedByServer,
    issuedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, record);
    await setDoc(doc(db, 'publicCertificates', certNum), {
      certificateNumber: certNum,
      userId: uid,
      studentName: cleanName,
      courseTitle,
      issuedDateLabel,
      verificationHash,
      verifiedByServer,
      issuedAt: serverTimestamp(),
      status: 'valid',
    });
    return record;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `certificates/${certId}`);
  }
}

export async function verifyPublicCertificate(
  certificateNumber: string
): Promise<PublicCertificateRecord | null> {
  const cleaned = certificateNumber.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (!cleaned || cleaned.length < 6) return null;
  try {
    const snap = await getDoc(doc(db, 'publicCertificates', cleaned));
    if (!snap.exists()) return null;
    return snap.data() as PublicCertificateRecord;
  } catch {
    return null;
  }
}
