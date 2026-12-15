import { useMemo, useState } from 'react';
import { ArrowRight, Bookmark, Plus, Search, Trash2 } from 'lucide-react';
import {
  getModernExamplesForPreset,
  type ModernExampleItem,
} from '../linguistics/modernExamples';
import { SENTENCE_PRESETS } from '../linguistics/presets';
import { countNodes, getTreeDepth, linearizeTree } from '../linguistics/treeEngine';
import type { SentencePreset, SyntaxNode } from '../linguistics/types';

export interface SavedCustomTree {
  id: string;
  title: string;
  korean: string;
  savedAt: string;
  tree: SyntaxNode;
}

interface StructuresViewProps {
  activePresetId: string | null;
  savedTrees: SavedCustomTree[];
  isSero: boolean;
  onSelectPreset: (preset: SentencePreset) => void;
  onSelectModernExample: (preset: SentencePreset, item: ModernExampleItem) => void;
  onStartBlank: () => void;
  onLoadSavedTree: (saved: SavedCustomTree) => void;
  onDeleteSavedTree: (id: string) => void;
}

const TIERS: Array<'All' | SentencePreset['tier']> = [
  'All',
  'Foundation',
  'Intermediate',
  'Advanced',
  'Master',
];

export function StructuresView({
  activePresetId,
  savedTrees,
  isSero,
  onSelectPreset,
  onSelectModernExample,
  onStartBlank,
  onLoadSavedTree,
  onDeleteSavedTree,
}: StructuresViewProps) {
  const [tierFilter, setTierFilter] = useState<'All' | SentencePreset['tier']>('All');
  const [query, setQuery] = useState('');

  const filteredPresets = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SENTENCE_PRESETS.filter((p) => {
      if (tierFilter !== 'All' && p.tier !== tierFilter) return false;
      if (!q) return true;
      const korean = linearizeTree(p.tree).korean.toLowerCase();
      const modernMatch = getModernExamplesForPreset(p.id).some(
        (ex) =>
          linearizeTree(ex.tree).korean.toLowerCase().includes(q) ||
          ex.englishTranslation.toLowerCase().includes(q) ||
          ex.contextTag.toLowerCase().includes(q)
      );
      return (
        modernMatch ||
        p.title.toLowerCase().includes(q) ||
        p.koreanTitle.toLowerCase().includes(q) ||
        p.englishTranslation.toLowerCase().includes(q) ||
        p.patternTag.toLowerCase().includes(q) ||
        korean.includes(q)
      );
    });
  }, [tierFilter, query]);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 pb-16 sm:px-8">
      {/* Header Section */}
      <div className="flex flex-col justify-between gap-4 border-b pb-6 md:flex-row md:items-end" style={{ borderColor: 'var(--border-hairline)' }}>
        <div className="max-w-2xl">
          <h1
            className="font-display text-3xl font-semibold tracking-tight sm:text-4xl"
            style={{ color: 'var(--text-primary)', textWrap: 'balance' }}
          >
            Korean Sentence Structures
          </h1>
          <p
            className="mt-2 text-sm leading-relaxed sm:text-base"
            style={{ color: 'var(--text-secondary)' }}
          >
            Every major Korean syntactic blueprint—from canonical SOV and double-subject topics to left-branching relative clauses, nominalization, causatives, and indirect quotations. Load any tree, drag its branches, and grow it bigger.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartBlank}
          className="flex cursor-pointer items-center justify-center gap-2 self-start rounded-lg px-4 py-2.5 text-sm font-medium whitespace-nowrap shrink-0 transition-opacity hover:opacity-90 md:self-auto"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-primary-fg)',
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Start From Minimal S</span>
        </button>
      </div>

      {/* Saved Custom Trees (if any exist) */}
      {savedTrees.length > 0 && (
        <section className="mt-8" aria-label="Your saved phrase trees">
          <div className="flex items-center gap-2">
            <Bookmark className="h-4 w-4" style={{ color: 'var(--accent-highlight)' }} aria-hidden="true" />
            <h2
              className="font-display text-lg font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              Your Saved Threads
            </h2>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {savedTrees.map((saved) => (
              <div
                key={saved.id}
                className="flex flex-col justify-between rounded-xl border p-4"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3
                      className="text-sm font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {saved.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => onDeleteSavedTree(saved.id)}
                      aria-label={`Delete saved tree ${saved.title}`}
                      className="cursor-pointer rounded p-1 hover:opacity-75"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p
                    className="font-korean mt-1.5 text-base font-medium"
                    style={{ color: 'var(--accent-highlight)' }}
                  >
                    {saved.korean}
                  </p>
                  <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {countNodes(saved.tree)} nodes · Depth {getTreeDepth(saved.tree)} · {saved.savedAt}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onLoadSavedTree(saved)}
                  className="mt-3 flex cursor-pointer items-center gap-1.5 text-xs font-medium underline underline-offset-4"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span>Open in Tree Studio</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Filter Tabs + Search Bar */}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex flex-wrap items-center gap-1 rounded-lg p-1"
          style={{ backgroundColor: 'var(--bg-subtle)' }}
          role="group"
          aria-label="Filter structures by mastery tier"
        >
          {TIERS.map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => setTierFilter(tier)}
              aria-pressed={tierFilter === tier}
              className="cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
              style={{
                backgroundColor:
                  tierFilter === tier ? 'var(--bg-surface)' : 'transparent',
                color:
                  tierFilter === tier ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              {tier}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search Korean sentence structures"
            placeholder="Search grammar or Hangul..."
            className="w-full rounded-lg border py-2 pr-3 pl-9 text-sm"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          />
        </div>
      </div>

      {/* 20 Structures Grid (with 3 Modern Everyday Phrases each) */}
      <div
        className={`mt-6 grid gap-4 ${
          isSero ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
        }`}
      >
        {filteredPresets.map((preset) => {
          const lin = linearizeTree(preset.tree);
          const modernList = getModernExamplesForPreset(preset.id);
          const isCurrent = preset.id === activePresetId;
          const nodes = countNodes(preset.tree);
          const depth = getTreeDepth(preset.tree);
          const idxLabel = String(preset.number).padStart(2, '0');

          return (
            <article
              key={preset.id}
              className="flex flex-col justify-between rounded-xl border p-5 text-left transition-colors"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: isCurrent
                  ? 'var(--accent-highlight)'
                  : 'var(--border-hairline)',
                borderWidth: isCurrent ? '1.5px' : '1px',
              }}
            >
              <div>
                <button
                  type="button"
                  onClick={() => onSelectPreset(preset)}
                  className="group block w-full cursor-pointer text-left"
                >
                  {/* Clean unboxed editorial metadata */}
                  <div
                    className="flex items-center justify-between gap-2 text-xs"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <span>
                      {idxLabel}. {preset.tier}
                    </span>
                    <span className="font-mono-code">
                      {nodes} nodes · {depth} tiers
                    </span>
                  </div>

                  <h3
                    className="font-display mt-2 text-lg font-semibold leading-snug group-hover:underline"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {preset.title}
                  </h3>

                  <p
                    className="font-korean mt-2 text-lg font-semibold leading-snug"
                    style={{ color: 'var(--accent-highlight)' }}
                  >
                    {lin.korean}
                  </p>

                  <p
                    className="mt-1 text-xs italic"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    “{preset.englishTranslation}”
                  </p>

                  <p
                    className="mt-2.5 text-xs leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {preset.summary}
                  </p>
                </button>

                {/* 3 Modern Everyday Phrases */}
                {modernList.length > 0 && (
                  <div
                    className="mt-3.5 border-t pt-3"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <div
                      className="text-[11px] font-semibold tracking-wide"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Modern everyday phrases
                    </div>
                    <div className="mt-1.5 space-y-1">
                      {modernList.map((ex) => {
                        const exKr = linearizeTree(ex.tree).korean;
                        return (
                          <button
                            key={ex.id}
                            type="button"
                            onClick={() => onSelectModernExample(preset, ex)}
                            className="flex w-full cursor-pointer items-baseline justify-between gap-2 rounded-md px-2 py-1 text-left text-xs transition-colors hover:opacity-85"
                            style={{ backgroundColor: 'var(--bg-subtle)' }}
                          >
                            <span
                              className="font-korean truncate font-medium"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              {exKr}
                            </span>
                            <span
                              className="shrink-0 text-[10px]"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {ex.contextTag}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div
                className="mt-4 flex items-center justify-between border-t pt-3 text-xs"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <span
                  className="font-mono-code truncate pr-2"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {preset.patternTag}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectPreset(preset)}
                  className="flex cursor-pointer items-center gap-1 font-medium whitespace-nowrap shrink-0 hover:opacity-80"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span>Open</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {filteredPresets.length === 0 && (
        <div
          className="mt-10 rounded-xl border p-8 text-center text-sm"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-muted)',
          }}
        >
          No Korean sentence structures matched “{query}”. Try clearing the search filter.
        </div>
      )}
    </main>
  );
}
