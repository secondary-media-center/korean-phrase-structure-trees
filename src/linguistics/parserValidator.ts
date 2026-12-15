import { CATEGORY_INFO } from './categories';
import type { ParticleKey, SyntaxCategory, SyntaxNode } from './types';

const VALID_CATEGORIES = new Set<string>(Object.keys(CATEGORY_INFO));

const VALID_PARTICLE_KEYS = new Set<ParticleKey>([
  'TOP',
  'NOM',
  'ACC',
  'COM',
  'INST',
  'OR',
  'WITH_COLLOQ',
  'COP_POLITE',
  'COP_PLAIN',
  'VOC',
  'LOC_AT',
  'LOC_IN',
  'DAT',
  'DAT_FROM',
  'DAT_COLLOQ',
  'DAT_HON',
  'NOM_HON',
  'GEN',
  'ALSO',
  'ONLY',
  'EVEN_UPTO',
  'EVEN_NOT',
  'EVEN_LAST',
  'ONLY_NPI',
  'AT_LEAST',
  'FROM',
  'UNTIL',
  'COMP',
  'LIKE',
  'AS_MUCH',
]);

export interface ParsedSentenceResult {
  title: string;
  englishTranslation: string;
  keyInsight: string;
  inputLanguage: 'ko' | 'en';
  tree: SyntaxNode;
}

export function detectInputLanguage(sentence: string): 'ko' | 'en' {
  return /[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(sentence) ? 'ko' : 'en';
}

function asTrimmedString(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function asFiniteNumber(val: unknown): number | undefined {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const n = Number(val);
    if (Number.isFinite(n)) return n;
  }
  return undefined;
}

function sanitizeCategory(raw: unknown, hasChildren: boolean): SyntaxCategory {
  if (typeof raw === 'string' && VALID_CATEGORIES.has(raw)) {
    return raw as SyntaxCategory;
  }
  return hasChildren ? 'VP' : 'N';
}

function sanitizeParticleKey(raw: unknown): ParticleKey | undefined {
  if (typeof raw === 'string' && VALID_PARTICLE_KEYS.has(raw as ParticleKey)) {
    return raw as ParticleKey;
  }
  return undefined;
}

/**
 * Validates and normalizes an arbitrary parsed tree payload into a clean,
 * collision-free SyntaxNode hierarchy guaranteed to render and linearize safely.
 */
export function sanitizeParsedNode(
  raw: unknown,
  counter: { value: number },
  depth = 0
): SyntaxNode | null {
  if (!raw || typeof raw !== 'object') return null;
  if (depth > 12) return null;

  const obj = raw as Record<string, unknown>;
  const rawChildren = Array.isArray(obj.children) ? obj.children : [];

  const sanitizedChildren: SyntaxNode[] = [];
  for (const child of rawChildren) {
    const cleanChild = sanitizeParsedNode(child, counter, depth + 1);
    if (cleanChild) {
      sanitizedChildren.push(cleanChild);
    }
  }

  const hasChildren = sanitizedChildren.length > 0;
  const category = sanitizeCategory(obj.category, hasChildren);

  counter.value += 1;
  const id = `parsed-${counter.value}-${category.toLowerCase()}`;

  const korean = asTrimmedString(obj.korean);
  const particleKey = !hasChildren ? sanitizeParticleKey(obj.particleKey) : undefined;

  // Discard empty leaf nodes that have neither surface Korean nor particleKey
  if (!hasChildren && !korean && !particleKey) {
    return null;
  }

  const attachLeft =
    typeof obj.attachLeft === 'boolean'
      ? obj.attachLeft
      : !hasChildren &&
        (Boolean(particleKey) ||
          category === 'K' ||
          category === 'P' ||
          category === 'Delim' ||
          category === 'Cop' ||
          category === 'C' ||
          category === 'T' ||
          category === 'Conj');

  const node: SyntaxNode = {
    id,
    category,
    role: asTrimmedString(obj.role),
    customNote: asTrimmedString(obj.customNote),
  };

  const enOrder = asFiniteNumber(obj.enOrder);
  if (enOrder !== undefined) {
    node.enOrder = enOrder;
  }

  if (hasChildren) {
    node.children = sanitizedChildren;
  } else {
    if (korean) node.korean = korean;
    if (particleKey) node.particleKey = particleKey;
    const romanization = asTrimmedString(obj.romanization);
    const gloss = asTrimmedString(obj.gloss);
    const english = asTrimmedString(obj.english);
    if (romanization) node.romanization = romanization;
    if (gloss) node.gloss = gloss;
    if (english) node.english = english;
    if (attachLeft) node.attachLeft = true;
  }

  return node;
}

/**
 * Deterministically anchors leaf `enOrder` indices against the user's exact original
 * English sentence so English SVO mode never scrambles the user's typed word order.
 */
function alignEnglishOrdersToInput(root: SyntaxNode, originalEnglish: string): void {
  const normalizedSentence = originalEnglish.toLowerCase();
  const leaves: SyntaxNode[] = [];

  function collect(node: SyntaxNode) {
    if (!node.children || node.children.length === 0) {
      leaves.push(node);
      return;
    }
    node.children.forEach(collect);
  }
  collect(root);

  const usedSpans: Array<[number, number]> = [];
  const overlaps = (start: number, end: number) =>
    usedSpans.some(([s, e]) => start < e && end > s);

  const findTokenPosition = (needle: string): number => {
    const clean = needle
      .toLowerCase()
      .replace(/[.,!?;:"'()]/g, '')
      .trim();
    if (!clean) return -1;

    // Prefer exact word-boundary substring search first
    let searchFrom = 0;
    while (searchFrom < normalizedSentence.length) {
      const idx = normalizedSentence.indexOf(clean, searchFrom);
      if (idx === -1) break;
      const beforeOk = idx === 0 || !/[a-z0-9]/.test(normalizedSentence[idx - 1]);
      const afterIdx = idx + clean.length;
      const afterOk =
        afterIdx >= normalizedSentence.length || !/[a-z0-9]/.test(normalizedSentence[afterIdx]);
      if (beforeOk && afterOk && !overlaps(idx, afterIdx)) {
        usedSpans.push([idx, afterIdx]);
        return idx;
      }
      searchFrom = idx + 1;
    }

    // Fallback: match the first content word of a multi-word leaf english gloss
    const words = clean.split(/\s+/).filter((w) => w.length >= 2);
    for (const w of words) {
      const idx = normalizedSentence.indexOf(w);
      if (idx !== -1 && !overlaps(idx, idx + w.length)) {
        usedSpans.push([idx, idx + w.length]);
        return idx;
      }
    }
    return -1;
  };

  // Match longer multi-word English chunks first so they claim exact spans cleanly
  const orderedForMatching = [...leaves].sort(
    (a, b) => (b.english?.length ?? 0) - (a.english?.length ?? 0)
  );

  for (const leaf of orderedForMatching) {
    // Skip covert Korean structural case particles (NOM/ACC) so they stay paired with their NP
    if (
      leaf.category === 'K' &&
      (leaf.particleKey === 'NOM' ||
        leaf.particleKey === 'ACC' ||
        leaf.particleKey === 'NOM_HON')
    ) {
      delete leaf.enOrder;
      continue;
    }

    if (leaf.english) {
      const pos = findTokenPosition(leaf.english);
      if (pos !== -1) {
        leaf.enOrder = pos;
      }
    }
  }
}

/**
 * Validates the complete JSON response from /api/parse-korean.
 */
export function validateParsedPayload(
  payload: unknown,
  options?: { originalInput?: string }
): ParsedSentenceResult {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Parser returned an empty or invalid response.');
  }

  const obj = payload as Record<string, unknown>;
  const counter = { value: 0 };
  const rawTree = obj.tree ?? payload;
  const cleanTree = sanitizeParsedNode(rawTree, counter, 0);

  if (!cleanTree) {
    throw new Error('Could not build a valid phrase structure tree from this sentence.');
  }

  // Ensure root is always a clause spine (S or CP)
  const rootTree: SyntaxNode =
    cleanTree.category === 'S' || cleanTree.category === 'CP'
      ? cleanTree
      : {
          id: 'parsed-0-s',
          category: 'S',
          role: 'Sentence',
          children: [cleanTree],
        };

  const inputLanguage: 'ko' | 'en' =
    obj.inputLanguage === 'en' || obj.inputLanguage === 'ko'
      ? obj.inputLanguage
      : options?.originalInput
        ? detectInputLanguage(options.originalInput)
        : 'ko';

  const englishTranslation =
    inputLanguage === 'en' && options?.originalInput
      ? options.originalInput.trim()
      : asTrimmedString(obj.englishTranslation) ?? '';

  if (inputLanguage === 'en' && englishTranslation) {
    alignEnglishOrdersToInput(rootTree, englishTranslation);
  }

  return {
    title: asTrimmedString(obj.title) ?? 'Custom Parsed Sentence',
    englishTranslation,
    keyInsight: asTrimmedString(obj.keyInsight) ?? '',
    inputLanguage,
    tree: rootTree,
  };
}
