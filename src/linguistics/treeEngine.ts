import { getCategoryInfo, getLocalizedCategoryDisplay } from './categories';
import { selectParticle } from './hangul';
import {
  analyzeParticleStack,
  clauseHasNegation,
  extractNominalShell,
  getParticleMeta,
  type ParticleStackAnalysis,
  type ParticleStackConfig,
} from './particles';
import type {
  ContextualExplanation,
  ExpansionOption,
  LayoutEdge,
  LayoutNode,
  LexiconChoice,
  LinearizedSentence,
  SurfaceSegment,
  SyntaxNode,
  TreeLayout,
} from './types';

let idCounter = 1;
export function createNodeId(prefix = 'n'): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`;
}

export function cloneTree(node: SyntaxNode): SyntaxNode {
  return {
    ...node,
    children: node.children ? node.children.map(cloneTree) : undefined,
  };
}

export function findNode(root: SyntaxNode, targetId: string): SyntaxNode | null {
  if (root.id === targetId) return root;
  if (!root.children) return null;
  for (const child of root.children) {
    const found = findNode(child, targetId);
    if (found) return found;
  }
  return null;
}

export function findParent(
  root: SyntaxNode,
  targetId: string
): { parent: SyntaxNode; index: number } | null {
  if (!root.children) return null;
  for (let i = 0; i < root.children.length; i++) {
    if (root.children[i].id === targetId) {
      return { parent: root, index: i };
    }
    const deeper = findParent(root.children[i], targetId);
    if (deeper) return deeper;
  }
  return null;
}

export function getAncestorIds(root: SyntaxNode, targetId: string): string[] {
  if (root.id === targetId) return [root.id];
  if (!root.children) return [];
  for (const child of root.children) {
    const path = getAncestorIds(child, targetId);
    if (path.length > 0) {
      return [root.id, ...path];
    }
  }
  return [];
}

export function getDescendantIds(node: SyntaxNode): string[] {
  const ids = [node.id];
  if (node.children) {
    for (const child of node.children) {
      ids.push(...getDescendantIds(child));
    }
  }
  return ids;
}

export function countNodes(node: SyntaxNode): number {
  if (!node.children || node.children.length === 0) return 1;
  return 1 + node.children.reduce((sum, c) => sum + countNodes(c), 0);
}

export function getTreeDepth(node: SyntaxNode): number {
  if (!node.children || node.children.length === 0) return 1;
  return 1 + Math.max(...node.children.map(getTreeDepth));
}

/**
 * Evaluates Korean syntactic ordering rules (head-finality and constituent scrambling).
 */
function assessGrammaticality(root: SyntaxNode): {
  status: 'canonical' | 'scrambled' | 'ungrammatical';
  message: string;
} {
  let hasViolation = false;
  let violationReason = '';
  let hasScrambling = false;
  let scrambleReason = '';

  function walk(node: SyntaxNode) {
    const children = node.children ?? [];
    if (children.length > 1) {
      // Head-final checks for VP: the head predicate (V / Adj / Cop / AuxP / NegP / VoiceP / VP) must be rightmost!
      if (node.category === 'VP') {
        const last = children[children.length - 1];
        const predicateHeadCats = new Set([
          'V',
          'Adj',
          'Cop',
          'AuxP',
          'NegP',
          'VoiceP',
          'VP',
          'AdjP',
        ]);
        const headIdx = children.findIndex((c) => predicateHeadCats.has(c.category));
        if (headIdx !== -1 && !predicateHeadCats.has(last.category)) {
          hasViolation = true;
          violationReason =
            'Head-final violation (*): In Korean, the Verb/Predicate head must stay at the right edge of its VP.';
        }
      }

      // Head-final checks for KP, PP, TopP, and DelimP: particle/postposition/delimiter must be rightmost
      if (
        node.category === 'KP' ||
        node.category === 'PP' ||
        node.category === 'TopP' ||
        node.category === 'DelimP'
      ) {
        const last = children[children.length - 1];
        if (
          last.category !== 'K' &&
          last.category !== 'P' &&
          last.category !== 'Delim' &&
          last.category !== 'Conj'
        ) {
          hasViolation = true;
          violationReason =
            'Postpositional violation (*): Korean case particles, postpositions, and delimiters must attach to the right edge of their constituent.';
        }
      }

      // Layer-order check: semantic PP cannot wrap a DelimP (*도서관만에서)
      if (node.category === 'PP') {
        const hasInnerDelim = children.some(
          (c) => c.category === 'DelimP' || c.category === 'TopP'
        );
        if (hasInnerDelim) {
          hasViolation = true;
          violationReason =
            'Particle layer violation (*): Delimiters (만/도/은/는) must stack OUTSIDE postpositions (에서/에게), never inside (*도서관만에서).';
        }
      }

      // Head-final check for S: VP must stay to the right of subjects/topics/subordinate clauses
      if (node.category === 'S' || node.category === 'TP') {
        const vpIndex = children.findIndex((c) => c.category === 'VP' || c.category === 'AdjP');
        const last = children[children.length - 1];
        if (
          vpIndex !== -1 &&
          last.category !== 'VP' &&
          last.category !== 'AdjP' &&
          last.category !== 'C' &&
          last.category !== 'T' &&
          last.category !== 'Conj'
        ) {
          hasViolation = true;
          violationReason =
            'Clause-final predicate violation (*): Korean predicates close the clause on the right edge (SOV / OSV).';
        }

        // Detect O-S-V scrambling when an Accusative/Object precedes Subject
        const subjIdx = children.findIndex(
          (c) =>
            c.role?.toLowerCase().includes('subject') ||
            c.role?.toLowerCase().includes('topic')
        );
        const objIdx = children.findIndex(
          (c) =>
            c.role?.toLowerCase().includes('object') ||
            c.role?.toLowerCase().includes('fronted')
        );
        if (objIdx !== -1 && subjIdx !== -1 && objIdx < subjIdx) {
          hasScrambling = true;
          scrambleReason =
            'Grammatical O-S-V Scrambling: Case particles preserve meaning while fronting the object for focus.';
        }
      }

      // Detect scrambling inside VP (e.g. Direct Object moved before Locative or Recipient)
      if (node.category === 'VP') {
        const objIdx = children.findIndex((c) =>
          c.role?.toLowerCase().includes('direct object')
        );
        const datIdx = children.findIndex(
          (c) =>
            c.role?.toLowerCase().includes('indirect') ||
            c.role?.toLowerCase().includes('recipient')
        );
        if (objIdx !== -1 && datIdx !== -1 && objIdx < datIdx) {
          hasScrambling = true;
          scrambleReason =
            'VP-internal Scrambling: Direct object shifted left of the recipient for pragmatic emphasis—still fully grammatical!';
        }
      }

      // Head-final check for NP: N / Pron / NomP must be rightmost
      if (node.category === 'NP') {
        const last = children[children.length - 1];
        const nominalHeadCats = new Set(['N', 'Pron', 'NomP', 'NP', 'CoordP', 'NumP']);
        const hasNominalHead = children.some((c) => nominalHeadCats.has(c.category));
        if (hasNominalHead && !nominalHeadCats.has(last.category)) {
          hasViolation = true;
          violationReason =
            'Head-final NP violation (*): Modifiers (Det, AdjP, RelP) must sit to the LEFT of the Korean head noun.';
        }
      }
    }

    // Check NPI licensing for 밖에 (ONLY_NPI) at every clause boundary
    if (
      node.category === 'S' ||
      node.category === 'TP' ||
      node.category === 'RelP'
    ) {
      let hasClauseMateNpi = false;
      function scanNpi(cur: SyntaxNode) {
        if (hasClauseMateNpi) return;
        if (cur.particleKey === 'ONLY_NPI' || cur.korean === '밖에') {
          hasClauseMateNpi = true;
          return;
        }
        for (const ch of cur.children ?? []) {
          if (
            ch.category === 'RelP' ||
            ch.category === 'SubP' ||
            ch.category === 'QuotP' ||
            ch.category === 'S'
          ) {
            continue;
          }
          scanNpi(ch);
        }
      }
      scanNpi(node);
      if (hasClauseMateNpi && !clauseHasNegation(node)) {
        hasViolation = true;
        violationReason =
          'NPI licensing violation (*): 밖에 ("nothing but") requires clause-mate negation (안 / 못 / -지 않다 / 없다) in the same clause.';
      }
    }

    for (const child of children) {
      walk(child);
    }
  }

  walk(root);

  if (hasViolation) {
    return { status: 'ungrammatical', message: violationReason };
  }
  if (hasScrambling) {
    return { status: 'scrambled', message: scrambleReason };
  }
  return {
    status: 'canonical',
    message: 'Canonical head-final Korean SOV structure.',
  };
}

/**
 * Linearizes a syntax tree left-to-right into a live Korean sentence,
 * dynamically resolving batchim-sensitive particles (은/는, 이/가, 을/를, 으로/로, 과/와, 이에요/예요).
 */
export function linearizeTree(root: SyntaxNode): LinearizedSentence {
  const segments: SurfaceSegment[] = [];

  function traverse(node: SyntaxNode) {
    const children = node.children;
    if (!children || children.length === 0) {
      const info = getCategoryInfo(node.category);
      const prevKorean = segments.length > 0 ? segments[segments.length - 1].korean : '';
      let korean = node.korean ?? '';
      let romanization = node.romanization ?? '';
      let gloss = node.gloss ?? node.category;
      let particleRule: string | undefined;

      if (node.particleKey) {
        const resolved = selectParticle(prevKorean || '사과', node.particleKey);
        korean = resolved.korean;
        romanization = resolved.romanization;
        gloss = node.gloss || resolved.gloss;
        particleRule = resolved.rule;
      }

      const attachLeft = Boolean(
        node.attachLeft ||
          node.particleKey ||
          node.category === 'K' ||
          node.category === 'P' ||
          node.category === 'Delim' ||
          node.category === 'Cop'
      );

      if (korean) {
        segments.push({
          nodeId: node.id,
          korean,
          romanization,
          gloss,
          category: node.category,
          family: info.family,
          attachLeft,
          particleRule,
        });
      }
      return;
    }

    for (const child of children) {
      traverse(child);
    }
  }

  traverse(root);

  let korean = '';
  let romanization = '';
  let gloss = '';

  segments.forEach((seg, idx) => {
    if (idx === 0) {
      korean = seg.korean;
      romanization = seg.romanization;
      gloss = seg.gloss;
    } else if (seg.attachLeft) {
      korean += seg.korean;
      romanization += seg.romanization ? `-${seg.romanization}` : '';
      gloss += `-${seg.gloss}`;
    } else {
      korean += ` ${seg.korean}`;
      romanization += seg.romanization ? ` ${seg.romanization}` : '';
      gloss += ` ${seg.gloss}`;
    }
  });

  return {
    korean,
    romanization,
    gloss,
    segments,
    grammaticality: assessGrammaticality(root),
  };
}

/**
 * Returns the surface Korean string yielded by any subtree.
 */
export function getSubtreeYield(
  node: SyntaxNode,
  resolvedMap?: Map<string, SurfaceSegment>
): { korean: string; gloss: string } {
  const segs: SurfaceSegment[] = [];
  function collect(n: SyntaxNode) {
    if (!n.children || n.children.length === 0) {
      const resolved = resolvedMap?.get(n.id);
      if (resolved) {
        segs.push(resolved);
      } else if (n.korean) {
        segs.push({
          nodeId: n.id,
          korean: n.korean,
          romanization: n.romanization ?? '',
          gloss: n.gloss ?? n.category,
          category: n.category,
          family: getCategoryInfo(n.category).family,
          attachLeft: Boolean(n.attachLeft || n.particleKey),
        });
      }
      return;
    }
    n.children.forEach(collect);
  }
  collect(node);

  let korean = '';
  let gloss = '';
  segs.forEach((seg, i) => {
    if (i === 0) {
      korean = seg.korean;
      gloss = seg.gloss;
    } else if (seg.attachLeft) {
      korean += seg.korean;
      gloss += `-${seg.gloss}`;
    } else {
      korean += ` ${seg.korean}`;
      gloss += ` ${seg.gloss}`;
    }
  });
  return { korean, gloss };
}

/**
 * Computes a clean, collision-free hierarchical tree layout with S at top
 * and children fanning cleanly downward, then applies any user-dragged offsets.
 */
export function computeTreeLayout(
  root: SyntaxNode,
  options?: {
    horizontalGap?: number;
    verticalGap?: number;
    canonicalKoreanRoot?: SyntaxNode;
    englishMode?: boolean;
  }
): TreeLayout {
  const horizontalGap = options?.horizontalGap ?? 26;
  const verticalGap = options?.verticalGap ?? 108;

  const linearized = linearizeTree(options?.canonicalKoreanRoot ?? root);
  const segMap = new Map<string, SurfaceSegment>();
  linearized.segments.forEach((s) => segMap.set(s.nodeId, s));

  const nodeDims = new Map<string, { width: number; height: number }>();
  const subtreeWidths = new Map<string, number>();

  const layoutLang: 'ko' | 'en' = options?.englishMode ? 'en' : 'ko';

  function measure(node: SyntaxNode): number {
    const isTerminal = !node.children || node.children.length === 0;
    const resolved = segMap.get(node.id);
    const displayKorean = resolved?.korean ?? node.korean ?? '';
    const roleLen = (node.role ?? '').length;
    const enLen = (node.english ?? node.gloss ?? '').replace(/\s*\([^)]*\)/g, '').length;
    const isCovertCase =
      layoutLang === 'en' &&
      node.category === 'K' &&
      (node.particleKey === 'NOM' ||
        node.particleKey === 'ACC' ||
        node.particleKey === 'NOM_HON');
    const localized = getLocalizedCategoryDisplay(node.category, layoutLang, {
      isCovertCase,
      particleKey: node.particleKey,
    });
    const labelLen = localized.labelWithShort.length;

    const width = isTerminal
      ? layoutLang === 'en'
        ? Math.max(
            116,
            Math.min(
              196,
              Math.max(labelLen * 6.3 + 22, displayKorean.length * 12 + 30, enLen * 7.6 + 30)
            )
          )
        : Math.max(
            114,
            Math.min(
              192,
              Math.max(labelLen * 6.3 + 22, displayKorean.length * 15 + 36)
            )
          )
      : Math.max(
          136,
          Math.min(226, Math.max(labelLen * 6.7 + 24, roleLen * 6.6 + 32))
        );
    const height = isTerminal ? 80 : 60;
    nodeDims.set(node.id, { width, height });

    if (isTerminal || !node.children) {
      subtreeWidths.set(node.id, width);
      return width;
    }

    const childWidths = node.children.map(measure);
    const totalChildrenWidth =
      childWidths.reduce((a, b) => a + b, 0) +
      Math.max(0, childWidths.length - 1) * horizontalGap;

    const finalWidth = Math.max(width, totalChildrenWidth);
    subtreeWidths.set(node.id, finalWidth);
    return finalWidth;
  }

  measure(root);

  const layoutNodes: LayoutNode[] = [];
  const nodePosMap = new Map<string, LayoutNode>();

  function place(
    node: SyntaxNode,
    leftX: number,
    depth: number,
    parentId: string | null
  ) {
    const subW = subtreeWidths.get(node.id) ?? 110;
    const dim = nodeDims.get(node.id) ?? { width: 110, height: 60 };
    const baseX = leftX + subW / 2;
    const baseY = 56 + depth * verticalGap;

    const x = baseX + (node.offsetX ?? 0);
    const y = baseY + (node.offsetY ?? 0);

    const resolved = segMap.get(node.id);
    const yld = getSubtreeYield(node, segMap);

    const ln: LayoutNode = {
      id: node.id,
      node,
      x,
      y,
      width: dim.width,
      height: dim.height,
      depth,
      parentId,
      yieldKorean: yld.korean,
      resolvedKorean: resolved?.korean,
      resolvedGloss: resolved?.gloss,
      particleRule: resolved?.particleRule,
    };

    layoutNodes.push(ln);
    nodePosMap.set(node.id, ln);

    if (node.children && node.children.length > 0) {
      const childWidths = node.children.map((c) => subtreeWidths.get(c.id) ?? 110);
      const totalChildrenW =
        childWidths.reduce((a, b) => a + b, 0) +
        (childWidths.length - 1) * horizontalGap;
      let cursorX = leftX + (subW - totalChildrenW) / 2;

      for (let i = 0; i < node.children.length; i++) {
        const child = node.children[i];
        place(child, cursorX, depth + 1, node.id);
        cursorX += childWidths[i] + horizontalGap;
      }
    }
  }

  place(root, 40, 0, null);

  const layoutEdges: LayoutEdge[] = [];
  for (const ln of layoutNodes) {
    if (ln.parentId) {
      const parent = nodePosMap.get(ln.parentId);
      if (parent) {
        layoutEdges.push({
          id: `${parent.id}->${ln.id}`,
          fromId: parent.id,
          toId: ln.id,
          fromX: parent.x,
          fromY: parent.y + parent.height / 2,
          toX: ln.x,
          toY: ln.y - ln.height / 2,
          family: getCategoryInfo(ln.node.category).family,
        });
      }
    }
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const ln of layoutNodes) {
    minX = Math.min(minX, ln.x - ln.width / 2);
    maxX = Math.max(maxX, ln.x + ln.width / 2);
    minY = Math.min(minY, ln.y - ln.height / 2);
    maxY = Math.max(maxY, ln.y + ln.height / 2);
  }

  if (!isFinite(minX)) {
    minX = 0;
    maxX = 600;
    minY = 0;
    maxY = 400;
  }

  return {
    nodes: layoutNodes,
    edges: layoutEdges,
    bounds: {
      minX: minX - 24,
      maxX: maxX + 24,
      minY: minY - 18,
      maxY: maxY + 28,
      width: maxX - minX + 48,
      height: maxY - minY + 46,
    },
  };
}

/**
 * Generates a rich, context-aware linguistic explanation for any clicked node.
 */
export function explainNodeInContext(
  root: SyntaxNode,
  nodeId: string,
  lang: 'ko' | 'en' = 'ko'
): ContextualExplanation | null {
  const node = findNode(root, nodeId);
  if (!node) return null;

  const info = getCategoryInfo(node.category);
  const localized = getLocalizedCategoryDisplay(node.category, lang, {
    isCovertCase:
      lang === 'en' &&
      node.category === 'K' &&
      (node.particleKey === 'NOM' ||
        node.particleKey === 'ACC' ||
        node.particleKey === 'NOM_HON'),
    particleKey: node.particleKey,
  });
  const linearized = linearizeTree(root);
  const segMap = new Map<string, SurfaceSegment>();
  linearized.segments.forEach((s) => segMap.set(s.nodeId, s));

  const yld = getSubtreeYield(node, segMap);
  const parentInfo = findParent(root, nodeId);
  const resolvedSeg = segMap.get(node.id);

  let whyHere = node.customNote ?? '';
  if (!whyHere) {
    if (!parentInfo) {
      whyHere =
        lang === 'en'
          ? `This is the root ${localized.labelWithShort} uniting the English SVO structure with its Korean SOV mirror ("${yld.korean}").`
          : `This is the root ${localized.labelWithShort} of your tree. Every phrase below threads back up here, uniting into "${yld.korean}".`;
    } else {
      const parentLoc = getLocalizedCategoryDisplay(parentInfo.parent.category, lang);
      const siblingCount = parentInfo.parent.children?.length ?? 1;
      const posLabel =
        parentInfo.index === siblingCount - 1
          ? 'rightmost (head-final)'
          : parentInfo.index === 0
            ? 'leftmost'
            : `position ${parentInfo.index + 1} of ${siblingCount}`;

      if (node.category === 'VP') {
        whyHere =
          lang === 'en'
            ? `Acting as the predicate core inside ${parentLoc.labelWithShort}, this English Verb Phrase (VP) is head-initial (Verb before Object/PP), mirroring Korean "${yld.korean}" where the verb closes the phrase on the right.`
            : `Acting as the predicate core inside ${parentLoc.labelWithShort}, this Verb Phrase (VP) yields "${yld.korean}". Because Korean is strictly head-final, all objects, locations, and adverbs branch to the LEFT while the inflected verb closes the phrase on the right.`;
      } else if (node.category === 'NP') {
        whyHere =
          lang === 'en'
            ? `This Noun Phrase (NP) sits inside ${parentLoc.labelWithShort} (Korean "${yld.korean}"). English places determiners/adjectives before the noun and PPs/relative clauses after it, whereas Korean stacks every modifier to the left.`
            : `This Noun Phrase (NP) sits in the ${posLabel} slot of ${parentLoc.labelWithShort}, contributing "${yld.korean}". Any modifier you add (determiners, adjectives, possessives, or full adnominal clauses) expands to the left of the head noun.`;
      } else if (node.category === 'KP') {
        whyHere =
          lang === 'en'
            ? `In English, this Argument Phrase (${localized.shortCode}) gets its grammatical role${node.role ? ` (${node.role})` : ''} from word-order position (Ø case marker), whereas Korean marks "${yld.korean}" overtly with a case particle.`
            : `This Case Phrase (KP) pairs an NP with its structural particle inside ${parentLoc.labelWithShort}, producing "${yld.korean}". Because the particle explicitly tags its grammatical role${node.role ? ` (${node.role})` : ''}, Korean lets this phrase move earlier for emphasis without confusing who did what.`;
      } else if (node.category === 'RelP') {
        whyHere =
          lang === 'en'
            ? `This English Relative Clause (CP) follows the head noun it modifies inside ${parentLoc.labelWithShort}, mirroring Korean's pre-nominal Adnominal Clause ("${yld.korean}") which sits strictly before the noun.`
            : `This embedded Adnominal Clause (RelP) modifies the head noun immediately to its right inside ${parentLoc.labelWithShort}. Unlike English ("the book that I bought"), Korean folds the entire modifying clause "${yld.korean}" in front of the noun.`;
      } else if (node.category === 'PP') {
        whyHere =
          lang === 'en'
            ? `This English Prepositional Phrase (PP) places the Preposition (P) BEFORE its NP object inside ${parentLoc.labelWithShort}—the exact mirror of Korean's Postpositional Phrase ("${yld.korean}") where the postposition attaches on the right.`
            : `This Postpositional Phrase (PP) anchors space, recipient, instrument, or comparison ("${yld.korean}") inside ${parentLoc.labelWithShort}. Notice the relational marker attaches to the RIGHT edge of its noun—and outer delimiters (만, 은/는, 도) can stack even further right!`;
      } else if (node.category === 'DelimP') {
        whyHere =
          lang === 'en'
            ? `This English Focus Adverb Phrase (FocP) places focus markers ("only", "even", "as for") BEFORE the phrase inside ${parentLoc.labelWithShort}, mirroring Korean's right-attached Delimiter Phrase ("${yld.korean}").`
            : `This Delimiter Phrase (DelimP) wraps its left sister in an information-structure particle, producing "${yld.korean}". Open the Particles tab to inspect or stack Postposition → Case → Delimiter layers.`;
      } else if (node.category === 'SubP') {
        whyHere =
          lang === 'en'
            ? `This English Subordinate Clause (CP) places its conjunction ("although", "because", "if") at the LEFT edge inside ${parentLoc.labelWithShort}, mirroring Korean's clause-final conjunctive ending ("${yld.korean}").`
            : `This Conjunctive Clause (SubP) ("${yld.korean}") precedes the main clause inside ${parentLoc.labelWithShort}. Its clause-final conjunctive ending determines attachment height (vP vs. TP vs. CP) and which tense/mood rules apply.`;
      } else if (resolvedSeg?.particleRule) {
        whyHere =
          lang === 'en'
            ? `In English, this ${localized.labelWithShort} corresponds to Korean's right-attached morpheme inside ${parentLoc.labelWithShort} (${node.role ?? localized.fullName}).`
            : `Attached to the right edge inside ${parentLoc.labelWithShort}, this ${localized.labelWithShort} labels the constituent's grammatical or information-structure role (${node.role ?? localized.fullName}).`;
      } else {
        whyHere = `Inside ${parentLoc.labelWithShort}, this ${localized.labelWithShort} corresponds to "${yld.korean}".`;
      }
    }
  }

  let wordOrderNote: string | undefined;
  if (linearized.grammaticality.status !== 'canonical') {
    wordOrderNote = linearized.grammaticality.message;
  }

  const showRoleSuffix =
    Boolean(node.role) &&
    node.role!.trim().toLowerCase() !== localized.fullName.trim().toLowerCase();

  return {
    title: showRoleSuffix ? `${localized.labelWithShort} — ${node.role}` : localized.labelWithShort,
    koreanTitle: info.koreanName,
    category: node.category,
    family: info.family,
    psr: localized.psr,
    yieldKorean: yld.korean,
    yieldGloss: yld.gloss,
    whyHere,
    particleDetail: resolvedSeg?.particleRule,
    wordOrderNote,
    englishContrast: info.englishContrast,
    deepLinguistics: info.deepExplanation,
  };
}

/**
 * Lists authentic Korean syntactic expansions available to grow a selected node bigger.
 */
export function getAvailableExpansions(node: SyntaxNode): ExpansionOption[] {
  switch (node.category) {
    case 'S':
    case 'TP':
      return [
        {
          id: 's-add-topic',
          label: 'Add Topic Frame (TopP)',
          koreanPreview: '오늘은 ...',
          ruleFormula: 'S → TopP + S',
          description: 'Place a discourse topic ("As for today...") at the left periphery.',
          category: 'TopP',
          family: 'nominal',
        },
        {
          id: 's-add-sub-contrast',
          label: 'Add Contrast Clause (-지만)',
          koreanPreview: '바쁘지만 ...',
          ruleFormula: 'S → SubP(-지만) + S',
          description: 'Attach a full subordinate clause ("Although busy, ...") before the main clause.',
          category: 'SubP',
          family: 'modifier',
        },
        {
          id: 's-add-sub-cause',
          label: 'Add Cause Clause (-아서/어서)',
          koreanPreview: '시간이 있어서 ...',
          ruleFormula: 'S → SubP(-어서) + S',
          description: 'Add a causal subordinate clause ("Because there is time, ...") to build a complex sentence.',
          category: 'SubP',
          family: 'modifier',
        },
        {
          id: 's-add-sub-cond',
          label: 'Add Condition Clause (-(으)면)',
          koreanPreview: '비가 오면 ...',
          ruleFormula: 'S → SubP(-(으)면) + S',
          description: 'Prepend a conditional "if/when" clause to the sentence spine.',
          category: 'SubP',
          family: 'modifier',
        },
        {
          id: 's-add-time-adv',
          label: 'Add Time Adverb (AdvP)',
          koreanPreview: '어제 ...',
          ruleFormula: 'S → AdvP + ...',
          description: 'Anchor the entire sentence in time with a sentential temporal adverb.',
          category: 'AdvP',
          family: 'modifier',
        },
      ];

    case 'NP':
      return [
        {
          id: 'np-add-adj',
          label: 'Add Adnominal Adjective (AdjP)',
          koreanPreview: '흥미로운 + N',
          ruleFormula: 'NP → AdjP + NP',
          description: 'Modify the noun on its left with an -(으)ㄴ descriptive adjective.',
          category: 'AdjP',
          family: 'modifier',
        },
        {
          id: 'np-add-det',
          label: 'Add Demonstrative (Det)',
          koreanPreview: '그 + N',
          ruleFormula: 'NP → Det + NP',
          description: 'Add a Korean demonstrative (이 / 그 / 저) to pinpoint the referent.',
          category: 'Det',
          family: 'modifier',
        },
        {
          id: 'np-add-rel',
          label: 'Embed Relative Clause (RelP)',
          koreanPreview: '내가 어제 산 + N',
          ruleFormula: 'NP → RelP + NP',
          description: 'Recursively embed an entire modifying sentence to the left of this noun!',
          category: 'RelP',
          family: 'modifier',
        },
        {
          id: 'np-add-poss',
          label: 'Add Possessive Modifier (NP + 의)',
          koreanPreview: '친구의 + N',
          ruleFormula: 'NP → KP(의) + NP',
          description: 'Add a genitive possessor ("a friend\'s...") before the head noun.',
          category: 'KP',
          family: 'particle',
        },
        {
          id: 'np-add-coord',
          label: 'Coordinate Another Noun (와/과)',
          koreanPreview: 'N + 와/과 커피',
          ruleFormula: 'NP → NP + Conj(와/과) + NP',
          description: 'Link a second noun with automatic 와/과 batchim agreement.',
          category: 'CoordP',
          family: 'nominal',
        },
        {
          id: 'np-add-num',
          label: 'Add Numeral Classifier (NumP)',
          koreanPreview: '두 권의 + N',
          ruleFormula: 'NP → NumP + NP',
          description: 'Quantify the noun with a Korean number + classifier.',
          category: 'NumP',
          family: 'nominal',
        },
      ];

    case 'VP':
      return [
        {
          id: 'vp-add-obj',
          label: 'Add Direct Object (KP 을/를)',
          koreanPreview: '커피를 + V',
          ruleFormula: 'VP → KP(ACC) + VP',
          description: 'Insert an accusative direct object with automatic 을/를 particle selection.',
          category: 'KP',
          family: 'particle',
        },
        {
          id: 'vp-add-loc',
          label: 'Add Action Location (PP 에서)',
          koreanPreview: '도서관에서 + V',
          ruleFormula: 'VP → PP(에서) + VP',
          description: 'Specify where the action unfolds using the dynamic locative postposition 에서.',
          category: 'PP',
          family: 'particle',
        },
        {
          id: 'vp-add-dat',
          label: 'Add Recipient (PP 에게)',
          koreanPreview: '친구에게 + V',
          ruleFormula: 'VP → PP(에게) + VP',
          description: 'Add an animate indirect object / recipient ("to a friend") before the verb.',
          category: 'PP',
          family: 'particle',
        },
        {
          id: 'vp-add-inst',
          label: 'Add Instrument / Method (PP 으로/로)',
          koreanPreview: '지하철로 + V',
          ruleFormula: 'VP → PP((으)로) + VP',
          description: 'Add means or direction with automatic 으로/로 (and ㄹ-batchim) harmony.',
          category: 'PP',
          family: 'particle',
        },
        {
          id: 'vp-add-adv',
          label: 'Add Manner Adverb (AdvP)',
          koreanPreview: '조용히 + V',
          ruleFormula: 'VP → AdvP + VP',
          description: 'Describe how the action happens right before the predicate head.',
          category: 'AdvP',
          family: 'modifier',
        },
        {
          id: 'vp-add-neg',
          label: 'Add Short Negation (NegP 안)',
          koreanPreview: '안 + V',
          ruleFormula: 'VP → Neg(안) + V',
          description: 'Insert volitional pre-verbal negation immediately before the verb.',
          category: 'NegP',
          family: 'predicate',
        },
        {
          id: 'vp-add-aux-want',
          label: 'Wrap Desire Auxiliary (-고 싶어요)',
          koreanPreview: 'V-고 싶어요',
          ruleFormula: 'VP → AuxP(V-고 싶어요)',
          description: 'Add a right-branching auxiliary layer expressing "want to...".',
          category: 'AuxP',
          family: 'predicate',
        },
      ];

    case 'KP':
    case 'PP':
    case 'TopP':
    case 'DelimP':
      return [
        {
          id: 'kp-expand-inner-adj',
          label: 'Expand Inner Noun with Adjective',
          koreanPreview: '새로운 + NP',
          ruleFormula: 'NP → AdjP + NP',
          description: 'Grow the Noun Phrase inside this case/postpositional phrase.',
          category: 'AdjP',
          family: 'modifier',
        },
        {
          id: 'kp-expand-inner-rel',
          label: 'Embed Relative Clause on Inner Noun',
          koreanPreview: '내가 좋아하는 + NP',
          ruleFormula: 'NP → RelP + NP',
          description: 'Attach a full modifying relative clause to the noun inside this phrase.',
          category: 'RelP',
          family: 'modifier',
        },
      ];

    case 'AdjP':
      return [
        {
          id: 'adjp-add-deg',
          label: 'Add Degree Adverb (AdvP)',
          koreanPreview: '아주 + Adj',
          ruleFormula: 'AdjP → AdvP + Adj',
          description: 'Intensify the adjective with a degree adverb ("very / much more").',
          category: 'AdvP',
          family: 'modifier',
        },
        {
          id: 'adjp-add-comp',
          label: 'Add Comparison Phrase (PP 보다)',
          koreanPreview: '어제보다 + Adj',
          ruleFormula: 'AdjP → PP(보다) + Adj',
          description: 'Compare against a standard using the postposition 보다 ("than").',
          category: 'PP',
          family: 'particle',
        },
      ];

    default:
      return [];
  }
}

/**
 * Applies a chosen expansion rule immutably and returns the new tree + newly created node ID.
 */
export function applyExpansion(
  root: SyntaxNode,
  targetId: string,
  expansionId: string
): { tree: SyntaxNode; newNodeId: string } {
  const cloned = cloneTree(root);
  const target = findNode(cloned, targetId);
  if (!target) return { tree: cloned, newNodeId: targetId };

  let newNodeId = targetId;

  const insertBeforeRightmost = (parent: SyntaxNode, child: SyntaxNode) => {
    parent.children = parent.children ? [...parent.children] : [];
    if (parent.children.length === 0) {
      parent.children.push(child);
    } else {
      parent.children.splice(parent.children.length - 1, 0, child);
    }
  };

  const prependChild = (parent: SyntaxNode, child: SyntaxNode) => {
    parent.children = parent.children ? [child, ...parent.children] : [child];
  };

  // For KP/PP/TopP/DelimP helper expansions, walk down nested shells to the inner NP child
  if (expansionId === 'kp-expand-inner-adj' || expansionId === 'kp-expand-inner-rel') {
    let cur: SyntaxNode | undefined = target;
    let innerNp: SyntaxNode | undefined;
    let guard = 0;
    while (cur && guard < 8) {
      guard += 1;
      const npChild = cur.children?.find((c) => c.category === 'NP');
      if (npChild) {
        innerNp = npChild;
        break;
      }
      cur = cur.children?.find((c) =>
        ['KP', 'PP', 'TopP', 'DelimP'].includes(c.category)
      );
    }
    if (innerNp) {
      return applyExpansion(
        cloned,
        innerNp.id,
        expansionId === 'kp-expand-inner-adj' ? 'np-add-adj' : 'np-add-rel'
      );
    }
    return { tree: cloned, newNodeId: targetId };
  }

  switch (expansionId) {
    case 's-add-topic': {
      const topId = createNodeId('top');
      newNodeId = topId;
      prependChild(target, {
        id: topId,
        category: 'TopP',
        role: 'Topic Frame',
        children: [
          {
            id: createNodeId('np'),
            category: 'NP',
            children: [
              {
                id: createNodeId('n'),
                category: 'N',
                korean: '오늘',
                romanization: 'oneul',
                gloss: 'today',
                english: 'today',
              },
            ],
          },
          {
            id: createNodeId('k'),
            category: 'K',
            role: 'Topic',
            particleKey: 'TOP',
            attachLeft: true,
          },
        ],
      });
      break;
    }

    case 's-add-sub-contrast': {
      const subId = createNodeId('sub');
      newNodeId = subId;
      prependChild(target, {
        id: subId,
        category: 'SubP',
        role: 'Contrast Clause',
        children: [
          {
            id: createNodeId('s-sub'),
            category: 'S',
            role: 'Embedded Clause',
            children: [
              {
                id: createNodeId('vp-sub'),
                category: 'VP',
                children: [
                  {
                    id: createNodeId('adj-sub'),
                    category: 'Adj',
                    korean: '바쁘',
                    romanization: 'bappeu',
                    gloss: 'busy',
                    english: 'busy',
                  },
                ],
              },
            ],
          },
          {
            id: createNodeId('conj'),
            category: 'Conj',
            role: 'Contrast',
            korean: '지만',
            romanization: 'jiman',
            gloss: 'but',
            english: 'although / but',
            attachLeft: true,
          },
        ],
      });
      break;
    }

    case 's-add-sub-cause': {
      const subId = createNodeId('sub');
      newNodeId = subId;
      prependChild(target, {
        id: subId,
        category: 'SubP',
        role: 'Cause Clause',
        children: [
          {
            id: createNodeId('s-sub'),
            category: 'S',
            role: 'Embedded Clause',
            children: [
              {
                id: createNodeId('kp-sub'),
                category: 'KP',
                role: 'Subject',
                children: [
                  {
                    id: createNodeId('np-sub'),
                    category: 'NP',
                    children: [
                      {
                        id: createNodeId('n-sub'),
                        category: 'N',
                        korean: '시간',
                        romanization: 'sigan',
                        gloss: 'time',
                        english: 'time',
                      },
                    ],
                  },
                  {
                    id: createNodeId('k-sub'),
                    category: 'K',
                    role: 'Nominative',
                    particleKey: 'NOM',
                    attachLeft: true,
                  },
                ],
              },
              {
                id: createNodeId('vp-sub'),
                category: 'VP',
                children: [
                  {
                    id: createNodeId('v-sub'),
                    category: 'V',
                    korean: '있',
                    romanization: 'it',
                    gloss: 'exist',
                    english: 'have / exist',
                  },
                ],
              },
            ],
          },
          {
            id: createNodeId('conj'),
            category: 'Conj',
            role: 'Reason',
            korean: '어서',
            romanization: 'eoseo',
            gloss: 'because',
            english: 'because',
            attachLeft: true,
          },
        ],
      });
      break;
    }

    case 's-add-sub-cond': {
      const subId = createNodeId('sub');
      newNodeId = subId;
      prependChild(target, {
        id: subId,
        category: 'SubP',
        role: 'Condition Clause',
        children: [
          {
            id: createNodeId('s-sub'),
            category: 'S',
            role: 'Embedded Clause',
            children: [
              {
                id: createNodeId('kp-sub'),
                category: 'KP',
                role: 'Subject',
                children: [
                  {
                    id: createNodeId('np-sub'),
                    category: 'NP',
                    children: [
                      {
                        id: createNodeId('n-sub'),
                        category: 'N',
                        korean: '비',
                        romanization: 'bi',
                        gloss: 'rain',
                        english: 'rain',
                      },
                    ],
                  },
                  {
                    id: createNodeId('k-sub'),
                    category: 'K',
                    role: 'Nominative',
                    particleKey: 'NOM',
                    attachLeft: true,
                  },
                ],
              },
              {
                id: createNodeId('vp-sub'),
                category: 'VP',
                children: [
                  {
                    id: createNodeId('v-sub'),
                    category: 'V',
                    korean: '오',
                    romanization: 'o',
                    gloss: 'come',
                    english: 'come / fall',
                  },
                ],
              },
            ],
          },
          {
            id: createNodeId('conj'),
            category: 'Conj',
            role: 'Conditional',
            korean: '면',
            romanization: 'myeon',
            gloss: 'if',
            english: 'if',
            attachLeft: true,
          },
        ],
      });
      break;
    }

    case 's-add-time-adv': {
      const advId = createNodeId('advp');
      newNodeId = advId;
      prependChild(target, {
        id: advId,
        category: 'AdvP',
        role: 'Time',
        children: [
          {
            id: createNodeId('adv'),
            category: 'Adv',
            korean: '어제',
            romanization: 'eoje',
            gloss: 'yesterday',
            english: 'yesterday',
          },
        ],
      });
      break;
    }

    case 'np-add-adj': {
      const adjId = createNodeId('adjp');
      newNodeId = adjId;
      insertBeforeRightmost(target, {
        id: adjId,
        category: 'AdjP',
        role: 'Modifier',
        children: [
          {
            id: createNodeId('adj'),
            category: 'Adj',
            korean: '흥미로운',
            romanization: 'heungmiroun',
            gloss: 'interesting-ADN',
            english: 'interesting',
          },
        ],
      });
      break;
    }

    case 'np-add-det': {
      const detId = createNodeId('det');
      newNodeId = detId;
      prependChild(target, {
        id: detId,
        category: 'Det',
        role: 'Demonstrative',
        korean: '그',
        romanization: 'geu',
        gloss: 'that',
        english: 'that',
      });
      break;
    }

    case 'np-add-rel': {
      const relId = createNodeId('relp');
      newNodeId = relId;
      prependChild(target, {
        id: relId,
        category: 'RelP',
        role: 'Relative Clause',
        children: [
          {
            id: createNodeId('kp-rel'),
            category: 'KP',
            role: 'Rel. Subject',
            children: [
              {
                id: createNodeId('np-rel'),
                category: 'NP',
                children: [
                  {
                    id: createNodeId('pron-rel'),
                    category: 'Pron',
                    korean: '내',
                    romanization: 'nae',
                    gloss: 'I',
                    english: 'I',
                  },
                ],
              },
              {
                id: createNodeId('k-rel'),
                category: 'K',
                particleKey: 'NOM',
                attachLeft: true,
              },
            ],
          },
          {
            id: createNodeId('advp-rel'),
            category: 'AdvP',
            role: 'Time',
            children: [
              {
                id: createNodeId('adv-rel'),
                category: 'Adv',
                korean: '어제',
                romanization: 'eoje',
                gloss: 'yesterday',
                english: 'yesterday',
              },
            ],
          },
          {
            id: createNodeId('v-rel'),
            category: 'V',
            role: 'Adnominal Verb',
            korean: '산',
            romanization: 'san',
            gloss: 'buy-PST.ADN',
            english: 'bought',
          },
        ],
      });
      break;
    }

    case 'np-add-poss': {
      const possId = createNodeId('poss');
      newNodeId = possId;
      prependChild(target, {
        id: possId,
        category: 'KP',
        role: 'Possessive',
        children: [
          {
            id: createNodeId('np-poss'),
            category: 'NP',
            children: [
              {
                id: createNodeId('n-poss'),
                category: 'N',
                korean: '친구',
                romanization: 'chingu',
                gloss: 'friend',
                english: 'friend',
              },
            ],
          },
          {
            id: createNodeId('k-poss'),
            category: 'K',
            role: 'Genitive',
            particleKey: 'GEN',
            attachLeft: true,
          },
        ],
      });
      break;
    }

    case 'np-add-coord': {
      const coordId = createNodeId('coord');
      newNodeId = coordId;
      const existingChildren = target.children ? [...target.children] : [];
      target.children = [
        {
          id: coordId,
          category: 'CoordP',
          role: 'Coordinated NP',
          children: [
            {
              id: createNodeId('np-c1'),
              category: 'NP',
              role: 'Conjunct 1',
              children: existingChildren,
            },
            {
              id: createNodeId('conj-c'),
              category: 'Conj',
              role: 'And',
              particleKey: 'COM',
              attachLeft: true,
            },
            {
              id: createNodeId('np-c2'),
              category: 'NP',
              role: 'Conjunct 2',
              children: [
                {
                  id: createNodeId('n-c2'),
                  category: 'N',
                  korean: '커피',
                  romanization: 'keopi',
                  gloss: 'coffee',
                  english: 'coffee',
                },
              ],
            },
          ],
        },
      ];
      break;
    }

    case 'np-add-num': {
      const numId = createNodeId('nump');
      newNodeId = numId;
      insertBeforeRightmost(target, {
        id: numId,
        category: 'NumP',
        role: 'Quantifier',
        children: [
          {
            id: createNodeId('num'),
            category: 'Num',
            korean: '두 권의',
            romanization: 'du gwon-ui',
            gloss: 'two CL.book-GEN',
            english: 'two (books of)',
          },
        ],
      });
      break;
    }

    case 'vp-add-obj': {
      const objId = createNodeId('obj');
      newNodeId = objId;
      insertBeforeRightmost(target, {
        id: objId,
        category: 'KP',
        role: 'Direct Object',
        children: [
          {
            id: createNodeId('np-obj'),
            category: 'NP',
            children: [
              {
                id: createNodeId('n-obj'),
                category: 'N',
                korean: '커피',
                romanization: 'keopi',
                gloss: 'coffee',
                english: 'coffee',
              },
            ],
          },
          {
            id: createNodeId('k-obj'),
            category: 'K',
            role: 'Accusative',
            particleKey: 'ACC',
            attachLeft: true,
          },
        ],
      });
      break;
    }

    case 'vp-add-loc': {
      const locId = createNodeId('loc');
      newNodeId = locId;
      prependChild(target, {
        id: locId,
        category: 'PP',
        role: 'Location',
        children: [
          {
            id: createNodeId('np-loc'),
            category: 'NP',
            children: [
              {
                id: createNodeId('n-loc'),
                category: 'N',
                korean: '도서관',
                romanization: 'doseogwan',
                gloss: 'library',
                english: 'library',
              },
            ],
          },
          {
            id: createNodeId('p-loc'),
            category: 'P',
            role: 'Action Locative',
            particleKey: 'LOC_IN',
            attachLeft: true,
          },
        ],
      });
      break;
    }

    case 'vp-add-dat': {
      const datId = createNodeId('dat');
      newNodeId = datId;
      prependChild(target, {
        id: datId,
        category: 'PP',
        role: 'Recipient',
        children: [
          {
            id: createNodeId('np-dat'),
            category: 'NP',
            children: [
              {
                id: createNodeId('n-dat'),
                category: 'N',
                korean: '친구',
                romanization: 'chingu',
                gloss: 'friend',
                english: 'friend',
              },
            ],
          },
          {
            id: createNodeId('p-dat'),
            category: 'P',
            role: 'Dative',
            particleKey: 'DAT',
            attachLeft: true,
          },
        ],
      });
      break;
    }

    case 'vp-add-inst': {
      const instId = createNodeId('inst');
      newNodeId = instId;
      prependChild(target, {
        id: instId,
        category: 'PP',
        role: 'Instrument',
        children: [
          {
            id: createNodeId('np-inst'),
            category: 'NP',
            children: [
              {
                id: createNodeId('n-inst'),
                category: 'N',
                korean: '지하철',
                romanization: 'jihacheol',
                gloss: 'subway',
                english: 'subway',
              },
            ],
          },
          {
            id: createNodeId('p-inst'),
            category: 'P',
            role: 'Instrumental',
            particleKey: 'INST',
            attachLeft: true,
          },
        ],
      });
      break;
    }

    case 'vp-add-adv': {
      const advId = createNodeId('advp');
      newNodeId = advId;
      insertBeforeRightmost(target, {
        id: advId,
        category: 'AdvP',
        role: 'Manner',
        children: [
          {
            id: createNodeId('adv'),
            category: 'Adv',
            korean: '조용히',
            romanization: 'joyonghi',
            gloss: 'quietly',
            english: 'quietly',
          },
        ],
      });
      break;
    }

    case 'vp-add-neg': {
      const negId = createNodeId('negp');
      newNodeId = negId;
      insertBeforeRightmost(target, {
        id: negId,
        category: 'NegP',
        role: 'Short Negation',
        children: [
          {
            id: createNodeId('neg'),
            category: 'Neg',
            korean: '안',
            romanization: 'an',
            gloss: 'NEG',
            english: 'not',
          },
        ],
      });
      break;
    }

    case 'vp-add-aux-want': {
      const auxId = createNodeId('auxp');
      newNodeId = auxId;
      target.children = target.children ? [...target.children] : [];
      const last = target.children[target.children.length - 1];
      if (last && last.category === 'V') {
        const stem = (last.korean ?? '읽어요').replace(/(어요|아요|해요|세요|습니다|ㅂ니다)$/, '');
        const linkedStem = stem ? `${stem}고` : '읽고';
        target.children[target.children.length - 1] = {
          id: auxId,
          category: 'AuxP',
          role: 'Desire Auxiliary',
          children: [
            {
              ...last,
              korean: linkedStem,
              gloss: `${(last.gloss ?? 'V').split('.')[0]}-COMP`,
            },
            {
              id: createNodeId('aux'),
              category: 'Aux',
              role: 'Desire',
              korean: '싶어요',
              romanization: 'sipeoyo',
              gloss: 'want.POL',
              english: 'want to',
            },
          ],
        };
      } else {
        target.children.push({
          id: auxId,
          category: 'AuxP',
          role: 'Auxiliary',
          children: [
            {
              id: createNodeId('aux'),
              category: 'Aux',
              korean: '싶어요',
              romanization: 'sipeoyo',
              gloss: 'want.POL',
              english: 'want to',
            },
          ],
        });
      }
      break;
    }

    case 'adjp-add-deg': {
      const degId = createNodeId('deg');
      newNodeId = degId;
      prependChild(target, {
        id: degId,
        category: 'AdvP',
        role: 'Degree',
        children: [
          {
            id: createNodeId('adv-deg'),
            category: 'Adv',
            korean: '아주',
            romanization: 'aju',
            gloss: 'very',
            english: 'very',
          },
        ],
      });
      break;
    }

    case 'adjp-add-comp': {
      const compId = createNodeId('comp');
      newNodeId = compId;
      prependChild(target, {
        id: compId,
        category: 'PP',
        role: 'Standard of Comparison',
        children: [
          {
            id: createNodeId('np-comp'),
            category: 'NP',
            children: [
              {
                id: createNodeId('n-comp'),
                category: 'N',
                korean: '어제',
                romanization: 'eoje',
                gloss: 'yesterday',
                english: 'yesterday',
              },
            ],
          },
          {
            id: createNodeId('p-comp'),
            category: 'P',
            role: 'Comparative',
            particleKey: 'COMP',
            attachLeft: true,
          },
        ],
      });
      break;
    }
  }

  return { tree: cloned, newNodeId };
}

/**
 * Swaps a terminal node's Korean word or particle from the lexicon or custom input.
 */
export function swapTerminal(
  root: SyntaxNode,
  nodeId: string,
  choice: LexiconChoice
): SyntaxNode {
  const cloned = cloneTree(root);
  const target = findNode(cloned, nodeId);
  if (!target) return cloned;

  target.korean = choice.korean;
  target.romanization = choice.romanization;
  target.gloss = choice.gloss;
  target.english = choice.english;
  target.particleKey = choice.particleKey;
  if (choice.attachLeft !== undefined) {
    target.attachLeft = choice.attachLeft;
  }
  return cloned;
}

/**
 * Updates dragged (offsetX, offsetY) on a node (optionally moving its entire subtree).
 */
export function updateNodeOffset(
  root: SyntaxNode,
  nodeId: string,
  dx: number,
  dy: number,
  moveSubtree = false
): SyntaxNode {
  const cloned = cloneTree(root);
  const target = findNode(cloned, nodeId);
  if (!target) return cloned;

  function applyDelta(n: SyntaxNode) {
    n.offsetX = (n.offsetX ?? 0) + dx;
    n.offsetY = (n.offsetY ?? 0) + dy;
    if (moveSubtree && n.children) {
      n.children.forEach(applyDelta);
    }
  }

  applyDelta(target);
  return cloned;
}

/**
 * Resets all dragged offsets so the tree snaps cleanly back into balanced alignment.
 */
export function clearAllOffsets(root: SyntaxNode): SyntaxNode {
  const cloned = cloneTree(root);
  function reset(n: SyntaxNode) {
    delete n.offsetX;
    delete n.offsetY;
    n.children?.forEach(reset);
  }
  reset(cloned);
  return cloned;
}

/**
 * Reorders sibling constituents under the same parent (Korean constituent scrambling).
 */
export function reorderSiblings(
  root: SyntaxNode,
  parentId: string,
  fromIndex: number,
  toIndex: number
): SyntaxNode {
  const cloned = cloneTree(root);
  const parent = findNode(cloned, parentId);
  if (!parent || !parent.children) return cloned;
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= parent.children.length ||
    toIndex >= parent.children.length ||
    fromIndex === toIndex
  ) {
    return cloned;
  }
  const [moved] = parent.children.splice(fromIndex, 1);
  parent.children.splice(toIndex, 0, moved);
  // Clear offsets so the reordered tree settles crisply
  return clearAllOffsets(cloned);
}

/**
 * Removes a branch from its parent (never deleting the root or leaving a phrase empty).
 */
export function deleteBranch(
  root: SyntaxNode,
  nodeId: string
): { tree: SyntaxNode; fallbackSelectionId: string } {
  if (root.id === nodeId) {
    return { tree: root, fallbackSelectionId: root.id };
  }
  const cloned = cloneTree(root);
  const parentInfo = findParent(cloned, nodeId);
  if (!parentInfo || !parentInfo.parent.children) {
    return { tree: cloned, fallbackSelectionId: cloned.id };
  }
  if (parentInfo.parent.children.length <= 1) {
    return { tree: cloned, fallbackSelectionId: parentInfo.parent.id };
  }
  parentInfo.parent.children.splice(parentInfo.index, 1);
  return { tree: clearAllOffsets(cloned), fallbackSelectionId: parentInfo.parent.id };
}

/**
 * Rebuilds a nominal particle shell (NP -> PP -> DelimP -> KP/DelimP) from a 3-layer stack config,
 * enforcing authentic Korean co-occurrence, override, and slot-order rules while preserving the inner NP.
 */
export function applyParticleStack(
  root: SyntaxNode,
  anyNodeInsideShellId: string,
  rawConfig: ParticleStackConfig
): {
  tree: SyntaxNode;
  selectedNodeId: string;
  analysis: ParticleStackAnalysis;
} {
  const cloned = cloneTree(root);
  const shell = extractNominalShell(cloned, anyNodeInsideShellId);
  if (!shell) {
    const fallbackAnalysis = analyzeParticleStack('', rawConfig);
    return { tree: cloned, selectedNodeId: anyNodeInsideShellId, analysis: fallbackAnalysis };
  }

  const npYield = getSubtreeYield(shell.innerNp).korean;
  const analysis = analyzeParticleStack(npYield, rawConfig);

  let rebuilt: SyntaxNode = cloneTree(shell.innerNp);

  analysis.orderedKeys.forEach((key, idx) => {
    const meta = getParticleMeta(key);
    const isOutermost = idx === analysis.orderedKeys.length - 1;
    const shellId = isOutermost ? shell.outerNodeId : createNodeId('pshell');

    if (meta?.layer === 'postposition') {
      rebuilt = {
        id: shellId,
        category: 'PP',
        role: meta.meaning,
        children: [
          rebuilt,
          {
            id: createNodeId('p'),
            category: 'P',
            role: meta.gloss,
            particleKey: key,
            attachLeft: true,
          },
        ],
      };
    } else if (meta?.layer === 'case') {
      const caseRole =
        key === 'NOM'
          ? 'Subject'
          : key === 'NOM_HON'
            ? 'Honorific Subject'
            : key === 'ACC'
              ? 'Direct Object'
              : 'Possessive';
      rebuilt = {
        id: shellId,
        category: 'KP',
        role: caseRole,
        children: [
          rebuilt,
          {
            id: createNodeId('k'),
            category: 'K',
            role: meta.gloss,
            particleKey: key,
            attachLeft: true,
          },
        ],
      };
    } else if (meta?.layer === 'delimiter-inner') {
      rebuilt = {
        id: shellId,
        category: 'DelimP',
        role: meta.infoStructure ?? 'Focus Phrase',
        children: [
          rebuilt,
          {
            id: createNodeId('delim'),
            category: 'Delim',
            role: meta.gloss,
            particleKey: key,
            attachLeft: true,
          },
        ],
      };
    } else {
      // Outer discourse delimiter (TOP, ALSO, AT_LEAST, OR)
      const isSimpleTop = key === 'TOP' && analysis.orderedKeys.length === 1;
      rebuilt = {
        id: shellId,
        category: isSimpleTop ? 'TopP' : 'DelimP',
        role: meta?.infoStructure ?? 'Topic / Contrast',
        children: [
          rebuilt,
          {
            id: createNodeId('delim'),
            category: isSimpleTop ? 'K' : 'Delim',
            role: meta?.gloss ?? 'TOP',
            particleKey: key,
            attachLeft: true,
          },
        ],
      };
    }
  });

  // If Case Drop (0 layers), give the bare NP a clear role & preserve outer id if desired
  if (analysis.orderedKeys.length === 0) {
    rebuilt.role = shell.baseRole ? `${shell.baseRole} (Case Drop Ø)` : 'Bare NP (Case Drop Ø)';
  }

  // Replace shell.outerNodeId in cloned tree
  if (cloned.id === shell.outerNodeId) {
    return {
      tree: clearAllOffsets(rebuilt),
      selectedNodeId: rebuilt.id,
      analysis,
    };
  }

  const parentInfo = findParent(cloned, shell.outerNodeId);
  if (parentInfo && parentInfo.parent.children) {
    parentInfo.parent.children[parentInfo.index] = rebuilt;
  }

  return {
    tree: clearAllOffsets(cloned),
    selectedNodeId: rebuilt.id,
    analysis,
  };
}

/**
 * Adds short pre-verbal negation (안) to the clause containing targetNodeId to satisfy NPI 밖에 licensing.
 */
export function addClauseNegationForNpi(
  root: SyntaxNode,
  targetNodeId: string
): { tree: SyntaxNode; newNodeId: string } {
  const cloned = cloneTree(root);
  const ancestors = getAncestorIds(cloned, targetNodeId);
  // Find nearest enclosing clause (S / TP / RelP)
  let clauseNode: SyntaxNode = cloned;
  for (let i = ancestors.length - 1; i >= 0; i--) {
    const candidate = findNode(cloned, ancestors[i]);
    if (
      candidate &&
      (candidate.category === 'S' ||
        candidate.category === 'TP' ||
        candidate.category === 'RelP')
    ) {
      clauseNode = candidate;
      break;
    }
  }

  const vp = clauseNode.children?.find((c) => c.category === 'VP') ?? clauseNode;
  return applyExpansion(cloned, vp.id, 'vp-add-neg');
}

