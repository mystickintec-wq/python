import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import confetti from 'canvas-confetti';
import { BASE_CURRICULUM, SOURCE_REPOSITORY_URL } from '../data/curriculum';
import { ALL_PROJECT_LAB_ITEMS } from '../data/projectLab';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  deleteCurrentAuthUser,
  ensureFirestoreNetworkEnabled,
  getDocOfflineAware,
  getDocsOfflineAware,
  getFirestoreOfflinePersistenceState,
  handleFirestoreError,
  isNavigatorOnline,
  logoutUser,
  OperationType,
  registerWithEmail,
  resetPasswordEmail,
  signInWithEmail,
  signInWithGoogle,
  type OfflinePersistenceMode,
} from '../lib/firebase';
import {
  CACHE_KEYS,
  CACHE_TTLS,
  clearUserLocalCache,
  readLocalCache,
  removeLocalCache,
  writeLocalCache,
} from '../lib/localCache';
import {
  awardStandaloneXp,
  checkAndUnlockAchievements,
  ensureUserBootstrap,
  formatCertificateNumber,
  getTodayDateString,
  issueCourseCertificate,
  recordMissionActivity,
  saveCodingSubmissionRecord,
  saveFinalProjectSubmission,
  saveLessonNotes,
  saveProjectLabProgress,
  saveQuizAttemptRecord,
  toggleLessonBookmark,
} from '../lib/gamification';
import {
  createFullDatabaseBackup,
  recordAuditLog,
  restoreDatabaseFromArchive,
  type BackupRecoveryScope,
} from '../lib/adminOperations';
import {
  reportClientError,
  requestCertificateServerSeal,
  type CapstoneProofPayload,
} from '../lib/serverGraderClient';
import { pythonSandbox } from '../lib/pythonSandbox';
import type {
  AccountType,
  Announcement,
  AppView,
  AuditLogRecord,
  BackupArchivePayload,
  BackupSnapshotRecord,
  BetaFeedbackRecord,
  BetaInviteRecord,
  CertificateRecord,
  CodingSubmission,
  CourseConfig,
  CustomExerciseRecord,
  CustomQuizRecord,
  DailyActivity,
  DiscussionCategory,
  DiscussionPost,
  DiscussionReply,
  ExerciseTierKey,
  FinalProjectRecord,
  LeaderboardProfile,
  LessonDay,
  LessonOverride,
  ProjectLabItem,
  ProjectProgressRecord,
  PublicCertificateRecord,
  QuizAttempt,
  UserAccount,
  UserAchievement,
  UserProgress,
  UserRole,
  XpTransaction,
} from '../types';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'gold' | 'error' | 'info';
}

interface AppContextValue {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  activeView: AppView;
  setActiveView: (view: AppView) => void;
  selectedDay: number;
  openDay: (dayNumber: number) => void;
  initialVerifyCert: string;

  // Auth & Profile
  firebaseUser: FirebaseUser | null;
  authLoading: boolean;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  account: UserAccount | null;
  myLeaderboard: LeaderboardProfile | null;
  isAdmin: boolean;
  isInstructorOrAdmin: boolean;
  signIn: () => Promise<void>;
  signInGoogleDirect: (inviteCode?: string) => Promise<void>;
  signInEmailPassword: (email: string, password: string) => Promise<void>;
  registerEmailPassword: (fullName: string, email: string, password: string, inviteCode?: string) => Promise<void>;
  validateBetaInviteCode: (code: string) => Promise<{ valid: boolean; reason?: string; invite?: BetaInviteRecord }>;
  sendPasswordReset: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfileSettings: (fullName: string, dailyGoalXp: number) => Promise<void>;
  exportPersonalData: () => void;
  deleteStudentAccount: () => Promise<{ ok: boolean; message: string }>;
  betaFeedbackOpen: boolean;
  openBetaFeedback: () => void;
  closeBetaFeedback: () => void;
  submitBetaFeedback: (payload: {
    category: BetaFeedbackRecord['category'];
    severity: BetaFeedbackRecord['severity'];
    summary: string;
    details: string;
    pageView: string;
  }) => Promise<boolean>;

  // Course, Curriculum & Projects
  courseConfig: CourseConfig;
  curriculum: LessonDay[];
  lessonOverrides: Record<number, LessonOverride>;
  customQuizzes: CustomQuizRecord[];
  customExercises: CustomExerciseRecord[];
  projectLabItems: ProjectLabItem[];
  isDayUnlocked: (dayNumber: number) => boolean;

  // Student Data
  progressMap: Record<number, UserProgress>;
  projectProgressMap: Record<string, ProjectProgressRecord>;
  achievements: UserAchievement[];
  xpTransactions: XpTransaction[];
  quizAttempts: QuizAttempt[];
  codingSubmissions: CodingSubmission[];
  dailyActivities: DailyActivity[];
  todayXp: number;
  finalProject: FinalProjectRecord | null;
  certificate: CertificateRecord | null;
  studentSyncing: boolean;
  lastSyncedAt: number | null;
  isOnline: boolean;
  offlinePersistenceEnabled: boolean;
  offlinePersistenceMode: OfflinePersistenceMode;
  ensureDashboardHistory: (force?: boolean) => Promise<void>;
  refreshStudentData: (includeHistory?: boolean) => Promise<void>;

  // Public / Community
  leaderboard: LeaderboardProfile[];
  announcements: Announcement[];
  discussions: DiscussionPost[];
  discussionReplies: DiscussionReply[];

  // Student Actions
  completeActivity: (
    dayNumber: number,
    activity: 'lesson' | 'challenge' | 'quiz' | ExerciseTierKey,
    xpAmount: number,
    quizScore?: number
  ) => Promise<void>;
  awardBonusXp: (
    sourceKey: string,
    reason: string,
    xpAmount: number,
    options?: { enforceSingleClaim?: boolean; countAsDailyActivity?: boolean }
  ) => Promise<number>;
  logQuizAttempt: (dayNumber: number, score: number, totalQuestions: number, passed: boolean) => Promise<void>;
  logCodingSubmission: (dayNumber: number, exerciseTitle: string, code: string, status: 'passed' | 'failed' | 'error', output: string) => Promise<void>;
  toggleBookmark: (dayNumber: number) => Promise<void>;
  saveNotes: (dayNumber: number, notes: string) => Promise<void>;
  submitFinalProject: (data: { projectTitle: string; submittedCode: string; repoUrl: string; notes: string; status: 'draft' | 'submitted' }) => Promise<void>;
  saveStudentProject: (data: {
    projectId: string;
    projectTitle: string;
    completedMilestones: string[];
    submittedCode: string;
    repoUrl: string;
    notes: string;
    status: 'in_progress' | 'submitted';
    xpReward?: number;
  }) => Promise<void>;
  claimCertificate: (options?: {
    capstoneCode?: string;
    capstoneProof?: CapstoneProofPayload;
  }) => Promise<boolean>;
  createDiscussionPost: (dayNumber: number, title: string, body: string, category?: DiscussionCategory) => Promise<void>;
  deleteDiscussionPost: (postId: string) => Promise<void>;
  reportDiscussionPost: (postId: string) => Promise<void>;
  createDiscussionReply: (postId: string, body: string) => Promise<void>;
  deleteDiscussionReply: (replyId: string) => Promise<void>;
  markBestAnswer: (postId: string, replyId: string) => Promise<void>;

  // Admin & Instructor Actions
  adminUsers: UserAccount[];
  adminFinalProjects: FinalProjectRecord[];
  adminProjectProgress: ProjectProgressRecord[];
  adminPublicCertificates: PublicCertificateRecord[];
  auditLogs: AuditLogRecord[];
  backupSnapshots: BackupSnapshotRecord[];
  betaInvites: BetaInviteRecord[];
  betaFeedback: BetaFeedbackRecord[];
  updateCourseSettings: (updates: Partial<CourseConfig>) => Promise<void>;
  saveLessonOverride: (override: Omit<LessonOverride, 'updatedAt'>) => Promise<void>;
  resetLessonOverride: (dayNumber: number) => Promise<void>;
  saveCustomQuiz: (quiz: Omit<CustomQuizRecord, 'updatedAt'>) => Promise<void>;
  deleteCustomQuiz: (quizId: string) => Promise<void>;
  saveCustomExercise: (exercise: Omit<CustomExerciseRecord, 'updatedAt'>) => Promise<void>;
  deleteCustomExercise: (exerciseId: string) => Promise<void>;
  saveCustomProject: (project: ProjectLabItem) => Promise<void>;
  deleteCustomProject: (projectId: string) => Promise<void>;
  publishAnnouncement: (title: string, message: string, category: Announcement['category']) => Promise<void>;
  deleteAnnouncement: (id: string) => Promise<void>;
  updateUserRole: (uid: string, role: UserRole) => Promise<void>;
  updateUserAccountType: (uid: string, accountType: AccountType, cohortTag?: string) => Promise<void>;
  createBetaInvite: (params: { code: string; cohortTag: string; maxUses: number; note?: string }) => Promise<void>;
  toggleBetaInvite: (code: string, active: boolean) => Promise<void>;
  deleteBetaInvite: (code: string) => Promise<void>;
  triageBetaFeedback: (reportId: string, status: BetaFeedbackRecord['status'], adminNotes?: string) => Promise<void>;
  reviewFinalProject: (uid: string, status: 'approved' | 'submitted', score: number, feedback: string) => Promise<void>;
  reviewLabProject: (docId: string, status: 'approved' | 'submitted', score: number, feedback: string) => Promise<void>;
  updatePublicCertificateStatus: (certificateNumber: string, status: 'valid' | 'revoked') => Promise<void>;
  exportDatabaseBackup: (label: string) => Promise<BackupArchivePayload | null>;
  recoverDatabaseBackup: (
    archive: BackupArchivePayload,
    options?: { scope?: BackupRecoveryScope; preserveExistingStudentData?: boolean }
  ) => Promise<{
    restoredCount: number;
    skippedExistingCount: number;
    restoredByCollection: Record<string, number>;
  } | null>;

  // Notifications
  toasts: ToastMessage[];
  notify: (title: string, description?: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
}

const DEFAULT_COURSE_CONFIG: CourseConfig = {
  title: '30 Days of Python — Code Quest',
  description: 'The Python Developer Journey — Learn. Practice. Build. Master Python.',
  sourceRepository: SOURCE_REPOSITORY_URL,
  unlockMode: 'progressive',
  allowReplayXp: false,
  betaMode: 'invite_only',
  betaCohortTag: 'beta-cohort-1',
  betaInstructions:
    'Welcome to the controlled Code Quest Beta! Please test: (1) Python From Zero & Day 1 lesson + IDE execution, (2) Smart Examinations & XP tracking, (3) AI Python Tutor & Code Reviewer, and (4) mobile responsiveness. Report any bugs or suggestions using the Beta Feedback button.',
};

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = window.localStorage.getItem('codequest_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  const initialUrlVerify = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    const cert = params.get('certificate') || '';
    const invite = (params.get('invite') || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 32);
    const isVerifyPath = window.location.pathname.toLowerCase().includes('/verify');
    return { isVerify: Boolean(cert || isVerifyPath), cert, invite };
  }, []);

  const [activeView, setActiveView] = useState<AppView>(initialUrlVerify.isVerify ? 'verify' : 'home');
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [account, setAccount] = useState<UserAccount | null>(null);
  const inviteAutoOpenedRef = useRef(false);

  useEffect(() => {
    if (!authLoading && !firebaseUser && initialUrlVerify.invite && !inviteAutoOpenedRef.current) {
      inviteAutoOpenedRef.current = true;
      setAuthModalOpen(true);
    }
  }, [authLoading, firebaseUser, initialUrlVerify.invite]);

  const [courseConfig, setCourseConfig] = useState<CourseConfig>(DEFAULT_COURSE_CONFIG);
  const [lessonOverrides, setLessonOverrides] = useState<Record<number, LessonOverride>>({});
  const [customQuizzes, setCustomQuizzes] = useState<CustomQuizRecord[]>([]);
  const [customExercises, setCustomExercises] = useState<CustomExerciseRecord[]>([]);
  const [customProjects, setCustomProjects] = useState<ProjectLabItem[]>([]);

  const [progressMap, setProgressMap] = useState<Record<number, UserProgress>>({});
  const [projectProgressMap, setProjectProgressMap] = useState<Record<string, ProjectProgressRecord>>({});
  const [achievements, setAchievements] = useState<UserAchievement[]>([]);
  const [xpTransactions, setXpTransactions] = useState<XpTransaction[]>([]);
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([]);
  const [codingSubmissions, setCodingSubmissions] = useState<CodingSubmission[]>([]);
  const [dailyActivities, setDailyActivities] = useState<DailyActivity[]>([]);
  const [finalProject, setFinalProject] = useState<FinalProjectRecord | null>(null);
  const [certificate, setCertificate] = useState<CertificateRecord | null>(null);

  const [leaderboard, setLeaderboard] = useState<LeaderboardProfile[]>([]);
  const [myOwnLeaderboard, setMyOwnLeaderboard] = useState<LeaderboardProfile | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [discussions, setDiscussions] = useState<DiscussionPost[]>([]);
  const [discussionReplies, setDiscussionReplies] = useState<DiscussionReply[]>([]);
  const [studentSyncing, setStudentSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() => isNavigatorOnline());
  const [offlinePersistence] = useState(() => getFirestoreOfflinePersistenceState());
  const lastLeaderboardFetchRef = useRef<number>(0);
  const historyLoadedUidRef = useRef<string | null>(null);
  const inFlightCoreRef = useRef<{ uid: string; promise: Promise<void> } | null>(null);
  const inFlightHistoryRef = useRef<{ uid: string; promise: Promise<void> } | null>(null);
  const studentCoreRef = useRef<{
    account: UserAccount | null;
    myOwnLeaderboard: LeaderboardProfile | null;
    progressMap: Record<number, UserProgress>;
    projectProgressMap: Record<string, ProjectProgressRecord>;
    finalProject: FinalProjectRecord | null;
    certificate: CertificateRecord | null;
  }>({
    account: null,
    myOwnLeaderboard: null,
    progressMap: {},
    projectProgressMap: {},
    finalProject: null,
    certificate: null,
  });

  const [adminUsers, setAdminUsers] = useState<UserAccount[]>([]);
  const [adminFinalProjects, setAdminFinalProjects] = useState<FinalProjectRecord[]>([]);
  const [adminProjectProgress, setAdminProjectProgress] = useState<ProjectProgressRecord[]>([]);
  const [adminPublicCertificates, setAdminPublicCertificates] = useState<PublicCertificateRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [backupSnapshots, setBackupSnapshots] = useState<BackupSnapshotRecord[]>([]);
  const [betaInvites, setBetaInvites] = useState<BetaInviteRecord[]>([]);
  const [betaFeedback, setBetaFeedback] = useState<BetaFeedbackRecord[]>([]);
  const [betaFeedbackOpen, setBetaFeedbackOpen] = useState(false);
  const pendingBetaBootstrapRef = useRef<{ accountType: AccountType; cohortTag: string } | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((title: string, description?: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Theme sync
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem('codequest_theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // Background Pyodide warm-up (avoids unnecessary startup Firestore probe read)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void pythonSandbox.warmUp();
    }, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  // Capture unexpected runtime errors into sanitized server telemetry (zero PII)
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      if (!event?.message || event.message.includes('ResizeObserver')) return;
      reportClientError({
        view: activeView,
        code: 'window.onerror',
        message: event.message,
      });
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason instanceof Error ? event.reason.message : String(event.reason || '');
      if (!reason || reason.includes('popup-closed-by-user')) return;
      reportClientError({
        view: activeView,
        code: 'unhandledrejection',
        message: reason,
      });
    };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, [activeView]);

  // Keep ref in sync so optimistic mutations can update localStorage cache without extra Firestore reads
  useEffect(() => {
    studentCoreRef.current = {
      account,
      myOwnLeaderboard,
      progressMap,
      projectProgressMap,
      finalProject,
      certificate,
    };
  }, [account, myOwnLeaderboard, progressMap, projectProgressMap, finalProject, certificate]);

  const persistStudentCoreCache = useCallback(
    (
      uid: string,
      override?: Partial<{
        account: UserAccount | null;
        myOwnLeaderboard: LeaderboardProfile | null;
        progressMap: Record<number, UserProgress>;
        projectProgressMap: Record<string, ProjectProgressRecord>;
        finalProject: FinalProjectRecord | null;
        certificate: CertificateRecord | null;
      }>
    ) => {
      const next = { ...studentCoreRef.current, ...override };
      studentCoreRef.current = next;
      writeLocalCache(CACHE_KEYS.studentCore(uid), next, CACHE_TTLS.STUDENT_CORE_MS);
      setLastSyncedAt(Date.now());
    },
    []
  );

  // Auth listener & bootstrap
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        // Hydrate cached student data immediately for zero-flicker, zero-read startup
        const cachedCore = readLocalCache<{
          account: UserAccount | null;
          myOwnLeaderboard: LeaderboardProfile | null;
          progressMap: Record<number, UserProgress>;
          projectProgressMap: Record<string, ProjectProgressRecord>;
          finalProject: FinalProjectRecord | null;
          certificate: CertificateRecord | null;
        }>(CACHE_KEYS.studentCore(user.uid));
        if (cachedCore) {
          if (cachedCore.data.account) setAccount(cachedCore.data.account);
          setMyOwnLeaderboard(cachedCore.data.myOwnLeaderboard);
          setProgressMap(cachedCore.data.progressMap || {});
          setProjectProgressMap(cachedCore.data.projectProgressMap || {});
          setFinalProject(cachedCore.data.finalProject || null);
          setCertificate(cachedCore.data.certificate || null);
          setLastSyncedAt(cachedCore.savedAt);
        }

        const cachedHistory = readLocalCache<{
          achievements: UserAchievement[];
          xpTransactions: XpTransaction[];
          quizAttempts: QuizAttempt[];
          codingSubmissions: CodingSubmission[];
          dailyActivities: DailyActivity[];
        }>(CACHE_KEYS.studentHistory(user.uid));
        if (cachedHistory) {
          setAchievements(cachedHistory.data.achievements || []);
          setXpTransactions(cachedHistory.data.xpTransactions || []);
          setQuizAttempts(cachedHistory.data.quizAttempts || []);
          setCodingSubmissions(cachedHistory.data.codingSubmissions || []);
          setDailyActivities(cachedHistory.data.dailyActivities || []);
        }

        // Only bootstrap in Firestore when online and without a fresh cached account for this user
        if (isNavigatorOnline() && (!cachedCore?.isFresh || !cachedCore.data.account)) {
          try {
            const pendingBeta = pendingBetaBootstrapRef.current;
            pendingBetaBootstrapRef.current = null;
            const bootstrapped = await ensureUserBootstrap(user, pendingBeta || undefined);
            setAccount(bootstrapped);
          } catch (err) {
            console.warn('Bootstrap deferred (offline or transient):', err instanceof Error ? err.message : err);
          }
        }
      } else {
        historyLoadedUidRef.current = null;
        setAccount(null);
        setMyOwnLeaderboard(null);
        setProgressMap({});
        setProjectProgressMap({});
        setAchievements([]);
        setXpTransactions([]);
        setQuizAttempts([]);
        setCodingSubmissions([]);
        setDailyActivities([]);
        setFinalProject(null);
        setCertificate(null);
        setDiscussions([]);
        setDiscussionReplies([]);
        setAdminUsers([]);
        setAdminFinalProjects([]);
        setAdminProjectProgress([]);
        setAdminPublicCertificates([]);
        setAuditLogs([]);
        setBackupSnapshots([]);
        setBetaInvites([]);
        setBetaFeedback([]);
        setLastSyncedAt(null);
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  const isAdmin = Boolean(
    account?.role === 'admin' ||
      (firebaseUser?.emailVerified && firebaseUser?.email === BOOTSTRAPPED_ADMIN_EMAIL)
  );
  const isInstructorOrAdmin = Boolean(isAdmin || account?.role === 'instructor');

  // TTL-cached + offline-persistent public catalog fetch
  const loadPublicCatalog = useCallback(async (force = false) => {
    const online = isNavigatorOnline();
    const cached = readLocalCache<{
      courseConfig: CourseConfig;
      lessonOverrides: Record<number, LessonOverride>;
      customQuizzes: CustomQuizRecord[];
      customExercises: CustomExerciseRecord[];
      customProjects: ProjectLabItem[];
      announcements: Announcement[];
    }>(CACHE_KEYS.publicCatalog());

    if ((!force || !online) && cached) {
      setCourseConfig({ ...DEFAULT_COURSE_CONFIG, ...cached.data.courseConfig });
      setLessonOverrides(cached.data.lessonOverrides || {});
      setCustomQuizzes(cached.data.customQuizzes || []);
      setCustomExercises(cached.data.customExercises || []);
      setCustomProjects(cached.data.customProjects || []);
      setAnnouncements(cached.data.announcements || []);
      if (cached.isFresh || !online) return;
    }

    const [courseSnap, lessonsSnap, quizzesSnap, exercisesSnap, projectsSnap, annSnap] = await Promise.allSettled([
      getDocOfflineAware(doc(db, 'courses', 'python-30')),
      getDocsOfflineAware(query(collection(db, 'lessons'), where('dayNumber', '>=', 1), where('dayNumber', '<=', 30))),
      getDocsOfflineAware(query(collection(db, 'customQuizzes'), where('scopeType', 'in', ['day', 'practice']), limit(60))),
      getDocsOfflineAware(query(collection(db, 'customExercises'), where('dayNumber', '>=', 1), where('dayNumber', '<=', 30), limit(90))),
      getDocsOfflineAware(query(collection(db, 'projects'), where('published', '==', true), limit(50))),
      getDocsOfflineAware(
        query(
          collection(db, 'announcements'),
          where('category', 'in', ['general', 'curriculum', 'challenge', 'maintenance']),
          limit(20)
        )
      ),
    ]);

    const anyFulfilled =
      courseSnap.status === 'fulfilled' ||
      lessonsSnap.status === 'fulfilled' ||
      quizzesSnap.status === 'fulfilled' ||
      exercisesSnap.status === 'fulfilled' ||
      projectsSnap.status === 'fulfilled' ||
      annSnap.status === 'fulfilled';
    if (!anyFulfilled) return;

    let nextCourseConfig = cached?.data.courseConfig
      ? { ...DEFAULT_COURSE_CONFIG, ...cached.data.courseConfig }
      : DEFAULT_COURSE_CONFIG;
    if (courseSnap.status === 'fulfilled' && courseSnap.value.exists()) {
      nextCourseConfig = { ...DEFAULT_COURSE_CONFIG, ...(courseSnap.value.data() as CourseConfig) };
      setCourseConfig(nextCourseConfig);
    }
    const nextLessonOverrides: Record<number, LessonOverride> = {};
    if (lessonsSnap.status === 'fulfilled') {
      lessonsSnap.value.docs.forEach((d) => {
        const data = d.data() as LessonOverride;
        nextLessonOverrides[data.dayNumber] = data;
      });
      setLessonOverrides(nextLessonOverrides);
    }
    const nextQuizzes =
      quizzesSnap.status === 'fulfilled'
        ? quizzesSnap.value.docs.map((d) => ({ ...(d.data() as CustomQuizRecord), id: d.id }))
        : cached?.data.customQuizzes || [];
    if (quizzesSnap.status === 'fulfilled') setCustomQuizzes(nextQuizzes);

    const nextExercises =
      exercisesSnap.status === 'fulfilled'
        ? exercisesSnap.value.docs.map((d) => ({ ...(d.data() as CustomExerciseRecord), id: d.id }))
        : cached?.data.customExercises || [];
    if (exercisesSnap.status === 'fulfilled') setCustomExercises(nextExercises);

    const nextProjects =
      projectsSnap.status === 'fulfilled'
        ? projectsSnap.value.docs.map((d) => ({ ...(d.data() as ProjectLabItem), id: d.id, isCustom: true }))
        : cached?.data.customProjects || [];
    if (projectsSnap.status === 'fulfilled') setCustomProjects(nextProjects);

    const nextAnnouncements =
      annSnap.status === 'fulfilled'
        ? annSnap.value.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Announcement, 'id'>) }))
        : cached?.data.announcements || [];
    if (annSnap.status === 'fulfilled') setAnnouncements(nextAnnouncements);

    writeLocalCache(
      CACHE_KEYS.publicCatalog(),
      {
        courseConfig: nextCourseConfig,
        lessonOverrides:
          lessonsSnap.status === 'fulfilled' ? nextLessonOverrides : cached?.data.lessonOverrides || {},
        customQuizzes: nextQuizzes,
        customExercises: nextExercises,
        customProjects: nextProjects,
        announcements: nextAnnouncements,
      },
      CACHE_TTLS.PUBLIC_CATALOG_MS
    );
  }, []);

  const loadLeaderboard = useCallback(async (force = false) => {
    const online = isNavigatorOnline();
    const cached = readLocalCache<LeaderboardProfile[]>(CACHE_KEYS.leaderboard());
    if ((!force || !online) && cached) {
      setLeaderboard(cached.data || []);
      if (cached.isFresh || !online) return;
    }
    if (!force && online) {
      const now = Date.now();
      if (now - lastLeaderboardFetchRef.current < 30_000) return;
    }
    lastLeaderboardFetchRef.current = Date.now();
    try {
      const snap = await getDocsOfflineAware(
        query(collection(db, 'leaderboard'), where('totalXp', '>=', 0), orderBy('totalXp', 'desc'), limit(80))
      );
      const list = snap.docs.map((d) => d.data() as LeaderboardProfile);
      setLeaderboard(list);
      writeLocalCache(CACHE_KEYS.leaderboard(), list, CACHE_TTLS.LEADERBOARD_MS);
    } catch (err) {
      console.warn('Leaderboard fetch:', err instanceof Error ? err.message : err);
    }
  }, []);

  useEffect(() => {
    void loadPublicCatalog(false);
    // Hydrate cached leaderboard with zero Firestore reads; fetch live leaderboard on demand when Leaderboard tab opens
    const cachedLb = readLocalCache<LeaderboardProfile[]>(CACHE_KEYS.leaderboard());
    if (cachedLb?.data) {
      setLeaderboard(cachedLb.data);
    }
  }, [loadPublicCatalog]);

  // Refresh leaderboard on demand when learner opens the Leaderboard tab (cache-aware)
  useEffect(() => {
    if (activeView === 'leaderboard') {
      void loadLeaderboard(false);
    }
  }, [activeView, loadLeaderboard]);

  // Structured permission-error diagnostic helper for parallel one-shot getDoc/getDocs batches
  const logQueryFailureIfPermissionError = useCallback(
    (result: PromiseSettledResult<unknown>, operationType: OperationType, path: string) => {
      if (result.status !== 'rejected') return;
      const msg = result.reason instanceof Error ? result.reason.message : String(result.reason);
      if (msg.toLowerCase().includes('permission')) {
        try {
          handleFirestoreError(result.reason, operationType, path);
        } catch {
          // Structured FirestoreErrorInfo already logged by handleFirestoreError; preserve partial dashboard rendering
        }
      }
    },
    []
  );

  // Cached, offline-persistent, deduplicated one-shot fetch for core static & progress student state
  const loadStudentCore = useCallback(
    async (uid: string, force = false) => {
      const online = isNavigatorOnline();
      const cached = readLocalCache<{
        account: UserAccount | null;
        myOwnLeaderboard: LeaderboardProfile | null;
        progressMap: Record<number, UserProgress>;
        projectProgressMap: Record<string, ProjectProgressRecord>;
        finalProject: FinalProjectRecord | null;
        certificate: CertificateRecord | null;
      }>(CACHE_KEYS.studentCore(uid));

      if ((!force || !online) && cached && (cached.isFresh || !online) && cached.data.account) {
        setAccount(cached.data.account);
        setMyOwnLeaderboard(cached.data.myOwnLeaderboard);
        setProgressMap(cached.data.progressMap || {});
        setProjectProgressMap(cached.data.projectProgressMap || {});
        setFinalProject(cached.data.finalProject || null);
        setCertificate(cached.data.certificate || null);
        setLastSyncedAt(cached.savedAt);
        return;
      }

      // Deduplicate concurrent in-flight core fetches for the same user (prevents StrictMode/double-mount double reads)
      if (!force && inFlightCoreRef.current?.uid === uid) {
        await inFlightCoreRef.current.promise;
        return;
      }

      const task = (async () => {
        setStudentSyncing(true);
        try {
          const [userSnap, myLbSnap, progSnap, projectProgSnap, finalProjSnap, certSnap] = await Promise.allSettled([
            getDocOfflineAware(doc(db, 'users', uid)),
            getDocOfflineAware(doc(db, 'leaderboard', uid)),
            getDocsOfflineAware(query(collection(db, 'userProgress'), where('userId', '==', uid))),
            getDocsOfflineAware(query(collection(db, 'projectProgress'), where('userId', '==', uid))),
            getDocOfflineAware(doc(db, 'finalProjects', uid)),
            getDocOfflineAware(doc(db, 'certificates', `${uid}_python30`)),
          ]);

          logQueryFailureIfPermissionError(userSnap, OperationType.GET, `users/${uid}`);
          logQueryFailureIfPermissionError(myLbSnap, OperationType.GET, `leaderboard/${uid}`);
          logQueryFailureIfPermissionError(progSnap, OperationType.LIST, 'userProgress');
          logQueryFailureIfPermissionError(projectProgSnap, OperationType.LIST, 'projectProgress');
          logQueryFailureIfPermissionError(finalProjSnap, OperationType.GET, `finalProjects/${uid}`);
          logQueryFailureIfPermissionError(certSnap, OperationType.GET, `certificates/${uid}_python30`);

          const nextAccount =
            userSnap.status === 'fulfilled' && userSnap.value.exists()
              ? (userSnap.value.data() as UserAccount)
              : studentCoreRef.current.account;
          if (nextAccount) setAccount(nextAccount);

          const nextMyLb =
            myLbSnap.status === 'fulfilled' && myLbSnap.value.exists()
              ? (myLbSnap.value.data() as LeaderboardProfile)
              : studentCoreRef.current.myOwnLeaderboard;
          setMyOwnLeaderboard(nextMyLb);

          const nextProgressMap: Record<number, UserProgress> = {};
          if (progSnap.status === 'fulfilled') {
            progSnap.value.docs.forEach((d) => {
              const p = d.data() as UserProgress;
              nextProgressMap[p.dayNumber] = p;
            });
            setProgressMap(nextProgressMap);
          }

          const nextProjectProgressMap: Record<string, ProjectProgressRecord> = {};
          if (projectProgSnap.status === 'fulfilled') {
            projectProgSnap.value.docs.forEach((d) => {
              const rec = { id: d.id, ...(d.data() as ProjectProgressRecord) };
              nextProjectProgressMap[rec.projectId] = rec;
            });
            setProjectProgressMap(nextProjectProgressMap);
          }

          const nextFinalProject =
            finalProjSnap.status === 'fulfilled'
              ? finalProjSnap.value.exists()
                ? (finalProjSnap.value.data() as FinalProjectRecord)
                : null
              : studentCoreRef.current.finalProject;
          setFinalProject(nextFinalProject);

          const nextCertificate =
            certSnap.status === 'fulfilled'
              ? certSnap.value.exists()
                ? { id: certSnap.value.id, ...(certSnap.value.data() as CertificateRecord) }
                : null
              : studentCoreRef.current.certificate;
          setCertificate(nextCertificate);

          const snapshot = {
            account: nextAccount,
            myOwnLeaderboard: nextMyLb,
            progressMap: progSnap.status === 'fulfilled' ? nextProgressMap : studentCoreRef.current.progressMap,
            projectProgressMap:
              projectProgSnap.status === 'fulfilled'
                ? nextProjectProgressMap
                : studentCoreRef.current.projectProgressMap,
            finalProject: nextFinalProject,
            certificate: nextCertificate,
          };
          studentCoreRef.current = snapshot;
          writeLocalCache(CACHE_KEYS.studentCore(uid), snapshot, CACHE_TTLS.STUDENT_CORE_MS);
          setLastSyncedAt(Date.now());
        } finally {
          setStudentSyncing(false);
          if (inFlightCoreRef.current?.uid === uid) {
            inFlightCoreRef.current = null;
          }
        }
      })();

      inFlightCoreRef.current = { uid, promise: task };
      await task;
    },
    [logQueryFailureIfPermissionError]
  );

  // Lazy, TTL-cached, deduplicated one-shot fetch for Dashboard & Academy activity history
  const loadUserActivityHistory = useCallback(
    async (uid: string, force = false) => {
      const online = isNavigatorOnline();
      const cached = readLocalCache<{
        achievements: UserAchievement[];
        xpTransactions: XpTransaction[];
        quizAttempts: QuizAttempt[];
        codingSubmissions: CodingSubmission[];
        dailyActivities: DailyActivity[];
      }>(CACHE_KEYS.studentHistory(uid));

      if ((!force || !online) && cached && (cached.isFresh || !online)) {
        setAchievements(cached.data.achievements || []);
        setXpTransactions(cached.data.xpTransactions || []);
        setQuizAttempts(cached.data.quizAttempts || []);
        setCodingSubmissions(cached.data.codingSubmissions || []);
        setDailyActivities(cached.data.dailyActivities || []);
        historyLoadedUidRef.current = uid;
        return;
      }

      // Deduplicate concurrent in-flight history fetches (e.g. StrictMode double-effect or parallel view hooks)
      if (!force && inFlightHistoryRef.current?.uid === uid) {
        await inFlightHistoryRef.current.promise;
        return;
      }

      const task = (async () => {
        setStudentSyncing(true);
        try {
          const [achSnap, xpSnap, quizSnap, subSnap, dailySnap] = await Promise.allSettled([
            getDocsOfflineAware(query(collection(db, 'userAchievements'), where('userId', '==', uid))),
            getDocsOfflineAware(query(collection(db, 'xpTransactions'), where('userId', '==', uid), limit(250))),
            getDocsOfflineAware(query(collection(db, 'quizAttempts'), where('userId', '==', uid), limit(50))),
            getDocsOfflineAware(query(collection(db, 'codingSubmissions'), where('userId', '==', uid), limit(50))),
            getDocsOfflineAware(query(collection(db, 'dailyActivity'), where('userId', '==', uid), limit(366))),
          ]);

          logQueryFailureIfPermissionError(achSnap, OperationType.LIST, 'userAchievements');
          logQueryFailureIfPermissionError(xpSnap, OperationType.LIST, 'xpTransactions');
          logQueryFailureIfPermissionError(quizSnap, OperationType.LIST, 'quizAttempts');
          logQueryFailureIfPermissionError(subSnap, OperationType.LIST, 'codingSubmissions');
          logQueryFailureIfPermissionError(dailySnap, OperationType.LIST, 'dailyActivity');

          const nextAch =
            achSnap.status === 'fulfilled'
              ? achSnap.value.docs.map((d) => d.data() as UserAchievement)
              : cached?.data.achievements || [];
          const nextXp =
            xpSnap.status === 'fulfilled'
              ? xpSnap.value.docs.map((d) => ({ id: d.id, ...(d.data() as XpTransaction) }))
              : cached?.data.xpTransactions || [];
          const nextQuiz =
            quizSnap.status === 'fulfilled'
              ? quizSnap.value.docs.map((d) => ({ id: d.id, ...(d.data() as QuizAttempt) }))
              : cached?.data.quizAttempts || [];
          const nextSub =
            subSnap.status === 'fulfilled'
              ? subSnap.value.docs.map((d) => ({ id: d.id, ...(d.data() as CodingSubmission) }))
              : cached?.data.codingSubmissions || [];
          const nextDaily =
            dailySnap.status === 'fulfilled'
              ? dailySnap.value.docs.map((d) => d.data() as DailyActivity)
              : cached?.data.dailyActivities || [];

          if (achSnap.status === 'fulfilled') setAchievements(nextAch);
          if (xpSnap.status === 'fulfilled') setXpTransactions(nextXp);
          if (quizSnap.status === 'fulfilled') setQuizAttempts(nextQuiz);
          if (subSnap.status === 'fulfilled') setCodingSubmissions(nextSub);
          if (dailySnap.status === 'fulfilled') setDailyActivities(nextDaily);

          historyLoadedUidRef.current = uid;
          writeLocalCache(
            CACHE_KEYS.studentHistory(uid),
            {
              achievements: nextAch,
              xpTransactions: nextXp,
              quizAttempts: nextQuiz,
              codingSubmissions: nextSub,
              dailyActivities: nextDaily,
            },
            CACHE_TTLS.STUDENT_HISTORY_MS
          );
          setLastSyncedAt(Date.now());
        } finally {
          setStudentSyncing(false);
          if (inFlightHistoryRef.current?.uid === uid) {
            inFlightHistoryRef.current = null;
          }
        }
      })();

      inFlightHistoryRef.current = { uid, promise: task };
      await task;
    },
    [logQueryFailureIfPermissionError]
  );

  const ensureDashboardHistory = useCallback(
    async (force = false) => {
      if (!firebaseUser) return;
      await loadUserActivityHistory(firebaseUser.uid, force);
    },
    [firebaseUser, loadUserActivityHistory]
  );

  const refreshStudentData = useCallback(
    async (includeHistory = false) => {
      if (!firebaseUser) return;
      const tasks: Promise<unknown>[] = [loadStudentCore(firebaseUser.uid, true)];
      if (includeHistory) {
        tasks.push(loadUserActivityHistory(firebaseUser.uid, true));
      }
      await Promise.all(tasks);
    },
    [firebaseUser, loadStudentCore, loadUserActivityHistory]
  );

  // Monitor browser online/offline transitions and reconcile Firestore cache upon reconnect
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleOffline = () => {
      setIsOnline(false);
      notify(
        'Offline Mode Active',
        offlinePersistence.enabled
          ? 'Your course content and saved progress remain available from offline storage.'
          : 'Browsing locally cached course content until connection returns.',
        'info'
      );
    };

    const handleOnline = () => {
      setIsOnline(true);
      notify('Back Online', 'Connection restored — syncing your latest progress.', 'success');
      void (async () => {
        await ensureFirestoreNetworkEnabled();
        await loadPublicCatalog(true);
        if (firebaseUser) {
          await loadStudentCore(firebaseUser.uid, true);
          if (historyLoadedUidRef.current === firebaseUser.uid) {
            await loadUserActivityHistory(firebaseUser.uid, true);
          }
        }
      })();
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [
    firebaseUser,
    offlinePersistence.enabled,
    notify,
    loadPublicCatalog,
    loadStudentCore,
    loadUserActivityHistory,
  ]);

  // Load core student state once per sign-in (cache-first, zero real-time listener overhead)
  useEffect(() => {
    if (!firebaseUser) return;
    void loadStudentCore(firebaseUser.uid, false);
  }, [firebaseUser, loadStudentCore]);

  // Lazy-attach community discussion listeners only when viewing a lesson or admin moderation
  useEffect(() => {
    if (!firebaseUser) return;
    if (activeView !== 'lesson' && activeView !== 'admin') return;

    const unsubDisc = onSnapshot(
      query(collection(db, 'discussions'), where('dayNumber', '>=', 1), where('dayNumber', '<=', 30), limit(100)),
      (snap) => setDiscussions(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DiscussionPost, 'id'>) }))),
      (err) => console.warn('Discussions listener:', err.message)
    );

    const unsubReplies = onSnapshot(
      query(collection(db, 'discussionReplies'), where('authorRole', 'in', ['student', 'instructor', 'admin']), limit(200)),
      (snap) => setDiscussionReplies(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DiscussionReply, 'id'>) }))),
      (err) => console.warn('Discussion replies listener:', err.message)
    );

    return () => {
      unsubDisc();
      unsubReplies();
    };
  }, [firebaseUser, activeView]);

  // Lazy-attach Admin & Instructor listeners ONLY while viewing the Admin Console
  useEffect(() => {
    if (!firebaseUser || !isInstructorOrAdmin || activeView !== 'admin') return;

    const unsubProjects = onSnapshot(
      query(collection(db, 'finalProjects'), limit(150)),
      (snap) => setAdminFinalProjects(snap.docs.map((d) => d.data() as FinalProjectRecord)),
      (err) => console.warn('Admin final projects listener:', err.message)
    );

    const unsubLabProgress = onSnapshot(
      query(collection(db, 'projectProgress'), limit(200)),
      (snap) => setAdminProjectProgress(snap.docs.map((d) => ({ id: d.id, ...(d.data() as ProjectProgressRecord) }))),
      (err) => console.warn('Admin project progress listener:', err.message)
    );

    let unsubUsers = () => {};
    let unsubPubCerts = () => {};
    let unsubAudit = () => {};
    let unsubBackups = () => {};
    let unsubBetaInvites = () => {};
    let unsubBetaFeedback = () => {};

    if (isAdmin) {
      unsubUsers = onSnapshot(
        query(collection(db, 'users'), limit(200)),
        (snap) => setAdminUsers(snap.docs.map((d) => d.data() as UserAccount)),
        (err) => console.warn('Admin users listener:', err.message)
      );
      unsubPubCerts = onSnapshot(
        query(collection(db, 'publicCertificates'), limit(100)),
        (snap) => setAdminPublicCertificates(snap.docs.map((d) => d.data() as PublicCertificateRecord)),
        (err) => console.warn('Admin public certs listener:', err.message)
      );
      unsubAudit = onSnapshot(
        query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(100)),
        (snap) => setAuditLogs(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogRecord, 'id'>) }))),
        (err) => console.warn('Audit logs listener:', err.message)
      );
      unsubBackups = onSnapshot(
        query(collection(db, 'backupSnapshots'), orderBy('createdAt', 'desc'), limit(40)),
        (snap) =>
          setBackupSnapshots(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BackupSnapshotRecord, 'id'>) }))),
        (err) => console.warn('Backup snapshots listener:', err.message)
      );
      unsubBetaInvites = onSnapshot(
        query(collection(db, 'betaInvites'), limit(100)),
        (snap) => setBetaInvites(snap.docs.map((d) => d.data() as BetaInviteRecord)),
        (err) => console.warn('Beta invites listener:', err.message)
      );
      unsubBetaFeedback = onSnapshot(
        query(collection(db, 'betaFeedback'), orderBy('createdAt', 'desc'), limit(100)),
        (snap) =>
          setBetaFeedback(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BetaFeedbackRecord, 'id'>) }))),
        (err) => console.warn('Beta feedback listener:', err.message)
      );
    }

    return () => {
      unsubProjects();
      unsubLabProgress();
      unsubUsers();
      unsubPubCerts();
      unsubAudit();
      unsubBackups();
      unsubBetaInvites();
      unsubBetaFeedback();
    };
  }, [firebaseUser, isAdmin, isInstructorOrAdmin, activeView]);

  // Merged 30-day curriculum with admin overrides
  const curriculum: LessonDay[] = useMemo(() => {
    return BASE_CURRICULUM.map((base) => {
      const ov = lessonOverrides[base.dayNumber];
      if (!ov) return base;
      return {
        ...base,
        moduleName: ov.moduleName || base.moduleName,
        title: ov.title || base.title,
        description: ov.description || base.description,
        difficulty: ov.difficulty || base.difficulty,
        xpReward: ov.xpReward || base.xpReward,
        explanation: ov.explanation || base.explanation,
        challenge: {
          ...base.challenge,
          starterCode: ov.starterCode ?? base.challenge.starterCode,
          expectedOutput: ov.expectedOutput ?? base.challenge.expectedOutput,
          hint: ov.solutionHint ?? base.challenge.hint,
        },
      };
    });
  }, [lessonOverrides]);

  // Merged Project Lab items (built-in verified catalog + admin custom projects)
  const projectLabItems: ProjectLabItem[] = useMemo(() => {
    const map = new Map<string, ProjectLabItem>();
    ALL_PROJECT_LAB_ITEMS.forEach((p) => map.set(p.id, p));
    customProjects.forEach((p) => map.set(p.id, p));
    return Array.from(map.values());
  }, [customProjects]);

  const myLeaderboard = useMemo(() => {
    if (!firebaseUser) return null;
    return myOwnLeaderboard || leaderboard.find((l) => l.uid === firebaseUser.uid) || null;
  }, [myOwnLeaderboard, leaderboard, firebaseUser]);

  const todayXp = useMemo(() => {
    const today = getTodayDateString();
    return dailyActivities.find((a) => a.activityDate === today)?.xpEarned ?? 0;
  }, [dailyActivities]);

  const isDayUnlocked = useCallback(
    (dayNumber: number): boolean => {
      if (dayNumber <= 1) return true;
      if (isInstructorOrAdmin || courseConfig.unlockMode === 'open') return true;
      const prev = progressMap[dayNumber - 1];
      return Boolean(prev && (prev.status === 'completed' || prev.completionPercentage >= 70));
    },
    [courseConfig.unlockMode, isInstructorOrAdmin, progressMap]
  );

  const openDay = useCallback((dayNumber: number) => {
    setSelectedDay(dayNumber);
    setActiveView('lesson');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openAuthModal = useCallback(() => setAuthModalOpen(true), []);
  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);
  const openBetaFeedback = useCallback(() => setBetaFeedbackOpen(true), []);
  const closeBetaFeedback = useCallback(() => setBetaFeedbackOpen(false), []);

  const validateBetaInviteCode = useCallback(
    async (rawCode: string): Promise<{ valid: boolean; reason?: string; invite?: BetaInviteRecord }> => {
      const normalized = rawCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
      if (normalized.length < 4 || normalized.length > 32) {
        return { valid: false, reason: 'Enter a valid Beta Invite Code (4–32 letters/numbers).' };
      }
      try {
        const snap = await getDocOfflineAware(doc(db, 'betaInvites', normalized));
        if (!snap.exists()) {
          return { valid: false, reason: `Invite code "${normalized}" was not found.` };
        }
        const invite = snap.data() as BetaInviteRecord;
        if (!invite.active) {
          return { valid: false, reason: 'This beta invite code has been paused by an administrator.' };
        }
        if ((invite.usedCount || 0) >= (invite.maxUses || 0)) {
          return { valid: false, reason: 'This beta invite code has reached its maximum seat limit.' };
        }
        return { valid: true, invite };
      } catch {
        return { valid: false, reason: 'Unable to verify invite code right now. Check your connection.' };
      }
    },
    []
  );

  const signInGoogleDirect = useCallback(
    async (inviteCode?: string) => {
      try {
        const betaGateActive = (courseConfig.betaMode || 'invite_only') === 'invite_only';
        let validatedInvite: BetaInviteRecord | undefined;
        if (betaGateActive && inviteCode?.trim()) {
          const check = await validateBetaInviteCode(inviteCode);
          if (!check.valid || !check.invite) {
            notify('Invalid Beta Invite Code', check.reason || 'Please check your invite code.', 'error');
            return;
          }
          validatedInvite = check.invite;
          pendingBetaBootstrapRef.current = {
            accountType: 'beta_tester',
            cohortTag: validatedInvite.cohortTag || courseConfig.betaCohortTag || 'beta-cohort-1',
          };
        }

        const credential = await signInWithGoogle();
        const user = credential.user;

        // If invite-only beta is active, ensure brand-new Google users without an existing profile have a valid invite code.
        // Existing accounts and the bootstrapped administrator are never blocked.
        if (betaGateActive && user.email !== BOOTSTRAPPED_ADMIN_EMAIL) {
          const existingSnap = await getDocOfflineAware(doc(db, 'users', user.uid)).catch(() => null);
          if (!existingSnap?.exists() && !validatedInvite) {
            await logoutUser();
            pendingBetaBootstrapRef.current = null;
            notify(
              'Beta Invite Code Required',
              'New registrations require a valid Beta Invite Code during the controlled beta. Existing students can sign in anytime.',
              'error'
            );
            return;
          }
          if (validatedInvite) {
            await updateDoc(doc(db, 'betaInvites', validatedInvite.code), {
              usedCount: increment(1),
              updatedAt: serverTimestamp(),
            }).catch(() => undefined);
          }
        }

        setAuthModalOpen(false);
        notify('Welcome to Code Quest', 'Signed in with Google. Your Python progress is synced.', 'success');
      } catch (err: unknown) {
        pendingBetaBootstrapRef.current = null;
        const msg = err instanceof Error ? err.message : 'Unable to sign in right now.';
        if (!msg.includes('popup-closed-by-user')) {
          notify('Sign-in failed', msg, 'error');
        }
      }
    },
    [courseConfig.betaMode, courseConfig.betaCohortTag, validateBetaInviteCode, notify]
  );

  const signIn = useCallback(async () => {
    setAuthModalOpen(true);
  }, []);

  const signInEmailPassword = useCallback(
    async (email: string, password: string) => {
      await signInWithEmail(email, password);
      setAuthModalOpen(false);
      notify('Welcome back', 'Signed in with email and password.', 'success');
    },
    [notify]
  );

  const registerEmailPassword = useCallback(
    async (fullName: string, email: string, password: string, inviteCode?: string) => {
      const betaGateActive = (courseConfig.betaMode || 'invite_only') === 'invite_only';
      let validatedInvite: BetaInviteRecord | undefined;

      if (betaGateActive && email.trim().toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
        const check = await validateBetaInviteCode(inviteCode || '');
        if (!check.valid || !check.invite) {
          throw new Error(check.reason || 'A valid Beta Invite Code is required to register during the controlled beta.');
        }
        validatedInvite = check.invite;
        pendingBetaBootstrapRef.current = {
          accountType: 'beta_tester',
          cohortTag: validatedInvite.cohortTag || courseConfig.betaCohortTag || 'beta-cohort-1',
        };
      }

      try {
        await registerWithEmail(fullName, email, password);
        if (validatedInvite) {
          await updateDoc(doc(db, 'betaInvites', validatedInvite.code), {
            usedCount: increment(1),
            updatedAt: serverTimestamp(),
          }).catch(() => undefined);
        }
        setAuthModalOpen(false);
        notify(
          'Account created',
          validatedInvite
            ? `Welcome to the ${validatedInvite.cohortTag} Beta! Check your inbox to verify your email.`
            : 'Welcome to Code Quest! Check your inbox to verify your email.',
          'success'
        );
      } catch (err) {
        pendingBetaBootstrapRef.current = null;
        throw err;
      }
    },
    [courseConfig.betaMode, courseConfig.betaCohortTag, validateBetaInviteCode, notify]
  );

  const submitBetaFeedback = useCallback(
    async (payload: {
      category: BetaFeedbackRecord['category'];
      severity: BetaFeedbackRecord['severity'];
      summary: string;
      details: string;
      pageView: string;
    }): Promise<boolean> => {
      if (!firebaseUser) {
        notify('Sign in required', 'Sign in first so we can link your beta report to your session.', 'info');
        setAuthModalOpen(true);
        return false;
      }
      try {
        await addDoc(collection(db, 'betaFeedback'), {
          userId: firebaseUser.uid,
          authorName: (account?.fullName || firebaseUser.displayName || 'Beta Tester').slice(0, 120),
          cohortTag: (account?.cohortTag || courseConfig.betaCohortTag || 'beta-cohort-1').slice(0, 64),
          category: payload.category,
          severity: payload.severity,
          pageView: payload.pageView.slice(0, 60),
          summary: payload.summary.trim().slice(0, 180),
          details: payload.details.trim().slice(0, 3000),
          status: 'open',
          adminNote: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        notify('Feedback Submitted', 'Thank you! Your beta report was logged for the engineering team.', 'success');
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'betaFeedback');
        return false;
      }
    },
    [firebaseUser, account, courseConfig.betaCohortTag, notify]
  );

  const sendPasswordReset = useCallback(
    async (email: string) => {
      await resetPasswordEmail(email);
      notify('Reset email sent', 'Check your inbox for a password reset link.', 'info');
    },
    [notify]
  );

  const signOut = useCallback(async () => {
    if (firebaseUser) {
      clearUserLocalCache(firebaseUser.uid);
    }
    await logoutUser();
    setActiveView('home');
    notify('Signed out', 'Come back soon to keep your streak alive.', 'info');
  }, [firebaseUser, notify]);

  const updateProfileSettings = useCallback(
    async (fullName: string, dailyGoalXp: number) => {
      if (!firebaseUser) return;
      const cleanName = fullName.trim().slice(0, 120);
      const cleanGoal = Math.max(20, Math.min(2000, Math.round(dailyGoalXp)));
      if (!cleanName) return;
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          fullName: cleanName,
          dailyGoalXp: cleanGoal,
          updatedAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'leaderboard', firebaseUser.uid), {
          displayName: cleanName,
          updatedAt: serverTimestamp(),
        });
        const nextAccount = account ? { ...account, fullName: cleanName, dailyGoalXp: cleanGoal } : account;
        const nextMyLb = myOwnLeaderboard ? { ...myOwnLeaderboard, displayName: cleanName } : myOwnLeaderboard;
        if (nextAccount) setAccount(nextAccount);
        if (nextMyLb) setMyOwnLeaderboard(nextMyLb);
        persistStudentCoreCache(firebaseUser.uid, { account: nextAccount, myOwnLeaderboard: nextMyLb });
        void loadLeaderboard(true);
        notify('Profile updated', 'Your display name and daily XP goal were saved.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
      }
    },
    [firebaseUser, account, myOwnLeaderboard, persistStudentCoreCache, loadLeaderboard, notify]
  );

  const exportPersonalData = useCallback(() => {
    if (!firebaseUser) return;
    const payload = {
      exportedAt: new Date().toISOString(),
      retentionPolicy: 'Personal profile and code drafts can be permanently removed at any time via Account Deletion.',
      account: account
        ? {
            uid: account.uid,
            fullName: account.fullName,
            email: account.email,
            role: account.role,
            dailyGoalXp: account.dailyGoalXp,
          }
        : null,
      leaderboard: myOwnLeaderboard,
      progressByDay: progressMap,
      projectProgress: projectProgressMap,
      achievements,
      xpTransactions,
      quizAttempts,
      codingSubmissions,
      dailyActivities,
      finalProject,
      certificate,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `code-quest-data-${firebaseUser.uid.slice(0, 8)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    notify('Data Export Ready', 'Your personal Code Quest learning archive has been downloaded.', 'success');
  }, [
    firebaseUser,
    account,
    myOwnLeaderboard,
    progressMap,
    projectProgressMap,
    achievements,
    xpTransactions,
    quizAttempts,
    codingSubmissions,
    dailyActivities,
    finalProject,
    certificate,
    notify,
  ]);

  const deleteStudentAccount = useCallback(async (): Promise<{ ok: boolean; message: string }> => {
    if (!firebaseUser) {
      return { ok: false, message: 'Sign in first to delete your account.' };
    }
    if ((firebaseUser.email || '').toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
      const msg = 'The primary administrator account cannot be self-deleted from the student panel.';
      notify('Protected Account', msg, 'error');
      return { ok: false, message: msg };
    }

    // Check recent sign-in BEFORE deleting Firestore profile docs so we never leave a half-deleted account
    const lastSignInMs = firebaseUser.metadata?.lastSignInTime
      ? Date.parse(firebaseUser.metadata.lastSignInTime)
      : NaN;
    if (Number.isFinite(lastSignInMs) && Date.now() - lastSignInMs > 4 * 60 * 1000) {
      const guidance =
        'For your security, please sign out and sign right back in, then confirm account deletion within 4 minutes so your profile and login credentials are removed together.';
      notify('Recent Sign-In Required', guidance, 'error');
      return { ok: false, message: guidance };
    }

    const uid = firebaseUser.uid;
    try {
      // Remove owned code drafts first
      const draftsSnap = await getDocsOfflineAware(
        query(collection(db, 'codeDrafts'), where('userId', '==', uid), limit(100))
      ).catch(() => null);
      if (draftsSnap) {
        await Promise.allSettled(draftsSnap.docs.map((d) => deleteDoc(doc(db, 'codeDrafts', d.id))));
      }

      // Remove PII profile & public leaderboard entry (requires Firestore owner-delete rule)
      await Promise.allSettled([
        deleteDoc(doc(db, 'leaderboard', uid)),
        deleteDoc(doc(db, 'users', uid)),
      ]);

      // Delete Firebase Authentication user record
      await deleteCurrentAuthUser();

      // Purge local browser caches
      clearUserLocalCache(uid);
      setActiveView('home');
      notify('Account Deleted', 'Your profile, leaderboard entry, drafts, and sign-in credentials have been removed.', 'info');
      return { ok: true, message: 'Account deleted successfully.' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('requires-recent-login')) {
        const guidance =
          'For your security, please sign out and sign back in, then confirm account deletion immediately.';
        notify('Recent Sign-In Required', guidance, 'error');
        return { ok: false, message: guidance };
      }
      notify('Deletion Failed', msg, 'error');
      return { ok: false, message: msg };
    }
  }, [firebaseUser, notify]);

  const completeActivity = useCallback(
    async (
      dayNumber: number,
      activity: 'lesson' | 'challenge' | 'quiz' | ExerciseTierKey,
      xpAmount: number,
      quizScore?: number
    ) => {
      if (!firebaseUser) {
        notify('Sign in to save progress', 'Sign in to earn XP, streaks, and badges.', 'info');
        setAuthModalOpen(true);
        return;
      }
      const res = await recordMissionActivity({
        uid: firebaseUser.uid,
        dayNumber,
        activity,
        xpAmount,
        quizScore,
        courseConfig,
        allProgressMap: progressMap,
        dailyActivities,
      });

      if (res.xpAwarded > 0) {
        notify(`+${res.xpAwarded} XP Earned`, `Level: ${res.newLevel} (${res.newTotalXp} total XP)`, 'gold');
      } else {
        notify('Activity Verified', 'Already earned XP for this milestone (replay XP is disabled).', 'info');
      }

      if (res.dayJustCompleted) {
        confetti({ particleCount: 75, spread: 68, origin: { y: 0.65 }, colors: ['#D4A84B', '#5FFFA8', '#E2E8F0'] });
        notify(`Day ${dayNumber} Mission Complete!`, 'Next mission unlocked on your Code Quest map.', 'success');
      }

      const isAnyChallenge =
        activity === 'challenge' || activity === 'tier1' || activity === 'tier2' || activity === 'tier3';

      const optimisticProgress: Record<number, UserProgress> = {
        ...progressMap,
        [dayNumber]: {
          ...(progressMap[dayNumber] || {
            userId: firebaseUser.uid,
            dayNumber,
            lessonRead: false,
            challengePassed: false,
            quizPassed: false,
            quizBestScore: 0,
            completionPercentage: 0,
            status: 'in_progress',
            bookmarked: false,
            notes: '',
            xpLessonAwarded: false,
            xpChallengeAwarded: false,
            xpQuizAwarded: false,
          }),
          lessonRead: progressMap[dayNumber]?.lessonRead || activity === 'lesson',
          challengePassed: progressMap[dayNumber]?.challengePassed || isAnyChallenge,
          quizPassed: progressMap[dayNumber]?.quizPassed || activity === 'quiz',
          quizBestScore:
            typeof quizScore === 'number'
              ? Math.max(progressMap[dayNumber]?.quizBestScore || 0, quizScore)
              : progressMap[dayNumber]?.quizBestScore || 0,
          status: res.dayJustCompleted ? 'completed' : progressMap[dayNumber]?.status || 'in_progress',
        },
      };

      const unlocked = await checkAndUnlockAchievements({
        uid: firebaseUser.uid,
        progressMap: optimisticProgress,
        unlockedKeys: new Set(achievements.map((a) => a.achievementKey)),
        currentStreak: Math.max(1, myLeaderboard?.currentStreak ?? 1),
        totalXp: res.newTotalXp,
        hasSubmittedCapstone: Boolean(finalProject && finalProject.status !== 'draft'),
      });

      unlocked.forEach((badgeName) => {
        notify(`Achievement Unlocked: ${badgeName}`, 'Bonus XP added to your quest profile!', 'gold');
      });
      // Immediately reflect updated progress locally and sync core cache with server
      setProgressMap(optimisticProgress);
      void loadStudentCore(firebaseUser.uid, true);
      if (historyLoadedUidRef.current === firebaseUser.uid) {
        void loadUserActivityHistory(firebaseUser.uid, true);
      } else {
        removeLocalCache(CACHE_KEYS.studentHistory(firebaseUser.uid));
      }
      removeLocalCache(CACHE_KEYS.leaderboard());
    },
    [
      firebaseUser,
      courseConfig,
      progressMap,
      dailyActivities,
      achievements,
      myLeaderboard,
      finalProject,
      loadStudentCore,
      loadUserActivityHistory,
      notify,
    ]
  );

  const awardBonusXp = useCallback(
    async (
      sourceKey: string,
      reason: string,
      xpAmount: number,
      options?: { enforceSingleClaim?: boolean; countAsDailyActivity?: boolean }
    ): Promise<number> => {
      if (!firebaseUser) {
        notify('Sign in to claim XP', 'Sign in to save Practice Arena, Project Lab, and Mastery XP.', 'info');
        setAuthModalOpen(true);
        return 0;
      }
      const allowReplay = options?.enforceSingleClaim ? false : courseConfig.allowReplayXp;
      const countAsDailyActivity = options?.countAsDailyActivity ?? true;
      const res = await awardStandaloneXp({
        uid: firebaseUser.uid,
        sourceKey,
        reason,
        xpAmount,
        dailyActivities,
        allowReplay,
        countAsDailyActivity,
      });
      if (res.xpAwarded > 0) {
        confetti({ particleCount: 50, spread: 58, origin: { y: 0.7 }, colors: ['#D4A84B', '#5FFFA8'] });
        notify(`+${res.xpAwarded} XP Earned`, `${reason} · Level: ${res.newLevel}`, 'gold');
        const nextMyLb = myOwnLeaderboard
          ? { ...myOwnLeaderboard, totalXp: res.newTotalXp, currentLevel: res.newLevel }
          : myOwnLeaderboard;
        if (nextMyLb) {
          setMyOwnLeaderboard(nextMyLb);
          persistStudentCoreCache(firebaseUser.uid, { myOwnLeaderboard: nextMyLb });
        } else {
          void loadStudentCore(firebaseUser.uid, true);
        }
        const cleanKey = sourceKey.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
        const optimisticTx: XpTransaction = {
          id: allowReplay
            ? `${firebaseUser.uid}_${cleanKey}_${Date.now()}`
            : `${firebaseUser.uid}_${cleanKey}`,
          userId: firebaseUser.uid,
          amount: res.xpAwarded,
          reason: reason.slice(0, 240),
          sourceKey: cleanKey,
          createdAt: new Date().toISOString(),
        };
        const nextXpTransactions = [
          optimisticTx,
          ...xpTransactions.filter((t) => allowReplay || t.sourceKey !== cleanKey),
        ];
        setXpTransactions(nextXpTransactions);

        if (historyLoadedUidRef.current === firebaseUser.uid) {
          writeLocalCache(
            CACHE_KEYS.studentHistory(firebaseUser.uid),
            {
              achievements,
              xpTransactions: nextXpTransactions,
              quizAttempts,
              codingSubmissions,
              dailyActivities,
            },
            CACHE_TTLS.STUDENT_HISTORY_MS
          );
        } else {
          removeLocalCache(CACHE_KEYS.studentHistory(firebaseUser.uid));
        }
        removeLocalCache(CACHE_KEYS.leaderboard());
      } else {
        notify(
          options?.enforceSingleClaim ? 'Already Claimed' : 'Tests Passed!',
          options?.enforceSingleClaim
            ? 'You have already claimed this bonus XP reward.'
            : 'You already claimed XP for this challenge.',
          'success'
        );
      }
      return res.xpAwarded;
    },
    [
      firebaseUser,
      achievements,
      xpTransactions,
      quizAttempts,
      codingSubmissions,
      dailyActivities,
      courseConfig.allowReplayXp,
      myOwnLeaderboard,
      persistStudentCoreCache,
      loadStudentCore,
      notify,
    ]
  );

  const logQuizAttempt = useCallback(
    async (dayNumber: number, score: number, totalQuestions: number, passed: boolean) => {
      if (!firebaseUser) return;
      await saveQuizAttemptRecord({ uid: firebaseUser.uid, dayNumber, score, totalQuestions, passed });
      const optimisticAttempt: QuizAttempt = {
        id: `local_quiz_${dayNumber}_${Date.now()}`,
        userId: firebaseUser.uid,
        dayNumber,
        score,
        totalQuestions,
        passed,
        createdAt: new Date().toISOString(),
      };
      setQuizAttempts((prev) => {
        const next = [optimisticAttempt, ...prev].slice(0, 50);
        const cachedHistory = readLocalCache<{
          achievements: UserAchievement[];
          xpTransactions: XpTransaction[];
          quizAttempts: QuizAttempt[];
          codingSubmissions: CodingSubmission[];
          dailyActivities: DailyActivity[];
        }>(CACHE_KEYS.studentHistory(firebaseUser.uid));
        if (cachedHistory) {
          writeLocalCache(
            CACHE_KEYS.studentHistory(firebaseUser.uid),
            { ...cachedHistory.data, quizAttempts: next },
            CACHE_TTLS.STUDENT_HISTORY_MS
          );
        }
        return next;
      });
    },
    [firebaseUser]
  );

  const logCodingSubmission = useCallback(
    async (
      dayNumber: number,
      exerciseTitle: string,
      code: string,
      status: 'passed' | 'failed' | 'error',
      output: string
    ) => {
      if (!firebaseUser) return;
      await saveCodingSubmissionRecord({
        uid: firebaseUser.uid,
        dayNumber,
        exerciseTitle,
        submittedCode: code,
        executionStatus: status,
        output,
      });
      const optimisticSubmission: CodingSubmission = {
        id: `local_sub_${dayNumber}_${Date.now()}`,
        userId: firebaseUser.uid,
        dayNumber,
        exerciseTitle,
        submittedCode: code,
        executionStatus: status,
        output,
        createdAt: new Date().toISOString(),
      };
      setCodingSubmissions((prev) => {
        const next = [optimisticSubmission, ...prev].slice(0, 50);
        const cachedHistory = readLocalCache<{
          achievements: UserAchievement[];
          xpTransactions: XpTransaction[];
          quizAttempts: QuizAttempt[];
          codingSubmissions: CodingSubmission[];
          dailyActivities: DailyActivity[];
        }>(CACHE_KEYS.studentHistory(firebaseUser.uid));
        if (cachedHistory) {
          writeLocalCache(
            CACHE_KEYS.studentHistory(firebaseUser.uid),
            { ...cachedHistory.data, codingSubmissions: next },
            CACHE_TTLS.STUDENT_HISTORY_MS
          );
        }
        return next;
      });
    },
    [firebaseUser]
  );

  const toggleBookmark = useCallback(
    async (dayNumber: number) => {
      if (!firebaseUser) {
        setAuthModalOpen(true);
        return;
      }
      const existing = progressMap[dayNumber];
      const nextBookmarked = !existing?.bookmarked;
      const optimisticMap: Record<number, UserProgress> = {
        ...progressMap,
        [dayNumber]: {
          ...(existing || {
            userId: firebaseUser.uid,
            dayNumber,
            lessonRead: false,
            challengePassed: false,
            quizPassed: false,
            quizBestScore: 0,
            completionPercentage: 0,
            status: 'not_started',
            bookmarked: false,
            notes: '',
            xpLessonAwarded: false,
            xpChallengeAwarded: false,
            xpQuizAwarded: false,
          }),
          bookmarked: nextBookmarked,
        },
      };
      setProgressMap(optimisticMap);
      persistStudentCoreCache(firebaseUser.uid, { progressMap: optimisticMap });
      try {
        const next = await toggleLessonBookmark(firebaseUser.uid, dayNumber, existing);
        notify(next ? 'Lesson Bookmarked' : 'Bookmark Removed', `Day ${dayNumber} updated in your dashboard.`, 'info');
      } catch (err) {
        // Roll back optimistic state on failure
        setProgressMap(progressMap);
        persistStudentCoreCache(firebaseUser.uid, { progressMap });
        throw err;
      }
    },
    [firebaseUser, progressMap, persistStudentCoreCache, notify]
  );

  const saveNotes = useCallback(
    async (dayNumber: number, notes: string) => {
      if (!firebaseUser) {
        setAuthModalOpen(true);
        return;
      }
      const existing = progressMap[dayNumber];
      await saveLessonNotes(firebaseUser.uid, dayNumber, notes, existing);
      const nextMap: Record<number, UserProgress> = {
        ...progressMap,
        [dayNumber]: {
          ...(existing || {
            userId: firebaseUser.uid,
            dayNumber,
            lessonRead: false,
            challengePassed: false,
            quizPassed: false,
            quizBestScore: 0,
            completionPercentage: 0,
            status: 'not_started',
            bookmarked: false,
            notes: '',
            xpLessonAwarded: false,
            xpChallengeAwarded: false,
            xpQuizAwarded: false,
          }),
          notes: notes.slice(0, 4000),
        },
      };
      setProgressMap(nextMap);
      persistStudentCoreCache(firebaseUser.uid, { progressMap: nextMap });
      notify('Notes Saved', `Study notes for Day ${dayNumber} synced to your account.`, 'success');
    },
    [firebaseUser, progressMap, persistStudentCoreCache, notify]
  );

  const submitFinalProject = useCallback(
    async (data: {
      projectTitle: string;
      submittedCode: string;
      repoUrl: string;
      notes: string;
      status: 'draft' | 'submitted';
    }) => {
      if (!firebaseUser || !account) return;
      await saveFinalProjectSubmission({
        uid: firebaseUser.uid,
        studentName: account.fullName,
        ...data,
        existing: finalProject,
      });
      const nextFinal: FinalProjectRecord = {
        userId: firebaseUser.uid,
        studentName: account.fullName,
        projectTitle: data.projectTitle,
        submittedCode: data.submittedCode,
        repoUrl: data.repoUrl,
        notes: data.notes,
        status: data.status,
        score: finalProject?.score ?? 0,
        feedback: finalProject?.feedback ?? '',
      };
      setFinalProject(nextFinal);
      persistStudentCoreCache(firebaseUser.uid, { finalProject: nextFinal });
      notify(
        data.status === 'submitted' ? 'Capstone Project Submitted!' : 'Draft Saved',
        data.status === 'submitted'
          ? 'Your capstone project is queued for review and unlocked the Capstone Architect badge.'
          : 'Your progress has been saved.',
        'success'
      );
      if (data.status === 'submitted') {
        await checkAndUnlockAchievements({
          uid: firebaseUser.uid,
          progressMap,
          unlockedKeys: new Set(achievements.map((a) => a.achievementKey)),
          currentStreak: myLeaderboard?.currentStreak ?? 0,
          totalXp: myLeaderboard?.totalXp ?? 0,
          hasSubmittedCapstone: true,
        });
        if (historyLoadedUidRef.current === firebaseUser.uid) {
          void loadUserActivityHistory(firebaseUser.uid, true);
        } else {
          removeLocalCache(CACHE_KEYS.studentHistory(firebaseUser.uid));
        }
      }
    },
    [
      firebaseUser,
      account,
      finalProject,
      progressMap,
      achievements,
      myLeaderboard,
      persistStudentCoreCache,
      loadUserActivityHistory,
      notify,
    ]
  );

  const saveStudentProject = useCallback(
    async (data: {
      projectId: string;
      projectTitle: string;
      completedMilestones: string[];
      submittedCode: string;
      repoUrl: string;
      notes: string;
      status: 'in_progress' | 'submitted';
      xpReward?: number;
    }) => {
      if (!firebaseUser || !account) {
        setAuthModalOpen(true);
        return;
      }
      await saveProjectLabProgress({
        uid: firebaseUser.uid,
        studentName: account.fullName,
        projectId: data.projectId,
        projectTitle: data.projectTitle,
        completedMilestones: data.completedMilestones,
        submittedCode: data.submittedCode,
        repoUrl: data.repoUrl,
        notes: data.notes,
        status: data.status,
        existing: projectProgressMap[data.projectId],
      });
      const existingProj = projectProgressMap[data.projectId];
      const nextProjMap: Record<string, ProjectProgressRecord> = {
        ...projectProgressMap,
        [data.projectId]: {
          id: `${firebaseUser.uid}_${data.projectId}`,
          userId: firebaseUser.uid,
          studentName: account.fullName,
          projectId: data.projectId,
          projectTitle: data.projectTitle,
          completedMilestones: data.completedMilestones,
          submittedCode: data.submittedCode,
          repoUrl: data.repoUrl,
          notes: data.notes,
          status: data.status,
          score: existingProj?.score ?? 0,
          feedback: existingProj?.feedback ?? '',
        },
      };
      setProjectProgressMap(nextProjMap);
      persistStudentCoreCache(firebaseUser.uid, { projectProgressMap: nextProjMap });
      if (data.status === 'submitted' && data.xpReward) {
        await awardBonusXp(`project_${data.projectId}`, `Submitted Project Lab: ${data.projectTitle}`, data.xpReward);
      } else {
        notify('Project Progress Saved', `${data.projectTitle} synced to your portfolio.`, 'success');
      }
    },
    [firebaseUser, account, projectProgressMap, persistStudentCoreCache, awardBonusXp, notify]
  );

  const claimCertificate = useCallback(
    async (options?: { capstoneCode?: string; capstoneProof?: CapstoneProofPayload }): Promise<boolean> => {
      if (!firebaseUser || !account) return false;
      const certNumber = formatCertificateNumber(firebaseUser.uid);
      const capstoneCode = options?.capstoneCode ?? finalProject?.submittedCode ?? '';
      const serverSeal = await requestCertificateServerSeal({
        certificateNumber: certNumber,
        studentName: account.fullName,
        courseTitle: '30 Days of Python — Code Quest',
        capstoneCode,
        capstoneProof: options?.capstoneProof,
      });
      if (!serverSeal.verifiedByServer || !serverSeal.verificationHash) {
        notify(
          'Capstone Verification Required',
          serverSeal.error || 'Pass the server-side Capstone checks before issuing your official certificate.',
          'error'
        );
        return false;
      }
      await issueCourseCertificate(firebaseUser.uid, account.fullName, serverSeal);
      void loadStudentCore(firebaseUser.uid, true);
      confetti({ particleCount: 110, spread: 80, origin: { y: 0.6 }, colors: ['#D4A84B', '#5FFFA8', '#CBD5E1'] });
      notify(
        'Certificate Issued!',
        'Your cryptographically sealed 30 Days of Python — Code Quest certificate is ready.',
        'gold'
      );
      return true;
    },
    [firebaseUser, account, finalProject, loadStudentCore, notify]
  );

  // Community Q&A actions
  const createDiscussionPost = useCallback(
    async (dayNumber: number, title: string, body: string, category: DiscussionCategory = 'question') => {
      if (!firebaseUser || !account) {
        setAuthModalOpen(true);
        return;
      }
      try {
        await addDoc(collection(db, 'discussions'), {
          userId: firebaseUser.uid,
          authorName: account.fullName.slice(0, 120),
          dayNumber,
          category,
          title: title.trim().slice(0, 180),
          body: body.trim().slice(0, 3000),
          reported: false,
          createdAt: serverTimestamp(),
        });
        notify('Discussion Posted', `Published to Day ${dayNumber} community thread.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'discussions');
      }
    },
    [firebaseUser, account, notify]
  );

  const deleteDiscussionPost = useCallback(
    async (postId: string) => {
      try {
        await deleteDoc(doc(db, 'discussions', postId));
        notify('Post Deleted', 'Discussion thread removed.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `discussions/${postId}`);
      }
    },
    [notify]
  );

  const reportDiscussionPost = useCallback(
    async (postId: string) => {
      if (!firebaseUser) {
        setAuthModalOpen(true);
        return;
      }
      try {
        await updateDoc(doc(db, 'discussions', postId), { reported: true });
        notify('Thread Reported', 'Flagged for instructor/admin moderation.', 'info');
      } catch (err) {
        console.warn('Report failed:', err);
      }
    },
    [firebaseUser, notify]
  );

  const createDiscussionReply = useCallback(
    async (postId: string, body: string) => {
      if (!firebaseUser || !account) {
        setAuthModalOpen(true);
        return;
      }
      try {
        const verifiedAuthorRole: UserRole = isAdmin ? 'admin' : isInstructorOrAdmin ? 'instructor' : 'student';
        await addDoc(collection(db, 'discussionReplies'), {
          postId,
          userId: firebaseUser.uid,
          authorName: account.fullName.slice(0, 120),
          authorRole: verifiedAuthorRole,
          body: body.trim().slice(0, 2500),
          isVerifiedAnswer: isInstructorOrAdmin,
          createdAt: serverTimestamp(),
        });
        notify('Reply Posted', 'Your answer was added to the thread.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'discussionReplies');
      }
    },
    [firebaseUser, account, isAdmin, isInstructorOrAdmin, notify]
  );

  const deleteDiscussionReply = useCallback(
    async (replyId: string) => {
      try {
        await deleteDoc(doc(db, 'discussionReplies', replyId));
        notify('Reply Removed', undefined, 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `discussionReplies/${replyId}`);
      }
    },
    [notify]
  );

  const markBestAnswer = useCallback(
    async (postId: string, replyId: string) => {
      if (!firebaseUser) return;
      try {
        await updateDoc(doc(db, 'discussions', postId), { bestAnswerReplyId: replyId });
        if (isInstructorOrAdmin) {
          await updateDoc(doc(db, 'discussionReplies', replyId), { isVerifiedAnswer: true }).catch(() => undefined);
        }
        notify('Best Answer Selected', 'Highlighted for all learners.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `discussions/${postId}`);
      }
    },
    [firebaseUser, isInstructorOrAdmin, notify]
  );

  const writeStaffAudit = useCallback(
    async (action: string, targetType: string, targetId: string, summary: string) => {
      if (!firebaseUser || !isInstructorOrAdmin) return;
      await recordAuditLog({
        actorUid: firebaseUser.uid,
        actorEmail: firebaseUser.email || account?.email || 'staff@codequest.local',
        actorRole: isAdmin ? 'admin' : 'instructor',
        action,
        targetType,
        targetId,
        summary,
      });
    },
    [firebaseUser, account, isAdmin, isInstructorOrAdmin]
  );

  // Admin & Instructor actions
  const updateCourseSettings = useCallback(
    async (updates: Partial<CourseConfig>) => {
      if (!isAdmin) return;
      const next: CourseConfig = { ...courseConfig, ...updates, updatedAt: serverTimestamp() };
      try {
        await setDoc(doc(db, 'courses', 'python-30'), next);
        await writeStaffAudit(
          'course.updated',
          'course',
          'python-30',
          `Updated course policy (unlockMode=${next.unlockMode}, allowReplayXp=${String(next.allowReplayXp)}).`
        );
        void loadPublicCatalog(true);
        notify('Course Settings Updated', 'Unlock and XP policy synced across the platform.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'courses/python-30');
      }
    },
    [isAdmin, courseConfig, writeStaffAudit, loadPublicCatalog, notify]
  );

  const saveLessonOverride = useCallback(
    async (override: Omit<LessonOverride, 'updatedAt'>) => {
      if (!isInstructorOrAdmin) return;
      const docId = `day_${override.dayNumber}`;
      try {
        await setDoc(doc(db, 'lessons', docId), { ...override, updatedAt: serverTimestamp() });
        await writeStaffAudit('lesson.saved', 'lesson', docId, `Updated Day ${override.dayNumber}: ${override.title}`);
        void loadPublicCatalog(true);
        notify(`Day ${override.dayNumber} Updated`, 'Curriculum changes are live for all students.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `lessons/${docId}`);
      }
    },
    [isInstructorOrAdmin, writeStaffAudit, loadPublicCatalog, notify]
  );

  const resetLessonOverride = useCallback(
    async (dayNumber: number) => {
      if (!isInstructorOrAdmin) return;
      const docId = `day_${dayNumber}`;
      try {
        await deleteDoc(doc(db, 'lessons', docId));
        await writeStaffAudit('lesson.reset', 'lesson', docId, `Restored Day ${dayNumber} to default repository curriculum.`);
        void loadPublicCatalog(true);
        notify(`Day ${dayNumber} Restored`, 'Reverted to default 30-Days-Of-Python curriculum.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `lessons/${docId}`);
      }
    },
    [isInstructorOrAdmin, writeStaffAudit, loadPublicCatalog, notify]
  );

  const saveCustomQuiz = useCallback(
    async (quiz: Omit<CustomQuizRecord, 'updatedAt'>) => {
      if (!isInstructorOrAdmin) return;
      try {
        await setDoc(doc(db, 'customQuizzes', quiz.id), { ...quiz, updatedAt: serverTimestamp() });
        await writeStaffAudit('quiz.saved', 'customQuiz', quiz.id, `Saved custom quiz "${quiz.title}" (${quiz.questions.length} questions).`);
        void loadPublicCatalog(true);
        notify('Quiz Saved', `"${quiz.title}" is now live.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `customQuizzes/${quiz.id}`);
      }
    },
    [isInstructorOrAdmin, writeStaffAudit, loadPublicCatalog, notify]
  );

  const deleteCustomQuiz = useCallback(
    async (quizId: string) => {
      if (!isInstructorOrAdmin) return;
      try {
        await deleteDoc(doc(db, 'customQuizzes', quizId));
        await writeStaffAudit('quiz.deleted', 'customQuiz', quizId, `Deleted custom quiz override ${quizId}.`);
        void loadPublicCatalog(true);
        notify('Custom Quiz Removed', 'Reverted to default curriculum quiz.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `customQuizzes/${quizId}`);
      }
    },
    [isInstructorOrAdmin, writeStaffAudit, loadPublicCatalog, notify]
  );

  const saveCustomExercise = useCallback(
    async (exercise: Omit<CustomExerciseRecord, 'updatedAt'>) => {
      if (!isInstructorOrAdmin) return;
      try {
        await setDoc(doc(db, 'customExercises', exercise.id), { ...exercise, updatedAt: serverTimestamp() });
        await writeStaffAudit(
          'exercise.saved',
          'customExercise',
          exercise.id,
          `Saved Day ${exercise.dayNumber} (${exercise.tier}) exercise "${exercise.title}".`
        );
        void loadPublicCatalog(true);
        notify('Exercise Saved', `Day ${exercise.dayNumber} (${exercise.tier}) updated with unit tests.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `customExercises/${exercise.id}`);
      }
    },
    [isInstructorOrAdmin, writeStaffAudit, loadPublicCatalog, notify]
  );

  const deleteCustomExercise = useCallback(
    async (exerciseId: string) => {
      if (!isInstructorOrAdmin) return;
      try {
        await deleteDoc(doc(db, 'customExercises', exerciseId));
        await writeStaffAudit('exercise.deleted', 'customExercise', exerciseId, `Deleted custom exercise ${exerciseId}.`);
        void loadPublicCatalog(true);
        notify('Exercise Override Deleted', 'Restored default exercise tier.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `customExercises/${exerciseId}`);
      }
    },
    [isInstructorOrAdmin, writeStaffAudit, loadPublicCatalog, notify]
  );

  const saveCustomProject = useCallback(
    async (project: ProjectLabItem) => {
      if (!isInstructorOrAdmin) return;
      try {
        await setDoc(doc(db, 'projects', project.id), {
          ...project,
          published: project.published ?? true,
          updatedAt: serverTimestamp(),
        });
        await writeStaffAudit('project.saved', 'project', project.id, `Published Project Lab item "${project.title}".`);
        void loadPublicCatalog(true);
        notify('Project Saved', `"${project.title}" published to Project Lab.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `projects/${project.id}`);
      }
    },
    [isInstructorOrAdmin, writeStaffAudit, loadPublicCatalog, notify]
  );

  const deleteCustomProject = useCallback(
    async (projectId: string) => {
      if (!isInstructorOrAdmin) return;
      try {
        await deleteDoc(doc(db, 'projects', projectId));
        await writeStaffAudit('project.deleted', 'project', projectId, `Deleted custom Project Lab item ${projectId}.`);
        void loadPublicCatalog(true);
        notify('Custom Project Deleted', undefined, 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `projects/${projectId}`);
      }
    },
    [isInstructorOrAdmin, writeStaffAudit, loadPublicCatalog, notify]
  );

  const publishAnnouncement = useCallback(
    async (title: string, message: string, category: Announcement['category']) => {
      if (!isInstructorOrAdmin || !account) return;
      try {
        const ref = await addDoc(collection(db, 'announcements'), {
          title: title.trim().slice(0, 180),
          message: message.trim().slice(0, 3000),
          category,
          authorName: account.fullName.slice(0, 120),
          createdAt: serverTimestamp(),
        });
        await writeStaffAudit('announcement.published', 'announcement', ref.id, `Published [${category}] announcement "${title.trim().slice(0, 100)}".`);
        void loadPublicCatalog(true);
        notify('Announcement Published', 'Visible immediately to all students.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'announcements');
      }
    },
    [isInstructorOrAdmin, account, writeStaffAudit, loadPublicCatalog, notify]
  );

  const deleteAnnouncement = useCallback(
    async (id: string) => {
      if (!isInstructorOrAdmin) return;
      try {
        await deleteDoc(doc(db, 'announcements', id));
        await writeStaffAudit('announcement.deleted', 'announcement', id, `Removed announcement ${id}.`);
        void loadPublicCatalog(true);
        notify('Announcement Removed', undefined, 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `announcements/${id}`);
      }
    },
    [isInstructorOrAdmin, writeStaffAudit, loadPublicCatalog, notify]
  );

  const updateUserRole = useCallback(
    async (uid: string, role: UserRole) => {
      if (!isAdmin) return;
      try {
        await updateDoc(doc(db, 'users', uid), { role, updatedAt: serverTimestamp() });
        if (role === 'admin' || role === 'instructor') {
          await setDoc(doc(db, 'admins', uid), { uid, role, createdAt: serverTimestamp() });
        } else {
          await deleteDoc(doc(db, 'admins', uid)).catch(() => undefined);
        }
        await writeStaffAudit('user.role_updated', 'user', uid, `Changed user ${uid} role to ${role}.`);
        notify('Role Updated', `Assigned ${role} role successfully.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [isAdmin, writeStaffAudit, notify]
  );

  const reviewFinalProject = useCallback(
    async (uid: string, status: 'approved' | 'submitted', score: number, feedback: string) => {
      if (!isInstructorOrAdmin) return;
      try {
        await updateDoc(doc(db, 'finalProjects', uid), {
          status,
          score: Math.max(0, Math.min(100, Math.round(score))),
          feedback: feedback.trim().slice(0, 2000),
          updatedAt: serverTimestamp(),
        });
        await writeStaffAudit('capstone.reviewed', 'finalProject', uid, `Marked capstone ${status} with score ${score}/100.`);
        notify('Capstone Reviewed', `Project marked as ${status} (${score}/100).`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `finalProjects/${uid}`);
      }
    },
    [isInstructorOrAdmin, writeStaffAudit, notify]
  );

  const reviewLabProject = useCallback(
    async (docId: string, status: 'approved' | 'submitted', score: number, feedback: string) => {
      if (!isInstructorOrAdmin) return;
      try {
        await updateDoc(doc(db, 'projectProgress', docId), {
          status,
          score: Math.max(0, Math.min(100, Math.round(score))),
          feedback: feedback.trim().slice(0, 2000),
          updatedAt: serverTimestamp(),
        });
        await writeStaffAudit('project_lab.reviewed', 'projectProgress', docId, `Reviewed lab submission ${docId}: ${status} (${score}/100).`);
        notify('Project Lab Reviewed', `Submission updated to ${status} (${score}/100).`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `projectProgress/${docId}`);
      }
    },
    [isInstructorOrAdmin, writeStaffAudit, notify]
  );

  const updatePublicCertificateStatus = useCallback(
    async (certificateNumber: string, status: 'valid' | 'revoked') => {
      if (!isAdmin) return;
      try {
        await updateDoc(doc(db, 'publicCertificates', certificateNumber), { status });
        await writeStaffAudit(
          'certificate.status_changed',
          'publicCertificate',
          certificateNumber,
          `Set certificate ${certificateNumber} status to ${status}.`
        );
        notify('Certificate Status Updated', `${certificateNumber} marked ${status}.`, 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `publicCertificates/${certificateNumber}`);
      }
    },
    [isAdmin, writeStaffAudit, notify]
  );

  const updateUserAccountType = useCallback(
    async (uid: string, accountType: AccountType, cohortTag?: string) => {
      if (!isAdmin) return;
      const cleanTag = (cohortTag || (accountType === 'production' ? '' : courseConfig.betaCohortTag || 'beta-cohort-1')).slice(
        0,
        64
      );
      try {
        await updateDoc(doc(db, 'users', uid), {
          accountType,
          cohortTag: cleanTag,
          updatedAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'leaderboard', uid), {
          accountType,
          cohortTag: cleanTag,
          updatedAt: serverTimestamp(),
        }).catch(() => undefined);
        await writeStaffAudit(
          'user.account_type_updated',
          'user',
          uid,
          `Tagged user ${uid} as ${accountType}${cleanTag ? ` (${cleanTag})` : ''}.`
        );
        notify('Account Tag Updated', `User tagged as ${accountType.replace('_', ' ')}.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [isAdmin, courseConfig.betaCohortTag, writeStaffAudit, notify]
  );

  const createBetaInvite = useCallback(
    async (params: { code: string; cohortTag: string; maxUses: number; note?: string }) => {
      if (!isAdmin || !firebaseUser) return;
      const code = params.code.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 32);
      if (code.length < 4) {
        notify('Invalid Code', 'Invite codes must be 4–32 alphanumeric characters.', 'error');
        return;
      }
      const maxUses = Math.max(1, Math.min(500, Math.round(params.maxUses || 10)));
      const cohortTag = (params.cohortTag.trim() || courseConfig.betaCohortTag || 'beta-cohort-1').slice(0, 64);
      try {
        await setDoc(doc(db, 'betaInvites', code), {
          code,
          cohortTag,
          maxUses,
          usedCount: 0,
          active: true,
          note: (params.note || '').trim().slice(0, 200),
          createdByUid: firebaseUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await writeStaffAudit(
          'beta_invite.created',
          'betaInvite',
          code,
          `Created invite code ${code} (${maxUses} seats, cohort=${cohortTag}).`
        );
        notify('Beta Invite Created', `Code ${code} is active for up to ${maxUses} beta testers.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `betaInvites/${code}`);
      }
    },
    [isAdmin, firebaseUser, account, courseConfig.betaCohortTag, writeStaffAudit, notify]
  );

  const toggleBetaInvite = useCallback(
    async (code: string, active: boolean) => {
      if (!isAdmin) return;
      try {
        await updateDoc(doc(db, 'betaInvites', code), { active, updatedAt: serverTimestamp() });
        await writeStaffAudit('beta_invite.toggled', 'betaInvite', code, `Set invite ${code} active=${String(active)}.`);
        notify('Invite Updated', `${code} is now ${active ? 'active' : 'paused'}.`, 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `betaInvites/${code}`);
      }
    },
    [isAdmin, writeStaffAudit, notify]
  );

  const deleteBetaInvite = useCallback(
    async (code: string) => {
      if (!isAdmin) return;
      try {
        await deleteDoc(doc(db, 'betaInvites', code));
        await writeStaffAudit('beta_invite.deleted', 'betaInvite', code, `Deleted beta invite code ${code}.`);
        notify('Invite Deleted', `${code} removed.`, 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `betaInvites/${code}`);
      }
    },
    [isAdmin, writeStaffAudit, notify]
  );

  const triageBetaFeedback = useCallback(
    async (reportId: string, status: BetaFeedbackRecord['status'], adminNote?: string) => {
      if (!isAdmin || !reportId) return;
      try {
        await updateDoc(doc(db, 'betaFeedback', reportId), {
          status,
          adminNote: (adminNote || '').trim().slice(0, 1000),
          updatedAt: serverTimestamp(),
        });
        await writeStaffAudit(
          'beta_feedback.triaged',
          'betaFeedback',
          reportId,
          `Updated beta feedback ${reportId} status to ${status}.`
        );
        notify('Feedback Updated', `Report marked as ${status}.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `betaFeedback/${reportId}`);
      }
    },
    [isAdmin, writeStaffAudit, notify]
  );

  const exportDatabaseBackup = useCallback(
    async (label: string): Promise<BackupArchivePayload | null> => {
      if (!isAdmin || !firebaseUser) return null;
      const archive = await createFullDatabaseBackup({
        actorUid: firebaseUser.uid,
        actorEmail: firebaseUser.email || account?.email || 'admin@codequest.local',
        label,
      });
      notify(
        archive.completeness?.isComplete ? 'Complete Backup Created' : 'Partial Backup Created',
        archive.completeness?.isComplete
          ? `All ${archive.completeness.succeededCollections.length} collections (including student progress & certificates) signed with SHA-256.`
          : `Backed up ${archive.completeness?.succeededCollections.length || 0} collections; ${archive.completeness?.failedCollections.length || 0} could not be read.`,
        archive.completeness?.isComplete ? 'success' : 'error'
      );
      return archive;
    },
    [isAdmin, firebaseUser, account, notify]
  );

  const recoverDatabaseBackup = useCallback(
    async (
      archive: BackupArchivePayload,
      options?: { scope?: BackupRecoveryScope; preserveExistingStudentData?: boolean }
    ) => {
      if (!isAdmin || !firebaseUser) return null;
      const res = await restoreDatabaseFromArchive({
        archive,
        actorUid: firebaseUser.uid,
        actorEmail: firebaseUser.email || account?.email || 'admin@codequest.local',
        scope: options?.scope ?? 'curriculum_only',
        preserveExistingStudentData: options?.preserveExistingStudentData ?? true,
      });
      notify(
        'Recovery Completed',
        `Restored ${res.restoredCount} documents (${res.skippedExistingCount} existing student/certificate records preserved).`,
        'gold'
      );
      return res;
    },
    [isAdmin, firebaseUser, account, notify]
  );

  const value: AppContextValue = {
    theme,
    toggleTheme,
    activeView,
    setActiveView,
    selectedDay,
    openDay,
    initialVerifyCert: initialUrlVerify.cert,
    firebaseUser,
    authLoading,
    authModalOpen,
    openAuthModal,
    closeAuthModal,
    account,
    myLeaderboard,
    isAdmin,
    isInstructorOrAdmin,
    signIn,
    signInGoogleDirect,
    signInEmailPassword,
    registerEmailPassword,
    validateBetaInviteCode,
    sendPasswordReset,
    signOut,
    updateProfileSettings,
    exportPersonalData,
    deleteStudentAccount,
    betaFeedbackOpen,
    openBetaFeedback,
    closeBetaFeedback,
    submitBetaFeedback,
    courseConfig,
    curriculum,
    lessonOverrides,
    customQuizzes,
    customExercises,
    projectLabItems,
    isDayUnlocked,
    progressMap,
    projectProgressMap,
    achievements,
    xpTransactions,
    quizAttempts,
    codingSubmissions,
    dailyActivities,
    todayXp,
    finalProject,
    certificate,
    studentSyncing,
    lastSyncedAt,
    isOnline,
    offlinePersistenceEnabled: offlinePersistence.enabled,
    offlinePersistenceMode: offlinePersistence.mode,
    ensureDashboardHistory,
    refreshStudentData,
    leaderboard,
    announcements,
    discussions,
    discussionReplies,
    completeActivity,
    awardBonusXp,
    logQuizAttempt,
    logCodingSubmission,
    toggleBookmark,
    saveNotes,
    submitFinalProject,
    saveStudentProject,
    claimCertificate,
    createDiscussionPost,
    deleteDiscussionPost,
    reportDiscussionPost,
    createDiscussionReply,
    deleteDiscussionReply,
    markBestAnswer,
    adminUsers,
    adminFinalProjects,
    adminProjectProgress,
    adminPublicCertificates,
    auditLogs,
    backupSnapshots,
    betaInvites,
    betaFeedback,
    updateCourseSettings,
    saveLessonOverride,
    resetLessonOverride,
    saveCustomQuiz,
    deleteCustomQuiz,
    saveCustomExercise,
    deleteCustomExercise,
    saveCustomProject,
    deleteCustomProject,
    publishAnnouncement,
    deleteAnnouncement,
    updateUserRole,
    updateUserAccountType,
    createBetaInvite,
    toggleBetaInvite,
    deleteBetaInvite,
    triageBetaFeedback,
    reviewFinalProject,
    reviewLabProject,
    updatePublicCertificateStatus,
    exportDatabaseBackup,
    recoverDatabaseBackup,
    toasts,
    notify,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
