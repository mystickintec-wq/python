import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Flame, Gift, Loader2, Trophy } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getIsoWeekKey, getTodayDateString } from '../lib/gamification';

interface ChallengeSpec {
  id: string;
  scope: 'daily' | 'weekly';
  title: string;
  description: string;
  xpReward: number;
  current: number;
  target: number;
  actionLabel: string;
  onAction: () => void;
}

export const WeeklyChallengesCard: React.FC = () => {
  const {
    dailyActivities,
    xpTransactions,
    codingSubmissions,
    awardBonusXp,
    setActiveView,
    openDay,
  } = useApp();

  const [claimingKey, setClaimingKey] = useState<string | null>(null);

  const claimedKeys = useMemo(
    () => new Set(xpTransactions.map((t) => t.sourceKey)),
    [xpTransactions]
  );

  const challenges: ChallengeSpec[] = useMemo(() => {
    const today = getTodayDateString();
    const weekKey = getIsoWeekKey();
    const todayRecord = dailyActivities.find((d) => d.activityDate === today);
    const todayLessons = todayRecord?.activitiesCompleted || 0;
    const todayXp = todayRecord?.xpEarned || 0;

    // Count active days in the last 7 days
    const now = new Date();
    const recentDates = new Set<string>();
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      recentDates.add(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      );
    }
    const weeklyActiveDays = dailyActivities.filter(
      (a) => recentDates.has(a.activityDate) && (a.xpEarned || 0) > 0
    ).length;
    const passedCodingCount = codingSubmissions.filter((s) => s.executionStatus === 'passed').length;

    return [
      {
        id: `daily_sprint_${today}`,
        scope: 'daily',
        title: 'Daily Python Sprint',
        description: 'Complete at least 1 lesson or earn 75 XP today to keep your momentum sharp.',
        xpReward: 40,
        current: todayLessons >= 1 || todayXp >= 75 ? 1 : 0,
        target: 1,
        actionLabel: 'Open Lesson',
        onAction: () => openDay(1),
      },
      {
        id: `weekly_consistency_${weekKey}`,
        scope: 'weekly',
        title: 'Weekly 4-Day Consistency Quest',
        description: 'Practice Python on at least 4 different days this week.',
        xpReward: 120,
        current: Math.min(4, weeklyActiveDays),
        target: 4,
        actionLabel: 'Practice Arena',
        onAction: () => setActiveView('practice'),
      },
      {
        id: `weekly_builder_${weekKey}`,
        scope: 'weekly',
        title: 'Verified Code Craft Milestone',
        description: 'Pass at least 3 automated Python coding checks across lessons or labs.',
        xpReward: 100,
        current: Math.min(3, passedCodingCount),
        target: 3,
        actionLabel: 'Project Lab',
        onAction: () => setActiveView('projects'),
      },
    ];
  }, [dailyActivities, codingSubmissions, openDay, setActiveView]);

  const handleClaim = async (ch: ChallengeSpec) => {
    setClaimingKey(ch.id);
    try {
      await awardBonusXp(ch.id, `Completed ${ch.title}`, ch.xpReward, {
        enforceSingleClaim: true,
        countAsDailyActivity: false,
      });
    } finally {
      setClaimingKey(null);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-mono text-[#B48425] dark:text-[#E4BA5E] flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5" />
            Daily & Weekly Learning Challenges
          </p>
          <h2 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
            Active Skill Quests
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setActiveView('leaderboard')}
          className="text-xs font-semibold text-[#B48425] dark:text-[#E4BA5E] hover:underline inline-flex items-center gap-1 cursor-pointer"
        >
          <Trophy className="w-3.5 h-3.5" /> Monthly Competition Leaderboard →
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {challenges.map((ch) => {
          const isClaimed = claimedKeys.has(ch.id);
          const isComplete = ch.current >= ch.target;
          const pct = Math.min(100, Math.round((ch.current / ch.target) * 100));

          return (
            <div
              key={ch.id}
              className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#081226] flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 font-mono uppercase text-[10px] font-semibold text-slate-500">
                    <Calendar className="w-3 h-3 text-[#D4A84B]" />
                    {ch.scope} challenge
                  </span>
                  <span className="font-mono font-bold text-[#059669] dark:text-[#5FFFA8]">
                    +{ch.xpReward} XP
                  </span>
                </div>
                <h3 className="font-display text-sm font-bold text-[#0A1931] dark:text-white">
                  {ch.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {ch.description}
                </p>
                <div className="space-y-1 pt-1">
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-[#D4A84B] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                    {ch.current} / {ch.target} completed
                  </p>
                </div>
              </div>

              {isClaimed ? (
                <div className="text-xs font-semibold text-[#059669] dark:text-[#5FFFA8] inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Reward Claimed
                </div>
              ) : isComplete ? (
                <button
                  type="button"
                  disabled={claimingKey === ch.id}
                  onClick={() => void handleClaim(ch)}
                  className="w-full py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {claimingKey === ch.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Gift className="w-3.5 h-3.5" />
                  )}
                  Claim +{ch.xpReward} XP
                </button>
              ) : (
                <button
                  type="button"
                  onClick={ch.onAction}
                  className="w-full py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:border-[#D4A84B] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  {ch.actionLabel}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
