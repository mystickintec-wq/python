import React, { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Download, Link2, Loader2, Printer, Send, ShieldCheck } from 'lucide-react';
import { BRAND_LOGO_URL, CAPSTONE_STARTER_CODE } from '../data/curriculum';
import { useApp } from '../context/AppContext';
import { PythonEditor } from '../components/PythonEditor';
import { downloadCertificatePdf } from '../lib/certificatePdf';
import { fetchRuntimeCapabilities } from '../lib/apiClient';
import type { CapstoneProofPayload } from '../lib/serverGraderClient';

export const CapstoneView: React.FC = () => {
  const {
    firebaseUser,
    signIn,
    account,
    progressMap,
    finalProject,
    submitFinalProject,
    certificate,
    claimCertificate,
    setActiveView,
    notify,
  } = useApp();

  const [projectTitle, setProjectTitle] = useState(
    finalProject?.projectTitle || 'Personal Learning & Expense Analytics Engine'
  );
  const [repoUrl, setRepoUrl] = useState(finalProject?.repoUrl || '');
  const [notes, setNotes] = useState(finalProject?.notes || '');
  const [code, setCode] = useState(finalProject?.submittedCode || CAPSTONE_STARTER_CODE);
  const [submitting, setSubmitting] = useState(false);
  const [issuingCert, setIssuingCert] = useState(false);
  const [capstoneProof, setCapstoneProof] = useState<CapstoneProofPayload | null>(null);
  const [signingBackendOnline, setSigningBackendOnline] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    void fetchRuntimeCapabilities().then((caps) => {
      if (active) setSigningBackendOnline(caps.online);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (finalProject) {
      setProjectTitle(finalProject.projectTitle);
      setRepoUrl(finalProject.repoUrl);
      setNotes(finalProject.notes);
      if (finalProject.submittedCode) setCode(finalProject.submittedCode);
    }
  }, [finalProject]);

  const completedDays = useMemo(
    () => Object.values(progressMap).filter((p) => p.status === 'completed').length,
    [progressMap]
  );

  // Eligible for official certificate once all 30 days completed OR capstone submitted/approved
  const isEligibleForCert = Boolean(
    completedDays >= 30 ||
      finalProject?.status === 'approved' ||
      finalProject?.status === 'submitted'
  );

  const handleSave = async (status: 'draft' | 'submitted') => {
    if (!firebaseUser) {
      await signIn();
      return;
    }
    setSubmitting(true);
    try {
      await submitFinalProject({
        projectTitle: projectTitle.trim() || 'Python Capstone Project',
        submittedCode: code,
        repoUrl: repoUrl.trim(),
        notes: notes.trim(),
        status,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header */}
      <div className="no-print pb-6 border-b border-slate-200 dark:border-slate-800 space-y-2">
        <p className="text-xs font-mono text-[#B48425] dark:text-[#E4BA5E]">
          Stage 30 · Practical Final Project & Graduation
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0A1931] dark:text-white">
          Capstone Project & Completion Certificate
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
          Apply everything you mastered across 30 Days of Python—OOP classes, error handling,
          comprehensions, dates, and statistical summaries—to build and submit your final Python
          application and unlock your official Code Quest certificate.
        </p>
      </div>

      {/* Capstone Brief & Evaluation Rubric */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#0A1931] dark:text-white">
            Project Requirements
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Extend the starter Python Learning & Expense Analytics Engine below—or author your own
            modular Python program—demonstrating clean architecture and verifiable console output.
          </p>
          <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
            {[
              'Define at least two clean Python classes with __init__ constructors and helper methods (Day 21 OOP)',
              'Validate input fields and raise descriptive ValueError exceptions on invalid records (Day 17)',
              'Compute statistical summaries (mean, total, filtered top items) using comprehensions or statistics (Days 13 & 24)',
              'Format dates cleanly with datetime and print a well-structured analytics report (Days 4 & 16)',
            ].map((req) => (
              <li key={req} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                <span>{req}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#0A1931] dark:text-white">
            Evaluation Criteria (100 pts)
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {[
              { label: 'Correctness & Runnable Execution', pts: '35 pts' },
              { label: 'Object-Oriented & Modular Design', pts: '25 pts' },
              { label: 'Error Handling & Input Validation', pts: '20 pts' },
              { label: 'PEP 8 Clarity & Documentation', pts: '20 pts' },
            ].map((row) => (
              <div key={row.label} className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-slate-700 dark:text-slate-300">{row.label}</span>
                <span className="font-mono text-xs font-bold tabular-nums text-[#B48425] dark:text-[#E4BA5E]">
                  {row.pts}
                </span>
              </div>
            ))}
          </div>

          {finalProject && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
              <p className="text-xs font-mono text-[#059669] dark:text-[#5FFFA8] capitalize">
                Submission Status: {finalProject.status}
                {finalProject.score > 0 ? ` · Score: ${finalProject.score}/100` : ''}
              </p>
              {finalProject.feedback && (
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Instructor Feedback: {finalProject.feedback}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Capstone Interactive Python Editor & Submission Form */}
      <div className="no-print space-y-5">
        <PythonEditor
          initialCode={finalProject?.submittedCode || CAPSTONE_STARTER_CODE}
          title="Capstone Project · capstone_engine.py"
          serverAssessment={{ assessmentType: 'capstone', targetId: 'capstone' }}
          draftScopeKey="capstone_final_project"
          heightClass="h-96"
          onCodeChange={(nextCode) => {
            setCode(nextCode);
            setCapstoneProof(null);
          }}
          onServerVerified={(res) => {
            if (res.passed && res.verificationSignature && res.verifiedAt) {
              setCapstoneProof({
                signature: res.verificationSignature,
                verifiedAt: res.verifiedAt,
                passedCount: res.passedCount,
                totalCount: res.totalCount,
              });
              notify(
                'Capstone Server-Verified!',
                'All OOP, validation, and analytics checks passed on the server.',
                'success'
              );
            }
          }}
        />

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
            Submit Your Final Project
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="cap-title" className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Project Title
              </label>
              <input
                id="cap-title"
                type="text"
                maxLength={180}
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm text-[#0A1931] dark:text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="cap-repo" className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Optional GitHub Repository URL
              </label>
              <input
                id="cap-repo"
                type="url"
                maxLength={400}
                placeholder="https://github.com/username/python-capstone"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm text-[#0A1931] dark:text-white"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cap-notes" className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Implementation Notes
            </label>
            <textarea
              id="cap-notes"
              rows={3}
              maxLength={4000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Summarize what your project does and which Python concepts you applied..."
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm text-[#0A1931] dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={submitting || finalProject?.status === 'approved'}
              onClick={() => void handleSave('draft')}
              className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-[#D4A84B] disabled:opacity-50 cursor-pointer"
            >
              Save Draft
            </button>
            <button
              type="button"
              disabled={submitting || finalProject?.status === 'approved'}
              onClick={() => void handleSave('submitted')}
              className="px-5 py-2.5 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {finalProject?.status === 'approved'
                ? 'Capstone Approved'
                : 'Submit Capstone Project'}
            </button>
          </div>
        </div>
      </div>

      {/* Official Course Completion Certificate */}
      <section className="space-y-5 pt-4">
        <div className="no-print flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0A1931] dark:text-white">
              Official Course Completion Certificate
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {certificate
                ? 'Your official certificate is verified and ready to print or save as PDF.'
                : signingBackendOnline === false
                  ? 'Running in Firebase Spark Frontend Mode: your Capstone code runs in Pyodide and saves to Firestore, while cryptographically HMAC-sealed official certificate issuance requires connecting the optional signing backend.'
                  : isEligibleForCert
                    ? 'Congratulations! You are eligible to claim your verified completion certificate.'
                    : `Submit your Capstone Project above or complete all 30 Days (${completedDays}/30 done) to issue your certificate.`}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {!certificate && firebaseUser && (
              <button
                type="button"
                disabled={!isEligibleForCert || issuingCert}
                onClick={async () => {
                  setIssuingCert(true);
                  try {
                    await claimCertificate({
                      capstoneCode: code,
                      capstoneProof: capstoneProof || undefined,
                    });
                  } finally {
                    setIssuingCert(false);
                  }
                }}
                className="px-5 py-2.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                {issuingCert ? <Loader2 className="w-4 h-4 animate-spin" /> : <Award className="w-4 h-4" />}
                {issuingCert ? 'Verifying & Issuing...' : 'Issue Official Certificate'}
              </button>
            )}
            {certificate && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const url = `${window.location.origin}/verify?certificate=${encodeURIComponent(
                      certificate.certificateNumber
                    )}`;
                    void navigator.clipboard.writeText(url).then(() => {
                      notify('Verification Link Copied', url, 'success');
                    });
                  }}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-[#0A1931] dark:text-slate-100 hover:border-[#D4A84B] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Link2 className="w-4 h-4 text-[#D4A84B]" />
                  Copy Verification Link
                </button>
                <button
                  type="button"
                  onClick={() => {
                    window.history.replaceState(
                      null,
                      '',
                      `/verify?certificate=${encodeURIComponent(certificate.certificateNumber)}`
                    );
                    setActiveView('verify');
                  }}
                  className="px-4 py-2.5 rounded-lg border border-emerald-500/50 text-xs font-semibold text-emerald-700 dark:text-[#5FFFA8] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Verify Online
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const verifyUrl = `${window.location.origin}/verify?certificate=${encodeURIComponent(
                      certificate.certificateNumber
                    )}`;
                    downloadCertificatePdf({
                      studentName: certificate.studentName || account?.fullName || 'Python Explorer',
                      courseTitle: certificate.courseTitle || '30 Days of Python — Code Quest',
                      certificateNumber: certificate.certificateNumber,
                      issuedDateLabel: new Date().toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      }),
                      verificationUrl: verifyUrl,
                      verificationHash: certificate.verificationHash,
                    });
                    notify('PDF Certificate Downloaded', `${certificate.certificateNumber}.pdf saved.`, 'success');
                  }}
                  className="px-4 py-2.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-5 py-2.5 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print
                </button>
              </>
            )}
          </div>
        </div>

        {/* Branded Certificate Canvas */}
        <div className="print-certificate relative rounded-2xl border-2 border-[#D4A84B] bg-[#08142B] text-white p-8 sm:p-14 overflow-hidden">
          <div className="absolute inset-3 border border-[#D4A84B]/35 rounded-xl pointer-events-none" />

          <div className="relative z-10 max-w-3xl mx-auto text-center space-y-6">
            <img
              src={BRAND_LOGO_URL}
              alt="30 Days of Python Code Quest Official Seal"
              className="w-24 h-24 mx-auto rounded-full object-cover ring-2 ring-[#E4BA5E]"
              referrerPolicy="no-referrer"
            />

            <div className="space-y-1.5">
              <p className="text-xs font-mono tracking-[0.2em] text-[#5FFFA8] uppercase">
                Certificate of Achievement
              </p>
              <h3 className="font-display text-3xl sm:text-4xl font-bold text-[#E4BA5E]">
                30 Days of Python — Code Quest
              </h3>
              <p className="text-xs text-slate-300">Learn. Code. Level Up.</p>
            </div>

            <div className="py-4 space-y-2">
              <p className="text-sm text-slate-300">This certifies that</p>
              <p className="font-display text-3xl sm:text-4xl font-bold text-white border-b border-[#D4A84B]/40 pb-3 inline-block px-8">
                {certificate?.studentName || account?.fullName || 'Python Explorer'}
              </p>
              <p className="text-sm text-slate-300 max-w-xl mx-auto pt-3 leading-relaxed">
                has demonstrated proficiency across the 30-Day Python curriculum covering core syntax,
                data structures, functional programming, OOP, data analysis, web APIs, and the
                practical Python Capstone Project.
              </p>
            </div>

            <div className="pt-6 border-t border-slate-700/80 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-300">
              <div>
                <p className="text-slate-400">Certificate ID</p>
                <p className="font-mono font-semibold text-[#E4BA5E] mt-1">
                  {certificate?.certificateNumber || 'PREVIEW — NOT YET ISSUED'}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Curriculum Attribution</p>
                <p className="font-medium text-white mt-1">Asabeneh / 30-Days-Of-Python</p>
              </div>
              <div>
                <p className="text-slate-400">Date of Issue</p>
                <p className="font-mono font-semibold text-[#5FFFA8] mt-1">
                  {new Date().toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
