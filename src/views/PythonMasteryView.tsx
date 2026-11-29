import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, ExternalLink, Sparkles } from 'lucide-react';
import { PythonEditor } from '../components/PythonEditor';
import { useApp } from '../context/AppContext';
import {
  LEARN_PYTHON_SOURCE_URL,
  MASTERY_CATEGORIES,
  PYTHON_MASTERY_TOPICS,
} from '../data/pythonMastery';
import { ACADEMY_DEEP_LINK_EVENT, DEEP_LINK_STORAGE_KEYS } from '../lib/academySearch';
import type { MasteryCategoryKey } from '../types';

export const PythonMasteryView: React.FC = () => {
  const { xpTransactions, awardBonusXp } = useApp();
  const [category, setCategory] = useState<MasteryCategoryKey | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string>(PYTHON_MASTERY_TOPICS[0].id);

  useEffect(() => {
    const consumeDeepLink = () => {
      try {
        const targetId = window.sessionStorage.getItem(DEEP_LINK_STORAGE_KEYS.masteryTopic);
        if (!targetId) return;
        window.sessionStorage.removeItem(DEEP_LINK_STORAGE_KEYS.masteryTopic);
        const match = PYTHON_MASTERY_TOPICS.find((t) => t.id === targetId);
        if (match) {
          setCategory('all');
          setSelectedId(match.id);
        }
      } catch {
        // Ignore storage errors
      }
    };
    consumeDeepLink();
    window.addEventListener(ACADEMY_DEEP_LINK_EVENT, consumeDeepLink);
    return () => window.removeEventListener(ACADEMY_DEEP_LINK_EVENT, consumeDeepLink);
  }, []);

  const completedKeys = useMemo(
    () => new Set(xpTransactions.map((t) => t.sourceKey)),
    [xpTransactions]
  );

  const visibleTopics = useMemo(
    () =>
      category === 'all'
        ? PYTHON_MASTERY_TOPICS
        : PYTHON_MASTERY_TOPICS.filter((t) => t.category === category),
    [category]
  );

  const activeTopic =
    visibleTopics.find((t) => t.id === selectedId) || visibleTopics[0] || PYTHON_MASTERY_TOPICS[0];

  const completedCount = PYTHON_MASTERY_TOPICS.filter((t) =>
    completedKeys.has(`mastery_${t.id}`)
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#B48425] dark:text-[#E4BA5E]">
            Pillar 4 · Idiomatic Deep Dives
          </p>
          <h1 className="font-display text-3xl font-bold text-[#0A1931] dark:text-white">
            Python Mastery Library
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Assertion-driven reference guides and live coding drills structured around{' '}
            <a
              href={LEARN_PYTHON_SOURCE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#B48425] dark:text-[#E4BA5E] hover:underline"
            >
              trekhleb/learn-python
            </a>{' '}
            (MIT License) to deepen your mastery beyond the 30-day roadmap.
          </p>
        </div>

        <div className="text-right">
          <p className="text-xs text-slate-500 dark:text-slate-400">Mastery Topics Verified</p>
          <p className="font-display text-2xl font-bold text-[#059669] dark:text-[#5FFFA8] tabular-nums">
            {completedCount} / {PYTHON_MASTERY_TOPICS.length}
          </p>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-1.5">
        {MASTERY_CATEGORIES.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => {
              setCategory(c.key);
              const first =
                c.key === 'all'
                  ? PYTHON_MASTERY_TOPICS[0]
                  : PYTHON_MASTERY_TOPICS.find((t) => t.category === c.key);
              if (first) setSelectedId(first.id);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              category === c.key
                ? 'bg-[#D4A84B] text-[#060E1F] font-semibold'
                : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] text-slate-600 dark:text-slate-300 hover:border-[#D4A84B]/60'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-2.5">
          {visibleTopics.map((topic) => {
            const done = completedKeys.has(`mastery_${topic.id}`);
            const selected = activeTopic.id === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => setSelectedId(topic.id)}
                className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                  selected
                    ? 'border-[#D4A84B] bg-[#D4A84B]/10 dark:bg-[#112447]'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] font-mono text-[#B48425] dark:text-[#E4BA5E]">
                    {topic.sourcePath}
                  </span>
                  {done && <CheckCircle2 className="w-4 h-4 text-[#059669] dark:text-[#5FFFA8] shrink-0" />}
                </div>
                <h3 className="font-display font-bold text-sm text-[#0A1931] dark:text-white mt-1">
                  {topic.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                  {topic.summary}
                </p>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#B48425] dark:text-[#E4BA5E] uppercase">
                  {activeTopic.categoryLabel} · +{activeTopic.xpReward} XP
                </p>
                <h2 className="font-display text-2xl font-bold text-[#0A1931] dark:text-white mt-0.5">
                  {activeTopic.title}
                </h2>
              </div>

              <a
                href={activeTopic.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#D4A84B] inline-flex items-center gap-1.5"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#D4A84B]" />
                {activeTopic.sourcePath} <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {activeTopic.explanation}
            </p>

            <div className="rounded-xl bg-slate-50 dark:bg-[#071022] border border-slate-200 dark:border-slate-800 p-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Key Idioms & Takeaways
              </p>
              <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                {activeTopic.keyTakeaways.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-[#D4A84B] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Assertion Reference Example
              </p>
              <pre className="p-4 rounded-xl bg-[#050B18] border border-slate-800 font-mono text-xs text-[#5FFFA8] overflow-x-auto leading-relaxed">
                {activeTopic.codeExample}
              </pre>
            </div>
          </div>

          <div className="space-y-3">
            <div className="px-1">
              <h3 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
                Interactive Mastery Check
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                {activeTopic.practicePrompt}
              </p>
            </div>

            <PythonEditor
              key={activeTopic.id}
              title={`Mastery Drill · ${activeTopic.categoryLabel}`}
              initialCode={activeTopic.practiceStarterCode}
              testCases={activeTopic.testCases}
              draftScopeKey={`mastery_${activeTopic.id}`}
              heightClass="h-64"
              onUnitTestsCompleted={(res) => {
                if (res.passed) {
                  void awardBonusXp(
                    `mastery_${activeTopic.id}`,
                    `Mastered Topic: ${activeTopic.title}`,
                    activeTopic.xpReward
                  );
                }
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
