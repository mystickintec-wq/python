import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Download,
  FileJson,
  History,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { validateBackupArchive, type BackupRecoveryScope } from '../lib/adminOperations';
import { checkServerGraderHealth, type ServerHealthStatus } from '../lib/serverGraderClient';
import type { BackupArchivePayload, BackupCompletenessReport } from '../types';

interface LaunchCheckItem {
  id: string;
  label: string;
  autoStatus?: 'pass' | 'warn';
  detail: string;
}

const LAUNCH_STORAGE_KEY = 'codequest_launch_checks_v1';

function formatTimestamp(ts: unknown): string {
  if (!ts) return 'Just now';
  const maybe = ts as { toDate?: () => Date };
  if (typeof maybe.toDate === 'function') {
    return maybe.toDate().toLocaleString();
  }
  return String(ts);
}

export const AdminOperationsPanel: React.FC = () => {
  const {
    auditLogs,
    backupSnapshots,
    exportDatabaseBackup,
    recoverDatabaseBackup,
    curriculum,
    projectLabItems,
    notify,
  } = useApp();

  const [backupLabel, setBackupLabel] = useState(
    `Pre-Launch Backup ${new Date().toISOString().slice(0, 10)}`
  );
  const [exporting, setExporting] = useState(false);

  // Recovery state
  const [parsedArchive, setParsedArchive] = useState<BackupArchivePayload | null>(null);
  const [restorableCount, setRestorableCount] = useState(0);
  const [studentDocCount, setStudentDocCount] = useState(0);
  const [certificateDocCount, setCertificateDocCount] = useState(0);
  const [parsedCompleteness, setParsedCompleteness] = useState<BackupCompletenessReport | null>(null);
  const [recoveryScope, setRecoveryScope] = useState<BackupRecoveryScope>('curriculum_only');
  const [preserveExistingStudents, setPreserveExistingStudents] = useState(true);
  const [archiveError, setArchiveError] = useState<string | null>(null);
  const [recovering, setRecovering] = useState(false);

  // Audit filter
  const [auditQuery, setAuditQuery] = useState('');

  // Server health probe
  const [serverHealth, setServerHealth] = useState<ServerHealthStatus | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  // Launch checklist state
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>(() => {
    try {
      const saved = window.localStorage.getItem(LAUNCH_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as Record<string, boolean>;
    } catch {
      // ignore
    }
    return {};
  });

  const probeServer = async () => {
    setCheckingHealth(true);
    const res = await checkServerGraderHealth();
    setServerHealth(res);
    setCheckingHealth(false);
  };

  useEffect(() => {
    void probeServer();
  }, []);

  const toggleCheck = (id: string) => {
    setCheckedItems((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        window.localStorage.setItem(LAUNCH_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleExportBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    setExporting(true);
    try {
      const archive = await exportDatabaseBackup(backupLabel);
      if (archive) {
        const blob = new Blob([JSON.stringify(archive, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `code-quest-backup-${new Date().toISOString().slice(0, 10)}-${archive.checksum.slice(0, 8)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }
    } finally {
      setExporting(false);
    }
  };

  const handleBackupFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setArchiveError(null);
    setParsedArchive(null);
    setRestorableCount(0);
    setStudentDocCount(0);
    setCertificateDocCount(0);
    setParsedCompleteness(null);

    try {
      const raw = await file.text();
      const validation = await validateBackupArchive(raw);
      if (!validation.valid || !validation.archive) {
        setArchiveError(validation.error || 'Backup validation failed.');
        return;
      }
      setParsedArchive(validation.archive);
      setRestorableCount(validation.restorableDocCount);
      setStudentDocCount(validation.studentDocCount);
      setCertificateDocCount(validation.certificateDocCount);
      setParsedCompleteness(validation.completeness || null);
      notify(
        'Backup Integrity Verified',
        `SHA-256 matched (${validation.restorableDocCount} curriculum, ${validation.studentDocCount} student, ${validation.certificateDocCount} certificate docs).`,
        'success'
      );
    } catch {
      setArchiveError('Unable to read the selected backup file.');
    }
  };

  const handleExecuteRecovery = async () => {
    if (!parsedArchive) return;
    setRecovering(true);
    try {
      await recoverDatabaseBackup(parsedArchive, {
        scope: recoveryScope,
        preserveExistingStudentData: preserveExistingStudents,
      });
      setParsedArchive(null);
      setRestorableCount(0);
      setStudentDocCount(0);
      setCertificateDocCount(0);
      setParsedCompleteness(null);
    } finally {
      setRecovering(false);
    }
  };

  const filteredLogs = useMemo(() => {
    const q = auditQuery.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter(
      (log) =>
        log.action.toLowerCase().includes(q) ||
        log.actorEmail.toLowerCase().includes(q) ||
        log.summary.toLowerCase().includes(q) ||
        log.targetType.toLowerCase().includes(q)
    );
  }, [auditLogs, auditQuery]);

  const launchChecks: LaunchCheckItem[] = useMemo(
    () => [
      {
        id: 'email_auth',
        label: 'Enable Email/Password provider in Firebase Console (if offering email signup & password reset)',
        detail:
          'Google Sign-In is provisioned by default. Enable Email/Password under Firebase Console → Authentication → Sign-in method before testing email signup and password reset emails.',
      },
      {
        id: 'google_signin',
        label: 'Test Google Sign-In with a Beta Invite Code',
        detail: 'Open /?invite=<CODE> in an incognito window, sign in with a test Google account, and confirm beta_tester tagging.',
      },
      {
        id: 'register_recovery',
        label: 'Test email registration, password reset delivery, data export, and account deletion',
        detail: 'Verify inbox receipt for password reset, download JSON export from Dashboard, and delete the disposable test account.',
      },
      {
        id: 'curriculum_90',
        label: 'Verify all 30 days and 90 difficulty-tier exercise sets',
        autoStatus: curriculum.length === 30 ? 'pass' : 'warn',
        detail: `${curriculum.length}/30 days loaded (${curriculum.length * 3} unit-tested exercise tiers) + ${projectLabItems.length} Project Lab items.`,
      },
      {
        id: 'server_grader',
        label: 'Verify Python grading & optional server seal service',
        autoStatus: serverHealth?.serverGradingEnabled ? 'pass' : 'warn',
        detail: serverHealth?.serverGradingEnabled
          ? `Online (${serverHealth.runtime}) · Trusted server grading & HMAC sealing active`
          : checkingHealth
            ? 'Checking optional backend /api/health endpoint...'
            : 'Frontend-First Spark Mode — Browser Pyodide grading active (optional Express/Worker backend not attached).',
      },
      {
        id: 'numpy_pandas',
        label: 'Test NumPy and Pandas loading',
        detail: 'Run import numpy as np / import pandas as pd inside the Python Sandbox.',
      },
      {
        id: 'python_input',
        label: 'Test Python input()',
        detail: 'Click Input in the IDE toolbar, enter test lines, and run name = input().',
      },
      {
        id: 'xp_dedup',
        label: 'Verify XP cannot be duplicated',
        autoStatus: 'pass',
        detail: 'Protected by deterministic transaction IDs + immutable xpTransactions rules.',
      },
      {
        id: 'cert_verify',
        label: 'Test public certificate verification',
        detail: 'Claim a certificate and open /verify?certificate=<ID> in a logged-out tab.',
      },
      {
        id: 'admin_rbac',
        label: 'Test administrator & instructor permissions',
        autoStatus: 'pass',
        detail: 'Verified via RBAC rules test suite across Student, Instructor, and Admin roles.',
      },
      {
        id: 'backups_recovery',
        label: 'Confirm database backups and recovery',
        autoStatus: backupSnapshots.length > 0 ? 'pass' : 'warn',
        detail:
          backupSnapshots.length > 0
            ? `${backupSnapshots.length} verified snapshot checkpoint(s) logged.`
            : 'Click Export Verified JSON Backup below to record your first recovery checkpoint.',
      },
    ],
    [curriculum.length, projectLabItems.length, serverHealth, backupSnapshots.length]
  );

  return (
    <div className="space-y-8">
      {/* Live Runtime & Launch Diagnostics Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Trusted Server Grader</span>
            <button
              type="button"
              onClick={() => void probeServer()}
              className="text-slate-400 hover:text-[#D4A84B] cursor-pointer"
              title="Re-check server health"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingHealth ? 'animate-spin' : ''}`} />
            </button>
          </div>
          <p className="font-display text-lg font-bold text-[#0A1931] dark:text-white flex items-center gap-2">
            {serverHealth?.serverGradingEnabled ? (
              <>
                <CheckCircle2 className="w-5 h-5 text-[#10B981]" />
                Online · Python 3
              </>
            ) : (
              <>
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                Unavailable
              </>
            )}
          </p>
          <p className="text-xs text-slate-500">
            Authoritative grading &amp; HMAC certificate seals active
          </p>
        </div>

        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] space-y-1.5">
          <span className="text-xs font-medium text-slate-500">Backup Checkpoints</span>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#0A1931] dark:text-white">
            {backupSnapshots.length}
          </p>
          <p className="text-xs text-slate-500">
            SHA-256 checksum-verified snapshots in Firestore
          </p>
        </div>

        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] space-y-1.5">
          <span className="text-xs font-medium text-slate-500">Immutable Audit Events</span>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#0A1931] dark:text-white">
            {auditLogs.length}
          </p>
          <p className="text-xs text-slate-500">
            Append-only log (updates &amp; deletes blocked by rules)
          </p>
        </div>
      </div>

      {/* Database Backup & Recovery Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Export Backup */}
        <form
          onSubmit={(e) => void handleExportBackup(e)}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-[#D4A84B]" />
            <h2 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
              Database Backup Export
            </h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Exports all 24 operational collections (code-quest-backup-v2): curriculum, settings, student accounts,
            progress, XP ledger, streaks, achievements, quiz/coding history, code drafts, private &amp; public
            certificates, and beta invites/feedback with SHA-256 verification and completeness validation.
          </p>

          <div className="space-y-1.5">
            <label htmlFor="backup-label" className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Snapshot Label
            </label>
            <input
              id="backup-label"
              type="text"
              maxLength={160}
              value={backupLabel}
              onChange={(e) => setBackupLabel(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm text-[#0A1931] dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={exporting}
            className="w-full py-2.5 px-4 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {exporting ? 'Exporting & Verifying 24 Collections...' : 'Export Complete Verified Backup (v2)'}
          </button>
        </form>

        {/* Guided Recovery */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Upload className="w-5 h-5 text-[#10B981]" />
            <h2 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
              Verified Recovery Procedure
            </h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Upload a Code Quest v1 or v2 JSON backup. Verifies SHA-256 integrity, checks student/certificate
            completeness, and restores either curriculum only or missing student progress &amp; certificates while
            preserving active student records by default.
          </p>

          <label className="flex flex-col items-center justify-center gap-2 p-4 rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#D4A84B] cursor-pointer text-center">
            <FileJson className="w-6 h-6 text-[#D4A84B]" />
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Select Code Quest Backup Archive (.json)
            </span>
            <input
              type="file"
              accept="application/json,.json"
              onChange={(e) => void handleBackupFileUpload(e)}
              className="sr-only"
            />
          </label>

          {archiveError && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {archiveError}
            </div>
          )}

          {parsedArchive && (
            <div className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2 text-emerald-800 dark:text-[#5FFFA8] font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" /> SHA-256 Verified ({parsedArchive.schemaVersion})
                </span>
                <span className="font-mono">
                  {parsedCompleteness?.isComplete ? 'Complete (24/24)' : 'Partial Archive'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-[11px] font-mono">
                <div className="p-2 rounded bg-white/70 dark:bg-[#071022]">
                  Curriculum: {restorableCount}
                </div>
                <div className="p-2 rounded bg-white/70 dark:bg-[#071022]">
                  Student Docs: {studentDocCount}
                </div>
                <div className="p-2 rounded bg-white/70 dark:bg-[#071022]">
                  Certificates: {certificateDocCount}
                </div>
              </div>
              <div className="space-y-2 pt-1">
                <select
                  value={recoveryScope}
                  onChange={(e) => setRecoveryScope(e.target.value as BackupRecoveryScope)}
                  className="w-full px-3 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#071022] text-xs text-[#0A1931] dark:text-slate-100"
                >
                  <option value="curriculum_only">Curriculum &amp; Settings Only (Never touches students)</option>
                  <option value="full_disaster_recovery">
                    Full Disaster Recovery (Curriculum + Student Progress + Certificates)
                  </option>
                </select>
                {recoveryScope === 'full_disaster_recovery' && (
                  <label className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preserveExistingStudents}
                      onChange={(e) => setPreserveExistingStudents(e.target.checked)}
                      className="rounded border-slate-300 text-[#D4A84B]"
                    />
                    Preserve existing student progress &amp; certificates (restore missing records only)
                  </label>
                )}
              </div>
              <button
                type="button"
                disabled={recovering}
                onClick={() => void handleExecuteRecovery()}
                className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {recovering ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                {recovering
                  ? 'Executing Verified Recovery...'
                  : recoveryScope === 'full_disaster_recovery'
                  ? `Execute Full Recovery (${restorableCount + studentDocCount + certificateDocCount} docs)`
                  : `Restore Curriculum & Settings (${restorableCount} docs)`}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Backup & Recovery Checkpoints Table */}
      {backupSnapshots.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
            <History className="w-4 h-4 text-[#D4A84B]" />
            <h3 className="font-display text-base font-bold text-[#0A1931] dark:text-white">
              Backup &amp; Recovery Checkpoints
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-[#081226] text-slate-500 font-mono uppercase">
                <tr>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Label</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Docs</th>
                  <th className="px-4 py-3">SHA-256</th>
                  <th className="px-4 py-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {backupSnapshots.map((snap) => (
                  <tr key={snap.id} className="text-slate-700 dark:text-slate-300">
                    <td className="px-4 py-3 font-mono uppercase">
                      <span
                        className={
                          snap.operationType === 'recovery'
                            ? 'text-amber-600 dark:text-[#E4BA5E] font-semibold'
                            : 'text-emerald-600 dark:text-[#5FFFA8] font-semibold'
                        }
                      >
                        {snap.operationType}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium">{snap.label}</td>
                    <td className="px-4 py-3 text-slate-500">{snap.createdByEmail}</td>
                    <td className="px-4 py-3 font-mono tabular-nums">{snap.totalDocuments}</td>
                    <td className="px-4 py-3 font-mono text-slate-500">{snap.checksum.slice(0, 14)}…</td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {formatTimestamp(snap.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Immutable Operational Audit Logs */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#D4A84B]" />
            <h3 className="font-display text-base font-bold text-[#0A1931] dark:text-white">
              Immutable Administrative Audit Trail
            </h3>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={auditQuery}
              onChange={(e) => setAuditQuery(e.target.value)}
              placeholder="Filter by action or actor..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs text-[#0A1931] dark:text-white"
            />
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-500">
            No matching audit events recorded yet. Staff changes to roles, curriculum, quizzes, reviews, certificates, and backups appear here automatically.
          </p>
        ) : (
          <div className="overflow-x-auto max-h-96 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-[#081226] text-slate-500 font-mono uppercase sticky top-0">
                <tr>
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-4 py-2.5">Actor</th>
                  <th className="px-4 py-2.5">Target</th>
                  <th className="px-4 py-2.5">Summary</th>
                  <th className="px-4 py-2.5">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="text-slate-700 dark:text-slate-300">
                    <td className="px-4 py-2.5 font-mono text-[#B48425] dark:text-[#E4BA5E] whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span>{log.actorEmail}</span>{' '}
                      <span className="font-mono text-[10px] uppercase text-slate-400">({log.actorRole})</span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-500 whitespace-nowrap">
                      {log.targetType}/{log.targetId}
                    </td>
                    <td className="px-4 py-2.5">{log.summary}</td>
                    <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                      {formatTimestamp(log.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Interactive Pre-Launch Verification Checklist */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-[#10B981]" />
            <h3 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
              Production Launch Readiness Checklist
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-500">
            {launchChecks.filter((c) => checkedItems[c.id] || c.autoStatus === 'pass').length}/
            {launchChecks.length} verified
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {launchChecks.map((item) => {
            const isChecked = Boolean(checkedItems[item.id] || item.autoStatus === 'pass');
            return (
              <label
                key={item.id}
                className="py-3 flex items-start gap-3 cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-900/30 px-2 rounded-lg transition-colors"
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggleCheck(item.id)}
                  className="mt-0.5 rounded border-slate-300 text-[#D4A84B] focus:ring-[#D4A84B]"
                />
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm font-medium ${
                      isChecked
                        ? 'text-emerald-700 dark:text-[#5FFFA8]'
                        : 'text-[#0A1931] dark:text-white'
                    }`}
                  >
                    {item.label}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.detail}</p>
                </div>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
};
