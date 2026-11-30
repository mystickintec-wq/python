import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DailyStreakTracker } from '../components/DailyStreakTracker';
import {
  calculateDailyStreakSummary,
  DAILY_STREAK_BONUS_XP,
  STREAK_BONUS_TIERS,
} from '../lib/dailyStreak';

describe('calculateDailyStreakSummary & DailyStreakTracker', () => {
  const fixedToday = new Date(2026, 10, 30); // 2026-11-30 local

  it('calculates consecutive lesson days accurately and unlocks eligible bonus XP rewards', () => {
    const summary = calculateDailyStreakSummary({
      today: fixedToday,
      dailyActivities: [
        { userId: 'u1', activityDate: '2026-11-27', xpEarned: 80, activitiesCompleted: 1 },
        { userId: 'u1', activityDate: '2026-11-28', xpEarned: 100, activitiesCompleted: 2 },
        { userId: 'u1', activityDate: '2026-11-29', xpEarned: 90, activitiesCompleted: 1 },
        { userId: 'u1', activityDate: '2026-11-30', xpEarned: 120, activitiesCompleted: 2 },
      ],
      xpTransactions: [],
      progressMap: {},
    });

    expect(summary.currentStreak).toBe(4);
    expect(summary.longestStreak).toBe(4);
    expect(summary.completedToday).toBe(true);
    expect(summary.atRisk).toBe(false);
    expect(summary.last7Days).toHaveLength(7);
    expect(summary.last7Days.filter((d) => d.completed)).toHaveLength(4);

    // Daily bonus (+15 XP) and 3-day milestone (+50 XP) should both be claimable
    expect(summary.dailyBonus.claimable).toBe(true);
    expect(summary.dailyBonus.xpReward).toBe(DAILY_STREAK_BONUS_XP);
    expect(summary.milestones[0].days).toBe(3);
    expect(summary.milestones[0].claimable).toBe(true);
    expect(summary.milestones[1].days).toBe(7);
    expect(summary.milestones[1].unlocked).toBe(false);
    expect(summary.milestones[1].daysRemaining).toBe(3);
    expect(summary.nextMilestone?.days).toBe(7);
    expect(summary.unclaimedCount).toBe(2);
    expect(summary.unclaimedXpTotal).toBe(DAILY_STREAK_BONUS_XP + STREAK_BONUS_TIERS[0].xpReward);
  });

  it('keeps streak alive when yesterday was active, marks it at-risk, and holds daily bonus until today is completed', () => {
    const summary = calculateDailyStreakSummary({
      today: fixedToday,
      dailyActivities: [
        { userId: 'u1', activityDate: '2026-11-27', xpEarned: 60, activitiesCompleted: 1 },
        { userId: 'u1', activityDate: '2026-11-28', xpEarned: 60, activitiesCompleted: 1 },
        { userId: 'u1', activityDate: '2026-11-29', xpEarned: 60, activitiesCompleted: 1 },
      ],
      xpTransactions: [],
      progressMap: {},
    });

    expect(summary.currentStreak).toBe(3);
    expect(summary.completedToday).toBe(false);
    expect(summary.atRisk).toBe(true);
    expect(summary.dailyBonus.eligible).toBe(false);
    expect(summary.dailyBonus.claimable).toBe(false);
    expect(summary.milestones[0].claimable).toBe(true);
  });

  it('resets currentStreak to 0 after a missed day while preserving longestStreak and ignoring streak bonus tx as lesson days', () => {
    const summary = calculateDailyStreakSummary({
      today: fixedToday,
      dailyActivities: [
        { userId: 'u1', activityDate: '2026-11-20', xpEarned: 80, activitiesCompleted: 1 },
        { userId: 'u1', activityDate: '2026-11-21', xpEarned: 80, activitiesCompleted: 1 },
        { userId: 'u1', activityDate: '2026-11-22', xpEarned: 80, activitiesCompleted: 1 },
      ],
      xpTransactions: [
        {
          id: 'u1_streak_bonus_3d',
          userId: 'u1',
          amount: 50,
          reason: 'Streak Milestone Reward: 3-Day Spark',
          sourceKey: 'streak_bonus_3d',
          createdAt: new Date(2026, 10, 30, 9, 0, 0).toISOString(),
        },
      ],
      progressMap: {},
    });

    expect(summary.currentStreak).toBe(0);
    expect(summary.longestStreak).toBe(3);
    expect(summary.completedToday).toBe(false);
    expect(summary.milestones[0].claimed).toBe(true);
    expect(summary.milestones[0].claimable).toBe(false);
  });

  it('renders DailyStreakTracker cleanly with consecutive days, 7-day strip, and bonus XP buttons', () => {
    const summary = calculateDailyStreakSummary({
      today: fixedToday,
      dailyActivities: [
        { userId: 'u1', activityDate: '2026-11-28', xpEarned: 80, activitiesCompleted: 1 },
        { userId: 'u1', activityDate: '2026-11-29', xpEarned: 80, activitiesCompleted: 1 },
        { userId: 'u1', activityDate: '2026-11-30', xpEarned: 80, activitiesCompleted: 1 },
      ],
      xpTransactions: [],
      progressMap: {},
    });

    const html = renderToStaticMarkup(
      React.createElement(DailyStreakTracker, {
        streak: summary,
        isOnline: true,
        recommendedDayNumber: 4,
        onStartLesson: vi.fn(),
        onClaimBonus: vi.fn().mockResolvedValue(50),
      })
    );

    expect(html).toContain('Daily Streak Tracker');
    expect(html).toContain('3 Consecutive Days');
    expect(html).toContain('Claim +15 XP');
    expect(html).toContain('Claim +50 XP');
    expect(html).toContain('7-Day Rhythm');
  });
});
