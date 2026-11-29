import React, { useMemo, useState } from 'react';
import { Crown, Flame, Trophy, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getIsoWeekKey, getMonthKey } from '../lib/gamification';
import type { LeaderboardPeriod, LeaderboardProfile } from '../types';

export const LeaderboardView: React.FC = () => {
  const { leaderboard, firebaseUser, openDay } = useApp();
  const [period, setPeriod] = useState<LeaderboardPeriod>('all');

  const currentWeek = useMemo(() => getIsoWeekKey(), []);
  const currentMonth = useMemo(() => getMonthKey(), []);

  const getScoreForPeriod = (entry: LeaderboardProfile): number => {
    if (period === 'week') {
      return entry.periodWeek === currentWeek ? entry.weeklyXp ?? 0 : 0;
    }
    if (period === 'month') {
      return entry.periodMonth === currentMonth ? entry.monthlyXp ?? 0 : 0;
    }
    return entry.totalXp ?? 0;
  };

  const rankedList = useMemo(() => {
    return [...leaderboard].sort((a, b) => getScoreForPeriod(b) - getScoreForPeriod(a));
  }, [leaderboard, period, currentWeek, currentMonth]);

  const topThree = rankedList.slice(0, 3);
  const scoreHeading =
    period === 'week' ? 'Weekly XP' : period === 'month' ? 'Monthly XP' : 'Total XP';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1.5">
          <p className="text-xs font-mono text-[#B48425] dark:text-[#E4BA5E]">
            Global Code Quest Rankings · Privacy-Safe Public Profiles
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0A1931] dark:text-white flex items-center gap-3">
            <Trophy className="w-7 h-7 text-[#D4A84B]" />
            Python Quest Leaderboard
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Ranked live by verified XP earned across Learning Path, Practice Arena, Project Lab, and Python Mastery.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0A1428] border border-slate-200 dark:border-slate-800">
            {(
              [
                { id: 'week', label: 'This Week' },
                { id: 'month', label: 'This Month' },
                { id: 'all', label: 'All Time' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPeriod(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  period === tab.id
                    ? 'bg-[#D4A84B] text-[#060E1F]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#0A1931] dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => openDay(1)}
            className="px-4 py-2 rounded-lg bg-[#0A1931] dark:bg-[#112447] hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Earn More XP
          </button>
        </div>
      </div>

      {/* Top 3 Podium */}
      {topThree.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {topThree.map((entry, idx) => {
            const rank = idx + 1;
            const isFirst = rank === 1;
            const score = getScoreForPeriod(entry);
            return (
              <div
                key={entry.uid}
                className={`rounded-xl border p-6 space-y-3 ${
                  isFirst
                    ? 'border-[#D4A84B] bg-amber-50/40 dark:bg-[#132242]'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-[#B48425] dark:text-[#E4BA5E] flex items-center gap-1.5">
                    {isFirst && <Crown className="w-4 h-4" />}
                    Rank #{rank}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 text-[#D4A84B]" />
                    {entry.currentStreak}d
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  {entry.avatarUrl ? (
                    <img
                      src={entry.avatarUrl}
                      alt={entry.displayName}
                      className="w-10 h-10 rounded-full object-cover ring-1 ring-[#D4A84B]/50 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-[#071022] flex items-center justify-center shrink-0">
                      <User className="w-5 h-5 text-[#D4A84B]" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-bold text-[#0A1931] dark:text-white truncate">
                      {entry.displayName}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {entry.currentLevel} · {entry.completedDaysCount}/30 days
                    </p>
                  </div>
                </div>
                <p className="font-mono text-2xl font-bold tabular-nums text-[#059669] dark:text-[#5FFFA8]">
                  {score} XP
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Rankings Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] overflow-hidden">
        {rankedList.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="font-display text-lg font-semibold text-[#0A1931] dark:text-white">
              The leaderboard is waiting for its first champion
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Sign in and complete Day 1 to claim the #1 spot on Code Quest.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#081226] text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-semibold">Rank</th>
                  <th className="py-3 px-4 font-semibold">Explorer</th>
                  <th className="py-3 px-4 font-semibold">Level</th>
                  <th className="py-3 px-4 font-semibold text-right">Days Completed</th>
                  <th className="py-3 px-4 font-semibold text-right">Streak</th>
                  <th className="py-3 px-4 font-semibold text-right">{scoreHeading}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                {rankedList.map((entry, idx) => {
                  const isMe = firebaseUser?.uid === entry.uid;
                  const score = getScoreForPeriod(entry);
                  return (
                    <tr
                      key={entry.uid}
                      className={
                        isMe
                          ? 'bg-[#D4A84B]/10 dark:bg-[#D4A84B]/15'
                          : 'hover:bg-slate-50 dark:hover:bg-[#102040]/60'
                      }
                    >
                      <td className="py-3.5 px-4 font-mono font-bold tabular-nums text-slate-500 dark:text-slate-400">
                        #{idx + 1}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#0A1931] dark:text-white">
                        <div className="flex items-center gap-2.5">
                          {entry.avatarUrl ? (
                            <img
                              src={entry.avatarUrl}
                              alt=""
                              className="w-6 h-6 rounded-full object-cover shrink-0"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <User className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span>
                            {entry.displayName}{' '}
                            {isMe && (
                              <span className="text-xs font-normal text-[#B48425] dark:text-[#E4BA5E]">
                                (You)
                              </span>
                            )}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                        {entry.currentLevel}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-right text-slate-600 dark:text-slate-300">
                        {entry.completedDaysCount} / 30
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-right text-slate-600 dark:text-slate-300">
                        {entry.currentStreak}d
                      </td>
                      <td className="py-3.5 px-4 font-mono text-sm font-bold tabular-nums text-right text-[#059669] dark:text-[#5FFFA8]">
                        {score} XP
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
