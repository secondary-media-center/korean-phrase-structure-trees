import { getCategoryInfo } from './categories';
import { linearizeTree } from './treeEngine';
import type { ParticleKey, SyntaxFamily, SyntaxNode } from './types';

export interface EnglishTerminalInfo {
  surface: string;
  glossLabel: string;
  isCovertCase: boolean;
  attachLeft: boolean;
}

export interface EnglishSurfaceSegment {
  nodeId: string;
  text: string;
  koreanRef: string;
  category: SyntaxNode['category'];
  family: SyntaxFamily;
  isCovertCase: boolean;
  attachLeft: boolean;
}

export interface LinearizedEnglishMirror {
  sentence: string;
  segments: EnglishSurfaceSegment[];
  flippedPhraseCount: number;
  flippedCategories: string[];
}

const PARTICLE_ENGLISH_MAP: Record<
  ParticleKey,
  { surface: string; glossLabel: string; isCovertCase?: boolean; attachLeft?: boolean }
> = {
  NOM: { surface: 'Ø', glossLabel: 'SUBJ (word order)', isCovertCase: true },
  NOM_HON: { surface: 'Ø', glossLabel: 'SUBJ.HON (order)', isCovertCase: true },
  ACC: { surface: 'Ø', glossLabel: 'OBJ (word order)', isCovertCase: true },
  TOP: { surface: 'as for', glossLabel: 'TOP' },
  GEN: { surface: "'s", glossLabel: 'GEN', attachLeft: true },
  LOC_IN: { surface: 'at', glossLabel: 'in/at' },
  LOC_AT: { surface: 'at', glossLabel: 'at/to' },
  DAT: { surface: 'to', glossLabel: 'to' },
  DAT_COLLOQ: { surface: 'to', glossLabel: 'to' },
  DAT_HON: { surface: 'to', glossLabel: 'to (hon)' },
  DAT_FROM: { surface: 'from', glossLabel: 'from' },
  INST: { surface: 'by', glossLabel: 'by/via' },
  FROM: { surface: 'from', glossLabel: 'from' },
  UNTIL: { surface: 'to', glossLabel: 'until/to' },
  COMP: { surface: 'than', glossLabel: 'than' },
  LIKE: { surface: 'like', glossLabel: 'like' },
  AS_MUCH: { surface: 'as much as', glossLabel: 'as much' },
  COM: { surface: 'with', glossLabel: 'and/with' },
  WITH_COLLOQ: { surface: 'with', glossLabel: 'with' },
  ONLY: { surface: 'only', glossLabel: 'ONLY' },
  ALSO: { surface: 'also', glossLabel: 'ALSO' },
  EVEN_UPTO: { surface: 'even', glossLabel: 'EVEN' },
  EVEN_NOT: { surface: 'not even', glossLabel: 'NOT EVEN' },
  EVEN_LAST: { surface: 'even', glossLabel: 'EVEN.LAST' },
  ONLY_NPI: { surface: 'anything but', glossLabel: 'ONLY (+Neg)' },
  AT_LEAST: { surface: 'at least', glossLabel: 'AT LEAST' },
  OR: { surface: 'or', glossLabel: 'OR' },
  COP_POLITE: { surface: 'is', glossLabel: 'BE' },
  COP_PLAIN: { surface: 'is', glossLabel: 'BE' },
  VOC: { surface: 'hey', glossLabel: 'VOC' },
};

function cleanEnglishText(raw?: string): string {
  if (!raw) return '';
  let text = raw
    .replace(/\s*\([^)]*\)/g, '') // strip helper parentheticals like "(humble)" or "(honorific)"
    .replace(/\.(POL|PST|PRS|FUT|HON|Q|DECL|DEF|IMP|PROG|CONN)\b/g, '')
    .replace(/_/g, ' ')
    .replace(/\s*\/\s*.*$/, '') // take first clean option from "exists / is there" -> "exists"
    .trim();
  // Clean dots left from glosses like "iced.Americano" -> "iced Americano"
  if (!text.includes(' ') && text.includes('.')) {
    text = text.replace(/\./g, ' ');
  }
  return text.trim();
}

/**
 * Resolves a clean English word/phrase surface for any Korean terminal node.
 */
export function getEnglishTerminalInfo(
  node: SyntaxNode,
  contextRole?: string
): EnglishTerminalInfo {
  const hasExplicitUserEnglish = node.enOrder !== undefined && Boolean(node.english?.trim());

  if (node.particleKey && PARTICLE_ENGLISH_MAP[node.particleKey]) {
    const mapped = PARTICLE_ENGLISH_MAP[node.particleKey];
    if (mapped.isCovertCase) {
      return {
        surface: mapped.surface,
        glossLabel: mapped.glossLabel,
        isCovertCase: true,
        attachLeft: false,
      };
    }
    if (hasExplicitUserEnglish) {
      return {
        surface: node.english!.trim(),
        glossLabel: mapped.glossLabel,
        isCovertCase: false,
        attachLeft: Boolean(mapped.attachLeft),
      };
    }
    // Contextual refinement for LOC_AT (Destination -> "to", Static Location -> "on/at")
    let surface = mapped.surface;
    if (node.particleKey === 'LOC_AT') {
      const roleLower = (contextRole ?? '').toLowerCase();
      if (roleLower.includes('dest') || roleLower.includes('goal') || roleLower.includes('dir')) {
        surface = 'to';
      } else if (roleLower.includes('time')) {
        surface = 'at';
      } else {
        surface = 'on';
      }
    }
    if (node.particleKey === 'COP_POLITE' || node.particleKey === 'COP_PLAIN') {
      surface = 'am/is';
    }
    return {
      surface,
      glossLabel: mapped.glossLabel,
      isCovertCase: false,
      attachLeft: Boolean(mapped.attachLeft),
    };
  }

  // If parsed directly from user's English sentence, preserve their exact English wording verbatim
  if (hasExplicitUserEnglish) {
    return {
      surface: node.english!.trim(),
      glossLabel: node.korean ?? node.category,
      isCovertCase: false,
      attachLeft: false,
    };
  }

  // Special common Korean functional terminals without particleKey
  if (node.category === 'Neg') {
    const k = node.korean ?? '';
    if (k.startsWith('못')) {
      return { surface: 'cannot', glossLabel: 'NEG.CAN', isCovertCase: false, attachLeft: false };
    }
    return { surface: 'does not', glossLabel: 'NEG', isCovertCase: false, attachLeft: false };
  }

  if (node.category === 'C') {
    return {
      surface: cleanEnglishText(node.english) || 'that',
      glossLabel: 'COMP',
      isCovertCase: false,
      attachLeft: false,
    };
  }

  if (node.category === 'Conj') {
    const en = cleanEnglishText(node.english || node.gloss);
    return {
      surface: en || 'although',
      glossLabel: 'CONJ',
      isCovertCase: false,
      attachLeft: false,
    };
  }

  const primary = cleanEnglishText(node.english) || cleanEnglishText(node.gloss) || node.korean || '';
  return {
    surface: primary,
    glossLabel: node.korean ?? node.category,
    isCovertCase: false,
    attachLeft: false,
  };
}

function isHeadPredicateChild(node: SyntaxNode): boolean {
  return (
    node.category === 'V' ||
    node.category === 'Adj' ||
    node.category === 'Cop' ||
    node.category === 'AuxP' ||
    node.category === 'VoiceP' ||
    (node.category === 'NegP' &&
      Boolean(node.children?.some((c) => c.category === 'V' || c.category === 'Aux')))
  );
}

function isShortPreverbalNeg(node: SyntaxNode): boolean {
  return (
    node.category === 'NegP' &&
    Boolean(node.children?.every((c) => c.category === 'Neg'))
  );
}

function isDirectObjectLike(node: SyntaxNode): boolean {
  if (node.category === 'PP') return false;
  const roleLower = (node.role ?? '').toLowerCase();
  if (roleLower.includes('indirect') || roleLower.includes('recipient') || roleLower.includes('location')) {
    return false;
  }
  if (
    roleLower.includes('object') ||
    roleLower.includes('theme') ||
    roleLower.includes('predicate nominal') ||
    roleLower.includes('quote') ||
    roleLower.includes('complement')
  ) {
    return true;
  }
  if (node.category === 'QuotP' || node.category === 'NomP' || node.category === 'NP') {
    return true;
  }
  if (node.category === 'KP') {
    return Boolean(node.children?.some((c) => c.particleKey === 'ACC'));
  }
  if (node.category === 'DelimP') {
    // Check if DelimP directly wraps NP (object/theme) rather than PP (locative)
    const inner = node.children?.[0];
    if (inner?.category === 'NP' || inner?.category === 'KP') return true;
  }
  return false;
}

function getMinEnOrder(node: SyntaxNode): number | null {
  if (!node.children || node.children.length === 0) {
    return typeof node.enOrder === 'number' ? node.enOrder : null;
  }
  let minVal: number | null = typeof node.enOrder === 'number' ? node.enOrder : null;
  for (const c of node.children) {
    const sub = getMinEnOrder(c);
    if (sub !== null && (minVal === null || sub < minVal)) {
      minVal = sub;
    }
  }
  return minVal;
}

/**
 * Transforms a Korean Head-Final phrase structure tree into its corresponding
 * English Head-Initial (SVO) mirror tree while preserving EVERY node ID so the
 * canvas can animate nodes & threads smoothly between languages.
 * When a tree was parsed from an English sentence (leaves carry `enOrder`),
 * English mode strictly preserves the user's exact original English word order!
 */
export function buildEnglishMirrorTree(
  koreanNode: SyntaxNode
): { tree: SyntaxNode; flippedCount: number; flippedCategories: Set<string> } {
  let flippedCount = 0;
  const flippedCategories = new Set<string>();

  function transform(node: SyntaxNode): SyntaxNode {
    const base: SyntaxNode = {
      ...node,
      // Clear manual offsets when computing canonical mirror coordinates
      offsetX: undefined,
      offsetY: undefined,
    };

    if (!node.children || node.children.length === 0) {
      return base;
    }

    const transformedChildren = node.children.map((c) => transform(c));
    const originalIds = transformedChildren.map((c) => c.id);
    let nextChildren = transformedChildren;

    // If this tree was parsed from an English sentence and at least 2 children carry explicit
    // original English positions (`enOrder`), preserve the user's EXACT English order!
    const childOrders = transformedChildren.map((c) => getMinEnOrder(c));
    const orderedChildCount = childOrders.filter((o) => o !== null).length;
    if (orderedChildCount >= 2 && node.category !== 'KP') {
      const indexed = transformedChildren.map((child, origIdx) => ({
        child,
        order: childOrders[origIdx],
        origIdx,
      }));
      indexed.sort((a, b) => {
        if (a.order !== null && b.order !== null && a.order !== b.order) {
          return a.order - b.order;
        }
        return a.origIdx - b.origIdx;
      });
      nextChildren = indexed.map((item) => item.child);
      const nextIds = nextChildren.map((c) => c.id);
      if (nextIds.some((id, idx) => id !== originalIds[idx])) {
        flippedCount += 1;
        flippedCategories.add(node.category);
      }
      base.children = nextChildren;
      return base;
    }

    switch (node.category) {
      case 'PP':
      case 'SubP':
      case 'QuotP':
      case 'DelimP':
      case 'TopP':
      case 'NomP':
      case 'AuxP':
      case 'VoiceP': {
        // Strict head-final -> head-initial flip: move the rightmost head to the front!
        if (transformedChildren.length >= 2) {
          const head = transformedChildren[transformedChildren.length - 1];
          const rest = transformedChildren.slice(0, -1);
          nextChildren = [head, ...rest];
        }
        break;
      }

      case 'KP': {
        // If KP hosts a discourse/focus particle (TOP/ALSO/ONLY/OR), flip it to the left like TopP/DelimP
        if (transformedChildren.length >= 2) {
          const last = transformedChildren[transformedChildren.length - 1];
          if (
            last.particleKey === 'TOP' ||
            last.particleKey === 'ALSO' ||
            last.particleKey === 'ONLY' ||
            last.particleKey === 'OR' ||
            last.particleKey === 'AT_LEAST'
          ) {
            nextChildren = [last, ...transformedChildren.slice(0, -1)];
          }
        }
        break;
      }

      case 'NegP': {
        // Long negation [V, Aux("않아요")] -> [Aux("does not"), V("come")]
        if (transformedChildren.length >= 2) {
          const head = transformedChildren[transformedChildren.length - 1];
          const rest = transformedChildren.slice(0, -1);
          nextChildren = [head, ...rest];
        }
        break;
      }

      case 'VP': {
        // Head-final VP: [AdvP/PP, KP_obj, NegP, V/AuxP/Cop]
        // Head-initial English VP: [ShortNeg, Head(V/AuxP/VoiceP/Cop/LongNeg), DirectObj/NP/QuotP, MannerAdv(if no obj), PP/DelimP(loc), TrailingAdvP]
        if (transformedChildren.length >= 2) {
          const shortNegs: SyntaxNode[] = [];
          const heads: SyntaxNode[] = [];
          const directObjs: SyntaxNode[] = [];
          const ppOrAdjuncts: SyntaxNode[] = [];
          const adverbs: SyntaxNode[] = [];

          for (const ch of transformedChildren) {
            if (isShortPreverbalNeg(ch)) {
              shortNegs.push(ch);
            } else if (isHeadPredicateChild(ch)) {
              heads.push(ch);
            } else if (ch.category === 'AdvP' || ch.category === 'Adv') {
              adverbs.push(ch);
            } else if (isDirectObjectLike(ch)) {
              directObjs.push(ch);
            } else {
              ppOrAdjuncts.push(ch);
            }
          }

          if (heads.length > 0) {
            // If there's no direct object and a manner adverb + locative PP/DelimP ("studies quietly at the library"),
            // put the manner adverb directly after V before the locative phrase!
            if (directObjs.length === 0 && adverbs.length > 0 && ppOrAdjuncts.length > 0) {
              nextChildren = [
                ...shortNegs,
                ...heads,
                ...adverbs,
                ...ppOrAdjuncts,
              ];
            } else {
              nextChildren = [
                ...shortNegs,
                ...heads,
                ...directObjs,
                ...ppOrAdjuncts,
                ...adverbs,
              ];
            }
          }
        }
        break;
      }

      case 'AdjP': {
        // Keep Degree AdvP before Adj ("very warm"), move Comparison/Location PP AFTER Adj ("much more cool than summer")
        if (transformedChildren.length >= 2) {
          const preMods: SyntaxNode[] = [];
          const heads: SyntaxNode[] = [];
          const postComps: SyntaxNode[] = [];
          for (const ch of transformedChildren) {
            if (ch.category === 'AdvP' || ch.category === 'Adv' || isShortPreverbalNeg(ch)) {
              preMods.push(ch);
            } else if (ch.category === 'Adj' || ch.category === 'NegP' || ch.category === 'AuxP') {
              heads.push(ch);
            } else {
              postComps.push(ch);
            }
          }
          if (heads.length > 0) {
            nextChildren = [...preMods, ...heads, ...postComps];
          }
        }
        break;
      }

      case 'NP': {
        // Korean left-branching RelP/PP modifiers move RIGHT of the head Noun in English:
        // [RelP("I bought yesterday"), N("book")] -> [N("book"), RelP("I bought yesterday")]
        // Keep Det / Adj / Compound-modifier N before the head N ("spring weather", "new phone")
        if (transformedChildren.length >= 2) {
          const postModifiers: SyntaxNode[] = [];
          const coreAndPre: SyntaxNode[] = [];
          for (const ch of transformedChildren) {
            if (ch.category === 'RelP' || ch.category === 'PP') {
              postModifiers.push(ch);
            } else {
              coreAndPre.push(ch);
            }
          }
          if (postModifiers.length > 0) {
            nextChildren = [...coreAndPre, ...postModifiers];
          }
        }
        break;
      }

      case 'RelP': {
        // Korean RelP: [KP_subj, AdvP, PP, V] -> English RelP: [KP_subj, V, KP_obj, PP, AdvP]
        if (transformedChildren.length >= 2) {
          const subjects: SyntaxNode[] = [];
          const heads: SyntaxNode[] = [];
          const objects: SyntaxNode[] = [];
          const pps: SyntaxNode[] = [];
          const advs: SyntaxNode[] = [];
          for (const ch of transformedChildren) {
            if (isHeadPredicateChild(ch)) {
              heads.push(ch);
            } else if (
              ch.category === 'KP' &&
              (ch.role?.toLowerCase().includes('subj') ||
                ch.children?.some((c) => c.particleKey === 'NOM' || c.particleKey === 'NOM_HON'))
            ) {
              subjects.push(ch);
            } else if (ch.category === 'AdvP' || ch.category === 'Adv') {
              advs.push(ch);
            } else if (isDirectObjectLike(ch)) {
              objects.push(ch);
            } else {
              pps.push(ch);
            }
          }
          if (heads.length > 0) {
            nextChildren = [...subjects, ...heads, ...objects, ...pps, ...advs];
          }
        }
        break;
      }

      case 'S': {
        // Existential location sentence: [PP(on desk), KP(coffee), VP(exists)] -> [KP(coffee), VP(exists), PP(on desk)]
        const hasDirectPP = transformedChildren.some((c) => c.category === 'PP');
        const hasSubject = transformedChildren.some(
          (c) => c.category === 'KP' || c.category === 'TopP'
        );
        const hasPred = transformedChildren.some(
          (c) => c.category === 'VP' || c.category === 'AdjP'
        );
        if (hasDirectPP && hasSubject && hasPred) {
          const nonPP = transformedChildren.filter((c) => c.category !== 'PP');
          const directPPs = transformedChildren.filter((c) => c.category === 'PP');
          nextChildren = [...nonPP, ...directPPs];
        }
        break;
      }

      default:
        break;
    }

    const nextIds = nextChildren.map((c) => c.id);
    const orderChanged = nextIds.some((id, idx) => id !== originalIds[idx]);
    if (orderChanged) {
      flippedCount += 1;
      flippedCategories.add(node.category);
    }

    base.children = nextChildren;
    return base;
  }

  return {
    tree: transform(koreanNode),
    flippedCount,
    flippedCategories,
  };
}

/**
 * Linearizes the English-mirrored tree into clickable word-order tokens
 * (preserving every nodeId so clicking English tokens inspects the exact same node).
 */
export function linearizeEnglishMirror(
  englishTree: SyntaxNode,
  koreanTree: SyntaxNode,
  flippedCount = 0,
  flippedCategories: string[] = []
): LinearizedEnglishMirror {
  // Build lookup of resolved Korean surface per terminal id for clean dual reference
  const koLin = linearizeTree(koreanTree);
  const koById = new Map<string, string>();
  for (const seg of koLin.segments) {
    koById.set(seg.nodeId, seg.korean);
  }

  const segments: EnglishSurfaceSegment[] = [];

  function walk(node: SyntaxNode, parentRole?: string) {
    if (!node.children || node.children.length === 0) {
      const info = getEnglishTerminalInfo(node, parentRole ?? node.role);
      const catInfo = getCategoryInfo(node.category);
      segments.push({
        nodeId: node.id,
        text: info.surface,
        koreanRef: koById.get(node.id) ?? node.korean ?? '',
        category: node.category,
        family: catInfo.family,
        isCovertCase: info.isCovertCase,
        attachLeft: info.attachLeft,
      });
      return;
    }
    for (const child of node.children) {
      walk(child, node.role ?? parentRole);
    }
  }

  walk(englishTree);

  // Build readable English word-order sentence skipping covert Ø case slots
  let sentence = '';
  for (const seg of segments) {
    if (seg.isCovertCase || !seg.text) continue;
    if (sentence.length > 0 && !seg.attachLeft) {
      sentence += ' ';
    }
    sentence += seg.text;
  }

  return {
    sentence: sentence.trim(),
    segments,
    flippedPhraseCount: flippedCount,
    flippedCategories,
  };
}
