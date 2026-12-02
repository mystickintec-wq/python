import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiUrl, fetchRuntimeCapabilities } from '../lib/apiClient';
import { getLocalClientErrors, type LocalClientErrorEntry } from '../lib/serverGraderClient';

interface TelemetryErrorLog {
  timestamp: string;
  route: string;
  code: string;
  status: number;
}

interface ClientErrorLog {
  timestamp: string;
  source: string;
  view: string;
  message: string;
}

interface AdminTelemetryPayload {
  startedAt: string;
  uptimeSeconds: number;
  geminiTutorEnabled: boolean;
  persistentSigningSecretConfigured: boolean;
  networkNamespaceIsolated: boolean;
  activeRateLimitBuckets: number;
  configStatus?: {
    firebaseProjectConfigured: boolean;
    firebaseProjectId: string;
    assessmentSigningSecretConfigured: boolean;
    geminiApiKeyConfigured: boolean;
    bootstrapAdminConfigured: boolean;
  };
  usage: {
    tutorChats: number;
    codeReviews: number;
    learningPlans: number;
    examSubmissions: number;
    pythonGradings: number;
    rateLimitRejections: number;
    xpAwardsVerified?: number;
    xpDuplicateBlocked?: number;
  };
  recentErrors: TelemetryErrorLog[];
  clientErrors?: ClientErrorLog[];
}

function formatUptime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export const AdminTelemetryCard: React.FC = () => {
  const { firebaseUser, isAdmin } = useApp();
  const [data, setData] = useState<AdminTelemetryPayload | null>(null);
  const [frontendOnlyMode, setFrontendOnlyMode] = useState(false);
  const [localErrors, setLocalErrors] = useState<LocalClientErrorEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTelemetry = useCallback(async () => {
    if (!firebaseUser || !isAdmin) return;
    setLoading(true);
    setError(null);
    setLocalErrors(getLocalClientErrors());
    try {
      const caps = await fetchRuntimeCapabilities({ force: true });
      if (!caps.online) {
        setFrontendOnlyMode(true);
        setData(null);
        return;
      }
      setFrontendOnlyMode(false);
      const idToken = await firebaseUser.getIdToken();
      const resp = await fetch(apiUrl('/api/admin/telemetry'), {
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      });
      if (!resp.ok) {
        const body = (await resp.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || `Unable to load server telemetry (${resp.status})`);
      }
      const payload = (await resp.json()) as AdminTelemetryPayload;
      setData(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach server telemetry endpoint.');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, isAdmin]);

  useEffect(() => {
    void fetchTelemetry();
  }, [fetchTelemetry]);

  if (!isAdmin) return null;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-[#D4A84B]/15 text-[#B48425] dark:text-[#E4BA5E]">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
              Server Health, AI Usage & Security Monitor
            </h2>
            <p className="text-xs text-slate-500">
              Admin-only live runtime metrics (zero student PII stored in logs)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void fetchTelemetry()}
          disabled={loading}
          className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:border-[#D4A84B] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Refreshing...' : 'Refresh Metrics'}
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg border border-rose-500/40 bg-rose-500/10 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {frontendOnlyMode && !data && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#071022] flex items-center justify-between">
              <div>
                <p className="text-slate-500">Deployment Mode</p>
                <p className="font-semibold text-[#0A1931] dark:text-white mt-0.5">
                  Firebase Hosting (Spark)
                </p>
              </div>
              <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#071022] flex items-center justify-between">
              <div>
                <p className="text-slate-500">Gemini AI Adapter</p>
                <p className="font-semibold text-[#0A1931] dark:text-white mt-0.5">
                  Firebase AI Logic (Spark)
                </p>
              </div>
              <Sparkles className="w-4 h-4 text-[#10B981]" />
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#071022] flex items-center justify-between">
              <div>
                <p className="text-slate-500">Python Execution</p>
                <p className="font-semibold text-[#0A1931] dark:text-white mt-0.5">
                  Browser Pyodide Worker
                </p>
              </div>
              <ShieldCheck className="w-4 h-4 text-[#10B981]" />
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#071022] flex items-center justify-between">
              <div>
                <p className="text-slate-500">Optional Backend API</p>
                <p className="font-semibold text-amber-600 dark:text-[#E4BA5E] mt-0.5">
                  Not Attached (Optional)
                </p>
              </div>
              <Cpu className="w-4 h-4 text-[#D4A84B]" />
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400">
            Running in Frontend-First Spark Mode. Live server uptime, rate-limit buckets, and cryptographic HMAC certificate sealing require connecting the optional Express or Cloudflare Worker backend.
          </p>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Local Browser Runtime Errors ({localErrors.length})
            </p>
            {localErrors.length === 0 ? (
              <p className="text-xs text-slate-500 p-3 rounded-lg bg-slate-50 dark:bg-[#071022] border border-slate-200 dark:border-slate-800">
                No browser runtime errors recorded in this admin session.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {localErrors.map((errItem, idx) => (
                  <div
                    key={`${errItem.timestamp}-${idx}`}
                    className="px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 text-xs font-mono space-y-0.5"
                  >
                    <div className="flex items-center justify-between text-amber-800 dark:text-[#E4BA5E]">
                      <span>
                        {errItem.source} · {errItem.view}
                      </span>
                      <span className="text-slate-500">{new Date(errItem.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 truncate">{errItem.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {data && (
        <div className="space-y-5">
          {/* Runtime Security Posture */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#071022] flex items-center justify-between">
              <div>
                <p className="text-slate-500">Gemini Free-Tier AI</p>
                <p className="font-semibold text-[#0A1931] dark:text-white mt-0.5">
                  {data.geminiTutorEnabled ? 'Active (Server Proxy)' : 'Not Configured'}
                </p>
              </div>
              <Sparkles
                className={`w-4 h-4 ${data.geminiTutorEnabled ? 'text-[#10B981]' : 'text-amber-500'}`}
              />
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#071022] flex items-center justify-between">
              <div>
                <p className="text-slate-500">Python Sandbox Isolation</p>
                <p className="font-semibold text-[#0A1931] dark:text-white mt-0.5">
                  {data.networkNamespaceIsolated ? 'Network Isolated' : 'Subprocess Isolated'}
                </p>
              </div>
              <ShieldCheck className="w-4 h-4 text-[#10B981]" />
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#071022] flex items-center justify-between">
              <div>
                <p className="text-slate-500">HMAC Signing Secret</p>
                <p className="font-semibold text-[#0A1931] dark:text-white mt-0.5">
                  {data.persistentSigningSecretConfigured ? 'Persistent Env Key' : 'Ephemeral Dev Key'}
                </p>
              </div>
              <CheckCircle2
                className={`w-4 h-4 ${
                  data.persistentSigningSecretConfigured ? 'text-[#10B981]' : 'text-amber-500'
                }`}
              />
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#071022] flex items-center justify-between">
              <div>
                <p className="text-slate-500">Server Uptime</p>
                <p className="font-mono font-semibold text-[#0A1931] dark:text-white mt-0.5 tabular-nums">
                  {formatUptime(data.uptimeSeconds)} · {data.activeRateLimitBuckets} buckets
                </p>
              </div>
              <Cpu className="w-4 h-4 text-[#D4A84B]" />
            </div>
          </div>

          {/* Usage Counters */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {[
              { label: 'AI Tutor Chats', value: data.usage.tutorChats, accent: 'text-[#059669] dark:text-[#5FFFA8]' },
              { label: 'AI Code Reviews', value: data.usage.codeReviews, accent: 'text-[#B48425] dark:text-[#E4BA5E]' },
              { label: 'AI Study Plans', value: data.usage.learningPlans, accent: 'text-sky-600 dark:text-sky-400' },
              { label: 'Exams Graded', value: data.usage.examSubmissions, accent: 'text-[#0A1931] dark:text-white' },
              { label: 'Sandbox Runs', value: data.usage.pythonGradings, accent: 'text-[#0A1931] dark:text-white' },
              {
                label: 'XP Receipts',
                value: data.usage.xpAwardsVerified ?? 0,
                accent: 'text-[#059669] dark:text-[#5FFFA8]',
              },
              {
                label: 'XP Blocked',
                value: data.usage.xpDuplicateBlocked ?? 0,
                accent: (data.usage.xpDuplicateBlocked ?? 0) > 0 ? 'text-rose-500' : 'text-slate-500',
              },
              {
                label: 'Rate Limits',
                value: data.usage.rateLimitRejections,
                accent: data.usage.rateLimitRejections > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500',
              },
            ].map((item) => (
              <div
                key={item.label}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#081226]"
              >
                <p className="text-[11px] text-slate-500 truncate">{item.label}</p>
                <p className={`font-mono text-lg font-bold tabular-nums mt-1 ${item.accent}`}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          {/* Non-Secret Configuration Verification */}
          {data.configStatus && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[11px] font-mono">
              <div className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#071022] border border-slate-200 dark:border-slate-800">
                Firebase Project: {data.configStatus.firebaseProjectId || 'Unset'}
              </div>
              <div className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#071022] border border-slate-200 dark:border-slate-800">
                Signing Secret: {data.configStatus.assessmentSigningSecretConfigured ? 'Configured' : 'Ephemeral'}
              </div>
              <div className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#071022] border border-slate-200 dark:border-slate-800">
                Gemini Key: {data.configStatus.geminiApiKeyConfigured ? 'Configured' : 'Missing'}
              </div>
              <div className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#071022] border border-slate-200 dark:border-slate-800">
                Admin Bootstrap: {data.configStatus.bootstrapAdminConfigured ? 'Configured' : 'Missing'}
              </div>
            </div>
          )}

          {/* Sanitized Recent Server & Client Errors */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Recent Server Error Codes ({data.recentErrors.length})
              </p>
              {data.recentErrors.length === 0 ? (
                <p className="text-xs text-slate-500 p-3 rounded-lg bg-slate-50 dark:bg-[#071022] border border-slate-200 dark:border-slate-800">
                  No server-side errors recorded since {new Date(data.startedAt).toLocaleString()}.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {data.recentErrors.map((errItem, idx) => (
                    <div
                      key={`${errItem.timestamp}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 text-xs font-mono"
                    >
                      <span className="text-rose-700 dark:text-rose-300">
                        [{errItem.status}] {errItem.route} · {errItem.code}
                      </span>
                      <span className="text-slate-500">{new Date(errItem.timestamp).toLocaleTimeString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Client Runtime Errors ({data.clientErrors?.length ?? 0})
              </p>
              {!data.clientErrors || data.clientErrors.length === 0 ? (
                <p className="text-xs text-slate-500 p-3 rounded-lg bg-slate-50 dark:bg-[#071022] border border-slate-200 dark:border-slate-800">
                  No browser runtime errors reported during beta monitoring.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {data.clientErrors.map((errItem, idx) => (
                    <div
                      key={`${errItem.timestamp}-${idx}`}
                      className="px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 text-xs font-mono space-y-0.5"
                    >
                      <div className="flex items-center justify-between text-amber-800 dark:text-[#E4BA5E]">
                        <span>
                          {errItem.source} · {errItem.view}
                        </span>
                        <span className="text-slate-500">{new Date(errItem.timestamp).toLocaleTimeString()}</span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 truncate">{errItem.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
