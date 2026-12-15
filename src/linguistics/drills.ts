import { getLocalizedCategoryDisplay } from './categories';
import { hasBatchim, hasRieulBatchim, selectParticle } from './hangul';
import { getModernExamplesForPreset } from './modernExamples';
import { SENTENCE_PRESETS } from './presets';
import { cloneTree, linearizeTree, getSubtreeYield } from './treeEngine';
import type { ParticleKey, SyntaxNode } from './types';

export interface RebuilderChunk {
  id: string;
  korean: string;
  gloss: string;
  categoryLabel: string;
  role: string;
  isHeadPredicate: boolean;
}

export interface SovRebuilderDrill {
  id: string;
  presetId: string;
  title: string;
  contextTag: string;
  englishPrompt: string;
  canonicalKorean: string;
  chunks: RebuilderChunk[];
  shuffledChunks: RebuilderChunk[];
  tree: SyntaxNode;
}

export interface ParticleClozeOption {
  korean: string;
  reason: string;
  isCorrect: boolean;
}

export interface ParticleClozeDrill {
  id: string;
  presetId: string;
  title: string;
  englishPrompt: string;
  sentenceBeforeBlank: string;
  sentenceAfterBlank: string;
  hostWord: string;
  parentPhraseLabel: string;
  roleHint: string;
  correctKorean: string;
  explanation: string;
  options: ParticleClozeOption[];
  tree: SyntaxNode;
}

export interface SovCheckResult {
  verdict: 'canonical' | 'scrambled' | 'incorrect';
  headline: string;
  detail: string;
}

function deterministicShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // Ensure shuffled order differs from original when length >= 2
  if (arr.length >= 2 && arr.every((x, idx) => x === items[idx])) {
    [arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]];
  }
  return arr;
}

/**
 * Extracts top-level phrase chunks (e.g. Subject KP, Location PP, Object KP, Verb V)
 * from a Korean syntax tree so learners can actively reconstruct Korean SOV word order.
 */
function extractChunksFromTree(root: SyntaxNode): RebuilderChunk[] {
  const lin = linearizeTree(root);
  const segMap = new Map(lin.segments.map((s) => [s.nodeId, s]));
  const chunks: RebuilderChunk[] = [];

  const pushNode = (node: SyntaxNode, isHeadPredicate: boolean) => {
    const yld = getSubtreeYield(node, segMap);
    if (!yld.korean.trim()) return;
    const loc = getLocalizedCategoryDisplay(node.category, 'ko');
    chunks.push({
      id: node.id,
      korean: yld.korean,
      gloss: yld.gloss,
      categoryLabel: loc.labelWithShort,
      role: node.role ?? loc.fullName,
      isHeadPredicate,
    });
  };

  for (const child of root.children ?? []) {
    if (child.category === 'VP' && child.children && child.children.length >= 2) {
      child.children.forEach((vpChild, idx) => {
        const isLast = idx === child.children!.length - 1;
        pushNode(vpChild, isLast);
      });
    } else {
      const isPred = child.category === 'VP' || child.category === 'AdjP';
      pushNode(child, isPred);
    }
  }

  return chunks;
}

/**
 * Generates interactive English SVO -> Korean SOV Clause Rebuilder drills across all presets and modern examples.
 */
export function buildSovRebuilderDrills(): SovRebuilderDrill[] {
  const drills: SovRebuilderDrill[] = [];

  for (const preset of SENTENCE_PRESETS) {
    const sources: Array<{
      id: string;
      contextTag: string;
      english: string;
      tree: SyntaxNode;
    }> = [
      {
        id: `sov-${preset.id}-core`,
        contextTag: 'Core Pattern',
        english: preset.englishTranslation,
        tree: preset.tree,
      },
      ...getModernExamplesForPreset(preset.id).map((ex) => ({
        id: `sov-${ex.id}`,
        contextTag: ex.contextTag,
        english: ex.englishTranslation,
        tree: ex.tree,
      })),
    ];

    for (const src of sources) {
      const chunks = extractChunksFromTree(src.tree);
      if (chunks.length < 3 || chunks.length > 6) continue;
      const canonicalKorean = linearizeTree(src.tree).korean;
      drills.push({
        id: src.id,
        presetId: preset.id,
        title: preset.title,
        contextTag: src.contextTag,
        englishPrompt: src.english,
        canonicalKorean,
        chunks,
        shuffledChunks: deterministicShuffle(chunks, src.id),
        tree: cloneTree(src.tree),
      });
    }
  }

  return drills;
}

/**
 * Evaluates a learner's reconstructed Korean chunk sequence.
 * Recognizes BOTH canonical Korean SOV AND valid head-final Korean scrambling (e.g. O-S-V)!
 */
export function evaluateSovAttempt(
  drill: SovRebuilderDrill,
  orderedChunkIds: string[]
): SovCheckResult {
  if (orderedChunkIds.length !== drill.chunks.length) {
    return {
      verdict: 'incorrect',
      headline: 'Place all phrase tiles first',
      detail: 'Tap every Korean phrase tile to complete the clause.',
    };
  }

  const canonicalIds = drill.chunks.map((c) => c.id);
  const isExact = orderedChunkIds.every((id, i) => id === canonicalIds[i]);
  if (isExact) {
    return {
      verdict: 'canonical',
      headline: 'Spot-on canonical Korean SOV!',
      detail:
        'Every constituent sits in its natural head-final slot, with the predicate closing the clause on the right.',
    };
  }

  const lastId = orderedChunkIds[orderedChunkIds.length - 1];
  const lastChunk = drill.chunks.find((c) => c.id === lastId);
  if (!lastChunk?.isHeadPredicate) {
    return {
      verdict: 'incorrect',
      headline: 'Head-final violation (*)',
      detail: `In Korean, the main predicate ("${
        drill.chunks.find((c) => c.isHeadPredicate)?.korean ?? ''
      }") must close the clause at the very right end.`,
    };
  }

  // If the head predicate is rightmost and there is no subordinate/topic clause misplacement,
  // scrambling pre-verbal arguments (like O-S-V or Time/Location shift) is grammatically valid in Korean!
  const hasSubordinateMovedAfterMain = drill.chunks.some((c, idx) => {
    if (!c.categoryLabel.includes('SubP') && !c.categoryLabel.includes('TopP')) return false;
    const placedIdx = orderedChunkIds.indexOf(c.id);
    return placedIdx > idx + 1;
  });

  if (hasSubordinateMovedAfterMain) {
    return {
      verdict: 'incorrect',
      headline: 'Keep Topic / Subordinate framing near the front',
      detail:
        'Topic frames (은/는) and subordinate clauses (-지만/-아서) normally open the left edge of the Korean sentence.',
    };
  }

  return {
    verdict: 'scrambled',
    headline: 'Grammatical Korean Scrambling!',
    detail:
      'Your verb stayed head-final and case particles preserved who did what—so shifting the pre-verbal order adds natural focus/emphasis! Canonical order is shown below for comparison.',
  };
}

/**
 * Generates interactive Particle + Batchim Cloze drills directly from the built-in trees.
 */
export function buildParticleClozeDrills(): ParticleClozeDrill[] {
  const drills: ParticleClozeDrill[] = [];

  const allSources = SENTENCE_PRESETS.flatMap((preset) => [
    {
      id: `cloze-${preset.id}`,
      presetId: preset.id,
      title: preset.title,
      english: preset.englishTranslation,
      tree: preset.tree,
    },
    ...getModernExamplesForPreset(preset.id).slice(0, 1).map((ex) => ({
      id: `cloze-${ex.id}`,
      presetId: preset.id,
      title: `${preset.title} · ${ex.contextTag}`,
      english: ex.englishTranslation,
      tree: ex.tree,
    })),
  ]);

  const DISTRACTOR_SETS: Partial<Record<ParticleKey, Array<{ k: string; note: string }>>> = {
    NOM: [
      { k: '을', note: '을/를 marks a Direct Object (ACC), not the Subject.' },
      { k: '를', note: '을/를 marks a Direct Object (ACC), not the Subject.' },
      { k: '에서', note: '에서 marks an action location, not a grammatical Subject.' },
    ],
    ACC: [
      { k: '이', note: '이/가 marks the Subject (NOM), not the Direct Object.' },
      { k: '가', note: '이/가 marks the Subject (NOM), not the Direct Object.' },
      { k: '에', note: '에 marks a destination or static location, not a Direct Object.' },
    ],
    TOP: [
      { k: '이', note: '이/가 introduces new-information Subject focus rather than Topic frame.' },
      { k: '을', note: '을/를 marks a Direct Object, not a Topic frame.' },
      { k: '에서', note: '에서 marks an action location.' },
    ],
    LOC_IN: [
      { k: '에', note: '에 is for static location (있다) or destination; dynamic actions require 에서!' },
      { k: '을', note: '을/를 marks a Direct Object, not a location.' },
      { k: '에게', note: '에게 marks an animate recipient ("to a person"), not a place.' },
    ],
    LOC_AT: [
      { k: '에서', note: '에서 is for dynamic actions happening at a place; static existence (있다) / destination uses 에.' },
      { k: '에게', note: '에게 is used for animate beings (people/animals), not inanimate places.' },
      { k: '를', note: '을/를 marks a Direct Object.' },
    ],
    DAT: [
      { k: '에서', note: '에서 is for places where an action occurs, not animate recipients.' },
      { k: '을', note: '을/를 marks the Direct Object rather than the Indirect Recipient.' },
      { k: '보다', note: '보다 marks a standard of comparison ("than").' },
    ],
    INST: [
      { k: '에서', note: '에서 marks an action location or origin, not means/instrument.' },
      { k: '을', note: '을/를 marks a Direct Object.' },
      { k: '에', note: '에 marks static location/destination rather than instrument.' },
    ],
    COP_POLITE: [
      { k: '이예요', note: 'Standard Korean spelling uses 이에요 after a batchim consonant (not 이예요).' },
      { k: '에서', note: '에서 is a locative postposition, not the equative copula.' },
    ],
    ONLY: [
      { k: '도', note: '도 means "also / too" (additive), whereas 만 means "only" (exclusive).' },
      { k: '밖에', note: '밖에 ("nothing but") requires clause-mate negation (안/없다) to be grammatical.' },
      { k: '은', note: '은/는 marks a topic/contrast frame rather than exclusive "only".' },
    ],
    ONLY_NPI: [
      { k: '만', note: '만 can appear in affirmative clauses; 밖에 specifically pairs with negative predicates ("nothing but").' },
      { k: '도', note: '도 means "also / even", not exclusive "nothing but".' },
      { k: '에서', note: '에서 marks an action location.' },
    ],
    COMP: [
      { k: '에서', note: '에서 marks a place, not a comparison standard ("than").' },
      { k: '처럼', note: '처럼 means "like / as", not comparative "than" (보다).' },
      { k: '에게', note: '에게 marks an animate recipient.' },
    ],
  };

  for (const src of allSources) {
    const lin = linearizeTree(src.tree);
    // Find the first rich particle node with a particleKey
    const candidates: Array<{ node: SyntaxNode; parent: SyntaxNode }> = [];
    const walk = (n: SyntaxNode, parent: SyntaxNode | null) => {
      if (
        parent &&
        n.particleKey &&
        DISTRACTOR_SETS[n.particleKey] &&
        (!n.children || n.children.length === 0)
      ) {
        candidates.push({ node: n, parent });
      }
      for (const ch of n.children ?? []) {
        walk(ch, n);
      }
    };
    walk(src.tree, null);

    // Prefer PP/DelimP/Cop/ACC/NOM targets for variety
    const picked =
      candidates.find((c) => ['P', 'Delim', 'Cop'].includes(c.node.category)) ??
      candidates[0];
    if (!picked) continue;

    const segIdx = lin.segments.findIndex((s) => s.nodeId === picked.node.id);
    if (segIdx <= 0) continue;

    const prevSeg = lin.segments[segIdx - 1];
    const targetSeg = lin.segments[segIdx];
    const pKey = picked.node.particleKey!;
    const resolved = selectParticle(prevSeg.korean, pKey);

    // Reconstruct before/after strings around the blank
    let before = '';
    for (let i = 0; i < segIdx; i++) {
      const s = lin.segments[i];
      if (i === 0) before = s.korean;
      else before += s.attachLeft ? s.korean : ` ${s.korean}`;
    }
    let after = '';
    for (let i = segIdx + 1; i < lin.segments.length; i++) {
      const s = lin.segments[i];
      if (i === segIdx + 1) after = s.attachLeft ? s.korean : ` ${s.korean}`;
      else after += s.attachLeft ? s.korean : ` ${s.korean}`;
    }

    const opts: ParticleClozeOption[] = [
      {
        korean: targetSeg.korean,
        reason: resolved.rule,
        isCorrect: true,
      },
    ];

    // Add opposite-batchim allomorph distractor first when applicable!
    const allomorphPairs: Partial<Record<ParticleKey, [string, string]>> = {
      NOM: ['이', '가'],
      ACC: ['을', '를'],
      TOP: ['은', '는'],
      INST: ['으로', '로'],
      COP_POLITE: ['이에요', '예요'],
    };
    const pair = allomorphPairs[pKey];
    if (pair) {
      const wrongForm = pair[0] === targetSeg.korean ? pair[1] : pair[0];
      const hostHasB = hasBatchim(prevSeg.korean);
      const hostHasR = hasRieulBatchim(prevSeg.korean);
      opts.push({
        korean: wrongForm,
        reason:
          pKey === 'INST' && hostHasR
            ? `"${prevSeg.korean}" ends in ㄹ-batchim, which takes 로 (never 으로)!`
            : `"${prevSeg.korean}" ${
                hostHasB ? 'ends in a batchim consonant' : 'ends in an open vowel'
              }, so it requires "${targetSeg.korean}" rather than "${wrongForm}".`,
        isCorrect: false,
      });
    }

    for (const d of DISTRACTOR_SETS[pKey] ?? []) {
      if (opts.length >= 4) break;
      if (opts.some((o) => o.korean === d.k)) continue;
      opts.push({
        korean: d.k,
        reason: d.note,
        isCorrect: false,
      });
    }

    const parentLoc = getLocalizedCategoryDisplay(picked.parent.category, 'ko');

    drills.push({
      id: src.id,
      presetId: src.presetId,
      title: src.title,
      englishPrompt: src.english,
      sentenceBeforeBlank: before,
      sentenceAfterBlank: after,
      hostWord: prevSeg.korean,
      parentPhraseLabel: parentLoc.labelWithShort,
      roleHint: picked.parent.role ?? picked.node.role ?? parentLoc.fullName,
      correctKorean: targetSeg.korean,
      explanation: resolved.rule,
      options: deterministicShuffle(opts, `${src.id}-${targetSeg.korean}`),
      tree: cloneTree(src.tree),
    });
  }

  return drills;
}
