import { AlertTriangle, Layers, Plus, Sparkles } from 'lucide-react';
import {
  analyzeParticleStack,
  clauseHasNegation,
  CLAUSE_CONNECTIVES,
  LAYER1_POSTPOSITIONS,
  LAYER2_CASES,
  LAYER3_INNER_DELIMITERS,
  LAYER3_OUTER_DELIMITERS,
  matchClauseConnective,
  type ClauseConnectiveMeta,
  type NominalShellContext,
  type ParticleStackConfig,
} from '../linguistics/particles';
import { findNode, getAncestorIds, getSubtreeYield } from '../linguistics/treeEngine';
import type { ParticleKey, SyntaxNode } from '../linguistics/types';

interface ParticleLabProps {
  tree: SyntaxNode;
  shell: NominalShellContext;
  isSero: boolean;
  onApplyStack: (outerNodeId: string, config: ParticleStackConfig) => void;
  onAddNegationForNpi: (nodeId: string) => void;
}

export function ParticleLab({
  tree,
  shell,
  isSero,
  onApplyStack,
  onAddNegationForNpi,
}: ParticleLabProps) {
  const npSurface = getSubtreeYield(shell.innerNp).korean;
  const analysis = analyzeParticleStack(npSurface, shell.config);

  // Check if containing clause has negation (for NPI 밖에 licensing)
  const ancestors = getAncestorIds(tree, shell.outerNodeId);
  let enclosingClause: SyntaxNode = tree;
  for (let i = ancestors.length - 1; i >= 0; i--) {
    const candidate = findNode(tree, ancestors[i]);
    if (
      candidate &&
      (candidate.category === 'S' ||
        candidate.category === 'TP' ||
        candidate.category === 'RelP')
    ) {
      enclosingClause = candidate;
      break;
    }
  }
  const hasClauseNegation = clauseHasNegation(enclosingClause);
  const npiUnlicensed = analysis.needsNegation && !hasClauseNegation;

  const updateConfig = (patch: Partial<ParticleStackConfig>) => {
    const next: ParticleStackConfig = {
      ...shell.config,
      ...patch,
    };
    // Clear DROP marker if any real particle is selected
    if (
      (next.postposition || next.innerDelimiter || next.outerDelimiter) &&
      next.structuralCase === 'DROP'
    ) {
      next.structuralCase = null;
    }
    onApplyStack(shell.outerNodeId, next);
  };

  const hasOverridingDelimiter = Boolean(
    analysis.normalizedConfig.outerDelimiter ||
      analysis.normalizedConfig.innerDelimiter === 'EVEN_NOT' ||
      analysis.normalizedConfig.innerDelimiter === 'EVEN_LAST' ||
      analysis.normalizedConfig.innerDelimiter === 'ONLY_NPI'
  );
  const hasPostposition = Boolean(analysis.normalizedConfig.postposition);

  return (
    <div className="space-y-4" data-testid="particle-lab">
      {/* Live Stacked Morpheme Formula */}
      <div
        className="rounded-lg border p-3.5"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-strong)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div
            className="flex items-center gap-1.5 text-xs font-semibold"
            style={{ color: 'var(--accent-highlight)' }}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>3-Layer Particle Stack</span>
          </div>
          <span
            className="font-mono-code text-[11px]"
            style={{ color: 'var(--text-muted)' }}
          >
            {analysis.resolvedPieces.length === 0
              ? 'Case Drop Ø'
              : `${analysis.resolvedPieces.length} ${analysis.resolvedPieces.length === 1 ? 'layer' : 'layers'}`}
          </span>
        </div>

        {/* Visual inner-to-outer breakdown */}
        <div className="mt-2 flex flex-wrap items-baseline gap-1.5">
          <span
            className={`font-korean font-semibold ${isSero ? 'text-2xl' : 'text-lg'}`}
            style={{ color: 'var(--text-primary)' }}
          >
            {analysis.surfacePreview}
          </span>
          <span
            className="font-mono-code text-xs"
            style={{ color: 'var(--text-muted)' }}
          >
            = {npSurface}
            {analysis.resolvedPieces.length === 0
              ? ' + Ø'
              : analysis.resolvedPieces.map((p) => ` + ${p.korean}(${p.gloss})`).join('')}
          </span>
        </div>

        {/* Information Structure Readout */}
        <div
          className="mt-2 border-t pt-2"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div
            className="text-xs font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            {analysis.infoStructureLabel}
          </div>
          <p
            className="mt-0.5 text-xs leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            {analysis.pragmaticNote}
          </p>
        </div>
      </div>

      {/* Live NPI Licensing Warning + One-Click Fix */}
      {npiUnlicensed && (
        <div
          className="rounded-lg border p-3"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: '#b84a39',
          }}
        >
          <div className="flex items-start gap-2">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0"
              style={{ color: '#b84a39' }}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold" style={{ color: '#b84a39' }}>
                * NPI Licensing Required (밖에 + Neg)
              </div>
              <p
                className="mt-0.5 text-xs leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                밖에 ("nothing but") is a Negative Polarity Item—Korean requires clause-mate
                negation (안 / 못 / -지 않다 / 없다) to license it.
              </p>
              <button
                type="button"
                onClick={() => onAddNegationForNpi(shell.outerNodeId)}
                className="mt-2 inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary-fg)',
                }}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Negation (안) to License 밖에</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Constraint / Override Rule Notes */}
      {analysis.constraintNotes.length > 0 && (
        <div
          className="rounded-lg border p-3 text-xs leading-relaxed"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-secondary)',
          }}
        >
          {analysis.constraintNotes.map((note, idx) => (
            <p key={idx}>{note}</p>
          ))}
        </div>
      )}

      {/* Quick Linguistics Contrast Experiments */}
      <div>
        <div
          className="flex items-center gap-1.5 text-xs font-semibold tracking-wide"
          style={{ color: 'var(--text-muted)' }}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Quick Particle Contrasts</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {[
            {
              label: '이/가 Focus',
              cfg: { postposition: null, structuralCase: 'NOM' as const, innerDelimiter: null, outerDelimiter: null },
            },
            {
              label: '은/는 Topic',
              cfg: { postposition: null, structuralCase: null, innerDelimiter: null, outerDelimiter: 'TOP' as const },
            },
            {
              label: '만+이 (Only+NOM)',
              cfg: { postposition: null, structuralCase: 'NOM' as const, innerDelimiter: 'ONLY' as const, outerDelimiter: null },
            },
            {
              label: '에서+만+은 Stack',
              cfg: { postposition: 'LOC_IN' as const, structuralCase: null, innerDelimiter: 'ONLY' as const, outerDelimiter: 'TOP' as const },
            },
            {
              label: '밖에 NPI',
              cfg: { postposition: null, structuralCase: null, innerDelimiter: 'ONLY_NPI' as const, outerDelimiter: null },
            },
            {
              label: 'Ø Case Drop',
              cfg: { postposition: null, structuralCase: 'DROP' as const, innerDelimiter: null, outerDelimiter: null },
            },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => onApplyStack(shell.outerNodeId, preset.cfg)}
              className="font-korean cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors hover:opacity-90"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* LAYER 1: Semantic Postposition (P) */}
      <div
        className="border-t pt-3.5"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <div className="flex items-baseline justify-between gap-2">
          <h4 className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
            Layer 1 · Semantic Postposition (P)
          </h4>
          <span className="font-mono-code text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Innermost (θ-role)
          </span>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => updateConfig({ postposition: null })}
            aria-pressed={analysis.normalizedConfig.postposition === null}
            className="cursor-pointer rounded-md border px-2 py-1.5 text-left text-xs transition-colors"
            style={{
              backgroundColor:
                analysis.normalizedConfig.postposition === null
                  ? 'var(--bg-subtle)'
                  : 'var(--bg-canvas)',
              borderColor:
                analysis.normalizedConfig.postposition === null
                  ? 'var(--accent-highlight)'
                  : 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            <div className="font-medium">None</div>
            <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
              No PP
            </div>
          </button>
          {LAYER1_POSTPOSITIONS.map((opt) => {
            const active = analysis.normalizedConfig.postposition === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() =>
                  updateConfig({
                    postposition: active ? null : opt.key,
                    structuralCase:
                      !active &&
                      shell.config.structuralCase &&
                      shell.config.structuralCase !== 'GEN'
                        ? null
                        : shell.config.structuralCase,
                  })
                }
                aria-pressed={active}
                className="cursor-pointer rounded-md border px-2 py-1.5 text-left text-xs transition-colors"
                style={{
                  backgroundColor: active ? 'var(--bg-subtle)' : 'var(--bg-canvas)',
                  borderColor: active ? 'var(--accent-highlight)' : 'var(--border-hairline)',
                }}
              >
                <div className="font-korean font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {opt.label}
                </div>
                <div className="truncate text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  {opt.meaning}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* LAYER 2: Structural Case (K) */}
      <div
        className="border-t pt-3.5"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <div className="flex items-baseline justify-between gap-2">
          <h4 className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
            Layer 2 · Structural Case (K)
          </h4>
          <span className="font-mono-code text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {hasPostposition
              ? 'Blocked after P (except 의)'
              : hasOverridingDelimiter
                ? 'Overridden by Delim'
                : 'Assigned by T / v'}
          </span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {LAYER2_CASES.map((opt) => {
            const active = analysis.normalizedConfig.structuralCase === opt.key;
            const blockedByP = hasPostposition && opt.key !== 'GEN';
            const overriddenByDelim =
              hasOverridingDelimiter && (opt.key === 'NOM' || opt.key === 'ACC');
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  const next: Partial<ParticleStackConfig> = {
                    structuralCase: active ? null : opt.key,
                  };
                  if (!active && opt.key !== 'GEN') {
                    next.postposition = null;
                  }
                  if (!active && (opt.key === 'NOM' || opt.key === 'ACC')) {
                    next.outerDelimiter = null;
                    if (
                      shell.config.innerDelimiter &&
                      shell.config.innerDelimiter !== 'ONLY' &&
                      shell.config.innerDelimiter !== 'EVEN_UPTO'
                    ) {
                      next.innerDelimiter = null;
                    }
                  }
                  updateConfig(next);
                }}
                aria-pressed={active}
                className="cursor-pointer rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors"
                style={{
                  backgroundColor: active ? 'var(--bg-subtle)' : 'var(--bg-canvas)',
                  borderColor: active ? 'var(--accent-highlight)' : 'var(--border-hairline)',
                  opacity: blockedByP || overriddenByDelim ? 0.65 : 1,
                }}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-korean font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {opt.label}
                  </span>
                  <span className="font-mono-code text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    {opt.gloss}
                  </span>
                </div>
                <div className="truncate text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  {blockedByP
                    ? 'Clears P if chosen'
                    : overriddenByDelim
                      ? 'Suppressed by outer delim'
                      : opt.meaning}
                </div>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() =>
              onApplyStack(shell.outerNodeId, {
                postposition: null,
                structuralCase: 'DROP',
                innerDelimiter: null,
                outerDelimiter: null,
              })
            }
            aria-pressed={analysis.orderedKeys.length === 0}
            className="col-span-2 cursor-pointer rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors"
            style={{
              backgroundColor:
                analysis.orderedKeys.length === 0 ? 'var(--bg-subtle)' : 'var(--bg-canvas)',
              borderColor:
                analysis.orderedKeys.length === 0
                  ? 'var(--accent-highlight)'
                  : 'var(--border-hairline)',
            }}
          >
            <span className="font-mono-code font-semibold" style={{ color: 'var(--text-primary)' }}>
              Ø Case Drop
            </span>
            <span className="ml-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Drop structural case (natural spoken Korean bare NP)
            </span>
          </button>
        </div>
      </div>

      {/* LAYER 3A: Inner Focus Delimiter */}
      <div
        className="border-t pt-3.5"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <div className="flex items-baseline justify-between gap-2">
          <h4 className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
            Layer 3a · Focus / Scalar Delimiter
          </h4>
          <span className="font-mono-code text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Stacks outside P
          </span>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => updateConfig({ innerDelimiter: null })}
            aria-pressed={analysis.normalizedConfig.innerDelimiter === null}
            className="cursor-pointer rounded-md border px-2 py-1.5 text-left text-xs transition-colors"
            style={{
              backgroundColor:
                analysis.normalizedConfig.innerDelimiter === null
                  ? 'var(--bg-subtle)'
                  : 'var(--bg-canvas)',
              borderColor:
                analysis.normalizedConfig.innerDelimiter === null
                  ? 'var(--accent-highlight)'
                  : 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            <div className="font-medium">None</div>
            <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
              Neutral
            </div>
          </button>
          {LAYER3_INNER_DELIMITERS.map((opt) => {
            const active = analysis.normalizedConfig.innerDelimiter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() =>
                  updateConfig({
                    innerDelimiter: active ? null : opt.key,
                  })
                }
                aria-pressed={active}
                className="cursor-pointer rounded-md border px-2 py-1.5 text-left text-xs transition-colors"
                style={{
                  backgroundColor: active ? 'var(--bg-subtle)' : 'var(--bg-canvas)',
                  borderColor: active ? 'var(--accent-highlight)' : 'var(--border-hairline)',
                }}
              >
                <div className="font-korean font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {opt.label}
                </div>
                <div className="truncate text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  {opt.meaning}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* LAYER 3B: Outer Discourse Delimiter */}
      <div
        className="border-t pt-3.5"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <div className="flex items-baseline justify-between gap-2">
          <h4 className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
            Layer 3b · Discourse Delimiter
          </h4>
          <span className="font-mono-code text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Outermost edge
          </span>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => updateConfig({ outerDelimiter: null })}
            aria-pressed={analysis.normalizedConfig.outerDelimiter === null}
            className="cursor-pointer rounded-md border px-2 py-1.5 text-left text-xs transition-colors"
            style={{
              backgroundColor:
                analysis.normalizedConfig.outerDelimiter === null
                  ? 'var(--bg-subtle)'
                  : 'var(--bg-canvas)',
              borderColor:
                analysis.normalizedConfig.outerDelimiter === null
                  ? 'var(--accent-highlight)'
                  : 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            <div className="font-medium">None</div>
            <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
              No topic/도
            </div>
          </button>
          {LAYER3_OUTER_DELIMITERS.map((opt) => {
            const active = analysis.normalizedConfig.outerDelimiter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() =>
                  updateConfig({
                    outerDelimiter: active ? null : (opt.key as ParticleKey),
                    innerDelimiter:
                      !active && shell.config.innerDelimiter === 'ONLY_NPI'
                        ? null
                        : shell.config.innerDelimiter,
                  })
                }
                aria-pressed={active}
                className="cursor-pointer rounded-md border px-2 py-1.5 text-left text-xs transition-colors"
                style={{
                  backgroundColor: active ? 'var(--bg-subtle)' : 'var(--bg-canvas)',
                  borderColor: active ? 'var(--accent-highlight)' : 'var(--border-hairline)',
                }}
              >
                <div className="font-korean font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {opt.label}
                </div>
                <div className="truncate text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  {opt.meaning}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sequential Batchim Harmony Trace */}
      {analysis.resolvedPieces.length > 0 && (
        <div
          className="border-t pt-3.5"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <h4 className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
            Morphophonological Chain
          </h4>
          <ul className="mt-1.5 space-y-1.5">
            {analysis.resolvedPieces.map((piece, idx) => (
              <li
                key={`${piece.key}-${idx}`}
                className="text-xs leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span className="font-korean font-semibold" style={{ color: 'var(--text-primary)' }}>
                  -{piece.korean}
                </span>{' '}
                <span className="font-mono-code text-[11px]" style={{ color: 'var(--accent-highlight)' }}>
                  [{piece.gloss}]
                </span>
                : {piece.rule}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

interface ClauseHeightCardProps {
  conjNode: SyntaxNode;
  onSwapConnective: (conjNodeId: string, meta: ClauseConnectiveMeta) => void;
}

export function ClauseHeightCard({
  conjNode,
  onSwapConnective,
}: ClauseHeightCardProps) {
  const matched = matchClauseConnective(conjNode.korean ?? '');

  return (
    <div
      className="rounded-lg border p-3.5"
      style={{
        backgroundColor: 'var(--bg-subtle)',
        borderColor: 'var(--border-strong)',
      }}
      data-testid="clause-height-card"
    >
      <div className="flex items-center justify-between gap-2">
        <h4
          className="text-xs font-semibold"
          style={{ color: 'var(--accent-highlight)' }}
        >
          Clause Attachment Height
        </h4>
        {matched && (
          <span
            className="font-mono-code text-[11px] font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            {matched.height}
          </span>
        )}
      </div>

      {matched && (
        <>
          <div className="mt-2 grid grid-cols-3 gap-1.5 text-center text-[11px]">
            <div
              className="rounded border px-1.5 py-1"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div style={{ color: 'var(--text-muted)' }}>Own Tense</div>
              <div
                className="font-semibold"
                style={{ color: matched.allowsOwnTense ? 'var(--text-primary)' : '#b84a39' }}
              >
                {matched.allowsOwnTense ? 'Allowed' : 'Blocked'}
              </div>
            </div>
            <div
              className="rounded border px-1.5 py-1"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div style={{ color: 'var(--text-muted)' }}>Diff. Subj</div>
              <div
                className="font-semibold"
                style={{ color: matched.allowsDifferentSubject ? 'var(--text-primary)' : '#b84a39' }}
              >
                {matched.allowsDifferentSubject ? 'Allowed' : 'Same Only'}
              </div>
            </div>
            <div
              className="rounded border px-1.5 py-1"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div style={{ color: 'var(--text-muted)' }}>Imp. Main</div>
              <div
                className="font-semibold"
                style={{ color: matched.allowsImperativeMain ? 'var(--text-primary)' : '#b84a39' }}
              >
                {matched.allowsImperativeMain ? 'Allowed' : 'Blocked'}
              </div>
            </div>
          </div>

          <p
            className="mt-2 text-xs leading-relaxed"
            style={{ color: 'var(--text-primary)' }}
          >
            {matched.syntacticRule}
          </p>
          <p
            className="font-korean mt-1.5 text-[11px]"
            style={{ color: 'var(--text-muted)' }}
          >
            {matched.contrastExample}
          </p>
        </>
      )}

      {/* One-click connective height swapper */}
      <div
        className="mt-2.5 border-t pt-2.5"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <div
          className="text-[11px] font-medium"
          style={{ color: 'var(--text-muted)' }}
        >
          Compare Clause Connective Heights:
        </div>
        <div className="mt-1.5 flex flex-wrap gap-1">
          {CLAUSE_CONNECTIVES.map((item) => {
            const active = matched?.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSwapConnective(conjNode.id, item)}
                aria-pressed={active}
                className="font-korean cursor-pointer rounded border px-2 py-1 text-xs font-medium transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-canvas)',
                  borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                  color: active ? 'var(--accent-primary-fg)' : 'var(--text-primary)',
                }}
              >
                -{item.korean}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
