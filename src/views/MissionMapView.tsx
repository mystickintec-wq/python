import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Compass,
  Grid,
  Lock,
  Play,
  RefreshCw,
  Search,
} from 'lucide-react';
import { COURSE_MODULES } from '../data/curriculum';
import { useApp } from '../context/AppContext';
import { CACHE_KEYS, readLocalCache, writeLocalCache } from '../lib/localCache';
import type { DifficultyLevel } from '../types';

interface MissionMapViewProps {
  defaultMode?: 'map' | 'grid';
}

interface MissionMapPrefs {
  difficultyFilter: 'all' | DifficultyLevel;
  onlyBookmarked: boolean;
}

const PREFS_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const MissionMapView: React.FC<MissionMapViewProps> = ({ defaultMode = 'map' }) => {
  const {
    firebaseUser,
    curriculum,
    progressMap,
    isDayUnlocked,
    openDay,
    courseConfig,
    toggleBookmark,
    studentSyncing,
    refreshStudentData,
  } = useApp();

  const savedPrefs = useMemo(
    () => readLocalCache<MissionMapPrefs>(CACHE_KEYS.missionMapPrefs())?.data,
    []
  );

  const [displayMode, setDisplayMode] = useState<'map' | 'grid'>(defaultMode);
  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | DifficultyLevel>(
    savedPrefs?.difficultyFilter ?? 'all'
  );
  const [onlyBookmarked, setOnlyBookmarked] = useState<boolean>(savedPrefs?.onlyBookmarked ?? false);

  useEffect(() => {
    setDisplayMode(defaultMode);
  }, [defaultMode]);

  useEffect(() => {
    writeLocalCache<MissionMapPrefs>(
      CACHE_KEYS.missionMapPrefs(),
      { difficultyFilter, onlyBookmarked },
      PREFS_TTL_MS
    );
  }, [difficultyFilter, onlyBookmarked]);

  const completedCount = useMemo(
    () => Object.values(progressMap).filter((p) => p.status === 'completed').length,
    [progressMap]
  );

  const nextActiveDay = useMemo(() => {
    for (const day of curriculum) {
      if (progressMap[day.dayNumber]?.status !== 'completed' && isDayUnlocked(day.dayNumber)) {
        return day.dayNumber;
      }
    }
    return 30;
  }, [curriculum, progressMap, isDayUnlocked]);

  const filteredCurriculum = useMemo(() => {
    const q = search.trim().toLowerCase();
    return curriculum.filter((day) => {
      if (difficultyFilter !== 'all' && day.difficulty !== difficultyFilter) return false;
      if (onlyBookmarked && !progressMap[day.dayNumber]?.bookmarked) return false;
      if (!q) return true;
      return (
        day.title.toLowerCase().includes(q) ||
        day.description.toLowerCase().includes(q) ||
        day.moduleName.toLowerCase().includes(q) ||
        `day ${day.dayNumber}`.includes(q)
      );
    });
  }, [curriculum, search, difficultyFilter, onlyBookmarked, progressMap]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header & Overall Progress */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#B48425] dark:text-[#E4BA5E]">
            30 Days of Python · {courseConfig.unlockMode === 'progressive' ? 'Progressive Unlocking' : 'Open Access Mode'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0A1931] dark:text-white">
            {displayMode === 'map' ? 'Interactive 30-Day Mission Map' : 'Full 30-Day Curriculum'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Navigate all 9 modules from Day 1 Introduction through Day 30 Mastery. Complete lessons,
            coding challenges, and quizzes to unlock each next node.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="min-w-[200px]">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-slate-600 dark:text-slate-300">Quest Completion</span>
              <span className="font-mono font-semibold tabular-nums text-[#059669] dark:text-[#5FFFA8]">
                {completedCount} / 30 Days
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#D4A84B] to-[#5FFFA8] transition-all duration-300"
                style={{ width: `${Math.round((completedCount / 30) * 100)}%` }}
              />
            </div>
          </div>

          {firebaseUser && (
            <button
              type="button"
              disabled={studentSyncing}
              onClick={() => void refreshStudentData(false)}
              title="Sync latest mission progress from server"
              className="px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1730] hover:border-[#D4A84B] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${studentSyncing ? 'animate-spin' : ''}`} />
              {studentSyncing ? 'Syncing...' : 'Sync'}
            </button>
          )}

          <button
            type="button"
            onClick={() => openDay(nextActiveDay)}
            className="px-4 py-2.5 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] font-semibold text-sm flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Play className="w-4 h-4" />
            Continue Day {nextActiveDay}
          </button>
        </div>
      </div>

      {/* Filter & View Toolbar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by day, topic, or module..."
            aria-label="Search lessons"
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] text-sm text-[#0A1931] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#D4A84B]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Difficulty Segmented Filter */}
          <div className="flex items-center p-1 rounded-lg bg-slate-100 dark:bg-[#0B1730] border border-slate-200 dark:border-slate-800">
            {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setDifficultyFilter(lvl)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                  difficultyFilter === lvl
                    ? 'bg-white dark:bg-[#14274E] text-[#0A1931] dark:text-[#E4BA5E] shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-[#0A1931] dark:hover:text-white'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setOnlyBookmarked((b) => !b)}
            className={`px-3 py-2 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              onlyBookmarked
                ? 'border-[#D4A84B] bg-[#D4A84B]/15 text-[#B48425] dark:text-[#E4BA5E]'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] text-slate-600 dark:text-slate-300'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            Bookmarked
          </button>

          <div className="flex items-center p-1 rounded-lg bg-slate-100 dark:bg-[#0B1730] border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setDisplayMode('map')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                displayMode === 'map'
                  ? 'bg-white dark:bg-[#14274E] text-[#0A1931] dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              Map
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('grid')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                displayMode === 'grid'
                  ? 'bg-white dark:bg-[#14274E] text-[#0A1931] dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              Grid
            </button>
          </div>
        </div>
      </div>

      {/* Empty Search Result */}
      {filteredCurriculum.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-12 text-center space-y-3">
          <p className="font-display text-lg font-semibold text-[#0A1931] dark:text-white">
            No missions match your filter
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Clear your search or difficulty filter to explore all 30 days of Python.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setDifficultyFilter('all');
              setOnlyBookmarked(false);
            }}
            className="px-4 py-2 rounded-lg bg-[#D4A84B] text-[#060E1F] text-xs font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : displayMode === 'map' ? (
        /* Interactive Module-by-Module Circuit Mission Map */
        <div className="space-y-10">
          {COURSE_MODULES.map((mod) => {
            const daysInMod = filteredCurriculum.filter((d) => d.moduleIndex === mod.index);
            if (daysInMod.length === 0) return null;

            const modCompleted = daysInMod.filter(
              (d) => progressMap[d.dayNumber]?.status === 'completed'
            ).length;

            return (
              <section key={mod.index} className="space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono text-[#B48425] dark:text-[#E4BA5E]">
                      Module 0{mod.index} · {mod.days}
                    </p>
                    <h2 className="font-display text-xl font-bold text-[#0A1931] dark:text-white">
                      {mod.name}
                    </h2>
                  </div>
                  <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {modCompleted} / {daysInMod.length} Completed
                  </p>
                </div>

                {/* Circuit Path Nodes */}
                <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {daysInMod.map((day) => {
                    const prog = progressMap[day.dayNumber];
                    const unlocked = isDayUnlocked(day.dayNumber);
                    const isCompleted = prog?.status === 'completed';
                    const isCurrent = day.dayNumber === nextActiveDay;
                    const pct = prog?.completionPercentage ?? 0;

                    return (
                      <div
                        key={day.dayNumber}
                        className={`relative rounded-xl border p-5 transition-all flex flex-col justify-between gap-4 ${
                          isCompleted
                            ? 'border-[#10B981]/50 bg-emerald-50/40 dark:bg-[#092128]/70'
                            : isCurrent
                            ? 'border-[#D4A84B] bg-amber-50/40 dark:bg-[#132242] ring-1 ring-[#D4A84B]/40'
                            : unlocked
                            ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] hover:border-[#D4A84B]/60'
                            : 'border-slate-200/80 dark:border-slate-800/60 bg-slate-50 dark:bg-[#081226] opacity-75'
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-bold tabular-nums text-[#B48425] dark:text-[#E4BA5E]">
                              Day {String(day.dayNumber).padStart(2, '0')} · {day.xpReward} XP
                            </span>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void toggleBookmark(day.dayNumber);
                                }}
                                aria-label={`Bookmark Day ${day.dayNumber}`}
                                className="p-1 text-slate-400 hover:text-[#D4A84B] cursor-pointer"
                              >
                                <Bookmark
                                  className={`w-4 h-4 ${
                                    prog?.bookmarked ? 'fill-[#D4A84B] text-[#D4A84B]' : ''
                                  }`}
                                />
                              </button>
                              {isCompleted ? (
                                <CheckCircle2 className="w-4 h-4 text-[#10B981]" aria-label="Completed" />
                              ) : !unlocked ? (
                                <Lock className="w-4 h-4 text-slate-400" aria-label="Locked" />
                              ) : null}
                            </div>
                          </div>

                          <h3 className="font-display text-base font-bold text-[#0A1931] dark:text-white leading-snug">
                            {day.title}
                          </h3>

                          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                            {day.description}
                          </p>
                        </div>

                        <div className="space-y-3 pt-2 border-t border-slate-200/70 dark:border-slate-800/80">
                          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                            <span className="capitalize">{day.difficulty}</span>
                            <span className="font-mono tabular-nums">{pct}%</span>
                          </div>

                          <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full transition-all ${
                                isCompleted ? 'bg-[#10B981]' : 'bg-[#D4A84B]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>

                          <button
                            type="button"
                            disabled={!unlocked}
                            onClick={() => openDay(day.dayNumber)}
                            className={`w-full py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed ${
                              isCompleted
                                ? 'bg-[#10B981]/15 text-[#059669] dark:text-[#5FFFA8] hover:bg-[#10B981]/25'
                                : unlocked
                                ? 'bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F]'
                                : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-500'
                            }`}
                          >
                            {isCompleted
                              ? 'Review Mission'
                              : isCurrent
                              ? 'Launch Active Mission'
                              : unlocked
                              ? 'Open Mission'
                              : `Complete Day ${day.dayNumber - 1} to Unlock`}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        /* Clean Flat Curriculum Table / Grid */
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#081226]">
                  <th className="py-3 px-4 font-semibold">Day</th>
                  <th className="py-3 px-4 font-semibold">Lesson & Module</th>
                  <th className="py-3 px-4 font-semibold">Difficulty</th>
                  <th className="py-3 px-4 font-semibold text-right">XP</th>
                  <th className="py-3 px-4 font-semibold text-right">Progress</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                {filteredCurriculum.map((day) => {
                  const prog = progressMap[day.dayNumber];
                  const unlocked = isDayUnlocked(day.dayNumber);
                  const pct = prog?.completionPercentage ?? 0;
                  return (
                    <tr
                      key={day.dayNumber}
                      className="hover:bg-slate-50 dark:hover:bg-[#102040]/60 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono font-bold tabular-nums text-[#B48425] dark:text-[#E4BA5E]">
                        {String(day.dayNumber).padStart(2, '0')}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#0A1931] dark:text-white">{day.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Module {day.moduleIndex} · {day.moduleName}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs capitalize text-slate-600 dark:text-slate-300">
                        {day.difficulty}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-right text-[#059669] dark:text-[#5FFFA8]">
                        {day.xpReward} XP
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-right text-slate-600 dark:text-slate-300">
                        {pct}%
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          disabled={!unlocked}
                          onClick={() => openDay(day.dayNumber)}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:cursor-not-allowed whitespace-nowrap ${
                            unlocked
                              ? 'bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F]'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                          }`}
                        >
                          {unlocked ? (pct >= 100 ? 'Review' : 'Start') : 'Locked'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
