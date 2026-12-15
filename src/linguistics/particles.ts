import { selectParticle } from './hangul';
import type { ParticleKey, SyntaxNode } from './types';

export interface ParticleOptionMeta {
  key: ParticleKey;
  label: string;
  koreanDisplay: string;
  gloss: string;
  meaning: string;
  layer: 'postposition' | 'case' | 'delimiter-inner' | 'delimiter-outer';
  infoStructure?: string;
  nuance: string;
  requiresNegation?: boolean;
  /** True if this delimiter suppresses structural 이/가 and 을/를 */
  overridesStructuralCase?: boolean;
  /** True if this inner delimiter can precede structural 이/가 or 을/를 (e.g. 민수만이, 책만을) */
  allowsOuterCase?: boolean;
}

export const LAYER1_POSTPOSITIONS: ParticleOptionMeta[] = [
  {
    key: 'LOC_IN',
    label: '에서',
    koreanDisplay: '에서',
    gloss: 'LOC.ACT/FROM',
    meaning: 'at/in (action) · from',
    layer: 'postposition',
    nuance: 'Dynamic event location or spatial starting point.',
  },
  {
    key: 'LOC_AT',
    label: '에',
    koreanDisplay: '에',
    gloss: 'LOC/GOAL',
    meaning: 'at (static) · to (goal)',
    layer: 'postposition',
    nuance: 'Static existence location, goal of motion, or time anchor.',
  },
  {
    key: 'DAT',
    label: '에게',
    koreanDisplay: '에게',
    gloss: 'DAT',
    meaning: 'to (animate)',
    layer: 'postposition',
    nuance: 'Animate recipient or experiencer goal.',
  },
  {
    key: 'DAT_FROM',
    label: '에게서',
    koreanDisplay: '에게서',
    gloss: 'FROM.ANIM',
    meaning: 'from (animate)',
    layer: 'postposition',
    nuance: 'Animate source ("received/heard from someone").',
  },
  {
    key: 'DAT_HON',
    label: '께',
    koreanDisplay: '께',
    gloss: 'DAT.HON',
    meaning: 'to (honorific)',
    layer: 'postposition',
    nuance: 'Elevated dative recipient; pairs with humble verbs like 드리다.',
  },
  {
    key: 'INST',
    label: '(으)로',
    koreanDisplay: '(으)로',
    gloss: 'INST/DIR',
    meaning: 'by · toward',
    layer: 'postposition',
    nuance: 'Instrument, method, or direction; obeys ㄹ-batchim → 로.',
  },
  {
    key: 'FROM',
    label: '부터',
    koreanDisplay: '부터',
    gloss: 'FROM',
    meaning: 'starting from',
    layer: 'postposition',
    nuance: 'Temporal or sequential origin ("beginning from X").',
  },
  {
    key: 'COMP',
    label: '보다',
    koreanDisplay: '보다',
    gloss: 'THAN',
    meaning: 'than (comparison)',
    layer: 'postposition',
    nuance: 'Standard of comparison before degree predicates.',
  },
  {
    key: 'LIKE',
    label: '처럼',
    koreanDisplay: '처럼',
    gloss: 'LIKE',
    meaning: 'like / as',
    layer: 'postposition',
    nuance: 'Similative comparison ("just like X").',
  },
];

export const LAYER2_CASES: ParticleOptionMeta[] = [
  {
    key: 'NOM',
    label: '이/가',
    koreanDisplay: '이/가',
    gloss: 'NOM',
    meaning: 'Subject (new / focus)',
    layer: 'case',
    infoStructure: 'New-Information / Exhaustive Subject',
    nuance: 'Structural nominative assigned by T; introduces new or focused subjects.',
  },
  {
    key: 'NOM_HON',
    label: '께서',
    koreanDisplay: '께서',
    gloss: 'NOM.HON',
    meaning: 'Honorific Subject',
    layer: 'case',
    infoStructure: 'Honorific Subject (triggers -시-)',
    nuance: 'Inherent honorific nominative; can host outer delimiters (선생님께서만은).',
  },
  {
    key: 'ACC',
    label: '을/를',
    koreanDisplay: '을/를',
    gloss: 'ACC',
    meaning: 'Direct Object',
    layer: 'case',
    infoStructure: 'Direct Object (Theme)',
    nuance: 'Structural accusative assigned by transitive v/V.',
  },
  {
    key: 'GEN',
    label: '의',
    koreanDisplay: '의',
    gloss: 'GEN',
    meaning: 'Possessive / Adnominal',
    layer: 'case',
    infoStructure: 'Adnominal Linker',
    nuance: 'Links a modifier NP (or PP like 에서의) to a head noun on its right.',
  },
];

export const LAYER3_INNER_DELIMITERS: ParticleOptionMeta[] = [
  {
    key: 'ONLY',
    label: '만',
    koreanDisplay: '만',
    gloss: 'ONLY',
    meaning: 'only (exclusive)',
    layer: 'delimiter-inner',
    infoStructure: 'Exhaustive Focus',
    nuance: 'Restricts truth strictly to X, excluding all alternatives. Can precede 이/가, 을/를 (민수만이) or 은/는 (도서관에서만은).',
    allowsOuterCase: true,
  },
  {
    key: 'EVEN_UPTO',
    label: '까지',
    koreanDisplay: '까지',
    gloss: 'EVEN',
    meaning: 'even / up to',
    layer: 'delimiter-inner',
    infoStructure: 'Additive Scalar Focus',
    nuance: 'Marks an unexpectedly far endpoint on a scale; stacks after postpositions and before 도/은/는 (여기에서까지도).',
    allowsOuterCase: true,
  },
  {
    key: 'EVEN_NOT',
    label: '조차',
    koreanDisplay: '조차',
    gloss: 'EVEN.EXT',
    meaning: 'not even / even',
    layer: 'delimiter-inner',
    infoStructure: 'Extreme Scalar Focus',
    nuance: 'Presupposes even the lowest/most basic expectation failed. Suppresses structural 이/가 and 을/를.',
    overridesStructuralCase: true,
  },
  {
    key: 'EVEN_LAST',
    label: '마저',
    koreanDisplay: '마저',
    gloss: 'EVEN.LAST',
    meaning: 'even the last',
    layer: 'delimiter-inner',
    infoStructure: 'Final-Remainder Focus',
    nuance: 'Marks the very last remaining member of a set being included. Suppresses structural case.',
    overridesStructuralCase: true,
  },
  {
    key: 'ONLY_NPI',
    label: '밖에',
    koreanDisplay: '밖에',
    gloss: 'ONLY.NPI',
    meaning: 'nothing but (+ Neg)',
    layer: 'delimiter-inner',
    infoStructure: 'NPI Exclusive Focus',
    nuance: 'Strictly licensed ONLY when clause-mate negation (안 / 못 / -지 않다 / 없다) is present! Suppresses structural case.',
    requiresNegation: true,
    overridesStructuralCase: true,
  },
];

export const LAYER3_OUTER_DELIMITERS: ParticleOptionMeta[] = [
  {
    key: 'TOP',
    label: '은/는',
    koreanDisplay: '은/는',
    gloss: 'TOP',
    meaning: 'Topic / Contrast',
    layer: 'delimiter-outer',
    infoStructure: 'Topic / Contrastive Topic',
    nuance: 'Sets the discourse anchor or contrasts X against alternatives. Always outermost; overrides 이/가 and 을/를.',
    overridesStructuralCase: true,
  },
  {
    key: 'ALSO',
    label: '도',
    koreanDisplay: '도',
    gloss: 'ALSO',
    meaning: 'also / even',
    layer: 'delimiter-outer',
    infoStructure: 'Additive Focus',
    nuance: 'Includes X alongside contextually salient alternatives. Always outermost; overrides 이/가 and 을/를.',
    overridesStructuralCase: true,
  },
  {
    key: 'AT_LEAST',
    label: '(이)라도',
    koreanDisplay: '(이)라도',
    gloss: 'EVEN.IF',
    meaning: 'at least / even if',
    layer: 'delimiter-outer',
    infoStructure: 'Free-Choice / Concessive Focus',
    nuance: 'Signals a fallback or concessive choice ("even if just X"). Alternates 이라도/라도 by batchim; overrides structural case.',
    overridesStructuralCase: true,
  },
  {
    key: 'OR',
    label: '(이)나',
    koreanDisplay: '(이)나',
    gloss: 'OR.APPROX',
    meaning: 'or something / as many as',
    layer: 'delimiter-outer',
    infoStructure: 'Disjunctive / Second-Best Focus',
    nuance: 'Expresses casual non-commitment ("coffee or something") or surprising magnitude. Alternates 이나/나; overrides structural case.',
    overridesStructuralCase: true,
  },
];

export const ALL_PARTICLE_META: Partial<Record<ParticleKey, ParticleOptionMeta>> =
  Object.fromEntries(
    [
      ...LAYER1_POSTPOSITIONS,
      ...LAYER2_CASES,
      ...LAYER3_INNER_DELIMITERS,
      ...LAYER3_OUTER_DELIMITERS,
    ].map((m) => [m.key, m])
  );

export function getParticleMeta(key?: ParticleKey): ParticleOptionMeta | undefined {
  if (!key) return undefined;
  return ALL_PARTICLE_META[key];
}

export interface ParticleStackConfig {
  postposition: ParticleKey | null;
  structuralCase: ParticleKey | 'DROP' | null;
  innerDelimiter: ParticleKey | null;
  outerDelimiter: ParticleKey | null;
}

export interface NominalShellContext {
  /** Outermost shell node id (DelimP, TopP, KP, PP, or bare NP) */
  outerNodeId: string;
  /** The inner core NP node */
  innerNp: SyntaxNode;
  /** Base role name preserved on the shell (e.g. "Subject", "Location", "Direct Object") */
  baseRole?: string;
  /** Current deconstructed 3-layer stack */
  config: ParticleStackConfig;
}

const SHELL_CATEGORIES = new Set(['KP', 'PP', 'TopP', 'DelimP']);
const PARTICLE_TERMINALS = new Set(['K', 'P', 'Delim']);

/**
 * Given any node inside a nominal shell (NP, KP, PP, TopP, DelimP, K, P, Delim, N, Pron),
 * locates the outermost particle shell wrapping that NP and deconstructs its 3 particle layers.
 */
export function extractNominalShell(
  root: SyntaxNode,
  nodeId: string
): NominalShellContext | null {
  // Find path from root to nodeId
  const path: SyntaxNode[] = [];
  function trace(cur: SyntaxNode): boolean {
    path.push(cur);
    if (cur.id === nodeId) return true;
    if (cur.children) {
      for (const c of cur.children) {
        if (trace(c)) return true;
      }
    }
    path.pop();
    return false;
  }
  if (!trace(root)) return null;

  const clicked = path[path.length - 1];
  // Only activate for nominal/particle nodes (not VP, S, V, Adv, RelP, etc.)
  const allowedStart = new Set([
    'NP',
    'KP',
    'PP',
    'TopP',
    'DelimP',
    'K',
    'P',
    'Delim',
    'N',
    'Pron',
  ]);
  if (!allowedStart.has(clicked.category)) return null;

  // Walk UP from clicked node to find the contiguous outermost shell (KP / PP / TopP / DelimP)
  // Stop if we hit a clause, VP, RelP, NomP, or another NP wrapping a possessive modifier.
  let idx = path.length - 1;
  // If clicked is a terminal N/Pron/K/P/Delim, step up to its immediate NP/shell parent first
  if (clicked.category === 'N' || clicked.category === 'Pron') {
    if (idx > 0 && path[idx - 1].category === 'NP') {
      idx -= 1;
    } else {
      return null;
    }
  } else if (PARTICLE_TERMINALS.has(clicked.category)) {
    if (idx > 0 && SHELL_CATEGORIES.has(path[idx - 1].category)) {
      idx -= 1;
    } else {
      return null;
    }
  }

  // Climb through contiguous shell wrappers (e.g. NP -> PP -> DelimP -> DelimP)
  while (idx > 0 && SHELL_CATEGORIES.has(path[idx - 1].category)) {
    idx -= 1;
  }

  const outerNode = path[idx];
  // Unwrap downward to find the inner NP and collect every particle layer
  const config: ParticleStackConfig = {
    postposition: null,
    structuralCase: null,
    innerDelimiter: null,
    outerDelimiter: null,
  };

  let cur: SyntaxNode | undefined = outerNode;
  let innerNp: SyntaxNode | null = null;
  let guard = 0;

  while (cur && guard < 8) {
    guard += 1;
    if (cur.category === 'NP') {
      innerNp = cur;
      break;
    }
    if (!SHELL_CATEGORIES.has(cur.category) || !cur.children || cur.children.length === 0) {
      break;
    }

    // Collect particle terminal children at this shell level
    for (const child of cur.children) {
      if (PARTICLE_TERMINALS.has(child.category) && child.particleKey) {
        const meta = getParticleMeta(child.particleKey);
        if (meta) {
          if (meta.layer === 'postposition' && !config.postposition) {
            config.postposition = child.particleKey;
          } else if (meta.layer === 'case' && !config.structuralCase) {
            config.structuralCase = child.particleKey;
          } else if (meta.layer === 'delimiter-inner' && !config.innerDelimiter) {
            config.innerDelimiter = child.particleKey;
          } else if (meta.layer === 'delimiter-outer' && !config.outerDelimiter) {
            config.outerDelimiter = child.particleKey;
          }
        } else if (child.category === 'P') {
          config.postposition = child.particleKey;
        } else if (child.category === 'K') {
          if (child.particleKey === 'TOP' || child.particleKey === 'ALSO') {
            config.outerDelimiter = child.particleKey;
          } else if (child.particleKey === 'ONLY') {
            config.innerDelimiter = child.particleKey;
          } else {
            config.structuralCase = child.particleKey;
          }
        }
      }
    }

    // Descend into the left/non-particle child (another shell or NP)
    cur = cur.children.find(
      (c) => SHELL_CATEGORIES.has(c.category) || c.category === 'NP'
    );
  }

  if (!innerNp) return null;

  // Bare NP with no particles at all → mark structuralCase as 'DROP'
  if (
    !config.postposition &&
    !config.structuralCase &&
    !config.innerDelimiter &&
    !config.outerDelimiter
  ) {
    config.structuralCase = 'DROP';
  }

  return {
    outerNodeId: outerNode.id,
    innerNp,
    baseRole: outerNode.role,
    config,
  };
}

export interface ParticleStackAnalysis {
  normalizedConfig: ParticleStackConfig;
  /** Ordered sequence of particle keys from innermost (closest to NP) to outermost */
  orderedKeys: ParticleKey[];
  /** Surface preview pieces resolved with live batchim allomorphy */
  resolvedPieces: Array<{
    key: ParticleKey;
    korean: string;
    gloss: string;
    layer: ParticleOptionMeta['layer'];
    rule: string;
  }>;
  surfacePreview: string;
  infoStructureLabel: string;
  pragmaticNote: string;
  /** Explains any automatic Korean constraint / override that fired */
  constraintNotes: string[];
  /** True if 밖에 is active and needs clause-mate negation */
  needsNegation: boolean;
}

/**
 * Applies authentic Korean 3-layer particle co-occurrence & override constraints,
 * resolves batchim allomorphy across the entire chain (e.g. 도서관 + 에서 + 만 + 은 -> 도서관에서만은),
 * and produces a pedagogical analysis.
 */
export function analyzeParticleStack(
  npSurfaceKorean: string,
  rawConfig: ParticleStackConfig
): ParticleStackAnalysis {
  const normalized: ParticleStackConfig = { ...rawConfig };
  const constraintNotes: string[] = [];

  const innerMeta = normalized.innerDelimiter
    ? getParticleMeta(normalized.innerDelimiter)
    : undefined;
  const outerMeta = normalized.outerDelimiter
    ? getParticleMeta(normalized.outerDelimiter)
    : undefined;

  // Constraint 1: Structural NOM/ACC cannot directly stack after a semantic Postposition
  // (Exception: GEN 의 CAN stack after 에서/에게/(으)로, e.g., 도서관에서의!)
  if (
    normalized.postposition &&
    normalized.structuralCase &&
    normalized.structuralCase !== 'DROP' &&
    normalized.structuralCase !== 'GEN'
  ) {
    constraintNotes.push(
      `Structural case (${getParticleMeta(normalized.structuralCase)?.label}) cannot stack directly after postposition ${getParticleMeta(normalized.postposition)?.label} (*에서가). Delimiters (만, 은/는, 도) stack instead!`
    );
    normalized.structuralCase = null;
  }

  // Constraint 2: Outer discourse delimiters (은/는, 도, (이)라도, (이)나) and overriding inner delimiters (조차, 마저, 밖에)
  // suppress structural NOM (이/가) and ACC (을/를). (Honorific 께서 CAN host outer delimiters: 선생님께서만은!)
  const overridesCase = Boolean(
    outerMeta?.overridesStructuralCase || innerMeta?.overridesStructuralCase
  );
  if (
    overridesCase &&
    (normalized.structuralCase === 'NOM' || normalized.structuralCase === 'ACC')
  ) {
    const culprit = outerMeta?.label ?? innerMeta?.label ?? 'delimiter';
    const suppressed = getParticleMeta(normalized.structuralCase)?.label;
    constraintNotes.push(
      `Case Override Rule: ${culprit} suppresses structural ${suppressed} (*가은 / *을도 are ungrammatical in Korean).`
    );
    normalized.structuralCase = null;
  }

  // Constraint 3: 밖에, 조차, 마저 cannot also take outer 은/는 or 도 in standard Korean (*밖에은, *조차도 is colloquial/redundant)
  if (
    normalized.innerDelimiter === 'ONLY_NPI' &&
    normalized.outerDelimiter
  ) {
    constraintNotes.push(
      `NPI delimiter 밖에 closes the nominal edge—outer ${outerMeta?.label} cannot stack outside 밖에 (*밖에는).`
    );
    normalized.outerDelimiter = null;
  }

  // Compute strict inner-to-outer morpheme order:
  // Case A (Honorific 께서): NP → 께서 (inherent hon) → Inner Focus (만/까지) → Outer Discourse (은/는/도)
  // Case B (Postposition):   NP → P (에서/에게/(으)로) → Inner Focus (만/까지/조차/마저/밖에) → GEN(의) OR Outer Discourse (은/는/도/(이)라도)
  // Case C (Bare NP + Inner 만/까지 + Structural NOM/ACC): NP → 만/까지 → 이/가 or 을/를 (e.g. 민수만이, 책만을!)
  const orderedKeys: ParticleKey[] = [];

  if (normalized.postposition) {
    orderedKeys.push(normalized.postposition);
  }
  if (normalized.structuralCase === 'NOM_HON') {
    orderedKeys.push('NOM_HON');
  }
  if (normalized.innerDelimiter) {
    orderedKeys.push(normalized.innerDelimiter);
  }
  if (
    normalized.structuralCase &&
    normalized.structuralCase !== 'DROP' &&
    normalized.structuralCase !== 'NOM_HON'
  ) {
    orderedKeys.push(normalized.structuralCase);
  }
  if (normalized.outerDelimiter) {
    orderedKeys.push(normalized.outerDelimiter);
  }

  // Resolve sequential batchim allomorphy across the entire chain!
  // Example: 민수 (vowel) + 만 (ㄴ batchim) + NOM -> 이 (NOT 가!) -> 민수만이!
  // Example: 도서관 + 에서 (vowel) + 만 (ㄴ batchim) + TOP -> 은 (NOT 는!) -> 도서관에서만은!
  let runningText = npSurfaceKorean || '사과';
  const resolvedPieces: ParticleStackAnalysis['resolvedPieces'] = [];

  for (const key of orderedKeys) {
    const res = selectParticle(runningText, key);
    const meta = getParticleMeta(key);
    resolvedPieces.push({
      key,
      korean: res.korean,
      gloss: res.gloss,
      layer: meta?.layer ?? 'case',
      rule: res.rule,
    });
    runningText += res.korean;
  }

  // Information structure & pragmatic synthesis
  let infoStructureLabel = 'Bare NP (Case Drop Ø)';
  let pragmaticNote =
    'Structural case dropped (natural in spoken Korean when grammatical role is recoverable from context and adjacency). Semantic postpositions like 에서/에게 cannot drop as freely.';

  if (orderedKeys.length > 0) {
    const outerKey = orderedKeys[orderedKeys.length - 1];
    const outerInfo = getParticleMeta(outerKey);
    const innerInfo = normalized.innerDelimiter
      ? getParticleMeta(normalized.innerDelimiter)
      : undefined;

    if (normalized.innerDelimiter === 'ONLY_NPI') {
      infoStructureLabel = 'NPI Exclusive Focus (밖에 + Neg)';
      pragmaticNote = `Restricts the clause exclusively to "${npSurfaceKorean}" ("nothing but ${npSurfaceKorean}"). Strictly requires clause-mate negation to be grammatical.`;
    } else if (normalized.innerDelimiter && normalized.outerDelimiter) {
      infoStructureLabel = `Stacked Focus + Discourse (${innerInfo?.label} + ${outerInfo?.label})`;
      pragmaticNote = `Layered information structure: ${innerInfo?.label} narrows the focus domain to "${npSurfaceKorean}", and outer ${outerInfo?.label} anchors it in discourse contrast/addition.`;
    } else if (
      normalized.innerDelimiter &&
      (normalized.structuralCase === 'NOM' || normalized.structuralCase === 'ACC')
    ) {
      infoStructureLabel = `Inner Focus + Structural Case (${innerInfo?.label} + ${outerInfo?.label})`;
      pragmaticNote = `Because ${innerInfo?.label} sits in the inner delimiter slot, structural ${outerInfo?.label} can attach right outside it (${runningText})—notice how batchim adapts to ${innerInfo?.label}!`;
    } else if (outerInfo) {
      infoStructureLabel = outerInfo.infoStructure ?? `${outerInfo.label} (${outerInfo.meaning})`;
      pragmaticNote = outerInfo.nuance;
    }
  }

  return {
    normalizedConfig: normalized,
    orderedKeys,
    resolvedPieces,
    surfacePreview: runningText,
    infoStructureLabel,
    pragmaticNote,
    constraintNotes,
    needsNegation: normalized.innerDelimiter === 'ONLY_NPI',
  };
}

/**
 * Checks whether the clause containing a target node has clause-mate negation
 * (Neg node, NegP, or inherently negative predicate stems like 없-, 않-, 못하-, 아니-).
 */
export function clauseHasNegation(clauseRoot: SyntaxNode): boolean {
  let found = false;
  function walk(node: SyntaxNode) {
    if (found) return;
    if (node.category === 'Neg' || node.category === 'NegP') {
      found = true;
      return;
    }
    if (!node.children || node.children.length === 0) {
      const k = node.korean ?? '';
      if (
        node.category === 'V' ||
        node.category === 'Adj' ||
        node.category === 'Aux' ||
        node.category === 'Cop'
      ) {
        if (
          /^(없|않|못|모르|아니)/.test(k) ||
          /(지\s?않|없어요|없습니다|없다|않아요|않습니다|못해요|못합니다|아니에요|아닙니다|몰라요)/.test(k)
        ) {
          found = true;
          return;
        }
      }
      return;
    }
    // Don't descend into nested independent subordinate/relative clauses for clause-mate NPI check
    for (const child of node.children) {
      if (child.category === 'RelP' || child.category === 'SubP' || child.category === 'QuotP') {
        continue;
      }
      walk(child);
    }
  }
  walk(clauseRoot);
  return found;
}

/**
 * Finds if a node's active scope domain should be visually highlighted on the canvas
 * (when a DelimP, TopP, or Delim head is selected).
 */
export interface FocusScopeHighlight {
  shellId: string;
  scopeTargetId: string;
  label: string;
  delimiterKorean: string;
  isNpi: boolean;
}

export function getActiveFocusScope(
  root: SyntaxNode,
  selectedNodeId: string
): FocusScopeHighlight | null {
  const path: SyntaxNode[] = [];
  function trace(cur: SyntaxNode): boolean {
    path.push(cur);
    if (cur.id === selectedNodeId) return true;
    if (cur.children) {
      for (const c of cur.children) {
        if (trace(c)) return true;
      }
    }
    path.pop();
    return false;
  }
  if (!trace(root)) return null;

  // Find the nearest DelimP or TopP at or immediately above the selection
  let shell: SyntaxNode | null = null;
  for (let i = path.length - 1; i >= 0; i--) {
    const n = path[i];
    if (n.category === 'DelimP' || n.category === 'TopP') {
      shell = n;
      break;
    }
    // Stop climbing if we leave the nominal shell
    if (n.category === 'VP' || n.category === 'S' || n.category === 'RelP' || n.category === 'SubP') {
      break;
    }
  }

  if (!shell || !shell.children || shell.children.length < 2) return null;

  const head = shell.children[shell.children.length - 1];
  const scopeTarget = shell.children[0];
  const meta = head.particleKey ? getParticleMeta(head.particleKey) : undefined;
  if (!meta && shell.category !== 'TopP' && shell.category !== 'DelimP') return null;

  const delimLabel = meta?.label ?? head.korean ?? 'Delim';
  const kind =
    head.particleKey === 'ONLY_NPI'
      ? `NPI Scope (${delimLabel} → Neg)`
      : shell.category === 'TopP' || head.particleKey === 'TOP'
        ? `Topic / Contrast Frame (${delimLabel})`
        : `Focus Scope (${delimLabel})`;

  return {
    shellId: shell.id,
    scopeTargetId: scopeTarget.id,
    label: kind,
    delimiterKorean: delimLabel,
    isNpi: head.particleKey === 'ONLY_NPI',
  };
}

// ============================================================================
// CLAUSE-ATTACHMENT HEIGHT ANALYZER (VP / TP / CP Linkage — zero AI tokens!)
// ============================================================================

export interface ClauseConnectiveMeta {
  id: string;
  korean: string;
  romanization: string;
  gloss: string;
  english: string;
  height: 'vP / VP (Low)' | 'TP (Mid)' | 'CP (High)';
  allowsOwnTense: boolean;
  allowsDifferentSubject: boolean;
  allowsImperativeMain: boolean;
  syntacticRule: string;
  contrastExample: string;
}

export const CLAUSE_CONNECTIVES: ClauseConnectiveMeta[] = [
  {
    id: 'eoseo',
    korean: '어서',
    romanization: 'eoseo',
    gloss: 'because/so',
    english: 'because / and then',
    height: 'vP / VP (Low)',
    allowsOwnTense: false,
    allowsDifferentSubject: true,
    allowsImperativeMain: false,
    syntacticRule:
      'Attaches LOW inside vP/VP below Tense (T). Because it sits under matrix Tense and Mood, past tense (*먹었어서) and imperative/propositive main clauses (*비가 와서 우산을 쓰세요) are blocked!',
    contrastExample: '비가 와서 집에 있어요 (✅) vs. *비가 왔어서 집에 있어요 (*)',
  },
  {
    id: 'myeonseo',
    korean: '면서',
    romanization: 'myeonseo',
    gloss: 'while',
    english: 'while doing',
    height: 'vP / VP (Low)',
    allowsOwnTense: false,
    allowsDifferentSubject: false,
    allowsImperativeMain: true,
    syntacticRule:
      'Attaches LOW at vP/VP level, sharing both the matrix subject (Same-Subject Constraint) and the matrix Tense head.',
    contrastExample: '음악을 들으면서 공부했어요 (same subject, tense only on final verb)',
  },
  {
    id: 'go',
    korean: '고',
    romanization: 'go',
    gloss: 'and/then',
    english: 'and / and then',
    height: 'TP (Mid)',
    allowsOwnTense: true,
    allowsDifferentSubject: true,
    allowsImperativeMain: true,
    syntacticRule:
      'Structurally ambiguous! Sequential/manner -고 attaches low (VP, tense shared), while coordinate -고 attaches mid (TP), permitting independent tense and different subjects.',
    contrastExample: '민수는 밥을 먹었고 지수는 커피를 마셨어요 (TP coordination)',
  },
  {
    id: 'jiman',
    korean: '지만',
    romanization: 'jiman',
    gloss: 'but/although',
    english: 'although / but',
    height: 'TP (Mid)',
    allowsOwnTense: true,
    allowsDifferentSubject: true,
    allowsImperativeMain: true,
    syntacticRule:
      'Attaches at TP level above Tense, so the subordinate clause carries its own past/future tense (-았지만, -겠지만) and switches subjects freely.',
    contrastExample: '어제는 바빴지만 오늘은 한가해요 (independent tense in both TPs)',
  },
  {
    id: 'neunde',
    korean: '는데',
    romanization: 'neunde',
    gloss: 'background/but',
    english: 'given that / while / but',
    height: 'TP (Mid)',
    allowsOwnTense: true,
    allowsDifferentSubject: true,
    allowsImperativeMain: true,
    syntacticRule:
      'Attaches at TP/Mood boundary to set discourse background or soft contrast; allows independent tense (-았는데) and pairs naturally with requests or questions.',
    contrastExample: '비가 오는데 우산 있어요? (background TP + interrogative main CP)',
  },
  {
    id: 'myeon',
    korean: '면',
    romanization: 'myeon',
    gloss: 'if/when',
    english: 'if / when',
    height: 'CP (High)',
    allowsOwnTense: true,
    allowsDifferentSubject: true,
    allowsImperativeMain: true,
    syntacticRule:
      'Conditional -(으)면 projects a high CP adjunct with full access to tense (-았으면 counterfactual), subject switch, and imperative/propositive main clauses.',
    contrastExample: '시간이 있으면 같이 가요! (CP conditional + propositive main clause)',
  },
  {
    id: 'nikka',
    korean: '으니까',
    romanization: 'eunikka',
    gloss: 'since/because',
    english: 'since / because (speaker reason)',
    height: 'CP (High)',
    allowsOwnTense: true,
    allowsDifferentSubject: true,
    allowsImperativeMain: true,
    syntacticRule:
      'Unlike low -아/어서, causal -(으)니까 attaches HIGH at CP! That is why it freely takes past tense (먹었으니까) and licenses imperatives/suggestions (추우니까 옷 입으세요).',
    contrastExample: '비가 왔으니까 우산을 챙기세요 (✅ high CP reason + imperative)',
  },
];

export function matchClauseConnective(koreanText: string): ClauseConnectiveMeta | null {
  const clean = koreanText.trim();
  if (!clean) return null;
  if (/^(아|어|여)서$/.test(clean)) return CLAUSE_CONNECTIVES[0];
  if (/^(으)?면서$/.test(clean)) return CLAUSE_CONNECTIVES[1];
  if (clean === '고') return CLAUSE_CONNECTIVES[2];
  if (clean === '지만') return CLAUSE_CONNECTIVES[3];
  if (/^(으)?ㄴ데$|^는데$/.test(clean)) return CLAUSE_CONNECTIVES[4];
  if (/^(으)?면$/.test(clean)) return CLAUSE_CONNECTIVES[5];
  if (/^(으)?니까$/.test(clean)) return CLAUSE_CONNECTIVES[6];
  return null;
}
