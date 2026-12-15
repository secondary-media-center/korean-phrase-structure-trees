import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Layers,
  Plus,
  Trash2,
  Volume2,
  Wand2,
} from 'lucide-react';
import { getLocalizedCategoryDisplay } from '../linguistics/categories';
import { LEXICON_BY_CATEGORY } from '../linguistics/lexicon';
import { dissectKoreanPredicate } from '../linguistics/morphology';
import {
  extractNominalShell,
  type ClauseConnectiveMeta,
  type ParticleStackConfig,
} from '../linguistics/particles';
import {
  explainNodeInContext,
  findNode,
  findParent,
  getAvailableExpansions,
} from '../linguistics/treeEngine';
import type { LexiconChoice, SyntaxNode, TreeLanguage } from '../linguistics/types';
import { speakKorean } from '../utils/speech';
import { ClauseHeightCard, ParticleLab } from './ParticleLab';

interface NodeInspectorProps {
  tree: SyntaxNode;
  selectedNodeId: string;
  treeLanguage: TreeLanguage;
  requestedTab?: { tab: 'explain' | 'particles' | 'grow'; nonce: number } | null;
  isSero: boolean;
  onExpandNode: (nodeId: string, expansionId: string) => void;
  onSwapTerminal: (nodeId: string, choice: LexiconChoice) => void;
  onReorderSibling: (parentId: string, fromIndex: number, toIndex: number) => void;
  onDeleteNode: (nodeId: string) => void;
  onSelectNode: (nodeId: string) => void;
  onApplyParticleStack: (outerNodeId: string, config: ParticleStackConfig) => void;
  onAddNegationForNpi: (nodeId: string) => void;
}

export function NodeInspector({
  tree,
  selectedNodeId,
  treeLanguage,
  requestedTab,
  isSero,
  onExpandNode,
  onSwapTerminal,
  onReorderSibling,
  onDeleteNode,
  onSelectNode,
  onApplyParticleStack,
  onAddNegationForNpi,
}: NodeInspectorProps) {
  const [activeTab, setActiveTab] = useState<'explain' | 'particles' | 'grow'>('explain');
  const [customKorean, setCustomKorean] = useState('');
  const [customGloss, setCustomGloss] = useState('');

  useEffect(() => {
    if (requestedTab) {
      setActiveTab(requestedTab.tab);
    }
  }, [requestedTab]);

  const selectedNode = findNode(tree, selectedNodeId) ?? tree;
  const explanation = explainNodeInContext(tree, selectedNode.id, treeLanguage);
  const expansions = getAvailableExpansions(selectedNode);
  const parentInfo = findParent(tree, selectedNode.id);
  const nominalShell = extractNominalShell(tree, selectedNode.id);
  const isCovertCase =
    treeLanguage === 'en' &&
    selectedNode.category === 'K' &&
    (selectedNode.particleKey === 'NOM' ||
      selectedNode.particleKey === 'ACC' ||
      selectedNode.particleKey === 'NOM_HON');
  const localized = getLocalizedCategoryDisplay(selectedNode.category, treeLanguage, {
    isCovertCase,
    particleKey: selectedNode.particleKey,
  });
  const parentLocalized = parentInfo
    ? getLocalizedCategoryDisplay(parentInfo.parent.category, treeLanguage)
    : null;
  const showRoleSuffix =
    Boolean(selectedNode.role) &&
    selectedNode.role!.trim().toLowerCase() !== localized.fullName.trim().toLowerCase();
  const displayTitle = showRoleSuffix
    ? `${localized.labelWithShort} — ${selectedNode.role}`
    : localized.labelWithShort;
  const subConjNode =
    selectedNode.category === 'Conj'
      ? selectedNode
      : selectedNode.category === 'SubP'
        ? selectedNode.children?.find((c) => c.category === 'Conj') ?? null
        : null;

  // Dissect agglutinative Korean predicate morphology when a V/Adj/Cop/Aux is selected
  // (or inspect the rightmost lexical head when its parent VP/AdjP is selected)
  const predicateTargetNode = (() => {
    if (['V', 'Adj', 'Cop', 'Aux'].includes(selectedNode.category)) {
      return selectedNode;
    }
    if (selectedNode.category === 'VP' || selectedNode.category === 'AdjP') {
      const ch = selectedNode.children ?? [];
      for (let i = ch.length - 1; i >= 0; i--) {
        if (['V', 'Adj', 'Cop', 'Aux'].includes(ch[i].category)) return ch[i];
      }
    }
    return null;
  })();
  const predicateMorphology = predicateTargetNode
    ? dissectKoreanPredicate(predicateTargetNode)
    : null;

  const effectiveTab =
    activeTab === 'particles' && !nominalShell ? 'explain' : activeTab;

  const isTerminal = !selectedNode.children || selectedNode.children.length === 0;
  const lexiconChoices = isTerminal
    ? LEXICON_BY_CATEGORY[selectedNode.category] ?? []
    : [];

  const siblingCount = parentInfo?.parent.children?.length ?? 0;
  const canMoveLeft = parentInfo !== null && parentInfo.index > 0;
  const canMoveRight = parentInfo !== null && parentInfo.index < siblingCount - 1;
  const canDelete = parentInfo !== null && siblingCount > 1;

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customKorean.trim();
    if (!trimmed) return;
    onSwapTerminal(selectedNode.id, {
      korean: trimmed,
      romanization: '',
      gloss: customGloss.trim() || trimmed,
      english: customGloss.trim() || trimmed,
      particleKey: undefined,
      attachLeft: selectedNode.attachLeft,
    });
    setCustomKorean('');
    setCustomGloss('');
  };

  if (!explanation) return null;

  return (
    <aside
      aria-label="Linguistic inspector and tree builder"
      data-testid="inspector-panel"
      className="flex flex-col"
      style={{ backgroundColor: 'var(--bg-surface)' }}
    >
      {/* Inspector Header: Node Title + PSR */}
      <div
        className={`border-b ${isSero ? 'px-7 py-5' : 'px-5 py-4'}`}
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div
              className="flex flex-wrap items-center gap-2 text-xs"
              style={{ color: 'var(--text-muted)' }}
            >
              <span
                className="font-mono-code font-semibold"
                style={{ color: 'var(--accent-highlight)' }}
              >
                {localized.shortCode}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-korean">{explanation.koreanTitle}</span>
              {parentInfo && parentLocalized && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => onSelectNode(parentInfo.parent.id)}
                    className="cursor-pointer underline decoration-dotted underline-offset-2 hover:opacity-80"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Inside {parentLocalized.labelWithShort}
                  </button>
                </>
              )}
            </div>

            <h2
              className={`font-display mt-1 font-semibold tracking-tight ${
                isSero ? 'text-2xl' : 'text-lg'
              }`}
              style={{ color: 'var(--text-primary)' }}
            >
              {displayTitle}
            </h2>
          </div>

          {canDelete && (
            <button
              type="button"
              onClick={() => onDeleteNode(selectedNode.id)}
              aria-label={`Remove branch ${explanation.yieldKorean}`}
              title="Remove this branch"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors hover:opacity-80"
              style={{
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-muted)',
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Yield summary, Phrase Audio button & PSR rule */}
        <div
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2"
          style={{ backgroundColor: 'var(--bg-subtle)' }}
        >
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={`font-korean truncate font-semibold ${isSero ? 'text-xl' : 'text-base'}`}
              style={{ color: 'var(--text-primary)' }}
            >
              {explanation.yieldKorean}
            </span>
            {explanation.yieldKorean && (
              <button
                type="button"
                onClick={() => speakKorean(explanation.yieldKorean)}
                aria-label={`Listen to Korean phrase ${explanation.yieldKorean}`}
                title="Hear this branch in Korean"
                className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded transition-colors hover:opacity-80"
                style={{ color: 'var(--accent-highlight)' }}
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <span
            className="font-mono-code text-xs"
            style={{ color: 'var(--text-muted)' }}
          >
            {localized.psr}
          </span>
        </div>

        {/* Inspector Mode Tabs: Why It Works | Particles (when nominal/particle) | Grow & Edit */}
        <div
          className={`mt-3 grid gap-1 rounded-lg p-1 ${
            nominalShell ? 'grid-cols-3' : 'grid-cols-2'
          }`}
          style={{ backgroundColor: 'var(--bg-subtle)' }}
          role="tablist"
          aria-label="Inspector sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={effectiveTab === 'explain'}
            onClick={() => setActiveTab('explain')}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-colors"
            style={{
              backgroundColor:
                effectiveTab === 'explain' ? 'var(--bg-surface)' : 'transparent',
              color:
                effectiveTab === 'explain' ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{nominalShell ? 'Why' : 'Why It Works'}</span>
          </button>
          {nominalShell && (
            <button
              type="button"
              role="tab"
              aria-selected={effectiveTab === 'particles'}
              onClick={() => setActiveTab('particles')}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-colors"
              style={{
                backgroundColor:
                  effectiveTab === 'particles' ? 'var(--bg-surface)' : 'transparent',
                color:
                  effectiveTab === 'particles' ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Particles</span>
            </button>
          )}
          <button
            type="button"
            role="tab"
            aria-selected={effectiveTab === 'grow'}
            onClick={() => setActiveTab('grow')}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-colors"
            style={{
              backgroundColor:
                effectiveTab === 'grow' ? 'var(--bg-surface)' : 'transparent',
              color:
                effectiveTab === 'grow' ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            <Wand2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {isTerminal
                ? 'Swap'
                : nominalShell
                  ? `Grow (${expansions.length})`
                  : `Grow Tree (${expansions.length})`}
            </span>
          </button>
        </div>
      </div>

      {/* Inspector Body */}
      <div
        className={`flex-1 ${
          isSero ? 'px-7 py-5 pb-12' : 'px-5 py-4 pb-12'
        }`}
      >
        {effectiveTab === 'particles' && nominalShell ? (
          <ParticleLab
            tree={tree}
            shell={nominalShell}
            isSero={isSero}
            onApplyStack={onApplyParticleStack}
            onAddNegationForNpi={onAddNegationForNpi}
          />
        ) : effectiveTab === 'explain' ? (
          <div className={isSero ? 'grid grid-cols-2 gap-6' : 'space-y-5'}>
            {/* Column 1: Contextual + Particle + Clause Height + Word Order */}
            <div className="space-y-4">
              <div>
                <h3
                  className="text-xs font-semibold tracking-wide"
                  style={{ color: 'var(--text-muted)' }}
                >
                  In This Sentence
                </h3>
                <p
                  className={`mt-1.5 leading-relaxed ${
                    isSero ? 'text-base' : 'text-sm'
                  }`}
                  style={{ color: 'var(--text-primary)' }}
                >
                  {explanation.whyHere}
                </p>
              </div>

              {nominalShell && (
                <button
                  type="button"
                  onClick={() => setActiveTab('particles')}
                  className="flex w-full cursor-pointer items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-xs font-medium transition-colors hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span className="flex items-center gap-2">
                    <Layers className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent-highlight)' }} aria-hidden="true" />
                    <span>Open 3-Layer Particle Lab (Stack &amp; Focus Scope)</span>
                  </span>
                  <span style={{ color: 'var(--accent-highlight)' }} aria-hidden="true">→</span>
                </button>
              )}

              {predicateMorphology && (
                <div
                  data-testid="morphology-dissector"
                  className="rounded-lg border p-3.5"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4
                      className="text-xs font-semibold"
                      style={{ color: 'var(--accent-highlight)' }}
                    >
                      Predicate Morpheme Slots
                    </h4>
                    <span
                      className="font-mono-code text-[11px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {predicateMorphology.speechLevel} · {predicateMorphology.tenseLabel}
                    </span>
                  </div>

                  {/* Agglutinative suffix chain: Root -> Honorific -> Tense -> Speech Level */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {predicateMorphology.slots.map((slot, idx) => (
                      <div key={`${slot.role}-${idx}`} className="flex items-center gap-1.5">
                        {idx > 0 && (
                          <span
                            className="text-xs font-semibold"
                            style={{ color: 'var(--text-muted)' }}
                            aria-hidden="true"
                          >
                            →
                          </span>
                        )}
                        <div
                          className="rounded-md border px-2 py-1"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            borderColor:
                              slot.role === 'honorific' || slot.role === 'tense'
                                ? 'var(--accent-highlight)'
                                : 'var(--border-hairline)',
                          }}
                          title={slot.detail}
                        >
                          <div
                            className="font-korean text-xs font-semibold leading-tight"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {slot.surface}
                          </div>
                          <div
                            className="font-mono-code text-[10px] leading-tight"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {slot.label}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <p
                    className="mt-2 text-xs leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {predicateMorphology.summary}
                  </p>
                </div>
              )}

              {subConjNode && (
                <ClauseHeightCard
                  conjNode={subConjNode}
                  onSwapConnective={(conjId: string, meta: ClauseConnectiveMeta) =>
                    onSwapTerminal(conjId, {
                      korean: meta.korean,
                      romanization: meta.romanization,
                      gloss: meta.gloss,
                      english: meta.english,
                      attachLeft: true,
                    })
                  }
                />
              )}

              {explanation.particleDetail && (
                <div
                  className="rounded-lg border p-3.5"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <h4
                    className="text-xs font-semibold"
                    style={{ color: 'var(--accent-highlight)' }}
                  >
                    Batchim Particle Harmony
                  </h4>
                  <p
                    className="mt-1 text-xs leading-relaxed sm:text-sm"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {explanation.particleDetail}
                  </p>
                </div>
              )}

              {explanation.wordOrderNote && (
                <div
                  className="rounded-lg border p-3.5"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-strong)',
                  }}
                >
                  <h4
                    className="text-xs font-semibold"
                    style={{ color: 'var(--accent-highlight)' }}
                  >
                    Word Order Analysis
                  </h4>
                  <p
                    className="mt-1 text-xs leading-relaxed sm:text-sm"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {explanation.wordOrderNote}
                  </p>
                </div>
              )}

              {/* Quick Sibling Scrambling Controls */}
              {parentInfo && siblingCount > 1 && (
                <div
                  className="border-t pt-4"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs font-medium"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Test Word Order Inside {parentInfo.parent.category}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!canMoveLeft}
                        onClick={() =>
                          onReorderSibling(
                            parentInfo.parent.id,
                            parentInfo.index,
                            parentInfo.index - 1
                          )
                        }
                        aria-label={`Move ${explanation.yieldKorean} left`}
                        className="flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-35"
                        style={{
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <ArrowLeft className="h-3 w-3" />
                        <span>Left</span>
                      </button>
                      <button
                        type="button"
                        disabled={!canMoveRight}
                        onClick={() =>
                          onReorderSibling(
                            parentInfo.parent.id,
                            parentInfo.index,
                            parentInfo.index + 1
                          )
                        }
                        aria-label={`Move ${explanation.yieldKorean} right`}
                        className="flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-35"
                        style={{
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <span>Right</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Column 2: Korean vs English Mirror + Deep Syntax + Quick Grow CTA */}
            <div className="space-y-4">
              <div
                className={isSero ? '' : 'border-t pt-4'}
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <h3
                  className="text-xs font-semibold tracking-wide"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Korean vs. English Mirror
                </h3>
                <p
                  className={`mt-1.5 leading-relaxed ${
                    isSero ? 'text-base' : 'text-sm'
                  }`}
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {explanation.englishContrast}
                </p>
              </div>

              <div
                className="border-t pt-4"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <h3
                  className="text-xs font-semibold tracking-wide"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Syntactic Principle
                </h3>
                <p
                  className={`mt-1.5 leading-relaxed ${
                    isSero ? 'text-base' : 'text-sm'
                  }`}
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {explanation.deepLinguistics}
                </p>
              </div>

              {/* Direct prompt to grow this node */}
              {expansions.length > 0 && (
                <div
                  className="border-t pt-4"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <button
                    type="button"
                    onClick={() => setActiveTab('grow')}
                    className="flex w-full cursor-pointer items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-xs font-medium transition-colors hover:opacity-90"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <span>
                      Grow this {explanation.category} bigger ({expansions.length} rules)
                    </span>
                    <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* GROW & EDIT TAB */
          <div className="space-y-5">
            {/* Phrase Expansions */}
            {expansions.length > 0 && (
              <div>
                <h3
                  className="text-xs font-semibold tracking-wide"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Expand {selectedNode.category} With Korean Syntax Rules
                </h3>
                <div
                  className={`mt-2.5 grid gap-2 ${
                    isSero ? 'grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  {expansions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onExpandNode(selectedNode.id, opt.id)}
                      className="group flex cursor-pointer flex-col items-start rounded-lg border p-3 text-left transition-colors"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span
                          className="text-sm font-semibold"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {opt.label}
                        </span>
                        <Plus
                          className="h-4 w-4 shrink-0 transition-transform group-hover:scale-110"
                          style={{ color: 'var(--accent-highlight)' }}
                          aria-hidden="true"
                        />
                      </div>
                      <div
                        className="mt-1 flex flex-wrap items-center gap-2 text-xs"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <span className="font-korean font-medium" style={{ color: 'var(--text-secondary)' }}>
                          {opt.koreanPreview}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-code">{opt.ruleFormula}</span>
                      </div>
                      <p
                        className="mt-1.5 text-xs leading-relaxed"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {opt.description}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Terminal Vocabulary / Particle Swapper */}
            {isTerminal && (
              <div className="space-y-4">
                {lexiconChoices.length > 0 && (
                  <div>
                    <h3
                      className="text-xs font-semibold tracking-wide"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Swap {explanation.category} Vocabulary
                    </h3>
                    <p
                      className="mt-1 text-xs"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Adjacent particles automatically adapt to batchim consonants or vowels.
                    </p>
                    <div className="mt-2.5 grid grid-cols-2 gap-2">
                      {lexiconChoices.map((choice) => {
                        const isCurrent =
                          (choice.particleKey &&
                            choice.particleKey === selectedNode.particleKey) ||
                          (!choice.particleKey &&
                            choice.korean === selectedNode.korean);
                        return (
                          <button
                            key={`${choice.korean}-${choice.gloss}`}
                            type="button"
                            onClick={() => onSwapTerminal(selectedNode.id, choice)}
                            className="flex cursor-pointer flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors"
                            style={{
                              backgroundColor: isCurrent
                                ? 'var(--bg-subtle)'
                                : 'var(--bg-canvas)',
                              borderColor: isCurrent
                                ? 'var(--accent-highlight)'
                                : 'var(--border-hairline)',
                            }}
                          >
                            <span
                              className="font-korean text-sm font-semibold"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              {choice.korean}
                            </span>
                            <span
                              className="text-xs"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {choice.english}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Custom Korean Word Input */}
                <form
                  onSubmit={handleCustomSubmit}
                  className="border-t pt-4"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <label
                    htmlFor="custom-korean-input"
                    className="block text-xs font-semibold tracking-wide"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Type Any Custom Korean Word
                  </label>
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                    <input
                      id="custom-korean-input"
                      type="text"
                      value={customKorean}
                      onChange={(e) => setCustomKorean(e.target.value)}
                      placeholder="예: 고양이, 도서관..."
                      className="font-korean flex-1 rounded-lg border px-3 py-2 text-sm"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-primary)',
                      }}
                    />
                    <input
                      id="custom-gloss-input"
                      type="text"
                      aria-label="English meaning"
                      value={customGloss}
                      onChange={(e) => setCustomGloss(e.target.value)}
                      placeholder="Meaning (optional)"
                      className="sm:w-36 rounded-lg border px-3 py-2 text-sm"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!customKorean.trim()}
                    className="mt-2 w-full cursor-pointer rounded-lg px-4 py-2 text-xs font-medium transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-primary-fg)',
                    }}
                  >
                    Apply Word & Update Particles
                  </button>
                </form>

                {/* Hint to select parent phrase for structural growth */}
                {parentInfo && (
                  <div
                    className="border-t pt-4"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectNode(parentInfo.parent.id)}
                      className="cursor-pointer text-xs underline underline-offset-4 hover:opacity-80"
                      style={{ color: 'var(--accent-highlight)' }}
                    >
                      Select parent {parentInfo.parent.category} to add new phrases & clauses →
                    </button>
                  </div>
                )}
              </div>
            )}

            {!isTerminal && expansions.length === 0 && parentInfo && (
              <div className="space-y-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                <p>
                  Select an inner <span className="font-mono-code font-medium">NP</span>,{' '}
                  <span className="font-mono-code font-medium">VP</span>, or{' '}
                  <span className="font-mono-code font-medium">S</span> node to expand this branch further.
                </p>
                <button
                  type="button"
                  onClick={() => onSelectNode(parentInfo.parent.id)}
                  className="cursor-pointer text-xs font-medium underline underline-offset-4"
                  style={{ color: 'var(--accent-highlight)' }}
                >
                  Jump up to {parentInfo.parent.category}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
