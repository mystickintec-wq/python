import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Compass,
  ExternalLink,
  Globe,
  Layers,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  DEVELOPER_PORTFOLIOS_SOURCE_URL,
  PYTHON_CAREER_FIELDS,
} from '../data/pythonCareers';
import {
  PYTHON_RESOURCES,
  RESOURCE_PURPOSE_LABELS,
} from '../data/pythonResources';
import type { PythonResourceItem } from '../types';

export const ResourcesCareersView: React.FC = () => {
  const { setActiveView } = useApp();
  const [activeTab, setActiveTab] = useState<'resources' | 'careers'>(() => {
    try {
      const requested = window.sessionStorage.getItem('cq_resources_initial_tab');
      if (requested === 'careers' || requested === 'resources') {
        window.sessionStorage.removeItem('cq_resources_initial_tab');
        return requested;
      }
    } catch {
      // Ignore storage access errors
    }
    return 'resources';
  });
  const [purposeFilter, setPurposeFilter] = useState<PythonResourceItem['purpose'] | 'all'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');
  const [selectedFieldId, setSelectedFieldId] = useState<string>(PYTHON_CAREER_FIELDS[0].id);

  const officialResources = useMemo(
    () =>
      PYTHON_RESOURCES.filter((r) => {
        if (r.group !== 'official') return false;
        if (purposeFilter !== 'all' && r.purpose !== purposeFilter) return false;
        if (difficultyFilter !== 'all' && r.difficulty !== difficultyFilter) return false;
        return true;
      }),
    [purposeFilter, difficultyFilter]
  );

  const playgroundResources = useMemo(
    () =>
      PYTHON_RESOURCES.filter((r) => {
        if (r.group !== 'playground') return false;
        if (purposeFilter !== 'all' && r.purpose !== purposeFilter) return false;
        if (difficultyFilter !== 'all' && r.difficulty !== difficultyFilter) return false;
        return true;
      }),
    [purposeFilter, difficultyFilter]
  );

  const activeField =
    PYTHON_CAREER_FIELDS.find((f) => f.id === selectedFieldId) || PYTHON_CAREER_FIELDS[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header & Section Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="space-y-1.5 max-w-3xl">
          <p className="text-xs font-mono font-semibold text-[#059669] dark:text-[#5FFFA8]">
            Code Quest Reference & Career Explorer · 100% Free
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0A1931] dark:text-white [text-wrap:balance]">
            {activeTab === 'resources'
              ? 'Interactive Python Resources & Playgrounds'
              : 'Why Learn Python & What Can You Build?'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {activeTab === 'resources'
              ? 'Verified official documentation, learning roadmaps, code visualizers, and third-party online Python editors organized by purpose and skill level.'
              : 'Discover how Python powers 10 major fields—from AI and web backends to scientific computing, cybersecurity, and finance—with beginner projects and portfolio guidance.'}
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#0D1C38] border border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('resources')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'resources'
                ? 'bg-[#D4A84B] text-[#060E1F]'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#0A1931] dark:hover:text-white'
            }`}
          >
            <Globe className="w-4 h-4" />
            Python Resources ({PYTHON_RESOURCES.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('careers')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'careers'
                ? 'bg-[#D4A84B] text-[#060E1F]'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#0A1931] dark:hover:text-white'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            Why Learn Python (10 Fields)
          </button>
        </div>
      </div>

      {activeTab === 'resources' ? (
        <div className="space-y-8">
          {/* Prefer Built-In Code Quest Browser IDE Banner */}
          <div className="rounded-2xl border border-[#D4A84B]/40 bg-[#0A1931] text-white p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
            <div className="space-y-1.5 max-w-3xl">
              <p className="text-xs font-mono text-[#5FFFA8]">
                Recommended First Choice · Built Into Code Quest
              </p>
              <h2 className="font-display text-xl font-bold text-white">
                Use Code Quest’s Built-In Browser Python IDE for Course Exercises
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                For lessons, quizzes, automated unit tests, and XP tracking, run your code directly in Code Quest’s built-in Python IDE—no extra accounts or pop-ups required. The curated links below are independent external resources for extra documentation, step-by-step memory visualization, and backup sandboxes.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveView('sandbox');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-5 py-3 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] font-bold text-sm inline-flex items-center gap-2 shrink-0 cursor-pointer whitespace-nowrap"
            >
              <Terminal className="w-4 h-4" />
              Open Code Quest IDE
            </button>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(Object.keys(RESOURCE_PURPOSE_LABELS) as (PythonResourceItem['purpose'] | 'all')[]).map(
                (key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPurposeFilter(key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      purposeFilter === key
                        ? 'bg-[#0A1931] dark:bg-[#E4BA5E] text-white dark:text-[#060E1F] font-semibold'
                        : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] text-slate-600 dark:text-slate-300 hover:border-[#D4A84B]/60'
                    }`}
                  >
                    {RESOURCE_PURPOSE_LABELS[key]}
                  </button>
                )
              )}
            </div>

            <select
              aria-label="Filter resources by difficulty"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1C38] text-xs font-medium text-[#0A1931] dark:text-slate-200"
            >
              <option value="all">All Skill Levels</option>
              <option value="Absolute Beginner">Absolute Beginner</option>
              <option value="Beginner">Beginner</option>
              <option value="All Levels">All Levels</option>
            </select>
          </div>

          {/* Group 1: Official Python Documentation & Roadmaps */}
          {officialResources.length > 0 && (
            <section className="space-y-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0A1931] dark:text-white">
                  Official Python Documentation & Learning Roadmap
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Authoritative Python Software Foundation references and the community Python roadmap.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {officialResources.map((res) => (
                  <div
                    key={res.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span
                          className={`font-semibold ${
                            res.isOfficialPython
                              ? 'text-[#059669] dark:text-[#5FFFA8]'
                              : 'text-[#B48425] dark:text-[#E4BA5E]'
                          }`}
                        >
                          {res.isOfficialPython ? 'Official Python.org Resource' : 'Open-Source Roadmap'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{res.difficulty}</span>
                        <span aria-hidden="true">·</span>
                        <span>{RESOURCE_PURPOSE_LABELS[res.purpose]}</span>
                      </div>
                      <h3 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
                        {res.name}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {res.whatItDoes}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pt-1">
                        <strong className="text-[#0A1931] dark:text-slate-200">When to use it:</strong>{' '}
                        {res.whenToUse}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {res.attributionNote}
                      </span>
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-[#B48425] dark:text-[#E4BA5E] hover:underline inline-flex items-center gap-1 shrink-0"
                      >
                        Visit Site <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Group 2: Online Python Editors & Playgrounds */}
          {playgroundResources.length > 0 && (
            <section className="space-y-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0A1931] dark:text-white">
                  Online Python Editors, Visualizers & Playgrounds
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Independent third-party tools verified for supplemental practice, step-by-step memory tracing, and retro game experimentation (not owned by Code Quest).
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {playgroundResources.map((res) => (
                  <div
                    key={res.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <span
                          className={`font-semibold ${
                            res.isOfficialPython
                              ? 'text-[#059669] dark:text-[#5FFFA8]'
                              : 'text-[#B48425] dark:text-[#E4BA5E]'
                          }`}
                        >
                          {res.isOfficialPython ? 'Official Python.org' : RESOURCE_PURPOSE_LABELS[res.purpose]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{res.difficulty}</span>
                      </div>
                      <h3 className="font-display text-base font-bold text-[#0A1931] dark:text-white">
                        {res.name}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {res.whatItDoes}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        <strong className="text-[#0A1931] dark:text-slate-200">Best for:</strong>{' '}
                        {res.whenToUse}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {res.isOfficialPython ? 'Official Tool' : 'External Third-Party Tool'}
                      </span>
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-[#B48425] dark:text-[#E4BA5E] hover:underline inline-flex items-center gap-1 shrink-0"
                      >
                        Open Tool <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        /* Tab 2: Why Learn Python? (10 Real-World Fields + Developer Portfolios Inspiration) */
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Field Selector List */}
            <div className="lg:col-span-4 space-y-2">
              {PYTHON_CAREER_FIELDS.map((field, idx) => {
                const selected = field.id === activeField.id;
                return (
                  <button
                    key={field.id}
                    type="button"
                    onClick={() => setSelectedFieldId(field.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#D4A84B] bg-[#D4A84B]/10 dark:bg-[#112447]'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <p className="text-[11px] font-mono text-[#B48425] dark:text-[#E4BA5E] tabular-nums">
                      Field {String(idx + 1).padStart(2, '0')}
                    </p>
                    <h3 className="font-display text-sm font-bold text-[#0A1931] dark:text-white mt-0.5">
                      {field.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                      {field.tagline}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Active Field Deep Guide */}
            <div className="lg:col-span-8 space-y-6">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-6 sm:p-8 space-y-6">
                <div className="space-y-2 border-b border-slate-100 dark:border-slate-800 pb-5">
                  <p className="text-xs font-mono text-[#059669] dark:text-[#5FFFA8]">
                    Real-World Python Application Guide
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A1931] dark:text-white">
                    {activeField.name}
                  </h2>
                  <p className="text-sm text-[#B48425] dark:text-[#E4BA5E] font-medium">
                    {activeField.tagline}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <h3 className="font-display text-sm font-bold text-[#0A1931] dark:text-white">
                      What This Field Means
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {activeField.whatItMeans}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-display text-sm font-bold text-[#0A1931] dark:text-white">
                      How Python Is Used
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {activeField.howPythonIsUsed}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                  <div className="space-y-2.5">
                    <h3 className="font-display text-sm font-bold text-[#0A1931] dark:text-white">
                      What You Can Build
                    </h3>
                    <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                      {activeField.whatStudentsCanBuild.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <h3 className="font-display text-sm font-bold text-[#0A1931] dark:text-white">
                        Key Python Libraries & Frameworks
                      </h3>
                      <p className="text-xs font-mono text-[#0A1931] dark:text-slate-200 leading-relaxed">
                        {activeField.libraries.join(' · ')}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <h3 className="font-display text-sm font-bold text-[#0A1931] dark:text-white">
                        Potential Career Directions
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {activeField.careerDirections.join(' · ')}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <h3 className="font-display text-sm font-bold text-[#0A1931] dark:text-white">
                    Starter Beginner Projects for This Field
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    {activeField.beginnerProjects.map((proj) => (
                      <li key={proj} className="flex items-start gap-2">
                        <Layers className="w-3.5 h-3.5 text-[#D4A84B] shrink-0 mt-0.5" />
                        <span>{proj}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-[#071022] border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                  <p className="text-xs font-semibold text-[#B48425] dark:text-[#E4BA5E] inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Developer Portfolio Tip
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeField.portfolioTip}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveView('projects');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="px-4 py-2.5 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    Build Related Projects in Project Lab
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveView('zero');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="text-xs font-semibold text-[#B48425] dark:text-[#E4BA5E] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" /> Start Python From Zero
                  </button>
                </div>
              </div>

              {/* Developer Portfolios Open-Source Inspiration Card */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-mono text-[#059669] dark:text-[#5FFFA8]">
                    Real Developer Portfolio Examples
                  </p>
                  <h3 className="font-display text-base font-bold text-[#0A1931] dark:text-white">
                    Explore emmabostian/developer-portfolios on GitHub
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
                    Browse real-world personal websites built by software engineers, backend developers, and data practitioners to inspire how you present your completed Code Quest projects.
                  </p>
                </div>
                <a
                  href={DEVELOPER_PORTFOLIOS_SOURCE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:border-[#D4A84B] text-xs font-semibold text-[#0A1931] dark:text-slate-100 inline-flex items-center gap-1.5 shrink-0"
                >
                  <Compass className="w-3.5 h-3.5 text-[#D4A84B]" />
                  Browse Portfolios <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
