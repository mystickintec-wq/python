import { getTodayDateString } from './gamification';
import type {
  DailyActivity,
  LeaderboardProfile,
  UserProgress,
  XpTransaction,
} from '../types';

export const STREAK_BONUS_SOURCE_PREFIX = 'streak_bonus_';
export const DAILY_STREAK_BONUS_XP = 15;

export interface StreakMilestoneDefinition {
  days: number;
  label: string;
  xpReward: number;
  sourceKey: string;
}

export const STREAK_BONUS_TIERS: readonly StreakMilestoneDefinition[] = [
  { days: 3, label: '3-Day Spark', xpReward: 50, sourceKey: 'streak_bonus_3d' },
  { days: 7, label: '7-Day Rhythm', xpReward: 125, sourceKey: 'streak_bonus_7d' },
  { days: 14, label: '14-Day Momentum', xpReward: 250, sourceKey: 'streak_bonus_14d' },
  { days: 30, label: '30-Day Code Master', xpReward: 500, sourceKey: 'streak_bonus_30d' },
] as const;

export interface StreakDaySlot {
  dateStr: string;
  weekdayLabel: string;
  dayOfMonth: number;
  completed: boolean;
  isToday: boolean;
  xpEarned: number;
}

export interface StreakMilestoneStatus extends StreakMilestoneDefinition {
  unlocked: boolean;
  claimed: boolean;
  claimable: boolean;
  daysRemaining: number;
}

export interface DailyStreakBonusStatus {
  sourceKey: string;
  reason: string;
  xpReward: number;
  eligible: boolean;
  claimed: boolean;
  claimable: boolean;
}

export interface DailyStreakSummary {
  currentStreak: number;
  longestStreak: number;
  completedToday: boolean;
  atRisk: boolean;
  totalActiveDays: number;
  last7Days: StreakDaySlot[];
  dailyBonus: DailyStreakBonusStatus;
  milestones: StreakMilestoneStatus[];
  nextMilestone: StreakMilestoneStatus | null;
  unclaimedCount: number;
  unclaimedXpTotal: number;
}

function extractDateMs(value: unknown): number {
  if (!value) return 0;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (typeof value === 'object') {
    const ts = value as { toMillis?: () => number; seconds?: number; nanoseconds?: number };
    if (typeof ts.toMillis === 'function') return ts.toMillis();
    if (typeof ts.seconds === 'number') {
      return ts.seconds * 1000 + Math.floor((ts.nanoseconds || 0) / 1e6);
    }
  }
  return 0;
}

function shiftDate(baseDate: Date, deltaDays: number): Date {
  const next = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  next.setDate(next.getDate() + deltaDays);
  return next;
}

function parseYmdToUtcDayNumber(dateStr: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
}

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

/**
 * Calculates consecutive lesson-completion days, 7-day calendar strip,
 * and claimable consecutive-day bonus XP rewards from already-loaded student records.
 */
export function calculateDailyStreakSummary(params: {
  dailyActivities: DailyActivity[];
  xpTransactions: XpTransaction[];
  progressMap: Record<number, UserProgress>;
  leaderboard?: LeaderboardProfile | null;
  today?: Date;
}): DailyStreakSummary {
  const { dailyActivities, xpTransactions, progressMap, leaderboard, today = new Date() } = params;

  const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const todayStr = getTodayDateString(todayDate);
  const yesterdayStr = getTodayDateString(shiftDate(todayDate, -1));

  // Track claimed streak bonuses deterministically from XP ledger
  const claimedSourceKeys = new Set<string>();
  const activeDates = new Set<string>();
  const xpByDate = new Map<string, number>();

  for (const act of dailyActivities) {
    if (!act.activityDate) continue;
    if ((act.activitiesCompleted ?? 0) > 0 || (act.xpEarned ?? 0) > 0) {
      activeDates.add(act.activityDate);
      xpByDate.set(act.activityDate, Math.max(xpByDate.get(act.activityDate) ?? 0, act.xpEarned ?? 0));
    }
  }

  for (const tx of xpTransactions) {
    if (tx.sourceKey) {
      claimedSourceKeys.add(tx.sourceKey);
    }
    // Streak bonus claims themselves never fabricate lesson-completion days
    if (tx.sourceKey?.startsWith(STREAK_BONUS_SOURCE_PREFIX)) continue;

    const ms = extractDateMs(tx.createdAt);
    if (ms > 0) {
      const dateStr = getTodayDateString(new Date(ms));
      activeDates.add(dateStr);
      xpByDate.set(dateStr, Math.max(xpByDate.get(dateStr) ?? 0, tx.amount ?? 0));
    }
  }

  for (const prog of Object.values(progressMap)) {
    if (!prog.lessonRead && prog.status !== 'completed') continue;
    const ms = extractDateMs(prog.updatedAt);
    if (ms > 0) {
      activeDates.add(getTodayDateString(new Date(ms)));
    }
  }

  const completedToday = activeDates.has(todayStr);
  const completedYesterday = activeDates.has(yesterdayStr);

  // Walk backwards consecutively from today (if active today) or yesterday (if streak still alive)
  let calculatedCurrentStreak = 0;
  if (completedToday || completedYesterday) {
    let offset = completedToday ? 0 : -1;
    while (activeDates.has(getTodayDateString(shiftDate(todayDate, offset)))) {
      calculatedCurrentStreak += 1;
      offset -= 1;
    }
  }

  // Compute longest consecutive run across all recorded active dates
  const dayNumbers = Array.from(activeDates)
    .map(parseYmdToUtcDayNumber)
    .filter((n): n is number => n !== null)
    .sort((a, b) => a - b);

  let calculatedLongest = 0;
  let run = 0;
  for (let i = 0; i < dayNumbers.length; i++) {
    if (i === 0 || dayNumbers[i] === dayNumbers[i - 1] + 1) {
      run += 1;
    } else if (dayNumbers[i] > dayNumbers[i - 1] + 1) {
      run = 1;
    }
    if (run > calculatedLongest) calculatedLongest = run;
  }

  // If no daily activity rows have loaded yet, fall back to persisted leaderboard streak safely
  const currentStreak =
    activeDates.size > 0
      ? calculatedCurrentStreak
      : Math.max(0, leaderboard?.currentStreak ?? 0);

  const longestStreak = Math.max(
    calculatedLongest,
    currentStreak,
    leaderboard?.longestStreak ?? 0
  );

  const atRisk = currentStreak > 0 && !completedToday;

  // Build 7-day rolling calendar strip ending on today
  const last7Days: StreakDaySlot[] = [];
  for (let offset = -6; offset <= 0; offset++) {
    const slotDate = shiftDate(todayDate, offset);
    const dateStr = getTodayDateString(slotDate);
    last7Days.push({
      dateStr,
      weekdayLabel: WEEKDAY_SHORT[slotDate.getDay()],
      dayOfMonth: slotDate.getDate(),
      completed: activeDates.has(dateStr),
      isToday: offset === 0,
      xpEarned: xpByDate.get(dateStr) ?? 0,
    });
  }

  // Daily consecutive-day bonus XP (+15 XP once per day when user completes a lesson on Day 2+ of a streak)
  const dailyBonusKey = `${STREAK_BONUS_SOURCE_PREFIX}daily_${todayStr}`;
  const dailyBonusClaimed = claimedSourceKeys.has(dailyBonusKey);
  const dailyBonusEligible = completedToday && currentStreak >= 2;
  const dailyBonus: DailyStreakBonusStatus = {
    sourceKey: dailyBonusKey,
    reason: `Daily Streak Bonus (${currentStreak}-Day Consecutive Lesson Streak)`,
    xpReward: DAILY_STREAK_BONUS_XP,
    eligible: dailyBonusEligible,
    claimed: dailyBonusClaimed,
    claimable: dailyBonusEligible && !dailyBonusClaimed,
  };

  // Milestone bonus ladder (3d, 7d, 14d, 30d)
  const milestones: StreakMilestoneStatus[] = STREAK_BONUS_TIERS.map((tier) => {
    const claimed = claimedSourceKeys.has(tier.sourceKey);
    const unlocked = currentStreak >= tier.days || longestStreak >= tier.days || claimed;
    return {
      ...tier,
      unlocked,
      claimed,
      claimable: unlocked && !claimed,
      daysRemaining: Math.max(0, tier.days - currentStreak),
    };
  });

  const nextMilestone = milestones.find((m) => !m.unlocked) ?? null;

  const claimableMilestones = milestones.filter((m) => m.claimable);
  const unclaimedCount = claimableMilestones.length + (dailyBonus.claimable ? 1 : 0);
  const unclaimedXpTotal =
    claimableMilestones.reduce((sum, m) => sum + m.xpReward, 0) +
    (dailyBonus.claimable ? dailyBonus.xpReward : 0);

  return {
    currentStreak,
    longestStreak,
    completedToday,
    atRisk,
    totalActiveDays: activeDates.size,
    last7Days,
    dailyBonus,
    milestones,
    nextMilestone,
    unclaimedCount,
    unclaimedXpTotal,
  };
}
