import React, { useState } from 'react';
import { Bug, CheckCircle2, ClipboardList, Loader2, MessageSquarePlus, Send, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { BetaFeedbackRecord } from '../types';

const BETA_CHECKLIST_STEPS = [
  'Complete at least 1 lesson in Python From Zero or Day 1 of the 30-Day Map.',
  'Run Python code in the interactive IDE and test an exercise submission.',
  'Take a Smart Examination and review the per-question grading feedback.',
  'Try the Gemini AI Python Tutor and AI Code Reviewer on your code.',
  'Test navigation and layout on a mobile screen if available.',
];

export const BetaFeedbackModal: React.FC = () => {
  const {
    betaFeedbackOpen,
    closeBetaFeedback,
    activeView,
    courseConfig,
    firebaseUser,
    account,
    openAuthModal,
    submitBetaFeedback,
  } = useApp();

  const [tab, setTab] = useState<'report' | 'guide'>('report');
  const [category, setCategory] = useState<BetaFeedbackRecord['category']>('bug');
  const [severity, setSeverity] = useState<BetaFeedbackRecord['severity']>('medium');
  const [summary, setSummary] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!betaFeedbackOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim() || !details.trim()) return;
    setSubmitting(true);
    try {
      const ok = await submitBetaFeedback({
        category,
        severity,
        summary,
        details,
        pageView: activeView,
      });
      if (ok) {
        setSummary('');
        setDetails('');
        closeBetaFeedback();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060E1F]/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="beta-feedback-title"
    >
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0A1428] shadow-2xl">
        <button
          type="button"
          onClick={closeBetaFeedback}
          aria-label="Close beta feedback dialog"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="px-6 pt-6 pb-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#071022]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-[#D4A84B]/15 text-[#B48425] dark:text-[#E4BA5E]">
              <Bug className="w-5 h-5" />
            </div>
            <div>
              <h2 id="beta-feedback-title" className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
                Beta Testing Guide &amp; Bug Reporter
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cohort: {account?.cohortTag || courseConfig.betaCohortTag || 'beta-cohort-1'} · Current screen: {activeView}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 mt-4 p-1 rounded-lg bg-slate-200/70 dark:bg-[#060E1F]">
            <button
              type="button"
              onClick={() => setTab('report')}
              className={`py-1.5 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                tab === 'report'
                  ? 'bg-white dark:bg-[#112447] text-[#0A1931] dark:text-[#E4BA5E]'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <MessageSquarePlus className="w-3.5 h-3.5" /> Report Bug / Feedback
            </button>
            <button
              type="button"
              onClick={() => setTab('guide')}
              className={`py-1.5 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                tab === 'guide'
                  ? 'bg-white dark:bg-[#112447] text-[#0A1931] dark:text-[#E4BA5E]'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" /> Testing Instructions
            </button>
          </div>
        </div>

        <div className="p-6">
          {tab === 'guide' ? (
            <div className="space-y-4">
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {courseConfig.betaInstructions ||
                  'Help us validate Code Quest before opening public enrollment. Follow the checklist below and log any unexpected behavior.'}
              </p>
              <div className="space-y-2.5">
                {BETA_CHECKLIST_STEPS.map((step, i) => (
                  <div
                    key={step}
                    className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#071022]"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#10B981] mt-0.5 shrink-0" />
                    <p className="text-xs text-slate-700 dark:text-slate-300">
                      <span className="font-mono font-semibold text-[#B48425] dark:text-[#E4BA5E] mr-1">
                        0{i + 1}.
                      </span>
                      {step}
                    </p>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setTab('report')}
                className="w-full py-2.5 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-sm font-semibold cursor-pointer"
              >
                Submit a Beta Finding
              </button>
            </div>
          ) : !firebaseUser ? (
            <div className="text-center py-6 space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Sign in with your beta account to submit bug reports or curriculum feedback.
              </p>
              <button
                type="button"
                onClick={() => {
                  closeBetaFeedback();
                  openAuthModal();
                }}
                className="px-5 py-2.5 rounded-lg bg-[#D4A84B] text-[#060E1F] text-sm font-semibold cursor-pointer"
              >
                Sign In to Report Feedback
              </button>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="beta-fb-category" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    id="beta-fb-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as BetaFeedbackRecord['category'])}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060E1F] text-xs text-[#0A1931] dark:text-slate-100"
                  >
                    <option value="bug">Bug / Error</option>
                    <option value="ux">UI / Mobile UX</option>
                    <option value="content">Lesson / Exercise Content</option>
                    <option value="feedback">General / AI Feedback</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="beta-fb-severity" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Severity
                  </label>
                  <select
                    id="beta-fb-severity"
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as BetaFeedbackRecord['severity'])}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060E1F] text-xs text-[#0A1931] dark:text-slate-100"
                  >
                    <option value="low">Low · Suggestion</option>
                    <option value="medium">Medium · Issue</option>
                    <option value="high">High · Blocker / Broken Flow</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="beta-fb-title" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Summary Title
                </label>
                <input
                  id="beta-fb-title"
                  type="text"
                  required
                  maxLength={180}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Short summary of what happened..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-sm text-[#0A1931] dark:text-slate-100 focus:outline-none focus:border-[#D4A84B]"
                />
              </div>

              <div>
                <label htmlFor="beta-fb-desc" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Details &amp; Steps to Reproduce
                </label>
                <textarea
                  id="beta-fb-desc"
                  rows={4}
                  required
                  maxLength={3000}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="What did you click, what did you expect, and what happened instead?"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-sm text-[#0A1931] dark:text-slate-100 focus:outline-none focus:border-[#D4A84B]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Submit Beta Report
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
