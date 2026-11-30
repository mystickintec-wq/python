export type UserRole = 'student' | 'instructor' | 'admin';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';
export type ProgressStatus = 'not_started' | 'in_progress' | 'completed';
export type UnlockMode = 'progressive' | 'open';
export type ExerciseTierKey = 'tier1' | 'tier2' | 'tier3';
export type LeaderboardPeriod = 'week' | 'month' | 'all';

export type AppView =
  | 'home'
  | 'academy'
  | 'zero'
  | 'map'
  | 'curriculum'
  | 'lesson'
  | 'practice'
  | 'projects'
  | 'mastery'
  | 'resources'
  | 'sandbox'
  | 'leaderboard'
  | 'dashboard'
  | 'capstone'
  | 'verify'
  | 'admin';

export type AccountType = 'production' | 'beta_tester' | 'test';
export type BetaAccessMode = 'invite_only' | 'open';

export interface UserAccount {
  uid: string;
  fullName: string;
  email: string;
  avatarUrl: string;
  role: UserRole;
  dailyGoalXp: number;
  accountType?: AccountType;
  cohortTag?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LeaderboardProfile {
  uid: string;
  displayName: string;
  avatarUrl: string;
  totalXp: number;
  weeklyXp?: number;
  monthlyXp?: number;
  periodWeek?: string;
  periodMonth?: string;
  currentLevel: string;
  currentStreak: number;
  longestStreak: number;
  completedDaysCount: number;
  lastTxId?: string;
  accountType?: AccountType;
  cohortTag?: string;
  updatedAt?: unknown;
}

export interface CourseConfig {
  title: string;
  description: string;
  sourceRepository: string;
  unlockMode: UnlockMode;
  allowReplayXp: boolean;
  betaMode?: BetaAccessMode;
  betaCohortTag?: string;
  betaInstructions?: string;
  updatedAt?: unknown;
}

export interface CodeExample {
  title: string;
  description: string;
  code: string;
}

export type QuizQuestionType = 'multiple_choice' | 'true_false' | 'code_output';

export interface QuizQuestion {
  id: string;
  type?: QuizQuestionType;
  question: string;
  codeSnippet?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CustomQuizRecord {
  id: string;
  scopeType: 'day' | 'practice';
  dayNumber: number;
  title: string;
  description: string;
  passingScore: number;
  xpReward: number;
  timeLimitMinutes: number;
  questions: QuizQuestion[];
  updatedAt?: unknown;
}

export interface UnitTestCase {
  id: string;
  name: string;
  testCode: string;
  hidden?: boolean;
  stdin?: string[];
}

export interface UnitTestResult {
  id: string;
  name: string;
  passed: boolean;
  hidden: boolean;
  message: string;
}

export interface ExerciseTierSpec {
  tier: ExerciseTierKey;
  levelNumber: 1 | 2 | 3;
  label: 'Level 1 · Beginner' | 'Level 2 · Intermediate' | 'Level 3 · Advanced';
  difficulty: DifficultyLevel;
  title: string;
  instructions: string;
  starterCode: string;
  hint: string;
  xpReward: number;
  expectedOutput?: string;
  testCases: UnitTestCase[];
}

export interface CustomExerciseRecord {
  id: string;
  dayNumber: number;
  tier: ExerciseTierKey;
  title: string;
  instructions: string;
  starterCode: string;
  hint: string;
  xpReward: number;
  testCases: UnitTestCase[];
  updatedAt?: unknown;
}

export interface CodingChallenge {
  title: string;
  instructions: string;
  starterCode: string;
  expectedOutput: string;
  validationCode?: string;
  hint: string;
  xpReward: number;
}

export interface LessonDay {
  dayNumber: number;
  moduleIndex: number;
  moduleName: string;
  title: string;
  description: string;
  difficulty: DifficultyLevel;
  githubPath: string;
  xpReward: number;
  objectives: string[];
  explanation: string;
  examples: CodeExample[];
  practicalExercises: string[];
  challenge: CodingChallenge;
  quiz: QuizQuestion[];
  finalMission: string;
}

export interface LessonOverride {
  dayNumber: number;
  moduleName: string;
  title: string;
  description: string;
  difficulty: DifficultyLevel;
  xpReward: number;
  explanation: string;
  starterCode: string;
  expectedOutput: string;
  solutionHint: string;
  updatedAt?: unknown;
}

export interface UserProgress {
  userId: string;
  dayNumber: number;
  lessonRead: boolean;
  challengePassed: boolean;
  tier1Passed?: boolean;
  tier2Passed?: boolean;
  tier3Passed?: boolean;
  quizPassed: boolean;
  quizBestScore: number;
  completionPercentage: number;
  status: ProgressStatus;
  bookmarked: boolean;
  notes: string;
  xpLessonAwarded: boolean;
  xpChallengeAwarded: boolean;
  xpQuizAwarded: boolean;
  updatedAt?: unknown;
}

export interface CodeDraft {
  userId: string;
  scopeKey: string;
  code: string;
  updatedAt?: unknown;
}

export interface QuizAttempt {
  id?: string;
  userId: string;
  dayNumber: number;
  score: number;
  totalQuestions: number;
  passed: boolean;
  createdAt?: unknown;
}

export interface CodingSubmission {
  id?: string;
  userId: string;
  dayNumber: number;
  exerciseTitle: string;
  submittedCode: string;
  executionStatus: 'passed' | 'failed' | 'error';
  output: string;
  createdAt?: unknown;
}

export interface XpTransaction {
  id?: string;
  userId: string;
  amount: number;
  reason: string;
  sourceKey: string;
  verificationHash?: string;
  verifiedByServer?: boolean;
  createdAt?: unknown;
}

export interface DailyActivity {
  userId: string;
  activityDate: string;
  xpEarned: number;
  activitiesCompleted: number;
  updatedAt?: unknown;
}

export interface AchievementDefinition {
  key: string;
  name: string;
  description: string;
  xpReward: number;
  iconName: 'flag' | 'terminal' | 'compass' | 'flame' | 'trophy' | 'crown' | 'sparkles' | 'award';
}

export interface UserAchievement {
  userId: string;
  achievementKey: string;
  name: string;
  description: string;
  xpReward: number;
  unlockedAt?: unknown;
}

export interface CertificateRecord {
  id?: string;
  userId: string;
  studentName: string;
  courseTitle: string;
  certificateNumber: string;
  verificationHash?: string;
  verifiedByServer?: boolean;
  issuedAt?: unknown;
}

export interface PublicCertificateRecord {
  certificateNumber: string;
  userId?: string;
  studentName: string;
  courseTitle: string;
  issuedDateLabel?: string;
  verificationHash?: string;
  verifiedByServer?: boolean;
  issuedAt?: unknown;
  status: 'valid' | 'revoked';
}

export interface FinalProjectRecord {
  userId: string;
  studentName: string;
  projectTitle: string;
  submittedCode: string;
  repoUrl: string;
  notes: string;
  status: 'draft' | 'submitted' | 'approved';
  score: number;
  feedback: string;
  updatedAt?: unknown;
}

export type ProjectCategory =
  | 'beginner'
  | 'intermediate'
  | 'advanced'
  | 'automation'
  | 'web'
  | 'data_science'
  | 'api'
  | 'database'
  | 'portfolio';

export interface ProjectMilestone {
  id: string;
  title: string;
  description: string;
}

export interface ProjectLabItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: ProjectCategory;
  difficulty: DifficultyLevel;
  beginnerTier?: 'absolute_beginner' | 'beginner' | 'intermediate' | 'advanced';
  collectionType?: 'pbl' | 'mini';
  estimatedHours: number;
  xpReward: number;
  objectives: string[];
  concepts?: string[];
  prerequisites?: string[];
  steps?: string[];
  challenges?: string[];
  improvements?: string[];
  expectedOutput?: string;
  realWorldConnection?: string;
  milestones: ProjectMilestone[];
  starterCode: string;
  hint: string;
  testCases: UnitTestCase[];
  sourceAttribution: {
    repoName: string;
    repoUrl: string;
    license: string;
    referenceTitle: string;
    contentNote: string;
  };
  isCustom?: boolean;
  published?: boolean;
}

export interface ProjectProgressRecord {
  id?: string;
  userId: string;
  studentName: string;
  projectId: string;
  projectTitle: string;
  completedMilestones: string[];
  completionPercentage?: number;
  submittedCode: string;
  repoUrl: string;
  notes: string;
  status: 'in_progress' | 'submitted' | 'approved';
  score: number;
  feedback: string;
  updatedAt?: unknown;
}

export type MasteryCategoryKey =
  | 'getting_started'
  | 'operators'
  | 'data_types'
  | 'control_flow'
  | 'functions'
  | 'classes'
  | 'modules'
  | 'files'
  | 'standard_libraries';

export interface MasteryTopic {
  id: string;
  category: MasteryCategoryKey;
  categoryLabel: string;
  title: string;
  summary: string;
  explanation: string;
  keyTakeaways: string[];
  codeExample: string;
  practicePrompt: string;
  practiceStarterCode: string;
  testCases: UnitTestCase[];
  sourceUrl: string;
  sourcePath: string;
  xpReward: number;
}

export type PracticeCategory = 'algorithms' | 'debugging' | 'completion' | 'speed_quiz';

export interface PracticeChallenge {
  id: string;
  category: Exclude<PracticeCategory, 'speed_quiz'>;
  title: string;
  difficulty: DifficultyLevel;
  topicTag: string;
  description: string;
  starterCode: string;
  hint: string;
  xpReward: number;
  testCases: UnitTestCase[];
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  category: 'general' | 'curriculum' | 'challenge' | 'maintenance';
  authorName: string;
  createdAt?: unknown;
}

export type DiscussionCategory = 'question' | 'solution' | 'project' | 'bug';

export interface DiscussionPost {
  id: string;
  userId: string;
  authorName: string;
  dayNumber: number;
  category?: DiscussionCategory;
  title: string;
  body: string;
  bestAnswerReplyId?: string;
  reported?: boolean;
  createdAt?: unknown;
}

export interface DiscussionReply {
  id: string;
  postId: string;
  userId: string;
  authorName: string;
  authorRole: UserRole;
  body: string;
  isVerifiedAnswer: boolean;
  createdAt?: unknown;
}

export interface LevelInfo {
  name: string;
  minXp: number;
  nextXp: number | null;
  rank: number;
}

export interface AuditLogRecord {
  id?: string;
  actorUid: string;
  actorEmail: string;
  actorRole: 'instructor' | 'admin';
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt?: unknown;
}

export interface BackupSnapshotRecord {
  id?: string;
  createdByUid: string;
  createdByEmail: string;
  label: string;
  operationType: 'backup' | 'recovery';
  checksum: string;
  totalDocuments: number;
  collectionCounts: Record<string, number>;
  createdAt?: unknown;
}

export interface BackupCompletenessReport {
  expectedCollections: string[];
  succeededCollections: string[];
  failedCollections: string[];
  studentDataIncluded: boolean;
  certificatesIncluded: boolean;
  isComplete: boolean;
}

export interface BackupArchivePayload {
  schemaVersion: 'code-quest-backup-v1' | 'code-quest-backup-v2';
  exportedAt: string;
  exportedBy: string;
  label: string;
  checksum: string;
  collectionCounts: Record<string, number>;
  completeness?: BackupCompletenessReport;
  collections: Record<string, { id: string; data: Record<string, unknown> }[]>;
}

export interface BetaInviteRecord {
  code: string;
  cohortTag: string;
  maxUses: number;
  usedCount: number;
  active: boolean;
  note?: string;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type BetaFeedbackCategory = 'bug' | 'feedback' | 'content' | 'ux';
export type BetaFeedbackSeverity = 'low' | 'medium' | 'high';
export type BetaFeedbackStatus = 'open' | 'in_review' | 'resolved';

export interface BetaFeedbackRecord {
  id?: string;
  userId: string;
  authorName: string;
  cohortTag?: string;
  category: BetaFeedbackCategory;
  severity: BetaFeedbackSeverity;
  pageView: string;
  summary: string;
  details: string;
  status: BetaFeedbackStatus;
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ZeroCourseLesson {
  id: string;
  levelNumber: number;
  levelTitle: string;
  lessonNumber: number;
  title: string;
  estimatedMinutes: number;
  xpReward: number;
  summary: string;
  analogy: string;
  objectives: string[];
  topicsCovered: string[];
  explanation: string[];
  examples: CodeExample[];
  exerciseTitle: string;
  exercisePrompt: string;
  starterCode: string;
  hint: string;
  testCases: UnitTestCase[];
  quiz: QuizQuestion[];
  bridgeToMaxDay?: number;
}

export interface BeginnerRoadmapDay {
  day: number;
  phase: string;
  title: string;
  dayType: 'lesson' | 'project' | 'revision';
  estimatedMinutes: number;
  xpReward: number;
  objectives: string[];
  conceptSummary: string;
  exampleCode: string;
  exercisePrompt: string;
  starterCode: string;
  hint: string;
  testCases: UnitTestCase[];
  quiz: QuizQuestion[];
  roadmapTopic: string;
}

export interface PythonResourceItem {
  id: string;
  name: string;
  url: string;
  group: 'official' | 'playground';
  purpose: 'documentation' | 'roadmap' | 'visualizer' | 'compiler' | 'interactive_practice' | 'game_sandbox';
  difficulty: 'Absolute Beginner' | 'Beginner' | 'All Levels';
  isOfficialPython: boolean;
  whatItDoes: string;
  whenToUse: string;
  attributionNote: string;
}

export interface PythonCareerField {
  id: string;
  name: string;
  tagline: string;
  whatItMeans: string;
  howPythonIsUsed: string;
  whatStudentsCanBuild: string[];
  libraries: string[];
  beginnerProjects: string[];
  careerDirections: string[];
  portfolioTip: string;
}


