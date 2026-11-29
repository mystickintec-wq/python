import { BEGINNER_ROADMAP_30 } from '../data/beginnerRoadmap30';
import { PRACTICE_CHALLENGES } from '../data/practiceArena';
import { PYTHON_FROM_ZERO_LESSONS } from '../data/pythonFromZero';
import { PYTHON_MASTERY_TOPICS } from '../data/pythonMastery';
import type { AcademyPathwayId } from './pathwayProgress';
import type { AppView, LessonDay, ProjectLabItem } from '../types';

export type SearchItemKind = 'lesson' | 'exercise' | 'project';

export type AcademySearchTarget =
  | { type: 'zero_lesson'; lessonId: string }
  | { type: 'zero_roadmap'; day: number }
  | { type: 'max_day'; dayNumber: number; section: 'lesson' | 'challenge' }
  | { type: 'practice_challenge'; challengeId: string }
  | { type: 'mastery_topic'; topicId: string }
  | { type: 'project_lab'; projectId: string };

export interface AcademySearchItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  kind: SearchItemKind;
  pathwayId: AcademyPathwayId;
  secondaryPathwayIds?: AcademyPathwayId[];
  pathwayLabel: string;
  difficulty: string;
  xpReward: number;
  keywords: string[];
  searchText: string;
  orderRank: number;
  target: AcademySearchTarget;
}

export interface AcademySearchFilters {
  kind?: SearchItemKind | 'all';
  pathwayId?: AcademyPathwayId | 'all';
  limit?: number;
}

export interface AcademySearchResult {
  items: AcademySearchItem[];
  totalMatches: number;
}

export const ACADEMY_DEEP_LINK_EVENT = 'cq:deep-link';

export const DEEP_LINK_STORAGE_KEYS = {
  zeroLesson: 'cq_zero_target_lesson',
  zeroRoadmapDay: 'cq_zero_target_roadmap_day',
  lessonTab: 'cq_lesson_target_tab',
  practiceChallenge: 'cq_practice_target_id',
  masteryTopic: 'cq_mastery_target_id',
  projectLab: 'cq_project_target_id',
} as const;

export const SEARCH_PATHWAY_OPTIONS: {
  id: AcademyPathwayId | 'all';
  label: string;
  shortLabel: string;
}[] = [
  { id: 'all', label: 'All Pathways', shortLabel: 'All' },
  { id: 'zero', label: 'Python From Zero', shortLabel: 'From Zero' },
  { id: 'foundations', label: 'Python Foundations', shortLabel: 'Foundations' },
  { id: 'max', label: 'Python 30-Day Max', shortLabel: '30-Day Max' },
  { id: 'advanced', label: 'Python Advanced', shortLabel: 'Advanced' },
  { id: 'projects', label: 'Python Project Lab', shortLabel: 'Project Lab' },
];

export const SEARCH_KIND_OPTIONS: { id: SearchItemKind | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'lesson', label: 'Lessons' },
  { id: 'exercise', label: 'Exercises' },
  { id: 'project', label: 'Projects' },
];

const PATHWAY_LABELS: Record<AcademyPathwayId, string> = {
  zero: 'Python From Zero',
  foundations: 'Python Foundations',
  max: 'Python 30-Day Max',
  advanced: 'Python Advanced',
  projects: 'Python Project Lab',
};

function formatDifficulty(value: string): string {
  switch (value) {
    case 'absolute_beginner':
      return 'Absolute Beginner';
    case 'beginner':
      return 'Beginner';
    case 'intermediate':
      return 'Intermediate';
    case 'advanced':
      return 'Advanced';
    default:
      return value.charAt(0).toUpperCase() + value.slice(1);
  }
}

function formatCategoryLabel(category: string): string {
  return category
    .split(/[_-]/)
    .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ''))
    .join(' ');
}

function buildSearchText(parts: (string | undefined | null)[]): string {
  return parts
    .filter((part): part is string => Boolean(part))
    .join(' ')
    .toLowerCase();
}

/**
 * Builds an in-memory search catalog across all five Code Quest learning pathways.
 * Uses only client-side static datasets and already-loaded AppContext catalog arrays (0 Firestore reads).
 */
export function buildAcademySearchIndex(
  curriculum: LessonDay[],
  projectLabItems: ProjectLabItem[]
): AcademySearchItem[] {
  const items: AcademySearchItem[] = [];
  let rank = 0;

  // 1. Pathway 1: Python From Zero — 16 step-by-step lessons + embedded exercises
  for (const lesson of PYTHON_FROM_ZERO_LESSONS) {
    const lessonKeywords = [
      'python from zero',
      'absolute beginner',
      `level ${lesson.levelNumber}`,
      lesson.levelTitle,
      `lesson ${lesson.lessonNumber}`,
      ...lesson.topicsCovered,
      ...lesson.objectives,
    ];
    items.push({
      id: `zero-lesson-${lesson.id}`,
      title: lesson.title,
      subtitle: `Level ${lesson.levelNumber} · Lesson ${lesson.lessonNumber} · ${lesson.levelTitle}`,
      description: lesson.summary,
      kind: 'lesson',
      pathwayId: 'zero',
      pathwayLabel: PATHWAY_LABELS.zero,
      difficulty: 'Absolute Beginner',
      xpReward: lesson.xpReward,
      keywords: lessonKeywords,
      searchText: buildSearchText([
        lesson.title,
        lesson.summary,
        lesson.levelTitle,
        ...lessonKeywords,
        'lesson',
      ]),
      orderRank: rank++,
      target: { type: 'zero_lesson', lessonId: lesson.id },
    });

    const exerciseKeywords = [
      'python from zero',
      'exercise',
      'practice',
      `level ${lesson.levelNumber}`,
      `lesson ${lesson.lessonNumber}`,
      lesson.title,
      ...lesson.topicsCovered,
    ];
    items.push({
      id: `zero-exercise-${lesson.id}`,
      title: lesson.exerciseTitle,
      subtitle: `Level ${lesson.levelNumber} Exercise · ${lesson.title}`,
      description: lesson.exercisePrompt,
      kind: 'exercise',
      pathwayId: 'zero',
      pathwayLabel: PATHWAY_LABELS.zero,
      difficulty: 'Absolute Beginner',
      xpReward: lesson.xpReward,
      keywords: exerciseKeywords,
      searchText: buildSearchText([
        lesson.exerciseTitle,
        lesson.exercisePrompt,
        lesson.title,
        ...exerciseKeywords,
      ]),
      orderRank: rank++,
      target: { type: 'zero_lesson', lessonId: lesson.id },
    });
  }

  // 1b. Pathway 1: 30-Day Beginner Roadmap (lessons & milestone mini-projects)
  for (const roadmapDay of BEGINNER_ROADMAP_30) {
    const kind: SearchItemKind = roadmapDay.dayType === 'project' ? 'project' : 'lesson';
    const keywords = [
      'python from zero',
      'beginner roadmap',
      `beginner day ${roadmapDay.day}`,
      `day ${roadmapDay.day}`,
      roadmapDay.phase,
      roadmapDay.roadmapTopic,
      roadmapDay.dayType,
      ...roadmapDay.objectives,
    ];
    items.push({
      id: `zero-roadmap-${roadmapDay.day}`,
      title: `Beginner Day ${roadmapDay.day}: ${roadmapDay.title}`,
      subtitle: `${roadmapDay.phase} · ${roadmapDay.roadmapTopic}`,
      description: roadmapDay.conceptSummary,
      kind,
      pathwayId: 'zero',
      pathwayLabel: PATHWAY_LABELS.zero,
      difficulty: 'Absolute Beginner',
      xpReward: roadmapDay.xpReward,
      keywords,
      searchText: buildSearchText([
        roadmapDay.title,
        roadmapDay.conceptSummary,
        roadmapDay.exercisePrompt,
        ...keywords,
        kind,
      ]),
      orderRank: rank++,
      target: { type: 'zero_roadmap', day: roadmapDay.day },
    });
  }

  // 2 & 3. Pathway 2 (Python Foundations: Core Days 1–12) & Pathway 3 (Python 30-Day Max: Days 1–30)
  for (const day of curriculum) {
    const isFoundations = day.dayNumber <= 12;
    const pathwayId: AcademyPathwayId = isFoundations ? 'foundations' : 'max';
    const secondaryPathwayIds: AcademyPathwayId[] | undefined = isFoundations ? ['max'] : undefined;
    const difficultyLabel = formatDifficulty(day.difficulty);

    const lessonKeywords = [
      `day ${day.dayNumber}`,
      `day${day.dayNumber}`,
      day.moduleName,
      '30-day max',
      '30 days of python',
      ...(isFoundations ? ['python foundations', 'foundations', 'core'] : ['advanced', 'mastery']),
      ...day.objectives,
    ];

    items.push({
      id: `curriculum-lesson-${day.dayNumber}`,
      title: `Day ${day.dayNumber}: ${day.title}`,
      subtitle: `${day.moduleName} · ${difficultyLabel}`,
      description: day.description,
      kind: 'lesson',
      pathwayId,
      secondaryPathwayIds,
      pathwayLabel: PATHWAY_LABELS[pathwayId],
      difficulty: difficultyLabel,
      xpReward: day.xpReward,
      keywords: lessonKeywords,
      searchText: buildSearchText([
        `Day ${day.dayNumber}`,
        day.title,
        day.description,
        day.moduleName,
        ...lessonKeywords,
        'lesson',
      ]),
      orderRank: rank++,
      target: { type: 'max_day', dayNumber: day.dayNumber, section: 'lesson' },
    });

    if (day.challenge?.title) {
      const challengeKeywords = [
        `day ${day.dayNumber}`,
        `day${day.dayNumber}`,
        day.title,
        day.moduleName,
        'exercise',
        'challenge',
        'coding challenge',
        ...(isFoundations ? ['python foundations', 'foundations'] : ['30-day max']),
      ];

      items.push({
        id: `curriculum-exercise-${day.dayNumber}`,
        title: day.challenge.title,
        subtitle: `Day ${day.dayNumber} Coding Exercise · ${day.title}`,
        description: day.challenge.instructions,
        kind: 'exercise',
        pathwayId,
        secondaryPathwayIds,
        pathwayLabel: PATHWAY_LABELS[pathwayId],
        difficulty: difficultyLabel,
        xpReward: day.challenge.xpReward,
        keywords: challengeKeywords,
        searchText: buildSearchText([
          day.challenge.title,
          day.challenge.instructions,
          day.title,
          ...challengeKeywords,
        ]),
        orderRank: rank++,
        target: { type: 'max_day', dayNumber: day.dayNumber, section: 'challenge' },
      });
    }
  }

  // 4. Pathway 4: Python Advanced — Mastery Library Topics & Practice Arena Challenges
  for (const topic of PYTHON_MASTERY_TOPICS) {
    const keywords = [
      'python advanced',
      'mastery',
      'mastery library',
      topic.categoryLabel,
      topic.category,
      ...topic.keyTakeaways,
    ];
    items.push({
      id: `advanced-mastery-${topic.id}`,
      title: topic.title,
      subtitle: `Mastery Library · ${topic.categoryLabel}`,
      description: topic.summary,
      kind: 'lesson',
      pathwayId: 'advanced',
      pathwayLabel: PATHWAY_LABELS.advanced,
      difficulty: 'Advanced',
      xpReward: topic.xpReward,
      keywords,
      searchText: buildSearchText([
        topic.title,
        topic.summary,
        topic.practicePrompt,
        ...keywords,
        'lesson',
      ]),
      orderRank: rank++,
      target: { type: 'mastery_topic', topicId: topic.id },
    });
  }

  for (const challenge of PRACTICE_CHALLENGES) {
    const difficultyLabel = formatDifficulty(challenge.difficulty);
    const categoryLabel = formatCategoryLabel(challenge.category);
    const keywords = [
      'python advanced',
      'practice arena',
      'exercise',
      'challenge',
      challenge.category,
      categoryLabel,
      challenge.topicTag,
      challenge.difficulty,
    ];
    items.push({
      id: `advanced-practice-${challenge.id}`,
      title: challenge.title,
      subtitle: `Practice Arena · ${categoryLabel} · ${challenge.topicTag}`,
      description: challenge.description,
      kind: 'exercise',
      pathwayId: 'advanced',
      pathwayLabel: PATHWAY_LABELS.advanced,
      difficulty: difficultyLabel,
      xpReward: challenge.xpReward,
      keywords,
      searchText: buildSearchText([
        challenge.title,
        challenge.description,
        challenge.topicTag,
        ...keywords,
      ]),
      orderRank: rank++,
      target: { type: 'practice_challenge', challengeId: challenge.id },
    });
  }

  // 5. Pathway 5: Python Project Lab — PBL Systems & Mini Projects
  for (const project of projectLabItems) {
    if (project.published === false) continue;
    const isMini = project.collectionType === 'mini';
    const isBeginnerMini =
      isMini &&
      (project.beginnerTier === 'absolute_beginner' || project.difficulty === 'beginner');
    const difficultyLabel = project.beginnerTier
      ? formatDifficulty(project.beginnerTier)
      : formatDifficulty(project.difficulty);
    const categoryLabel = formatCategoryLabel(project.category);

    const keywords = [
      'project lab',
      'python project lab',
      'project',
      isMini ? 'mini project' : 'pbl project',
      project.category,
      categoryLabel,
      difficultyLabel,
      ...(project.concepts ?? []),
      ...(project.objectives ?? []),
    ];

    items.push({
      id: `project-lab-${project.id}`,
      title: project.title,
      subtitle: `${isMini ? 'Mini Project' : 'Project Lab'} · ${categoryLabel}`,
      description: project.summary,
      kind: 'project',
      pathwayId: 'projects',
      secondaryPathwayIds: isBeginnerMini ? ['foundations'] : undefined,
      pathwayLabel: PATHWAY_LABELS.projects,
      difficulty: difficultyLabel,
      xpReward: project.xpReward,
      keywords,
      searchText: buildSearchText([
        project.title,
        project.summary,
        ...keywords,
      ]),
      orderRank: rank++,
      target: { type: 'project_lab', projectId: project.id },
    });
  }

  return items;
}

function matchesPathway(
  item: AcademySearchItem,
  pathwayId: AcademyPathwayId | 'all' | undefined
): boolean {
  if (!pathwayId || pathwayId === 'all') return true;
  if (item.pathwayId === pathwayId) return true;
  return Boolean(item.secondaryPathwayIds?.includes(pathwayId));
}

function scoreItem(
  item: AcademySearchItem,
  normalizedQuery: string,
  tokens: string[],
  preferredPathway?: AcademyPathwayId | 'all'
): number {
  const titleLower = item.title.toLowerCase();
  const subtitleLower = item.subtitle.toLowerCase();
  const descriptionLower = item.description.toLowerCase();
  const pathwayLower = item.pathwayLabel.toLowerCase();

  let score = 0;

  if (titleLower === normalizedQuery) {
    score += 150;
  } else if (titleLower.startsWith(normalizedQuery)) {
    score += 100;
  } else if (titleLower.includes(normalizedQuery)) {
    score += 65;
  }

  for (const token of tokens) {
    if (
      titleLower.startsWith(token) ||
      titleLower.includes(` ${token}`) ||
      titleLower.includes(`:${token}`)
    ) {
      score += 32;
    } else if (titleLower.includes(token)) {
      score += 20;
    }

    if (subtitleLower.includes(token) || pathwayLower.includes(token)) {
      score += 14;
    }

    if (item.keywords.some((k) => k.toLowerCase().includes(token))) {
      score += 10;
    }

    if (descriptionLower.includes(token)) {
      score += 4;
    }
  }

  if (preferredPathway && preferredPathway !== 'all' && item.pathwayId === preferredPathway) {
    score += 8;
  }

  return score;
}

/**
 * Queries the indexed academy catalog with multi-token AND matching, relevance ranking,
 * and curated cross-pathway suggestions when the query is empty.
 */
export function searchAcademyItems(
  index: AcademySearchItem[],
  rawQuery: string,
  filters: AcademySearchFilters = {}
): AcademySearchResult {
  const { kind = 'all', pathwayId = 'all', limit = 24 } = filters;

  const filtered = index.filter((item) => {
    if (kind !== 'all' && item.kind !== kind) return false;
    return matchesPathway(item, pathwayId);
  });

  const normalizedQuery = rawQuery.trim().toLowerCase().replace(/\s+/g, ' ');

  if (!normalizedQuery) {
    // Provide a balanced cross-pathway starter list when browsing without a query
    if (pathwayId === 'all' && kind === 'all') {
      const pathwayOrder: AcademyPathwayId[] = [
        'zero',
        'foundations',
        'max',
        'advanced',
        'projects',
      ];
      const curated: AcademySearchItem[] = [];
      const seen = new Set<string>();

      for (const pid of pathwayOrder) {
        const candidates = filtered.filter((item) => item.pathwayId === pid);
        const picks = [
          candidates.find((c) => c.kind === 'lesson'),
          candidates.find((c) => c.kind === 'exercise'),
          candidates.find((c) => c.kind === 'project'),
        ].filter((c): c is AcademySearchItem => Boolean(c));

        for (const pick of picks) {
          if (!seen.has(pick.id)) {
            seen.add(pick.id);
            curated.push(pick);
          }
        }
      }

      for (const item of filtered) {
        if (curated.length >= limit) break;
        if (!seen.has(item.id)) {
          seen.add(item.id);
          curated.push(item);
        }
      }

      return {
        items: curated.slice(0, limit),
        totalMatches: filtered.length,
      };
    }

    return {
      items: filtered.slice(0, limit),
      totalMatches: filtered.length,
    };
  }

  const tokens = normalizedQuery.split(' ').filter(Boolean);
  const scored: { item: AcademySearchItem; score: number }[] = [];

  for (const item of filtered) {
    const matchesAllTokens = tokens.every((token) => item.searchText.includes(token));
    if (!matchesAllTokens) continue;
    scored.push({
      item,
      score: scoreItem(item, normalizedQuery, tokens, pathwayId),
    });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.item.orderRank - b.item.orderRank;
  });

  return {
    items: scored.slice(0, limit).map((entry) => entry.item),
    totalMatches: scored.length,
  };
}

/**
 * Navigates directly to a selected search item across any of the five learning pathways,
 * setting deep-link sessionStorage state and firing a custom window event for mounted views.
 */
export function navigateToAcademySearchTarget(
  target: AcademySearchTarget,
  actions: {
    setActiveView: (view: AppView) => void;
    openDay: (dayNumber: number) => void;
  }
): void {
  const safeSet = (key: string, value: string) => {
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.setItem(key, value);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  };

  const emitDeepLink = () => {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent(ACADEMY_DEEP_LINK_EVENT, { detail: target }));
  };

  switch (target.type) {
    case 'zero_lesson':
      safeSet(DEEP_LINK_STORAGE_KEYS.zeroLesson, target.lessonId);
      actions.setActiveView('zero');
      emitDeepLink();
      break;
    case 'zero_roadmap':
      safeSet(DEEP_LINK_STORAGE_KEYS.zeroRoadmapDay, String(target.day));
      actions.setActiveView('zero');
      emitDeepLink();
      break;
    case 'max_day':
      safeSet(DEEP_LINK_STORAGE_KEYS.lessonTab, target.section);
      actions.openDay(target.dayNumber);
      emitDeepLink();
      break;
    case 'practice_challenge':
      safeSet(DEEP_LINK_STORAGE_KEYS.practiceChallenge, target.challengeId);
      actions.setActiveView('practice');
      emitDeepLink();
      break;
    case 'mastery_topic':
      safeSet(DEEP_LINK_STORAGE_KEYS.masteryTopic, target.topicId);
      actions.setActiveView('mastery');
      emitDeepLink();
      break;
    case 'project_lab':
      safeSet(DEEP_LINK_STORAGE_KEYS.projectLab, target.projectId);
      actions.setActiveView('projects');
      emitDeepLink();
      break;
  }

  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
