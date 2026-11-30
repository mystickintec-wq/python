import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Flame,
  Gift,
  Lock,
  Sparkles,
} from 'lucide-react';
import type { DailyStreakSummary } from '../lib/dailyStreak';

interface DailyStreakTrackerProps {
  streak: DailyStreakSummary;
  isOnline: boolean;
  isLoading?: boolean;
  recommendedDayNumber: number;
  onStartLesson: () => void;
  onClaimBonus: (sourceKey: string, reason: string, xpAmount: number) => Promise<number>;
}

export const DailyStreakTracker: React.FC<DailyStreakTrackerProps> = ({
  streak,
  isOnline,
  isLoading = false,
  recommendedDayNumber,
  onStartLesson,
  onClaimBonus,
}) => {
  const [claimingKey, setClaimingKey] = useState<string | null>(null);

  const handleClaim = async (sourceKey: string, reason: string, xpAmount: number) => {
    if (!isOnline || claimingKey) return;
    setClaimingKey(sourceKey);
    try {
      await onClaimBonus(sourceKey, reason, xpAmount);
    } finally {
      setClaimingKey(null);
    }
  };

  const nextMilestone = streak.nextMilestone;
  const nextMilestonePct = nextMilestone
    ? Math.min(100, Math.round((streak.currentStreak / nextMilestone.days) * 100))
    : 100;

  const statusText = streak.completedToday
    ? streak.currentStreak >= 2
      ? `Today’s lesson is complete — you’re on a ${streak.currentStreak}-day run.`
      : 'Today’s lesson is complete — come back tomorrow to unlock consecutive-day bonus XP.'
    : streak.atRisk
    ? `Complete a lesson today to extend your ${streak.currentStreak}-day streak.`
    : 'Complete any lesson today to start your consecutive-day streak.';

  return (
    <section
      aria-label="Daily Streak Tracker"
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 sm:p-7 space-y-6"
    >
      {/* Top Row: Consecutive Day Count + Next Milestone Progress */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div
            className={`w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0 transition-colors ${
              streak.completedToday
                ? 'bg-[#10B981]/15 border-[#10B981]/50 text-[#059669] dark:text-[#5FFFA8]'
                : streak.atRisk
                ? 'bg-[#D4A84B]/15 border-[#D4A84B]/50 text-[#B48425] dark:text-[#E4BA5E]'
                : 'bg-slate-100 dark:bg-[#081226] border-slate-200 dark:border-slate-800 text-slate-400'
            }`}
          >
            <Flame className="w-7 h-7" />
          </div>

          <div className="space-y-1">
            <p className="text-xs font-mono uppercase tracking-wider text-[#B48425] dark:text-[#E4BA5E]">
              Daily Streak Tracker · Best: {streak.longestStreak}{' '}
              {streak.longestStreak === 1 ? 'Day' : 'Days'}
            </p>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A1931] dark:text-white tabular-nums">
                {streak.currentStreak} {streak.currentStreak === 1 ? 'Consecutive Day' : 'Consecutive Days'}
              </h2>
              {streak.unclaimedCount > 0 && (
                <span className="text-xs font-mono font-semibold text-[#B48425] dark:text-[#E4BA5E]">
                  +{streak.unclaimedXpTotal} Bonus XP ready
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">{statusText}</p>
          </div>
        </div>

        {/* Next Milestone Meter or Action CTA */}
        <div className="w-full lg:w-80 space-y-2.5 shrink-0">
          {nextMilestone ? (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#081226] border border-slate-200/80 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#0A1931] dark:text-slate-200">
                  Next: {nextMilestone.label}
                </span>
                <span className="font-mono font-bold text-[#B48425] dark:text-[#E4BA5E] tabular-nums">
                  +{nextMilestone.xpReward} XP
                </span>
              </div>
              <div
                className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"
                role="progressbar"
                aria-valuenow={streak.currentStreak}
                aria-valuemin={0}
                aria-valuemax={nextMilestone.days}
                aria-label={`Progress toward ${nextMilestone.label}`}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#D4A84B] to-[#10B981] transition-all duration-300"
                  style={{ width: `${nextMilestonePct}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {streak.currentStreak} / {nextMilestone.days} days · {nextMilestone.daysRemaining}{' '}
                {nextMilestone.daysRemaining === 1 ? 'day' : 'days'} to unlock
              </p>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-emerald-50/60 dark:bg-[#092128]/70 border border-[#10B981]/40 flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-[#059669] dark:text-[#5FFFA8] shrink-0" />
              <div>
                <p className="text-xs font-bold text-[#0A1931] dark:text-white">
                  All Streak Milestones Unlocked
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Keep completing lessons daily to claim +15 XP each day.
                </p>
              </div>
            </div>
          )}

          {!streak.completedToday && (
            <button
              type="button"
              onClick={onStartLesson}
              className="w-full py-2 px-3.5 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              Complete Day {recommendedDayNumber} Lesson
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Middle Row: 7-Day Rolling Consecutive Calendar Strip */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[#0A1931] dark:text-slate-200">
            Last 7 Days Lesson Activity
          </span>
          <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {streak.last7Days.filter((d) => d.completed).length} / 7 days active
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2">
          {streak.last7Days.map((slot) => (
            <div
              key={slot.dateStr}
              title={`${slot.dateStr}${slot.completed ? ` · Lesson completed (${slot.xpEarned} XP)` : ' · No lesson completed'}`}
              className={`rounded-xl border p-2.5 text-center flex flex-col items-center justify-center gap-1.5 transition-colors ${
                slot.completed
                  ? 'border-[#10B981]/50 bg-emerald-50/70 dark:bg-[#092128]/70'
                  : slot.isToday
                  ? 'border-[#D4A84B]/70 bg-amber-50/40 dark:bg-[#112447]/60'
                  : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-[#081226]'
              }`}
            >
              <span
                className={`text-[11px] font-medium ${
                  slot.isToday
                    ? 'text-[#B48425] dark:text-[#E4BA5E] font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {slot.isToday ? 'Today' : slot.weekdayLabel}
              </span>

              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-bold tabular-nums ${
                  slot.completed
                    ? 'bg-[#10B981] text-white dark:bg-[#5FFFA8] dark:text-[#060E1F]'
                    : slot.isToday
                    ? 'border border-dashed border-[#D4A84B] text-[#B48425] dark:text-[#E4BA5E]'
                    : 'bg-slate-200/70 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                {slot.completed ? <Check className="w-4 h-4 stroke-[2.5]" /> : slot.dayOfMonth}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Row: Daily Consecutive Bonus + Milestone Bonus XP Rewards */}
      <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
        {/* Daily Consecutive-Day Bonus Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/80 dark:bg-[#081226]">
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                streak.dailyBonus.claimable
                  ? 'bg-[#D4A84B]/20 text-[#B48425] dark:text-[#E4BA5E]'
                  : streak.dailyBonus.claimed
                  ? 'bg-[#10B981]/20 text-[#059669] dark:text-[#5FFFA8]'
                  : 'bg-slate-200/70 dark:bg-slate-800 text-slate-400'
              }`}
            >
              <Gift className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#0A1931] dark:text-white">
                Daily Consecutive Streak Bonus ·{' '}
                <span className="font-mono text-[#B48425] dark:text-[#E4BA5E]">
                  +{streak.dailyBonus.xpReward} XP
                </span>
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {streak.dailyBonus.claimed
                  ? 'Today’s consecutive-day bonus XP has been added to your balance.'
                  : streak.dailyBonus.claimable
                  ? 'Unlocked! You completed lessons on consecutive days including today.'
                  : 'Reach a 2+ day streak and complete a lesson today to claim daily bonus XP.'}
              </p>
            </div>
          </div>

          <div className="shrink-0">
            {streak.dailyBonus.claimed ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669] dark:text-[#5FFFA8]">
                <CheckCircle2 className="w-4 h-4" />
                Claimed Today
              </span>
            ) : streak.dailyBonus.claimable ? (
              <button
                type="button"
                disabled={!isOnline || isLoading || claimingKey !== null}
                onClick={() =>
                  void handleClaim(
                    streak.dailyBonus.sourceKey,
                    streak.dailyBonus.reason,
                    streak.dailyBonus.xpReward
                  )
                }
                className="px-4 py-2 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                {claimingKey === streak.dailyBonus.sourceKey
                  ? 'Claiming...'
                  : `Claim +${streak.dailyBonus.xpReward} XP`}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 dark:text-slate-500">
                <Lock className="w-3.5 h-3.5" />
                {streak.currentStreak < 2 ? '2+ day streak required' : 'Finish today’s lesson'}
              </span>
            )}
          </div>
        </div>

        {/* 4 Milestone Bonus XP Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {streak.milestones.map((milestone) => {
            const isClaimingThis = claimingKey === milestone.sourceKey;
            return (
              <div
                key={milestone.sourceKey}
                className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition-colors ${
                  milestone.claimed
                    ? 'border-[#10B981]/50 bg-emerald-50/40 dark:bg-[#092128]/50'
                    : milestone.claimable
                    ? 'border-[#D4A84B]/70 bg-amber-50/40 dark:bg-[#112447]/70'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#081226]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {milestone.days} Days
                    </span>
                    <span className="text-xs font-mono font-bold text-[#B48425] dark:text-[#E4BA5E] tabular-nums">
                      +{milestone.xpReward} XP
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#0A1931] dark:text-white">
                    {milestone.label}
                  </p>
                </div>

                {milestone.claimed ? (
                  <p className="text-xs font-semibold text-[#059669] dark:text-[#5FFFA8] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Bonus Claimed
                  </p>
                ) : milestone.claimable ? (
                  <button
                    type="button"
                    disabled={!isOnline || isLoading || claimingKey !== null}
                    onClick={() =>
                      void handleClaim(
                        milestone.sourceKey,
                        `Streak Milestone Reward: ${milestone.label} (${milestone.days} Consecutive Days)`,
                        milestone.xpReward
                      )
                    }
                    className="w-full py-1.5 px-3 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isClaimingThis ? 'Claiming...' : `Claim +${milestone.xpReward} XP`}
                  </button>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 tabular-nums">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    {milestone.daysRemaining}{' '}
                    {milestone.daysRemaining === 1 ? 'day' : 'days'} remaining
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
