export type RuntimeMode = 'express-server' | 'edge-worker' | 'frontend-spark';

export interface RuntimeCapabilities {
  online: boolean;
  mode: RuntimeMode;
  runtime: string;
  serverGradingEnabled: boolean;
  geminiTutorEnabled: boolean;
  smartExamsAvailable: number;
  examCodeGradingSupported: boolean;
  networkNamespaceIsolated: boolean;
  persistentSigningSecretConfigured: boolean;
  checkedAt: number;
}

const CAPABILITY_CACHE_TTL_MS = 60_000;

let cachedCapabilities: RuntimeCapabilities | null = null;
let inFlightCapabilities: Promise<RuntimeCapabilities> | null = null;

/**
 * Returns the configured API origin for split-hosting deployments
 * (e.g. Firebase Hosting frontend + optional Cloudflare Workers / Express API).
 * Returns an empty string for same-origin Express or pure Firebase Hosting Spark deployments.
 */
export function getApiBaseUrl(override?: string): string {
  const raw =
    typeof override === 'string'
      ? override
      : typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL
        ? String(import.meta.env.VITE_API_BASE_URL)
        : '';

  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';

  const isValidHttps = /^https:\/\/[a-zA-Z0-9.-]+(:\d+)?(\/[a-zA-Z0-9._~/-]*)?$/.test(trimmed);
  const isValidLocal = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/[a-zA-Z0-9._~/-]*)?$/.test(trimmed);
  return isValidHttps || isValidLocal ? trimmed : '';
}

/**
 * Builds a full API URL while preserving same-origin `/api/...` paths by default.
 */
export function apiUrl(path: string, baseOverride?: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = getApiBaseUrl(baseOverride);
  return base ? `${base}${normalizedPath}` : normalizedPath;
}

function buildOfflineCapabilities(): RuntimeCapabilities {
  return {
    online: false,
    mode: 'frontend-spark',
    runtime: 'offline',
    serverGradingEnabled: false,
    geminiTutorEnabled: false,
    smartExamsAvailable: 0,
    examCodeGradingSupported: false,
    networkNamespaceIsolated: false,
    persistentSigningSecretConfigured: false,
    checkedAt: Date.now(),
  };
}

/**
 * Returns the most recently cached runtime capabilities without triggering a network request.
 */
export function getCachedRuntimeCapabilities(): RuntimeCapabilities | null {
  return cachedCapabilities;
}

/**
 * Probes `/api/health` (cached for 60s and deduplicated across components) so the UI
 * accurately distinguishes Express server, optional Edge Worker, and pure Firebase Hosting Spark mode.
 */
export async function fetchRuntimeCapabilities(options?: {
  force?: boolean;
  baseOverride?: string;
}): Promise<RuntimeCapabilities> {
  const now = Date.now();
  if (
    !options?.force &&
    !options?.baseOverride &&
    cachedCapabilities &&
    now - cachedCapabilities.checkedAt < CAPABILITY_CACHE_TTL_MS
  ) {
    return cachedCapabilities;
  }

  if (!options?.force && !options?.baseOverride && inFlightCapabilities) {
    return inFlightCapabilities;
  }

  const probe = (async (): Promise<RuntimeCapabilities> => {
    try {
      const resp = await fetch(apiUrl('/api/health', options?.baseOverride), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!resp.ok) {
        return buildOfflineCapabilities();
      }
      const contentType = resp.headers?.get?.('content-type') || '';
      if (contentType && !contentType.toLowerCase().includes('application/json')) {
        // Static SPA host returned HTML instead of JSON API response
        return buildOfflineCapabilities();
      }
      const data = (await resp.json().catch(() => null)) as {
        status?: string;
        runtime?: string;
        serverGradingEnabled?: boolean;
        geminiTutorEnabled?: boolean;
        smartExamsAvailable?: number;
        examCodeGradingSupported?: boolean;
        networkNamespaceIsolated?: boolean;
        persistentSigningSecretConfigured?: boolean;
      } | null;

      if (!data || data.status !== 'ok') {
        return buildOfflineCapabilities();
      }

      const runtime = typeof data.runtime === 'string' ? data.runtime : 'unknown';
      const serverGradingEnabled = Boolean(data.serverGradingEnabled);
      const mode: RuntimeMode =
        runtime === 'cloudflare-worker-edge'
          ? 'edge-worker'
          : serverGradingEnabled
            ? 'express-server'
            : 'edge-worker';

      return {
        online: true,
        mode,
        runtime,
        serverGradingEnabled,
        geminiTutorEnabled: Boolean(data.geminiTutorEnabled),
        smartExamsAvailable: typeof data.smartExamsAvailable === 'number' ? data.smartExamsAvailable : 0,
        examCodeGradingSupported:
          typeof data.examCodeGradingSupported === 'boolean'
            ? data.examCodeGradingSupported
            : serverGradingEnabled,
        networkNamespaceIsolated: Boolean(data.networkNamespaceIsolated),
        persistentSigningSecretConfigured: Boolean(data.persistentSigningSecretConfigured),
        checkedAt: Date.now(),
      };
    } catch {
      return buildOfflineCapabilities();
    }
  })();

  if (!options?.baseOverride) {
    inFlightCapabilities = probe;
  }

  const result = await probe;
  if (!options?.baseOverride) {
    cachedCapabilities = result;
    inFlightCapabilities = null;
  }
  return result;
}

export function resetRuntimeCapabilitiesCache(): void {
  cachedCapabilities = null;
  inFlightCapabilities = null;
}
