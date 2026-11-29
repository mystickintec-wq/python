import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  ChevronRight,
  Code2,
  CornerDownLeft,
  FolderGit2,
  Search,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  buildAcademySearchIndex,
  navigateToAcademySearchTarget,
  SEARCH_KIND_OPTIONS,
  SEARCH_PATHWAY_OPTIONS,
  searchAcademyItems,
  type AcademySearchItem,
  type SearchItemKind,
} from '../lib/academySearch';
import type { AcademyPathwayId } from '../lib/pathwayProgress';

interface HeaderSearchProps {
  onBeforeNavigate?: () => void;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable;
}

const KIND_META: Record<
  SearchItemKind,
  { label: string; iconClass: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  lesson: {
    label: 'Lesson',
    iconClass:
      'bg-[#10B981]/12 text-[#059669] dark:bg-[#10B981]/15 dark:text-[#5FFFA8] border-[#10B981]/30',
    Icon: BookOpen,
  },
  exercise: {
    label: 'Exercise',
    iconClass:
      'bg-[#D4A84B]/15 text-[#9A6F18] dark:bg-[#D4A84B]/15 dark:text-[#E4BA5E] border-[#D4A84B]/35',
    Icon: Code2,
  },
  project: {
    label: 'Project',
    iconClass:
      'bg-[#1A335E]/10 text-[#0A1931] dark:bg-[#1A335E]/60 dark:text-[#E4BA5E] border-[#1A335E]/25 dark:border-[#D4A84B]/30',
    Icon: FolderGit2,
  },
};

export const HeaderSearch: React.FC<HeaderSearchProps> = ({ onBeforeNavigate }) => {
  const { curriculum, projectLabItems, setActiveView, openDay } = useApp();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<SearchItemKind | 'all'>('all');
  const [pathwayFilter, setPathwayFilter] = useState<AcademyPathwayId | 'all'>('all');
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const dialogTitleId = useId();
  const listboxId = useId();

  // Build in-memory index across all 5 learning pathways (0 Firestore reads)
  const searchIndex = useMemo(
    () => buildAcademySearchIndex(curriculum, projectLabItems),
    [curriculum, projectLabItems]
  );

  const { items: results, totalMatches } = useMemo(
    () =>
      searchAcademyItems(searchIndex, query, {
        kind: kindFilter,
        pathwayId: pathwayFilter,
        limit: 24,
      }),
    [searchIndex, query, kindFilter, pathwayFilter]
  );

  const closeSearch = useCallback(() => {
    setOpen(false);
  }, []);

  const openSearch = useCallback(() => {
    setOpen(true);
    setActiveIndex(0);
  }, []);

  const resetFilters = useCallback(() => {
    setQuery('');
    setKindFilter('all');
    setPathwayFilter('all');
    setActiveIndex(0);
    inputRef.current?.focus();
  }, []);

  const handleSelectItem = useCallback(
    (item: AcademySearchItem) => {
      onBeforeNavigate?.();
      setOpen(false);
      navigateToAcademySearchTarget(item.target, { setActiveView, openDay });
    },
    [onBeforeNavigate, setActiveView, openDay]
  );

  // Clamp active highlight whenever result set changes
  useEffect(() => {
    setActiveIndex(0);
  }, [query, kindFilter, pathwayFilter]);

  // Global keyboard shortcut: Cmd/Ctrl + K or "/" outside text inputs
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((prev) => !prev);
        return;
      }

      if (event.key === '/' && !open && !event.metaKey && !event.ctrlKey && !event.altKey) {
        if (isEditableElement(event.target)) return;
        event.preventDefault();
        openSearch();
        return;
      }

      if (event.key === 'Escape' && open) {
        event.preventDefault();
        closeSearch();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, openSearch, closeSearch]);

  // Focus input and prevent background scroll while open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const frameId = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => {
      window.cancelAnimationFrame(frameId);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  // Keep active keyboard-selected option visible inside scroll container
  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(
      `[data-search-index="${activeIndex}"]`
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (results.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setActiveIndex(results.length - 1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const chosen = results[activeIndex] ?? results[0];
      if (chosen) handleSelectItem(chosen);
    }
  };

  const hasActiveFilters =
    query.trim().length > 0 || kindFilter !== 'all' || pathwayFilter !== 'all';

  return (
    <>
      {/* Responsive Header Search Trigger */}
      <button
        type="button"
        onClick={openSearch}
        aria-label="Search lessons, exercises, and projects"
        aria-haspopup="dialog"
        aria-expanded={open}
        className="inline-flex items-center gap-2 h-9 px-2.5 lg:px-3 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#0D1C38] hover:border-[#D4A84B]/80 text-slate-600 dark:text-slate-300 hover:text-[#0A1931] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4A84B]"
      >
        <Search className="w-4 h-4 text-[#B48425] dark:text-[#E4BA5E] shrink-0" />
        <span className="hidden lg:inline text-sm font-medium">Search</span>
        <kbd className="hidden xl:inline-flex items-center px-1.5 py-0.5 text-[11px] font-mono font-medium rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-500 dark:text-slate-400">
          ⌘K
        </kbd>
      </button>

      {/* Command-Palette Search Dialog (portaled to body to avoid header backdrop-filter containing block) */}
      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-14 sm:pt-20 pb-8 bg-[#060E1F]/70 backdrop-blur-sm"
            onClick={closeSearch}
            role="presentation"
          >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={dialogTitleId}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-[#1A335E] bg-white dark:bg-[#0A1931] shadow-2xl overflow-hidden flex flex-col"
          >
            <h2 id={dialogTitleId} className="sr-only">
              Search Code Quest lessons, exercises, and projects across all five learning pathways
            </h2>

            {/* Search Input Bar */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-[#1A335E]">
              <Search className="w-5 h-5 text-[#B48425] dark:text-[#E4BA5E] shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Search lessons, exercises, or projects across all 5 pathways..."
                aria-label="Search lessons, exercises, or projects"
                aria-controls={listboxId}
                aria-activedescendant={
                  results[activeIndex] ? `academy-search-opt-${results[activeIndex].id}` : undefined
                }
                role="combobox"
                aria-expanded={true}
                aria-autocomplete="list"
                className="w-full bg-transparent text-sm sm:text-base text-[#0A1931] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search query"
                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#112447] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={closeSearch}
                aria-label="Close search"
                className="px-2 py-1 rounded-md border border-slate-200 dark:border-[#1A335E] text-[11px] font-mono text-slate-500 dark:text-slate-400 hover:text-[#0A1931] dark:hover:text-white transition-colors cursor-pointer shrink-0"
              >
                ESC
              </button>
            </div>

            {/* Filter Bar: Content Type & Five Pathways */}
            <div className="px-4 py-3 border-b border-slate-200 dark:border-[#1A335E] bg-slate-50/80 dark:bg-[#081428] space-y-2.5">
              {/* Type Filter */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1" role="group" aria-label="Filter by content type">
                  {SEARCH_KIND_OPTIONS.map((opt) => {
                    const active = kindFilter === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setKindFilter(opt.id)}
                        aria-pressed={active}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[#D4A84B] text-[#060E1F]'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#112447]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-xs font-medium text-[#B48425] dark:text-[#E4BA5E] hover:underline cursor-pointer"
                  >
                    Reset filters
                  </button>
                )}
              </div>

              {/* Five Pathway Filter */}
              <div
                className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
                role="group"
                aria-label="Filter by learning pathway"
              >
                {SEARCH_PATHWAY_OPTIONS.map((pathway) => {
                  const active = pathwayFilter === pathway.id;
                  return (
                    <button
                      key={pathway.id}
                      type="button"
                      onClick={() => setPathwayFilter(pathway.id)}
                      aria-pressed={active}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'border-[#10B981]/60 bg-[#10B981]/15 text-[#059669] dark:text-[#5FFFA8]'
                          : 'border-slate-200 dark:border-[#1A335E] bg-white dark:bg-[#0D1C38] text-slate-600 dark:text-slate-300 hover:border-[#D4A84B]/60 hover:text-[#0A1931] dark:hover:text-white'
                      }`}
                    >
                      {pathway.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Results List */}
            <div
              ref={listRef}
              id={listboxId}
              role="listbox"
              aria-label="Search results"
              className="max-h-[54vh] overflow-y-auto divide-y divide-slate-100 dark:divide-[#1A335E]/70"
            >
              {results.length === 0 ? (
                <div className="px-6 py-12 text-center space-y-3">
                  <p className="text-sm font-semibold text-[#0A1931] dark:text-white">
                    No matching lessons, exercises, or projects found
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    Try searching by topic (such as &ldquo;loops&rdquo;, &ldquo;dictionaries&rdquo;,
                    &ldquo;API&rdquo;, or &ldquo;Day 14&rdquo;) or clear your pathway and type filters.
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex items-center px-3.5 py-1.5 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Clear search &amp; filters
                    </button>
                  )}
                </div>
              ) : (
                results.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  const meta = KIND_META[item.kind];
                  const Icon = meta.Icon;

                  return (
                    <button
                      key={item.id}
                      id={`academy-search-opt-${item.id}`}
                      data-search-index={idx}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelectItem(item)}
                      className={`w-full px-4 py-3 text-left flex items-start gap-3.5 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-slate-100/90 dark:bg-[#112447]'
                          : 'hover:bg-slate-50 dark:hover:bg-[#0D1C38]'
                      }`}
                    >
                      <div
                        className={`mt-0.5 w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${meta.iconClass}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="text-sm font-semibold text-[#0A1931] dark:text-white truncate">
                            {item.title}
                          </span>
                          <span className="text-[11px] font-mono tabular-nums text-[#059669] dark:text-[#5FFFA8] shrink-0">
                            +{item.xpReward} XP
                          </span>
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1">
                          {item.description}
                        </p>

                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          <span className="font-medium text-[#9A6F18] dark:text-[#E4BA5E]">
                            {item.pathwayLabel}
                          </span>
                          {' · '}
                          <span>{meta.label}</span>
                          {' · '}
                          <span>{item.subtitle}</span>
                        </p>
                      </div>

                      <div className="self-center shrink-0 text-slate-400 dark:text-slate-500">
                        {isActive ? (
                          <CornerDownLeft className="w-4 h-4 text-[#B48425] dark:text-[#E4BA5E]" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer Status & Keyboard Legend */}
            <div className="px-4 py-2.5 border-t border-slate-200 dark:border-[#1A335E] bg-slate-50/90 dark:bg-[#060E1F] flex items-center justify-between gap-4 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="hidden sm:inline">
                ↑↓ Navigate · ↵ Open · Esc Close
              </span>
              <span className="sm:hidden">Tap any result to open</span>
              <span className="font-mono tabular-nums">
                {query.trim()
                  ? totalMatches === results.length
                    ? `${totalMatches} ${totalMatches === 1 ? 'match' : 'matches'}`
                    : `Showing ${results.length} of ${totalMatches} matches`
                  : `${totalMatches} indexed items across 5 pathways`}
              </span>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};
