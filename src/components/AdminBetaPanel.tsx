import React, { useMemo, useState } from 'react';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import {
  AlertTriangle,
  Bug,
  CheckCircle2,
  Copy,
  Link2,
  Loader2,
  Lock,
  Pause,
  Play,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Ticket,
  Trash2,
  Unlock,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiUrl } from '../lib/apiClient';
import { db } from '../lib/firebase';
import type { AccountType, BetaFeedbackRecord, XpTransaction } from '../types';

interface XpAuditResult {
  auditedCount: number;
  verifiedCount: number;
  unverifiedCount: number;
  duplicateCount: number;
  anomalyCount: number;
  anomalies: { id: string; userId: string; sourceKey: string; amount: number; issues: string[] }[];
}

function generateRandomBetaCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `QUEST-${suffix}`;
}

export const AdminBetaPanel: React.FC = () => {
  const {
    firebaseUser,
    isAdmin,
    courseConfig,
    updateCourseSettings,
    betaInvites,
    betaFeedback,
    adminUsers,
    createBetaInvite,
    toggleBetaInvite,
    deleteBetaInvite,
    triageBetaFeedback,
    updateUserAccountType,
    notify,
  } = useApp();

  // Invite creation state
  const [newCode, setNewCode] = useState(() => generateRandomBetaCode());
  const [newCohort, setNewCohort] = useState(courseConfig.betaCohortTag || 'beta-cohort-1');
  const [newMaxUses, setNewMaxUses] = useState(15);
  const [newNote, setNewNote] = useState('');
  const [creatingInvite, setCreatingInvite] = useState(false);

  // Beta instructions draft
  const [instructionsDraft, setInstructionsDraft] = useState(courseConfig.betaInstructions || '');
  const [cohortDraft, setCohortDraft] = useState(courseConfig.betaCohortTag || 'beta-cohort-1');

  // Account segmentation filter
  const [accountFilter, setAccountFilter] = useState<'all' | AccountType>('all');

  // XP integrity audit state
  const [auditingXp, setAuditingXp] = useState(false);
  const [xpAuditResult, setXpAuditResult] = useState<XpAuditResult | null>(null);
  const [xpAuditError, setXpAuditError] = useState<string | null>(null);
  const [feedbackNotes, setFeedbackNotes] = useState<Record<string, string>>({});

  const betaMode = courseConfig.betaMode || 'invite_only';

  const accountCounts = useMemo(() => {
    let production = 0;
    let betaTester = 0;
    let test = 0;
    adminUsers.forEach((u) => {
      const t = u.accountType || 'production';
      if (t === 'beta_tester') betaTester += 1;
      else if (t === 'test') test += 1;
      else production += 1;
    });
    return { production, betaTester, test };
  }, [adminUsers]);

  const filteredUsers = useMemo(() => {
    if (accountFilter === 'all') return adminUsers;
    return adminUsers.filter((u) => (u.accountType || 'production') === accountFilter);
  }, [adminUsers, accountFilter]);

  if (!isAdmin) return null;

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingInvite(true);
    try {
      await createBetaInvite({
        code: newCode,
        cohortTag: newCohort,
        maxUses: newMaxUses,
        note: newNote,
      });
      setNewCode(generateRandomBetaCode());
      setNewNote('');
    } finally {
      setCreatingInvite(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      notify('Copied Invite Code', `${code} copied to clipboard.`, 'info');
    } catch {
      notify('Invite Code', code, 'info');
    }
  };

  const handleCopyInviteLink = async (code: string) => {
    const inviteUrl = `${window.location.origin}/?invite=${encodeURIComponent(code)}`;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      notify('Copied Invite Link', `Direct Beta 1.0 onboarding link for ${code} copied.`, 'success');
    } catch {
      notify('Invite Link', inviteUrl, 'info');
    }
  };

  const handleRunXpAudit = async () => {
    if (!firebaseUser) return;
    setAuditingXp(true);
    setXpAuditError(null);
    try {
      const snap = await getDocs(query(collection(db, 'xpTransactions'), limit(200)));
      const transactions = snap.docs.map((d) => {
        const data = d.data() as XpTransaction;
        return {
          id: d.id,
          userId: data.userId,
          sourceKey: data.sourceKey,
          amount: data.amount,
          verificationHash: data.verificationHash,
        };
      });

      const idToken = await firebaseUser.getIdToken();
      const resp = await fetch(apiUrl('/api/admin/audit-xp'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ transactions }),
      });

      if (!resp.ok) {
        const errBody = (await resp.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || `XP audit request failed (${resp.status}).`);
      }

      const result = (await resp.json()) as XpAuditResult;
      setXpAuditResult(result);
      notify(
        'XP Integrity Audit Complete',
        `Audited ${result.auditedCount} transactions: ${result.anomalyCount} anomalies detected.`,
        result.anomalyCount > 0 ? 'error' : 'success'
      );
    } catch (err) {
      setXpAuditError(err instanceof Error ? err.message : 'Unable to run server XP integrity audit.');
    } finally {
      setAuditingXp(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Section 1: Controlled Beta Registration Gate */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            {betaMode === 'invite_only' ? (
              <Lock className="w-5 h-5 text-[#D4A84B]" />
            ) : (
              <Unlock className="w-5 h-5 text-[#10B981]" />
            )}
            <div>
              <h2 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
                Controlled Beta Access Gate
              </h2>
              <p className="text-xs text-slate-500">
                Existing student accounts can always sign in. Keep Invite-Only active until beta testing completes.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void updateCourseSettings({ betaMode: 'invite_only' })}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                betaMode === 'invite_only'
                  ? 'bg-[#D4A84B] text-[#060E1F]'
                  : 'border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              Invite-Only Beta (Recommended)
            </button>
            <button
              type="button"
              onClick={() => void updateCourseSettings({ betaMode: 'open' })}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                betaMode === 'open'
                  ? 'bg-[#10B981] text-white'
                  : 'border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              Open Public Registration
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="md:col-span-4 space-y-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Default Beta Cohort Tag</label>
            <input
              type="text"
              maxLength={64}
              value={cohortDraft}
              onChange={(e) => setCohortDraft(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs font-mono"
            />
          </div>
          <div className="md:col-span-6 space-y-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Beta Testing Instructions</label>
            <input
              type="text"
              maxLength={600}
              value={instructionsDraft}
              onChange={(e) => setInstructionsDraft(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs"
            />
          </div>
          <div className="md:col-span-2 flex items-end">
            <button
              type="button"
              onClick={() =>
                void updateCourseSettings({
                  betaCohortTag: cohortDraft.trim() || 'beta-cohort-1',
                  betaInstructions: instructionsDraft.trim(),
                })
              }
              className="w-full py-2 rounded-lg bg-slate-900 dark:bg-[#162C56] text-white text-xs font-semibold cursor-pointer"
            >
              Save Beta Copy
            </button>
          </div>
        </div>
      </div>

      {/* Section 2: Beta Invite Codes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={(e) => void handleCreateInvite(e)}
          className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Ticket className="w-5 h-5 text-[#D4A84B]" />
            <h3 className="font-display text-base font-bold text-[#0A1931] dark:text-white">
              Generate Beta Invite Code
            </h3>
          </div>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-slate-500">Invite Code</label>
              <div className="flex gap-2 mt-1">
                <input
                  type="text"
                  required
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs font-mono uppercase"
                />
                <button
                  type="button"
                  onClick={() => setNewCode(generateRandomBetaCode())}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
                >
                  Random
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-500">Cohort Tag</label>
                <input
                  type="text"
                  value={newCohort}
                  onChange={(e) => setNewCohort(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500">Max Seats</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={newMaxUses}
                  onChange={(e) => setNewMaxUses(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs font-mono"
                />
              </div>
            </div>
            <input
              type="text"
              maxLength={200}
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Optional note (e.g. Cohort 1 Python beginners)"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs"
            />
            <button
              type="submit"
              disabled={creatingInvite}
              className="w-full py-2.5 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Create Active Invite Code
            </button>
          </div>
        </form>

        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-3">
          <h3 className="font-display text-base font-bold text-[#0A1931] dark:text-white">
            Active &amp; Historical Invite Codes ({betaInvites.length})
          </h3>
          {betaInvites.length === 0 ? (
            <p className="text-xs text-slate-500 p-4 rounded-lg bg-slate-50 dark:bg-[#071022]">
              No invite codes created yet. Create a code on the left before inviting your first beta cohort.
            </p>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {betaInvites.map((inv) => (
                <div
                  key={inv.code}
                  className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#071022] flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#0A1931] dark:text-[#E4BA5E]">
                        {inv.code}
                      </span>
                      <span
                        className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded ${
                          inv.active
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-[#5FFFA8]'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                        }`}
                      >
                        {inv.active ? 'active' : 'paused'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Cohort: {inv.cohortTag} · Seats: {inv.usedCount}/{inv.maxUses}
                      {inv.note ? ` · ${inv.note}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleCopyInviteLink(inv.code)}
                      className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-[#D4A84B] text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                      title="Copy direct beta invite URL (?invite=...)"
                    >
                      <Link2 className="w-3.5 h-3.5" /> Link
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopyCode(inv.code)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-[#D4A84B] cursor-pointer"
                      title="Copy invite code"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleBetaInvite(inv.code, !inv.active)}
                      className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-amber-500 text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                      title={inv.active ? 'Revoke / Pause invite' : 'Re-activate invite'}
                    >
                      {inv.active ? (
                        <>
                          <Pause className="w-3.5 h-3.5" /> Revoke
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" /> Activate
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteBetaInvite(inv.code)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-500 cursor-pointer"
                      title="Delete invite permanently"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Section 3: Server XP & Leaderboard Integrity Audit */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#10B981]" />
            <div>
              <h3 className="font-display text-base font-bold text-[#0A1931] dark:text-white">
                XP Anti-Cheat &amp; Receipt Integrity Audit
              </h3>
              <p className="text-xs text-slate-500">
                Audits up to 200 recent XP ledger transactions against server HMAC receipts, canonical keys, and authoritative XP caps.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={auditingXp}
            onClick={() => void handleRunXpAudit()}
            className="px-4 py-2 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-xs font-semibold flex items-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {auditingXp ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldAlert className="w-4 h-4" />}
            {auditingXp ? 'Auditing Ledger...' : 'Run Server XP Audit'}
          </button>
        </div>

        {xpAuditError && (
          <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            {xpAuditError}
          </div>
        )}

        {xpAuditResult && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#071022] border border-slate-200 dark:border-slate-800">
                <p className="text-slate-500">Audited</p>
                <p className="font-mono text-lg font-bold text-[#0A1931] dark:text-white">{xpAuditResult.auditedCount}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#071022] border border-slate-200 dark:border-slate-800">
                <p className="text-slate-500">Server-Verified</p>
                <p className="font-mono text-lg font-bold text-[#059669] dark:text-[#5FFFA8]">{xpAuditResult.verifiedCount}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#071022] border border-slate-200 dark:border-slate-800">
                <p className="text-slate-500">Legacy / Unsealed</p>
                <p className="font-mono text-lg font-bold text-amber-600 dark:text-[#E4BA5E]">{xpAuditResult.unverifiedCount}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#071022] border border-slate-200 dark:border-slate-800">
                <p className="text-slate-500">Duplicates</p>
                <p className="font-mono text-lg font-bold text-rose-500">{xpAuditResult.duplicateCount}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#071022] border border-slate-200 dark:border-slate-800">
                <p className="text-slate-500">Anomalies</p>
                <p className="font-mono text-lg font-bold text-rose-500">{xpAuditResult.anomalyCount}</p>
              </div>
            </div>
            {xpAuditResult.anomalies.length === 0 ? (
              <p className="text-xs text-emerald-700 dark:text-[#5FFFA8] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Zero XP cap violations, invalid sourceKeys, or forged receipts detected.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                {xpAuditResult.anomalies.map((a) => (
                  <div
                    key={a.id}
                    className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs font-mono text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2"
                  >
                    <span>
                      {a.userId.slice(0, 8)} · {a.sourceKey} (+{a.amount} XP)
                    </span>
                    <span>{a.issues.join(', ')}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="p-3.5 rounded-lg bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 text-xs text-amber-900 dark:text-amber-200/90 space-y-1">
          <p className="font-semibold">Documented Free-Tier Anti-Cheat Boundaries:</p>
          <p>
            Firestore rules mathematically block duplicate XP claims (deterministic <code className="font-mono">uid_sourceKey</code> IDs), enforce canonical sourceKey patterns, and couple leaderboard XP deltas atomically. Because Starter Tier apps cannot evaluate HMAC-SHA256 inside Firestore CEL or run server-owned Firestore Admin writes, a determined user calling the Firestore REST API directly could still submit a single valid-shaped claim without running an exercise; run this Server XP Audit periodically during Beta 1.0 to catch any unsealed or forged entries.
          </p>
        </div>
      </div>

      {/* Section 4: Beta vs Production Account Separation */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#D4A84B]" />
            <div>
              <h3 className="font-display text-base font-bold text-[#0A1931] dark:text-white">
                Production vs. Beta / Test Data Separation
              </h3>
              <p className="text-xs text-slate-500">
                Production: {accountCounts.production} · Beta Testers: {accountCounts.betaTester} · Test Accounts: {accountCounts.test}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            {(['all', 'production', 'beta_tester', 'test'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setAccountFilter(f)}
                className={`px-2.5 py-1.5 rounded-lg font-medium capitalize cursor-pointer ${
                  accountFilter === f
                    ? 'bg-[#D4A84B] text-[#060E1F]'
                    : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {f.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto max-h-72 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-[#081226] text-slate-500 font-mono uppercase">
              <tr>
                <th className="px-3 py-2.5">Student</th>
                <th className="px-3 py-2.5">Email</th>
                <th className="px-3 py-2.5">Cohort Tag</th>
                <th className="px-3 py-2.5">Environment Tag</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredUsers.map((u) => (
                <tr key={u.uid} className="text-slate-700 dark:text-slate-300">
                  <td className="px-3 py-2.5 font-medium">{u.fullName}</td>
                  <td className="px-3 py-2.5 text-slate-500">{u.email}</td>
                  <td className="px-3 py-2.5 font-mono text-slate-500">{u.cohortTag || '—'}</td>
                  <td className="px-3 py-2.5">
                    <select
                      value={u.accountType || 'production'}
                      onChange={(e) => void updateUserAccountType(u.uid, e.target.value as AccountType, u.cohortTag)}
                      className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs"
                    >
                      <option value="production">Production</option>
                      <option value="beta_tester">Beta Tester</option>
                      <option value="test">Internal Test</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 5: Beta Bug Reports & Feedback Triage */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Bug className="w-5 h-5 text-amber-500" />
          <h3 className="font-display text-base font-bold text-[#0A1931] dark:text-white">
            Beta Bug Reports &amp; Feedback Queue ({betaFeedback.length})
          </h3>
        </div>
        {betaFeedback.length === 0 ? (
          <p className="text-xs text-slate-500 p-4 rounded-lg bg-slate-50 dark:bg-[#071022]">
            No beta feedback submitted yet. Reports submitted through the Beta Guide &amp; Bug Reporter appear here immediately.
          </p>
        ) : (
          <div className="space-y-3">
            {betaFeedback.map((fb) => (
              <div
                key={fb.id || `${fb.userId}_${fb.summary}`}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#071022] space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-[#E4BA5E]">
                      {fb.category} · {fb.severity}
                    </span>
                    <span className="text-xs text-slate-500">
                      {fb.authorName} · screen: {fb.pageView}
                    </span>
                  </div>
                  <select
                    value={fb.status}
                    onChange={(e) => {
                      if (!fb.id) return;
                      void triageBetaFeedback(fb.id, e.target.value as BetaFeedbackRecord['status'], fb.adminNote);
                    }}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1730] text-xs font-medium"
                  >
                    <option value="open">Open</option>
                    <option value="in_review">In Review</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>
                <p className="text-sm font-semibold text-[#0A1931] dark:text-white flex items-center gap-1.5">
                  {fb.severity === 'high' && <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />}
                  {fb.summary}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap">{fb.details}</p>
                {fb.id && (
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      maxLength={1000}
                      value={feedbackNotes[fb.id] ?? fb.adminNote ?? ''}
                      onChange={(e) => setFeedbackNotes((prev) => ({ ...prev, [fb.id!]: e.target.value }))}
                      placeholder="Add internal triage or fix note..."
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1730] text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        void triageBetaFeedback(fb.id!, fb.status, feedbackNotes[fb.id!] ?? fb.adminNote ?? '')
                      }
                      className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-[#162C56] text-white text-xs font-medium cursor-pointer"
                    >
                      Save Note
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
