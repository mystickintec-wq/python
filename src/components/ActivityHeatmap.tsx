import React, { useMemo, useState } from 'react';
import { CalendarDays, Flame, Zap } from 'lucide-react';
import { getTodayDateString } from '../lib/gamification';
import type { DailyActivity } from '../types';

interface ActivityHeatmapProps {
  dailyActivities: DailyActivity[];
  currentStreak: number;
  longestStreak: number;
}

type RangeDays = 30 | 90 | 365;

export const ActivityHeatmap: React.FC<ActivityHeatmapProps> = ({
  dailyActivities,
  currentStreak,
  longestStreak,
}) => {
  const [range, setRange] = useState<RangeDays>(90);
  const [hovered, setHovered] = useState<{ date: string; xp: number; count: number } | null>(null);

  const activityMap = useMemo(() => {
    const map = new Map<string, DailyActivity>();
    dailyActivities.forEach((a) => map.set(a.activityDate, a));
    return map;
  }, [dailyActivities]);

  const cells = useMemo(() => {
    const today = new Date();
    const list: { date: string; xp: number; count: number; level: 0 | 1 | 2 | 3 | 4 }[] = [];
    for (let i = range - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = getTodayDateString(d);
      const entry = activityMap.get(dateStr);
      const xp = entry?.xpEarned ?? 0;
      const count = entry?.activitiesCompleted ?? 0;
      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (xp >= 250 || count >= 5) level = 4;
      else if (xp >= 120 || count >= 3) level = 3;
      else if (xp >= 50 || count >= 2) level = 2;
      else if (xp > 0 || count > 0) level = 1;
      list.push({ date: dateStr, xp, count, level });
    }
    return list;
  }, [activityMap, range]);

  const weeklySummary = useMemo(() => {
    const last7 = cells.slice(-7);
    const totalXp = last7.reduce((sum, c) => sum + c.xp, 0);
    const activeDays = last7.filter((c) => c.count > 0 || c.xp > 0).length;
    const totalActions = last7.reduce((sum, c) => sum + c.count, 0);
    return { totalXp, activeDays, totalActions };
  }, [cells]);

  const levelColor = (level: 0 | 1 | 2 | 3 | 4) => {
    switch (level) {
      case 0:
        return 'bg-slate-200/80 dark:bg-slate-800/80';
      case 1:
        return 'bg-emerald-200 dark:bg-emerald-950/90 border border-emerald-300/60 dark:border-emerald-800/70';
      case 2:
        return 'bg-emerald-400/80 dark:bg-emerald-700/80';
      case 3:
        return 'bg-emerald-500 dark:bg-emerald-500';
      case 4:
        return 'bg-[#059669] dark:bg-[#5FFFA8]';
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[#0A1931] dark:text-white flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-[#D4A84B]" />
            Learning Activity Heatmap
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Current Streak: <strong className="text-[#0A1931] dark:text-slate-200 tabular-nums">{currentStreak} days</strong> · Best:{' '}
            <strong className="text-[#0A1931] dark:text-slate-200 tabular-nums">{longestStreak} days</strong>
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#071022]">
          {([
            { days: 30 as RangeDays, label: '30 Days' },
            { days: 90 as RangeDays, label: '90 Days' },
            { days: 365 as RangeDays, label: 'Full Year' },
          ]).map((opt) => (
            <button
              key={opt.days}
              type="button"
              onClick={() => setRange(opt.days)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                range === opt.days
                  ? 'bg-white dark:bg-[#112447] text-[#0A1931] dark:text-[#E4BA5E] shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Heatmap Grid */}
      <div className="overflow-x-auto pb-1">
        <div
          className={`grid gap-1.5 ${
            range === 30
              ? 'grid-cols-10 sm:grid-cols-15'
              : range === 90
              ? 'grid-flow-col grid-rows-7 auto-cols-max'
              : 'grid-flow-col grid-rows-7 auto-cols-max'
          }`}
        >
          {cells.map((cell) => (
            <button
              key={cell.date}
              type="button"
              onMouseEnter={() => setHovered({ date: cell.date, xp: cell.xp, count: cell.count })}
              onFocus={() => setHovered({ date: cell.date, xp: cell.xp, count: cell.count })}
              onMouseLeave={() => setHovered(null)}
              aria-label={`${cell.date}: ${cell.xp} XP, ${cell.count} activities`}
              className={`${
                range === 30 ? 'h-6 w-full' : 'w-3.5 h-3.5'
              } rounded-[3px] transition-transform hover:scale-125 focus:outline-none focus:ring-1 focus:ring-[#D4A84B] ${levelColor(
                cell.level
              )}`}
            />
          ))}
        </div>
      </div>

      {/* Tooltip + Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
        <div className="min-h-[1rem] font-mono tabular-nums">
          {hovered ? (
            <span className="text-[#0A1931] dark:text-slate-200">
              {hovered.date} · {hovered.xp} XP · {hovered.count} activity(s)
            </span>
          ) : (
            <span>Hover or focus any day cell to inspect XP and completed tasks.</span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span key={lvl} className={`w-3 h-3 rounded-[2px] ${levelColor(lvl)}`} />
          ))}
          <span>More</span>
        </div>
      </div>

      {/* Weekly Learning Summary */}
      <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="flex items-center gap-3">
          <Zap className="w-4 h-4 text-[#D4A84B] shrink-0" />
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Last 7 Days XP</p>
            <p className="text-base font-bold text-[#0A1931] dark:text-white tabular-nums">
              {weeklySummary.totalXp} XP
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Flame className="w-4 h-4 text-[#059669] dark:text-[#5FFFA8] shrink-0" />
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Active Days (7d)</p>
            <p className="text-base font-bold text-[#0A1931] dark:text-white tabular-nums">
              {weeklySummary.activeDays} / 7 days
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <CalendarDays className="w-4 h-4 text-sky-500 shrink-0" />
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Completed Actions (7d)</p>
            <p className="text-base font-bold text-[#0A1931] dark:text-white tabular-nums">
              {weeklySummary.totalActions}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
