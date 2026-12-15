import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Shuffle,
  Undo2,
  Redo2,
  Volume2,
} from 'lucide-react';
import type { LinearizedEnglishMirror } from '../linguistics/englishMirror';
import type { ModernExampleItem } from '../linguistics/modernExamples';
import { linearizeTree } from '../linguistics/treeEngine';
import type {
  LinearizedSentence,
  SyntaxFamily,
  TreeLanguage,
} from '../linguistics/types';
import { speakEnglish, speakKorean } from '../utils/speech';

interface SentenceRibbonProps {
  linearized: LinearizedSentence;
  englishLinearized?: LinearizedEnglishMirror;
  treeLanguage: TreeLanguage;
  englishTranslation?: string;
  selectedNodeId: string;
  activePathIds: Set<string>;
  showRomanization: boolean;
  showGloss: boolean;
  onToggleRomanization: () => void;
  onToggleGloss: () => void;
  onSelectSegment: (nodeId: string) => void;
  onHoverSegment: (nodeId: string | null) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  modernExamples?: ModernExampleItem[];
  activeExampleId?: string | null;
  onSelectPresetDefault?: () => void;
  onSelectModernExample?: (item: ModernExampleItem) => void;
  isSero: boolean;
  isMobile: boolean;
}

function getFamilyTextVar(family: SyntaxFamily): string {
  switch (family) {
    case 'clause':
      return 'var(--role-clause-fg)';
    case 'nominal':
      return 'var(--role-nominal-fg)';
    case 'predicate':
      return 'var(--role-predicate-fg)';
    case 'particle':
      return 'var(--role-particle-fg)';
    case 'modifier':
      return 'var(--role-modifier-fg)';
  }
}

export function SentenceRibbon({
  linearized,
  englishLinearized,
  treeLanguage,
  englishTranslation,
  selectedNodeId,
  activePathIds,
  showRomanization,
  showGloss,
  onToggleRomanization,
  onToggleGloss,
  onSelectSegment,
  onHoverSegment,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  modernExamples = [],
  activeExampleId = null,
  onSelectPresetDefault,
  onSelectModernExample,
  isSero,
  isMobile,
}: SentenceRibbonProps) {
  const [slowSpeech, setSlowSpeech] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const { segments, grammaticality, romanization, gloss, korean } = linearized;
  const isEnglishMode = treeLanguage === 'en' && Boolean(englishLinearized);

  const handleSpeakSentence = () => {
    if (isEnglishMode && englishLinearized) {
      speakEnglish(englishTranslation || englishLinearized.sentence, {
        slow: slowSpeech,
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
      });
      return;
    }
    speakKorean(korean, {
      slow: slowSpeech,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  };

  return (
    <section
      aria-label={isEnglishMode ? 'Live English mirror sentence output' : 'Live Korean sentence output'}
      data-testid="sentence-output"
      className="shrink-0 border-b transition-colors"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div
        className={`mx-auto flex flex-col gap-1.5 ${
          isSero ? 'px-6 py-3.5' : isMobile ? 'px-4 py-2.5' : 'px-6 py-4'
        }`}
      >
        <div
          className={`flex gap-3 ${
            isMobile
              ? 'flex-col'
              : 'flex-wrap items-start justify-between'
          }`}
        >
          {/* Interactive sentence built from leaf nodes (Korean SOV or English SVO mirror) */}
          <div className="min-w-0 flex-1">
            {isEnglishMode && englishLinearized ? (
              <div
                className={`flex flex-wrap items-baseline leading-snug tracking-tight ${
                  isSero
                    ? 'text-2xl sm:text-3xl font-semibold'
                    : isMobile
                      ? 'text-lg font-semibold'
                      : 'text-2xl sm:text-[28px] font-semibold'
                }`}
                role="group"
                aria-label="Interactive English mirror sentence tokens"
              >
                {englishLinearized.segments
                  .filter((seg) => !seg.isCovertCase && seg.text.length > 0)
                  .map((seg, index) => {
                    const isSelected = seg.nodeId === selectedNodeId;
                    const isInActiveBranch = activePathIds.has(seg.nodeId);
                    return (
                      <button
                        key={seg.nodeId}
                        type="button"
                        onClick={() => onSelectSegment(seg.nodeId)}
                        onMouseEnter={() => onHoverSegment(seg.nodeId)}
                        onMouseLeave={() => onHoverSegment(null)}
                        aria-label={`Inspect ${seg.text} (${seg.category}: ${seg.koreanRef})`}
                        className={`cursor-pointer rounded-sm px-0 py-0.5 transition-all duration-150 ${
                          index > 0 && !seg.attachLeft ? 'ml-2' : ''
                        }`}
                        style={{
                          color: isSelected
                            ? 'var(--accent-highlight)'
                            : getFamilyTextVar(seg.family),
                          textDecorationLine:
                            isSelected || isInActiveBranch ? 'underline' : 'none',
                          textDecorationThickness: isSelected ? '2.5px' : '1.5px',
                          textUnderlineOffset: '5px',
                          opacity: isInActiveBranch || activePathIds.size === 0 ? 1 : 0.72,
                        }}
                      >
                        {seg.text}
                      </button>
                    );
                  })}
              </div>
            ) : (
              <div
                className={`font-korean flex flex-wrap items-baseline leading-snug tracking-tight ${
                  isSero
                    ? 'text-2xl sm:text-3xl font-semibold'
                    : isMobile
                      ? 'text-xl font-semibold'
                      : 'text-2xl sm:text-3xl font-semibold'
                }`}
                role="group"
                aria-label="Interactive Korean sentence tokens"
              >
                {grammaticality.status === 'ungrammatical' && (
                  <span
                    className="mr-1 font-mono-code font-medium"
                    style={{ color: '#b84a39' }}
                    title="Linguistic asterisk: ungrammatical word order"
                  >
                    *
                  </span>
                )}
                {segments.map((seg, index) => {
                  const isSelected = seg.nodeId === selectedNodeId;
                  const isInActiveBranch = activePathIds.has(seg.nodeId);
                  return (
                    <button
                      key={seg.nodeId}
                      type="button"
                      onClick={() => onSelectSegment(seg.nodeId)}
                      onMouseEnter={() => onHoverSegment(seg.nodeId)}
                      onMouseLeave={() => onHoverSegment(null)}
                      aria-label={`Inspect ${seg.korean} (${seg.category}: ${seg.gloss})`}
                      className={`cursor-pointer rounded-sm px-0 py-0.5 transition-all duration-150 ${
                        index > 0 && !seg.attachLeft ? 'ml-2.5' : ''
                      }`}
                      style={{
                        color: isSelected
                          ? 'var(--accent-highlight)'
                          : getFamilyTextVar(seg.family),
                        textDecorationLine:
                          isSelected || isInActiveBranch ? 'underline' : 'none',
                        textDecorationThickness: isSelected ? '2.5px' : '1.5px',
                        textUnderlineOffset: '5px',
                        opacity: isInActiveBranch || activePathIds.size === 0 ? 1 : 0.72,
                      }}
                    >
                      {seg.korean}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Clean unboxed metadata row: Translation / Korean Original · Romanization · Gloss */}
            <div
              className={`mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 ${
                isSero ? 'text-sm' : 'text-xs sm:text-sm'
              }`}
              style={{ color: 'var(--text-secondary)' }}
            >
              {isEnglishMode ? (
                <>
                  <span className="font-korean font-medium" style={{ color: 'var(--text-primary)' }}>
                    {korean}
                  </span>
                  {englishTranslation && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="italic" style={{ color: 'var(--text-secondary)' }}>
                        Natural: “{englishTranslation}”
                      </span>
                    </>
                  )}
                </>
              ) : (
                <>
                  {englishTranslation && (
                    <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                      “{englishTranslation}”
                    </span>
                  )}
                  {showRomanization && romanization && (
                    <>
                      {englishTranslation && <span aria-hidden="true">·</span>}
                      <span className="italic" style={{ color: 'var(--text-secondary)' }}>
                        {romanization}
                      </span>
                    </>
                  )}
                  {showGloss && gloss && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-code text-xs" style={{ color: 'var(--text-muted)' }}>
                        {gloss}
                      </span>
                    </>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Right controls: Audio (Normal/Slow) + Roman/Gloss toggles + Undo / Redo */}
          <div
            className={`flex items-center gap-2 shrink-0 ${
              isMobile ? 'justify-between' : ''
            }`}
          >
            <div className="flex items-center gap-1.5">
              {/* Zero-token local Korean TTS */}
              <div
                className="flex items-center rounded-md border p-0.5"
                style={{
                  borderColor: 'var(--border-hairline)',
                  backgroundColor: 'var(--bg-subtle)',
                }}
              >
                <button
                  type="button"
                  onClick={handleSpeakSentence}
                  aria-label="Listen to Korean sentence"
                  title="Hear Korean sentence (local browser speech)"
                  className="flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
                  style={{
                    backgroundColor: isSpeaking ? 'var(--accent-primary)' : 'var(--bg-surface)',
                    color: isSpeaking ? 'var(--accent-primary-fg)' : 'var(--text-primary)',
                  }}
                >
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {!isMobile && <span>Listen</span>}
                </button>
                <button
                  type="button"
                  onClick={() => setSlowSpeech((v) => !v)}
                  aria-pressed={slowSpeech}
                  aria-label="Toggle slow Korean speech speed"
                  title="Slow speech speed (0.7×)"
                  className="font-mono-code cursor-pointer rounded px-1.5 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors"
                  style={{
                    backgroundColor: slowSpeech ? 'var(--bg-surface)' : 'transparent',
                    color: slowSpeech ? 'var(--accent-highlight)' : 'var(--text-muted)',
                  }}
                >
                  0.7×
                </button>
              </div>

              <div
                className="flex items-center rounded-md border p-0.5"
                style={{
                  borderColor: 'var(--border-hairline)',
                  backgroundColor: 'var(--bg-subtle)',
                }}
              >
                <button
                  type="button"
                  onClick={onToggleRomanization}
                  aria-pressed={showRomanization}
                  className="cursor-pointer rounded px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
                  style={{
                    backgroundColor: showRomanization ? 'var(--bg-surface)' : 'transparent',
                    color: showRomanization ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  Roman
                </button>
                <button
                  type="button"
                  onClick={onToggleGloss}
                  aria-pressed={showGloss}
                  className="cursor-pointer rounded px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
                  style={{
                    backgroundColor: showGloss ? 'var(--bg-surface)' : 'transparent',
                    color: showGloss ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  Gloss
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                aria-label="Undo last tree edit"
                title="Undo"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                style={{
                  borderColor: 'var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                }}
              >
                <Undo2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onRedo}
                disabled={!canRedo}
                aria-label="Redo tree edit"
                title="Redo"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                style={{
                  borderColor: 'var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                }}
              >
                <Redo2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Grammaticality & word-order status line (or English SVO Mirror readout) */}
        {isEnglishMode && englishLinearized ? (
          <div
            className="flex items-center gap-1.5 text-xs"
            style={{ color: 'var(--accent-highlight)' }}
          >
            <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              English Head-Initial SVO mirror
              {englishLinearized.flippedPhraseCount > 0
                ? ` — ${englishLinearized.flippedPhraseCount} ${
                    englishLinearized.flippedPhraseCount === 1 ? 'phrase' : 'phrases'
                  } flipped left (${englishLinearized.flippedCategories.join(', ')})`
                : ' — subject-predicate order matches'}
              {' · '}
              Structural case particles become Ø word-order slots.
            </span>
          </div>
        ) : (
          <div
            className="flex items-center gap-1.5 text-xs"
            style={{
              color:
                grammaticality.status === 'ungrammatical'
                  ? '#b84a39'
                  : grammaticality.status === 'scrambled'
                    ? 'var(--accent-highlight)'
                    : 'var(--text-muted)',
            }}
          >
            {grammaticality.status === 'canonical' && (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            {grammaticality.status === 'scrambled' && (
              <Shuffle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            {grammaticality.status === 'ungrammatical' && (
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{grammaticality.message}</span>
          </div>
        )}

        {/* Modern Everyday Phrases Quick Switcher (100% token-free, 4 usable phrases per structure) */}
        {modernExamples.length > 0 && onSelectPresetDefault && onSelectModernExample && (
          <div
            className="flex items-center gap-1.5 overflow-x-auto pt-1"
            role="group"
            aria-label="Modern Korean example phrases for this structure"
          >
            <span
              className="shrink-0 text-[11px] font-medium"
              style={{ color: 'var(--text-muted)' }}
            >
              Use today:
            </span>
            <button
              type="button"
              onClick={onSelectPresetDefault}
              aria-pressed={activeExampleId === null}
              className="cursor-pointer rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
              style={{
                backgroundColor:
                  activeExampleId === null ? 'var(--accent-primary)' : 'var(--bg-subtle)',
                borderColor:
                  activeExampleId === null ? 'var(--accent-primary)' : 'var(--border-hairline)',
                color:
                  activeExampleId === null ? 'var(--accent-primary-fg)' : 'var(--text-secondary)',
              }}
            >
              Core
            </button>
            {modernExamples.map((ex) => {
              const active = activeExampleId === ex.id;
              const preview = linearizeTree(ex.tree).korean;
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => onSelectModernExample(ex)}
                  aria-pressed={active}
                  title={`${ex.englishTranslation} — ${ex.usageTip}`}
                  className="flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs whitespace-nowrap shrink-0 transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-subtle)',
                    borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                    color: active ? 'var(--accent-primary-fg)' : 'var(--text-primary)',
                  }}
                >
                  <span
                    className="text-[10px] font-medium opacity-75"
                  >
                    {ex.contextTag}
                  </span>
                  <span className="font-korean font-medium">{preview}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
