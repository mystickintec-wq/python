import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CheckSquare,
  Clock,
  ExternalLink,
  FolderGit2,
  GitBranch,
  Layers,
  Send,
  Square,
  Trophy,
} from 'lucide-react';
import { PythonEditor } from '../components/PythonEditor';
import { useApp } from '../context/AppContext';
import { BRAND_LOGO_URL } from '../data/curriculum';
import { PROJECT_CATEGORIES, PROJECT_LAB_SOURCE_URL } from '../data/projectLab';
import { ACADEMY_DEEP_LINK_EVENT, DEEP_LINK_STORAGE_KEYS } from '../lib/academySearch';
import type { DifficultyLevel, ProjectCategory, ProjectLabItem } from '../types';

export const ProjectLabView: React.FC = () => {
  const { projectLabItems, projectProgressMap, saveStudentProject, firebaseUser, openAuthModal } = useApp();

  const [viewMode, setViewMode] = useState<'catalog' | 'portfolio'>('catalog');
  const [collectionFilter, setCollectionFilter] = useState<'all' | 'pbl' | 'mini'>(() => {
    try {
      const requested = window.sessionStorage.getItem('cq_projects_initial_collection');
      if (requested === 'mini' || requested === 'pbl' || requested === 'all') {
        window.sessionStorage.removeItem('cq_projects_initial_collection');
        return requested;
      }
    } catch {
      // Ignore storage access errors
    }
    return 'all';
  });
  const [categoryFilter, setCategoryFilter] = useState<ProjectCategory | 'all'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<
    DifficultyLevel | 'absolute_beginner' | 'elementary' | 'professional' | 'all'
  >('all');
  const [activeProject, setActiveProject] = useState<ProjectLabItem | null>(null);

  // Project workspace form state
  const [codeDraft, setCodeDraft] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [completedMilestones, setCompletedMilestones] = useState<string[]>([]);
  const [testsPassed, setTestsPassed] = useState(false);
  const [saving, setSaving] = useState(false);

  const openProjectWorkspace = useCallback(
    (project: ProjectLabItem) => {
      const existing = projectProgressMap[project.id];
      setActiveProject(project);
      setCodeDraft(existing?.submittedCode || project.starterCode);
      setRepoUrl(existing?.repoUrl || '');
      setNotes(existing?.notes || '');
      setCompletedMilestones(existing?.completedMilestones || []);
      setTestsPassed(existing?.status === 'submitted' || existing?.status === 'approved');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [projectProgressMap]
  );

  useEffect(() => {
    const consumeDeepLink = () => {
      try {
        const targetId = window.sessionStorage.getItem(DEEP_LINK_STORAGE_KEYS.projectLab);
        if (!targetId) return;
        const match = projectLabItems.find((p) => p.id === targetId);
        if (match) {
          window.sessionStorage.removeItem(DEEP_LINK_STORAGE_KEYS.projectLab);
          setViewMode('catalog');
          openProjectWorkspace(match);
        }
      } catch {
        // Ignore storage errors
      }
    };
    consumeDeepLink();
    window.addEventListener(ACADEMY_DEEP_LINK_EVENT, consumeDeepLink);
    return () => window.removeEventListener(ACADEMY_DEEP_LINK_EVENT, consumeDeepLink);
  }, [projectLabItems, openProjectWorkspace]);

  const filteredProjects = useMemo(() => {
    return projectLabItems.filter((p) => {
      const colType = p.collectionType ?? 'pbl';
      if (collectionFilter !== 'all' && colType !== collectionFilter) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (difficultyFilter === 'absolute_beginner') {
        if (p.beginnerTier !== 'absolute_beginner') return false;
      } else if (difficultyFilter === 'elementary') {
        if (p.difficulty !== 'beginner' || p.beginnerTier === 'absolute_beginner') return false;
      } else if (difficultyFilter === 'professional') {
        if (p.difficulty !== 'advanced' || (p.estimatedHours || 0) < 4) return false;
      } else if (difficultyFilter !== 'all' && p.difficulty !== difficultyFilter) {
        return false;
      }
      return true;
    });
  }, [projectLabItems, collectionFilter, categoryFilter, difficultyFilter]);

  const pblCount = useMemo(
    () => projectLabItems.filter((p) => (p.collectionType ?? 'pbl') === 'pbl').length,
    [projectLabItems]
  );
  const miniCount = useMemo(
    () => projectLabItems.filter((p) => p.collectionType === 'mini').length,
    [projectLabItems]
  );

  const portfolioEntries = useMemo(
    () => Object.values(projectProgressMap),
    [projectProgressMap]
  );

  const toggleMilestone = (id: string) => {
    setCompletedMilestones((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSave = async (status: 'in_progress' | 'submitted') => {
    if (!activeProject) return;
    if (!firebaseUser) {
      openAuthModal();
      return;
    }
    setSaving(true);
    await saveStudentProject({
      projectId: activeProject.id,
      projectTitle: activeProject.title,
      completedMilestones,
      submittedCode: codeDraft,
      repoUrl,
      notes,
      status,
      xpReward: status === 'submitted' ? activeProject.xpReward : undefined,
    });
    setSaving(false);
  };

  // Detailed Project Workspace
  if (activeProject) {
    const existing = projectProgressMap[activeProject.id];
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <button
          type="button"
          onClick={() => setActiveProject(null)}
          className="text-sm text-slate-600 dark:text-slate-400 hover:text-[#B48425] dark:hover:text-[#E4BA5E] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Project Lab Catalog
        </button>

        {/* Project Header */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold uppercase text-[#B48425] dark:text-[#E4BA5E]">
                  {activeProject.category.replace('_', ' ')}
                </span>
                <span>·</span>
                <span className="uppercase">{activeProject.difficulty}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="w-3.5 h-3.5" /> ~{activeProject.estimatedHours} hrs
                </span>
                <span>·</span>
                <span className="font-mono font-semibold text-[#059669] dark:text-[#5FFFA8]">
                  +{activeProject.xpReward} XP
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A1931] dark:text-white">
                {activeProject.title}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 max-w-3xl">
                {activeProject.summary}
              </p>
            </div>

            {existing && (
              <div className="text-right">
                <span className="text-xs font-semibold uppercase text-[#059669] dark:text-[#5FFFA8]">
                  Status: {existing.status.replace('_', ' ')}
                </span>
                {existing.score > 0 && (
                  <p className="text-sm font-mono font-bold text-[#0A1931] dark:text-white mt-0.5">
                    Score: {existing.score} / 100
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Explicit Source Attribution Notice */}
          <div className="rounded-xl bg-slate-50 dark:bg-[#071022] border border-slate-200 dark:border-slate-800 p-3.5 text-xs text-slate-600 dark:text-slate-400 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-semibold text-[#0A1931] dark:text-slate-200">
                Source Reference:
              </span>{' '}
              {activeProject.sourceAttribution.referenceTitle} ({activeProject.sourceAttribution.repoName} ·{' '}
              {activeProject.sourceAttribution.license}).{' '}
              <span className="italic">{activeProject.sourceAttribution.contentNote}</span>
            </div>
            <a
              href={activeProject.sourceAttribution.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#B48425] dark:text-[#E4BA5E] font-medium inline-flex items-center gap-1 hover:underline shrink-0"
            >
              View Original Repo <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Objectives, Milestones & Submission */}
          <div className="lg:col-span-4 space-y-5">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-5 space-y-3">
              <h3 className="font-display font-bold text-sm text-[#0A1931] dark:text-white">
                Learning Objectives
              </h3>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                {activeProject.objectives.map((obj, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#D4A84B] shrink-0 mt-0.5" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>

              {activeProject.concepts && activeProject.concepts.length > 0 && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
                  <p className="text-[11px] font-semibold text-[#0A1931] dark:text-slate-200">
                    Required Python Concepts
                  </p>
                  <p className="text-xs font-mono text-slate-600 dark:text-slate-300">
                    {activeProject.concepts.join(' · ')}
                  </p>
                </div>
              )}

              {activeProject.prerequisites && activeProject.prerequisites.length > 0 && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
                  <p className="text-[11px] font-semibold text-[#0A1931] dark:text-slate-200">
                    Prerequisites
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {activeProject.prerequisites.join(' · ')}
                  </p>
                </div>
              )}

              {activeProject.realWorldConnection && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
                  <p className="text-[11px] font-semibold text-[#059669] dark:text-[#5FFFA8]">
                    Real-World Connection
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeProject.realWorldConnection}
                  </p>
                </div>
              )}
            </div>

            {activeProject.steps && activeProject.steps.length > 0 && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-5 space-y-2.5">
                <h3 className="font-display font-bold text-sm text-[#0A1931] dark:text-white">
                  Step-by-Step Build Instructions
                </h3>
                <ol className="space-y-2 text-xs text-slate-600 dark:text-slate-300 list-decimal list-inside">
                  {activeProject.steps.map((step, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ol>
                {activeProject.expectedOutput && (
                  <div className="mt-2 p-2.5 rounded-lg bg-slate-50 dark:bg-[#071022] border border-slate-200 dark:border-slate-800">
                    <p className="text-[11px] font-semibold text-[#B48425] dark:text-[#E4BA5E]">
                      Expected Result
                    </p>
                    <p className="text-[11px] font-mono text-slate-700 dark:text-slate-300 mt-0.5 break-words">
                      {activeProject.expectedOutput}
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-5 space-y-3">
              <h3 className="font-display font-bold text-sm text-[#0A1931] dark:text-white">
                Project Milestones ({completedMilestones.length}/{activeProject.milestones.length})
              </h3>
              <div className="space-y-2">
                {activeProject.milestones.map((m) => {
                  const checked = completedMilestones.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleMilestone(m.id)}
                      className="w-full text-left flex items-start gap-2.5 p-2.5 rounded-lg hover:bg-slate-50 dark:hover:bg-[#112447] transition-colors cursor-pointer"
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-[#059669] dark:text-[#5FFFA8] shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="text-xs font-semibold text-[#0A1931] dark:text-slate-100">
                          {m.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {m.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Submission & Portfolio Box */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-5 space-y-3">
              <h3 className="font-display font-bold text-sm text-[#0A1931] dark:text-white">
                Portfolio Submission
              </h3>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  GitHub Repository URL (optional)
                </label>
                <input
                  type="url"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/username/python-project"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060E1F] text-xs text-[#0A1931] dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Architecture & Implementation Notes
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Explain key design choices, edge cases handled, or future improvements..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060E1F] text-xs text-[#0A1931] dark:text-slate-100"
                />
              </div>

              {existing?.feedback && (
                <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-[#5FFFA8]">
                  <strong>Instructor Feedback:</strong> {existing.feedback}
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave('in_progress')}
                  className="flex-1 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#D4A84B] cursor-pointer"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  disabled={saving || !testsPassed}
                  onClick={() => void handleSave('submitted')}
                  title={!testsPassed ? 'Pass all project unit tests first to submit for XP' : ''}
                  className="flex-1 py-2 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Submit Project
                </button>
              </div>
              {!testsPassed && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Pass all automated unit tests in the editor to unlock official submission and +{activeProject.xpReward} XP.
                </p>
              )}
            </div>
          </div>

          {/* Right: Interactive Project Editor + Unit Test Runner + Extensions */}
          <div className="lg:col-span-8 space-y-5">
            <PythonEditor
              key={activeProject.id}
              title={activeProject.title}
              initialCode={codeDraft}
              hint={activeProject.hint}
              testCases={activeProject.testCases}
              serverAssessment={
                !activeProject.isCustom
                  ? { assessmentType: 'project', targetId: activeProject.id }
                  : undefined
              }
              draftScopeKey={`projlab_${activeProject.id}`}
              heightClass="h-[28rem]"
              submitLabel="Verify Project Tests"
              onCodeChange={setCodeDraft}
              onUnitTestsCompleted={(res) => {
                if (res.passed) {
                  setTestsPassed(true);
                  setCompletedMilestones(activeProject.milestones.map((m) => m.id));
                }
              }}
            />

            {((activeProject.challenges && activeProject.challenges.length > 0) ||
              (activeProject.improvements && activeProject.improvements.length > 0)) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeProject.challenges && activeProject.challenges.length > 0 && (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-5 space-y-2">
                    <h3 className="font-display font-bold text-sm text-[#0A1931] dark:text-white">
                      Extension Coding Challenges
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                      {activeProject.challenges.map((ch, idx) => (
                        <li key={idx} className="leading-relaxed">
                          • {ch}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeProject.improvements && activeProject.improvements.length > 0 && (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-5 space-y-2">
                    <h3 className="font-display font-bold text-sm text-[#0A1931] dark:text-white">
                      Possible Portfolio Improvements
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                      {activeProject.improvements.map((imp, idx) => (
                        <li key={idx} className="leading-relaxed">
                          • {imp}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Branded Header */}
      <div className="flex flex-wrap items-center justify-between gap-6 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="flex items-center gap-4">
          <img
            src={BRAND_LOGO_URL}
            alt="Code Quest Project Lab logo"
            className="w-12 h-12 rounded-full object-cover ring-2 ring-[#D4A84B]/60 shrink-0"
            referrerPolicy="no-referrer"
          />
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#B48425] dark:text-[#E4BA5E]">
              Pillar 3 · Real-World Builds
            </p>
            <h1 className="font-display text-3xl font-bold text-[#0A1931] dark:text-white">
              Python Project Lab
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Build portfolio-grade Python systems verified by automated tests, referencing curated Python tutorials from{' '}
              <a
                href={PROJECT_LAB_SOURCE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#B48425] dark:text-[#E4BA5E] hover:underline"
              >
                practical-tutorials/project-based-learning
              </a>{' '}
              (MIT License).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('catalog')}
            className={`px-4 py-2 rounded-xl text-sm font-medium inline-flex items-center gap-2 cursor-pointer ${
              viewMode === 'catalog'
                ? 'bg-[#D4A84B] text-[#060E1F] font-semibold'
                : 'border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Layers className="w-4 h-4" /> Project Catalog ({projectLabItems.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('portfolio')}
            className={`px-4 py-2 rounded-xl text-sm font-medium inline-flex items-center gap-2 cursor-pointer ${
              viewMode === 'portfolio'
                ? 'bg-[#D4A84B] text-[#060E1F] font-semibold'
                : 'border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            <FolderGit2 className="w-4 h-4" /> My Portfolio ({portfolioEntries.length})
          </button>
        </div>
      </div>

      {viewMode === 'catalog' ? (
        <>
          {/* Collection Track Switcher (PBL vs Python Mini Projects) */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#0D1C38] border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setCollectionFilter('all')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  collectionFilter === 'all'
                    ? 'bg-[#D4A84B] text-[#060E1F]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#0A1931] dark:hover:text-white'
                }`}
              >
                All Tracks ({projectLabItems.length})
              </button>
              <button
                type="button"
                onClick={() => setCollectionFilter('pbl')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  collectionFilter === 'pbl'
                    ? 'bg-[#D4A84B] text-[#060E1F]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#0A1931] dark:hover:text-white'
                }`}
              >
                Project-Based Learning ({pblCount})
              </button>
              <button
                type="button"
                onClick={() => setCollectionFilter('mini')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  collectionFilter === 'mini'
                    ? 'bg-[#D4A84B] text-[#060E1F]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#0A1931] dark:hover:text-white'
                }`}
              >
                Python Mini Projects ({miniCount})
              </button>
            </div>

            <select
              aria-label="Filter projects by difficulty"
              value={difficultyFilter}
              onChange={(e) =>
                setDifficultyFilter(
                  e.target.value as
                    | DifficultyLevel
                    | 'absolute_beginner'
                    | 'elementary'
                    | 'professional'
                    | 'all'
                )
              }
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1C38] text-xs font-medium text-[#0A1931] dark:text-slate-200"
            >
              <option value="all">All Skill Tiers</option>
              <option value="absolute_beginner">Absolute Beginner</option>
              <option value="beginner">Beginner Projects</option>
              <option value="elementary">Elementary Projects</option>
              <option value="intermediate">Intermediate Projects</option>
              <option value="advanced">Advanced Projects</option>
              <option value="professional">Professional Projects</option>
            </select>
          </div>

          {/* Category Filters */}
          <div className="flex flex-wrap items-center gap-1.5">
            {PROJECT_CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setCategoryFilter(c.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  categoryFilter === c.key
                    ? 'bg-[#0A1931] dark:bg-[#E4BA5E] text-white dark:text-[#060E1F] font-semibold'
                    : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] text-slate-600 dark:text-slate-300 hover:border-[#D4A84B]/60'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* Project Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => {
              const prog = projectProgressMap[project.id];
              const tierLabel =
                project.beginnerTier === 'absolute_beginner'
                  ? 'Absolute Beginner'
                  : project.difficulty;
              return (
                <div
                  key={project.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-6 flex flex-col justify-between gap-5 hover:border-[#D4A84B]/70 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold uppercase text-[#B48425] dark:text-[#E4BA5E]">
                        {project.collectionType === 'mini' ? 'Mini Project' : project.category.replace('_', ' ')} · {tierLabel}
                      </span>
                      <span className="font-mono font-semibold text-[#059669] dark:text-[#5FFFA8] tabular-nums">
                        +{project.xpReward} XP
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
                      {project.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {project.summary}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Ref: {project.sourceAttribution.referenceTitle} · ~{project.estimatedHours} hrs ·{' '}
                      {project.testCases.length} tests
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                    {prog ? (
                      <span className="text-xs font-semibold text-[#059669] dark:text-[#5FFFA8] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {prog.status === 'approved'
                          ? `Approved (${prog.score}/100)`
                          : prog.status === 'submitted'
                          ? 'Submitted'
                          : `${prog.completedMilestones.length}/${project.milestones.length} steps`}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">Not started</span>
                    )}

                    <button
                      type="button"
                      onClick={() => openProjectWorkspace(project)}
                      className="px-4 py-2 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] font-semibold text-xs cursor-pointer"
                    >
                      {prog ? 'Continue Build' : 'Launch Project'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        /* Personal Student Portfolio Showcase */
        <div className="space-y-4">
          {portfolioEntries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-3">
              <Trophy className="w-10 h-10 text-[#D4A84B] mx-auto" />
              <h3 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
                Your Python Portfolio Starts Here
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Launch any project from the catalog, pass the automated tests, and submit your build to showcase it in your developer portfolio.
              </p>
              <button
                type="button"
                onClick={() => setViewMode('catalog')}
                className="px-4 py-2 rounded-xl bg-[#D4A84B] text-[#060E1F] font-semibold text-sm cursor-pointer"
              >
                Explore Project Catalog
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {portfolioEntries.map((entry) => {
                const catalogItem = projectLabItems.find((p) => p.id === entry.projectId);
                return (
                  <div
                    key={entry.projectId}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display font-bold text-base text-[#0A1931] dark:text-white">
                          {entry.projectTitle}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Status: <strong className="uppercase">{entry.status.replace('_', ' ')}</strong>
                          {entry.score > 0 ? ` · Score: ${entry.score}/100` : ''}
                        </p>
                      </div>
                      {catalogItem && (
                        <button
                          type="button"
                          onClick={() => openProjectWorkspace(catalogItem)}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:border-[#D4A84B] cursor-pointer"
                        >
                          Open
                        </button>
                      )}
                    </div>
                    {entry.notes && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3">
                        {entry.notes}
                      </p>
                    )}
                    {entry.repoUrl && /^https?:\/\//i.test(entry.repoUrl) && (
                      <a
                        href={entry.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-[#B48425] dark:text-[#E4BA5E] hover:underline"
                      >
                        <GitBranch className="w-3.5 h-3.5" /> {entry.repoUrl}
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
