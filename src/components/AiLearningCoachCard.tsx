import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Brain,
  Code2,
  FolderGit2,
  Loader2,
  Sparkles,
  Target,
} from 'lucide-react';
import { PythonEditor } from './PythonEditor';
import { useApp } from '../context/AppContext';
import { apiUrl } from '../lib/apiClient';
import { inferLearningLevel, LEARNING_LEVEL_OPTIONS } from '../lib/tutorMarkdown';
import type { PersonalizedLearningPlan } from '../lib/geminiTutor';

function getLast7Days(): { dateKey: string; label: string }[] {
  const days: { dateKey: string; label: string }[] = [];
  const now = new Date();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    days.push({
      dateKey: `${yyyy}-${mm}-${dd}`,
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
    });
  }
  return days;
}

export const AiLearningCoachCard: React.FC = () => {
  const {
    firebaseUser,
    curriculum,
    progressMap,
    projectProgressMap,
    quizAttempts,
    codingSubmissions,
    dailyActivities,
    myLeaderboard,
    openDay,
    setActiveView,
  } = useApp();

  const [plan, setPlan] = useState<PersonalizedLearningPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showRevisionEditor, setShowRevisionEditor] = useState(false);

  const analytics = useMemo(() => {
    const completedDaysCount = Object.values(progressMap).filter((p) => p.status === 'completed').length;
    const remainingLessons = Math.max(0, 30 - completedDaysCount);
    const totalXp = myLeaderboard?.totalXp ?? 0;
    const level = inferLearningLevel(completedDaysCount, totalXp);
    const levelLabel = LEARNING_LEVEL_OPTIONS.find((o) => o.value === level)?.label || 'Beginner';

    const avgQuizScore =
      quizAttempts.length > 0
        ? Math.round(quizAttempts.reduce((sum, q) => sum + (q.score || 0), 0) / quizAttempts.length)
        : null;

    const passedCoding = codingSubmissions.filter((s) => s.executionStatus === 'passed').length;
    const codingPassRate =
      codingSubmissions.length > 0
        ? Math.round((passedCoding / codingSubmissions.length) * 100)
        : null;

    // Identify struggling topics from failed quizzes & coding submissions
    const dayTitleMap = new Map(curriculum.map((d) => [d.dayNumber, d.title]));
    const weakSet = new Set<string>();
    const strongSet = new Set<string>();

    for (const q of quizAttempts) {
      const title = dayTitleMap.get(q.dayNumber) || `Day ${q.dayNumber}`;
      if (!q.passed || q.score < 75) weakSet.add(title);
      else strongSet.add(title);
    }
    for (const sub of codingSubmissions) {
      const title = dayTitleMap.get(sub.dayNumber) || sub.exerciseTitle;
      if (sub.executionStatus !== 'passed') weakSet.add(title);
      else strongSet.add(title);
    }

    const activityByDate = new Map(dailyActivities.map((a) => [a.activityDate, a.xpEarned || 0]));
    const weeklySeries = getLast7Days().map((d) => ({
      ...d,
      xp: activityByDate.get(d.dateKey) || 0,
    }));
    const weeklyTotalXp = weeklySeries.reduce((sum, d) => sum + d.xp, 0);
    const maxDayXp = Math.max(50, ...weeklySeries.map((d) => d.xp));

    return {
      completedDaysCount,
      remainingLessons,
      level,
      levelLabel,
      avgQuizScore,
      codingPassRate,
      strugglingTopics: Array.from(weakSet).slice(0, 6),
      recentPassedTopics: Array.from(strongSet).slice(0, 6),
      completedProjectCount: Object.values(projectProgressMap).filter(
        (p) => p.status === 'submitted' || p.status === 'approved'
      ).length,
      weeklySeries,
      weeklyTotalXp,
      maxDayXp,
    };
  }, [curriculum, progressMap, projectProgressMap, quizAttempts, codingSubmissions, dailyActivities, myLeaderboard?.totalXp]);

  const handleGeneratePlan = async () => {
    if (!firebaseUser || loading) return;
    setLoading(true);
    setError(null);

    try {
      const token = await firebaseUser.getIdToken();
      const resp = await fetch(apiUrl('/api/tutor/recommendations'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          level: analytics.level,
          completedDaysCount: analytics.completedDaysCount,
          currentStreak: myLeaderboard?.currentStreak ?? 0,
          averageQuizScore: analytics.avgQuizScore,
          codingPassRate: analytics.codingPassRate,
          strugglingTopics: analytics.strugglingTopics,
          recentPassedTopics: analytics.recentPassedTopics,
          completedProjectCount: analytics.completedProjectCount,
        }),
      });

      const data = (await resp.json().catch(() => ({}))) as PersonalizedLearningPlan & { error?: string };
      if (!resp.ok || !data.learnerSummary) {
        throw new Error(data.error || 'Could not generate AI recommendations right now.');
      }

      setPlan(data);
      setShowRevisionEditor(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Coach right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Performance Analytics & 7-Day Weekly Learning Statistics */}
      <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-mono text-[#059669] dark:text-[#5FFFA8]">
              Weekly Learning Statistics
            </p>
            <h2 className="font-display text-lg font-bold text-[#0A1931] dark:text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#D4A84B]" />
              Performance Analytics
            </h2>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-[#D4A84B]/15 text-[#B48425] dark:text-[#E4BA5E] text-xs font-semibold">
            {analytics.levelLabel}
          </span>
        </div>

        {/* Performance Stat Trio */}
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#081226] border border-slate-200/80 dark:border-slate-800">
            <p className="text-[11px] text-slate-500">Remaining</p>
            <p className="font-mono text-lg font-bold text-[#0A1931] dark:text-white tabular-nums mt-0.5">
              {analytics.remainingLessons}
            </p>
            <p className="text-[10px] text-slate-400">lessons left</p>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#081226] border border-slate-200/80 dark:border-slate-800">
            <p className="text-[11px] text-slate-500">Quiz Avg</p>
            <p className="font-mono text-lg font-bold text-[#B48425] dark:text-[#E4BA5E] tabular-nums mt-0.5">
              {analytics.avgQuizScore !== null ? `${analytics.avgQuizScore}%` : '—'}
            </p>
            <p className="text-[10px] text-slate-400">{quizAttempts.length} taken</p>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#081226] border border-slate-200/80 dark:border-slate-800">
            <p className="text-[11px] text-slate-500">Code Pass</p>
            <p className="font-mono text-lg font-bold text-[#059669] dark:text-[#5FFFA8] tabular-nums mt-0.5">
              {analytics.codingPassRate !== null ? `${analytics.codingPassRate}%` : '—'}
            </p>
            <p className="text-[10px] text-slate-400">{codingSubmissions.length} runs</p>
          </div>
        </div>

        {/* 7-Day XP Bar Chart */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-300">Last 7 Days XP</span>
            <span className="font-mono font-semibold text-[#059669] dark:text-[#5FFFA8] tabular-nums">
              +{analytics.weeklyTotalXp} XP
            </span>
          </div>
          <div className="grid grid-cols-7 gap-2 items-end h-28 pt-3 px-2 rounded-xl bg-slate-50 dark:bg-[#081226] border border-slate-200/80 dark:border-slate-800">
            {analytics.weeklySeries.map((day) => {
              const heightPct = day.xp > 0 ? Math.max(12, Math.round((day.xp / analytics.maxDayXp) * 100)) : 4;
              return (
                <div key={day.dateKey} className="flex flex-col items-center gap-1 h-full justify-end">
                  <div
                    title={`${day.label}: ${day.xp} XP`}
                    className={`w-full max-w-[26px] rounded-t-md transition-all ${
                      day.xp > 0
                        ? 'bg-gradient-to-t from-[#059669] to-[#5FFFA8]'
                        : 'bg-slate-200 dark:bg-slate-800'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="text-[10px] font-mono text-slate-500">{day.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Auto-Detected Focus Topics */}
        {analytics.strugglingTopics.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Topics Flagged for Extra Practice
            </p>
            <div className="flex flex-wrap gap-1.5">
              {analytics.strugglingTopics.map((topic) => (
                <span
                  key={topic}
                  className="px-2 py-0.5 rounded-md text-xs bg-amber-50 dark:bg-amber-950/40 border border-amber-300/60 dark:border-amber-700/60 text-amber-800 dark:text-amber-200"
                >
                  {topic}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right: AI Personalized Learning Coach & Revision Exercise Generator */}
      <div className="lg:col-span-7 rounded-2xl border border-[#D4A84B]/50 bg-white dark:bg-[#0B1730] p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-mono text-[#B48425] dark:text-[#E4BA5E] flex items-center gap-1.5">
              <Brain className="w-3.5 h-3.5" />
              AI Personalized Learning Coach
            </p>
            <h2 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
              Smart Study Plan & Custom Revision Drill
            </h2>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void handleGeneratePlan()}
            className="px-4 py-2 rounded-xl bg-[#0A1931] dark:bg-[#D4A84B] hover:opacity-95 text-white dark:text-[#060E1F] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Analyzing Progress...
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                {plan ? 'Refresh AI Study Plan' : 'Analyze Progress with AI'}
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {!plan ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-[#081226]/70 p-5 space-y-3">
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              Click <strong>Analyze Progress with AI</strong> to let the Gemini learning engine inspect your completed lessons, quiz accuracy, coding pass rate, and weak topics — then recommend your next lessons, ideal Project Lab build, and a custom Python revision exercise.
            </p>
            <div className="flex flex-wrap gap-2 text-xs text-slate-500">
              <span>• Adapts difficulty automatically</span>
              <span>• Zero personal info shared</span>
              <span>• Runnable revision starter code</span>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              {plan.learnerSummary}
            </p>

            {/* Recommended Lessons + Project */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#081226] border border-slate-200 dark:border-slate-800 space-y-2">
                <p className="text-xs font-semibold text-[#0A1931] dark:text-white flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-[#D4A84B]" />
                  Recommended Next Lessons
                </p>
                {plan.recommendedLessons.map((lesson) => (
                  <button
                    key={lesson.dayNumber}
                    type="button"
                    onClick={() => openDay(lesson.dayNumber)}
                    className="w-full text-left p-2 rounded-lg hover:bg-white dark:hover:bg-[#0E1E3B] transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-[#B48425] dark:text-[#E4BA5E] flex items-center justify-between">
                      <span>Day {lesson.dayNumber}: {lesson.title}</span>
                      <ArrowRight className="w-3 h-3" />
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                      {lesson.reason}
                    </p>
                  </button>
                ))}
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#081226] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-2">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#0A1931] dark:text-white flex items-center gap-1.5">
                    <FolderGit2 className="w-3.5 h-3.5 text-[#059669] dark:text-[#5FFFA8]" />
                    Recommended Project Lab Build
                  </p>
                  <p className="text-sm font-bold text-[#0A1931] dark:text-white">
                    {plan.recommendedProject.title}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    {plan.recommendedProject.reason}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveView('projects')}
                  className="text-xs font-semibold text-[#059669] dark:text-[#5FFFA8] hover:underline self-start cursor-pointer"
                >
                  Open Project Lab →
                </button>
              </div>
            </div>

            {/* Personalized Revision Exercise */}
            <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-mono text-[#059669] dark:text-[#5FFFA8] uppercase">
                    Personalized Revision Drill · {plan.revisionExercise.topic}
                  </p>
                  <h3 className="font-display text-sm font-bold text-[#0A1931] dark:text-white">
                    {plan.revisionExercise.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRevisionEditor((v) => !v)}
                  className="px-3 py-1.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  {showRevisionEditor ? 'Hide Editor' : 'Practice Now'}
                </button>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {plan.revisionExercise.prompt}
              </p>

              {showRevisionEditor && (
                <PythonEditor
                  initialCode={plan.revisionExercise.starterCode}
                  title={`AI Revision · ${plan.revisionExercise.title}`}
                  hint={plan.revisionExercise.hint}
                  heightClass="h-48"
                />
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
