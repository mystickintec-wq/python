import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const {
  mockInitializeFirestore,
  mockGetFirestore,
  mockPersistentLocalCache,
  mockPersistentMultipleTabManager,
  mockMemoryLocalCache,
  mockGetDoc,
  mockGetDocFromCache,
  mockGetDocs,
  mockGetDocsFromCache,
  mockEnableNetwork,
} = vi.hoisted(() => ({
  mockInitializeFirestore: vi.fn((..._args: unknown[]) => ({ __db: 'persistent' })),
  mockGetFirestore: vi.fn((..._args: unknown[]) => ({ __db: 'fallback' })),
  mockPersistentLocalCache: vi.fn((cfg: unknown) => ({ __cache: 'persistent', cfg })),
  mockPersistentMultipleTabManager: vi.fn(() => ({ __tabs: 'multi' })),
  mockMemoryLocalCache: vi.fn(() => ({ __cache: 'memory' })),
  mockGetDoc: vi.fn(),
  mockGetDocFromCache: vi.fn(),
  mockGetDocs: vi.fn(),
  mockGetDocsFromCache: vi.fn(),
  mockEnableNetwork: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('firebase/app', () => ({
  initializeApp: vi.fn(() => ({ __app: true })),
}));

vi.mock('firebase/auth', () => ({
  getAuth: vi.fn(() => ({ currentUser: null })),
  GoogleAuthProvider: vi.fn().mockImplementation(function () {
    return { setCustomParameters: vi.fn() };
  }),
  createUserWithEmailAndPassword: vi.fn(),
  sendEmailVerification: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signInWithPopup: vi.fn(),
  signOut: vi.fn(),
  updateProfile: vi.fn(),
}));

vi.mock('firebase/firestore', () => ({
  CACHE_SIZE_UNLIMITED: -1,
  doc: vi.fn((_db: unknown, col: string, id: string) => ({ __ref: `${col}/${id}` })),
  enableNetwork: mockEnableNetwork,
  getDoc: mockGetDoc,
  getDocFromCache: mockGetDocFromCache,
  getDocFromServer: vi.fn(),
  getDocs: mockGetDocs,
  getDocsFromCache: mockGetDocsFromCache,
  getFirestore: mockGetFirestore,
  initializeFirestore: mockInitializeFirestore,
  memoryLocalCache: mockMemoryLocalCache,
  persistentLocalCache: mockPersistentLocalCache,
  persistentMultipleTabManager: mockPersistentMultipleTabManager,
}));

describe('Firestore Offline Persistence Configuration', () => {
  const originalWindow = globalThis.window;
  const originalNavigator = globalThis.navigator;

  beforeEach(() => {
    vi.resetModules();
    mockInitializeFirestore.mockClear();
    mockGetFirestore.mockClear();
    mockPersistentLocalCache.mockClear();
    mockPersistentMultipleTabManager.mockClear();
    mockMemoryLocalCache.mockClear();
    mockGetDoc.mockReset();
    mockGetDocFromCache.mockReset();
    mockGetDocs.mockReset();
    mockGetDocsFromCache.mockReset();
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'window', {
      value: originalWindow,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, 'navigator', {
      value: originalNavigator,
      configurable: true,
      writable: true,
    });
  });

  it('initializes Firestore with multi-tab IndexedDB persistentLocalCache and named database ID when IndexedDB is available', async () => {
    Object.defineProperty(globalThis, 'window', {
      value: { indexedDB: {} },
      configurable: true,
      writable: true,
    });

    const firebaseMod = await import('../lib/firebase');
    const state = firebaseMod.getFirestoreOfflinePersistenceState();

    expect(state.enabled).toBe(true);
    expect(state.mode).toBe('indexeddb-multi-tab');
    expect(mockPersistentMultipleTabManager).toHaveBeenCalledTimes(1);
    expect(mockPersistentLocalCache).toHaveBeenCalledWith({
      tabManager: { __tabs: 'multi' },
      cacheSizeBytes: -1,
    });
    expect(mockInitializeFirestore).toHaveBeenCalledTimes(1);
    expect(mockInitializeFirestore.mock.calls[0][1]).toMatchObject({
      experimentalAutoDetectLongPolling: true,
    });
    expect(mockInitializeFirestore.mock.calls[0][2]).toBe(
      'ai-studio-66108e8c-6824-48c8-a53f-bc3408517709'
    );
  });

  it('falls back gracefully to memoryLocalCache when IndexedDB initialization throws', async () => {
    Object.defineProperty(globalThis, 'window', {
      value: { indexedDB: {} },
      configurable: true,
      writable: true,
    });
    mockInitializeFirestore
      .mockImplementationOnce(() => {
        throw new Error('IndexedDB unavailable in private browsing mode');
      })
      .mockImplementationOnce(() => ({ __db: 'memory' }));

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const firebaseMod = await import('../lib/firebase');
    warnSpy.mockRestore();

    const state = firebaseMod.getFirestoreOfflinePersistenceState();
    expect(state.enabled).toBe(false);
    expect(state.mode).toBe('memory-fallback');
    expect(mockMemoryLocalCache).toHaveBeenCalledTimes(1);
  });

  it('serves getDocOfflineAware and getDocsOfflineAware directly from local cache when offline or on network failure', async () => {
    Object.defineProperty(globalThis, 'window', {
      value: { indexedDB: {} },
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, 'navigator', {
      value: { onLine: false },
      configurable: true,
      writable: true,
    });

    const firebaseMod = await import('../lib/firebase');
    mockGetDocFromCache.mockResolvedValueOnce({ exists: () => true, data: () => ({ ok: 'doc' }) });
    mockGetDocsFromCache.mockResolvedValueOnce({ docs: [{ id: '1' }] });

    const docSnap = await firebaseMod.getDocOfflineAware({ __ref: 'courses/python-30' } as never);
    const querySnap = await firebaseMod.getDocsOfflineAware({ __q: 'userProgress' } as never);

    expect(mockGetDoc).not.toHaveBeenCalled();
    expect(mockGetDocs).not.toHaveBeenCalled();
    expect(mockGetDocFromCache).toHaveBeenCalledTimes(1);
    expect(mockGetDocsFromCache).toHaveBeenCalledTimes(1);
    expect(docSnap.exists()).toBe(true);
    expect(querySnap.docs).toHaveLength(1);

    // Online with transient unavailable error -> falls back to cache automatically
    Object.defineProperty(globalThis, 'navigator', {
      value: { onLine: true },
      configurable: true,
      writable: true,
    });
    mockGetDocs.mockRejectedValueOnce(new Error('Failed to get document because the client is offline.'));
    mockGetDocsFromCache.mockResolvedValueOnce({ docs: [{ id: 'cached-fallback' }] });

    const fallbackSnap = await firebaseMod.getDocsOfflineAware({ __q: 'lessons' } as never);
    expect(fallbackSnap.docs).toHaveLength(1);
  });
});
