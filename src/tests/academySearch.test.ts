import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { BASE_CURRICULUM } from '../data/curriculum';
import { ALL_PROJECT_LAB_ITEMS } from '../data/projectLab';
import {
  buildAcademySearchIndex,
  navigateToAcademySearchTarget,
  searchAcademyItems,
} from '../lib/academySearch';
import type { AcademyPathwayId } from '../lib/pathwayProgress';

vi.mock('../context/AppContext', () => ({
  useApp: () => ({
    curriculum: BASE_CURRICULUM,
    projectLabItems: ALL_PROJECT_LAB_ITEMS,
    setActiveView: vi.fn(),
    openDay: vi.fn(),
  }),
}));

import { HeaderSearch } from '../components/HeaderSearch';

describe('academySearch index and ranking', () => {
  const index = buildAcademySearchIndex(BASE_CURRICULUM, ALL_PROJECT_LAB_ITEMS);

  it('indexes lessons, exercises, and projects across all five learning pathways', () => {
    const pathways: AcademyPathwayId[] = ['zero', 'foundations', 'max', 'advanced', 'projects'];
    for (const pathwayId of pathways) {
      const matches = searchAcademyItems(index, '', { pathwayId, limit: 100 });
      expect(matches.totalMatches).toBeGreaterThan(0);
    }

    expect(searchAcademyItems(index, '', { kind: 'lesson', limit: 200 }).totalMatches).toBeGreaterThan(40);
    expect(searchAcademyItems(index, '', { kind: 'exercise', limit: 200 }).totalMatches).toBeGreaterThan(40);
    expect(searchAcademyItems(index, '', { kind: 'project', limit: 200 }).totalMatches).toBeGreaterThan(10);
  });

  it('returns curated cross-pathway items covering all five pathways on empty query', () => {
    const result = searchAcademyItems(index, '', { limit: 20 });
    const represented = new Set(result.items.map((item) => item.pathwayId));
    expect(represented.has('zero')).toBe(true);
    expect(represented.has('foundations')).toBe(true);
    expect(represented.has('max')).toBe(true);
    expect(represented.has('advanced')).toBe(true);
    expect(represented.has('projects')).toBe(true);
  });

  it('matches queries by day number, topic, kind filter, and pathway filter', () => {
    const day14 = searchAcademyItems(index, 'Day 14', { kind: 'lesson' });
    expect(day14.items.length).toBeGreaterThan(0);
    expect(day14.items[0].title).toContain('Day 14');

    const advancedExercises = searchAcademyItems(index, '', {
      pathwayId: 'advanced',
      kind: 'exercise',
    });
    expect(advancedExercises.items.length).toBeGreaterThan(0);
    expect(advancedExercises.items.every((i) => i.pathwayId === 'advanced' && i.kind === 'exercise')).toBe(true);

    // Core days 1-12 should also appear when filtering 30-Day Max
    const maxDay1 = searchAcademyItems(index, 'Day 1', {
      pathwayId: 'max',
      kind: 'lesson',
    });
    expect(maxDay1.items.some((i) => i.id === 'curriculum-lesson-1')).toBe(true);
  });

  it('routes selected search targets cleanly without crashing in non-browser environments', () => {
    const setActiveView = vi.fn();
    const openDay = vi.fn();

    navigateToAcademySearchTarget(
      { type: 'max_day', dayNumber: 7, section: 'challenge' },
      { setActiveView, openDay }
    );
    expect(openDay).toHaveBeenCalledWith(7);

    navigateToAcademySearchTarget(
      { type: 'project_lab', projectId: ALL_PROJECT_LAB_ITEMS[0].id },
      { setActiveView, openDay }
    );
    expect(setActiveView).toHaveBeenCalledWith('projects');
  });

  it('renders HeaderSearch trigger cleanly with accessible attributes', () => {
    const html = renderToStaticMarkup(React.createElement(HeaderSearch));
    expect(html).toContain('Search lessons, exercises, and projects');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('Search');
  });
});
