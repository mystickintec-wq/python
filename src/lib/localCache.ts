/**
 * Lightweight, versioned localStorage TTL cache for Firestore read reduction.
 * Safely degrades to no-op in private/SSR/quota-exceeded environments.
 */

const CACHE_PREFIX = 'cq_cache_v1_';

interface CacheEnvelope<T> {
  savedAt: number;
  ttlMs: number;
  data: T;
}

export const CACHE_TTLS = {
  PUBLIC_CATALOG_MS: 10 * 60 * 1000, // 10 minutes
  LEADERBOARD_MS: 5 * 60 * 1000, // 5 minutes
  STUDENT_CORE_MS: 15 * 60 * 1000, // 15 minutes (mutations update cache optimistically)
  STUDENT_HISTORY_MS: 10 * 60 * 1000, // 10 minutes (mutations update cache optimistically)
} as const;

export const CACHE_KEYS = {
  publicCatalog: () => `${CACHE_PREFIX}public_catalog`,
  leaderboard: () => `${CACHE_PREFIX}leaderboard`,
  studentCore: (uid: string) => `${CACHE_PREFIX}student_core_${uid}`,
  studentHistory: (uid: string) => `${CACHE_PREFIX}student_history_${uid}`,
  missionMapPrefs: () => `${CACHE_PREFIX}mission_map_prefs`,
} as const;

export interface CachedEntry<T> {
  data: T;
  savedAt: number;
  isFresh: boolean;
}

export function readLocalCache<T>(key: string): CachedEntry<T> | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CacheEnvelope<T>>;
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      typeof parsed.savedAt !== 'number' ||
      typeof parsed.ttlMs !== 'number' ||
      !('data' in parsed)
    ) {
      return null;
    }
    const isFresh = Date.now() - parsed.savedAt < parsed.ttlMs;
    return {
      data: parsed.data as T,
      savedAt: parsed.savedAt,
      isFresh,
    };
  } catch {
    return null;
  }
}

export function writeLocalCache<T>(key: string, data: T, ttlMs: number): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const envelope: CacheEnvelope<T> = {
      savedAt: Date.now(),
      ttlMs,
      data,
    };
    window.localStorage.setItem(key, JSON.stringify(envelope));
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}

export function removeLocalCache(key: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

export function clearUserLocalCache(uid: string): void {
  removeLocalCache(CACHE_KEYS.studentCore(uid));
  removeLocalCache(CACHE_KEYS.studentHistory(uid));
}
