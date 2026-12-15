export type ThemeMode = 'light' | 'dark' | 'color';
export type LayoutMode = 'auto' | 'desktop' | 'sero' | 'mobile';
export type InteractionMode = 'arrange' | 'scramble';
export type TreeLanguage = 'ko' | 'en';

export type SyntaxFamily =
  | 'clause'
  | 'nominal'
  | 'predicate'
  | 'particle'
  | 'modifier';

export type SyntaxCategory =
  // Clauses & Functional Spine
  | 'S'
  | 'CP'
  | 'TP'
  | 'TopP'
  | 'SubP'
  | 'QuotP'
  // Nominal Domain
  | 'NP'
  | 'KP'
  | 'NomP'
  | 'NumP'
  | 'CoordP'
  // Predicate Domain
  | 'VP'
  | 'AdjP'
  | 'AuxP'
  | 'NegP'
  | 'VoiceP'
  // Modifier & Postpositional Domain
  | 'PP'
  | 'DelimP'
  | 'AdvP'
  | 'RelP'
  // Lexical & Morphemic Heads (Terminals)
  | 'N'
  | 'Pron'
  | 'Det'
  | 'Num'
  | 'V'
  | 'Adj'
  | 'Cop'
  | 'K'
  | 'P'
  | 'Delim'
  | 'Adv'
  | 'Neg'
  | 'Aux'
  | 'T'
  | 'C'
  | 'Conj';

export type ParticleLayer =
  | 'postposition'
  | 'case'
  | 'delimiter-inner'
  | 'delimiter-outer';

export type ParticleKey =
  | 'TOP' // 은/는
  | 'NOM' // 이/가
  | 'ACC' // 을/를
  | 'COM' // 과/와
  | 'INST' // 으로/로
  | 'OR' // 이나/나
  | 'WITH_COLLOQ' // 이랑/랑
  | 'COP_POLITE' // 이에요/예요
  | 'COP_PLAIN' // 이다/다
  | 'VOC' // 아/야
  | 'LOC_AT' // 에
  | 'LOC_IN' // 에서
  | 'DAT' // 에게
  | 'DAT_FROM' // 에게서
  | 'DAT_COLLOQ' // 한테
  | 'DAT_HON' // 께
  | 'NOM_HON' // 께서
  | 'GEN' // 의
  | 'ALSO' // 도
  | 'ONLY' // 만
  | 'EVEN_UPTO' // 까지 (scalar focus)
  | 'EVEN_NOT' // 조차
  | 'EVEN_LAST' // 마저
  | 'ONLY_NPI' // 밖에 (requires negation)
  | 'AT_LEAST' // (이)라도
  | 'FROM' // 부터
  | 'UNTIL' // 까지 (endpoint)
  | 'COMP' // 보다
  | 'LIKE' // 처럼
  | 'AS_MUCH'; // 만큼

export interface SyntaxNode {
  id: string;
  category: SyntaxCategory;
  /** Short functional role label, e.g., "Subject", "Direct Object", "Topic", "Head Verb" */
  role?: string;
  /** Korean surface string for terminal nodes (or dynamic base if particleKey is set) */
  korean?: string;
  /** Romanization for terminal nodes */
  romanization?: string;
  /** English gloss for terminal nodes (e.g. "book", "ACC", "read.POL") */
  gloss?: string;
  /** Natural English equivalent of this terminal */
  english?: string;
  /** Dynamic particle key for automatic batchim allomorphy */
  particleKey?: ParticleKey;
  /** If true, attaches directly to the preceding Korean word with no space */
  attachLeft?: boolean;
  /** Optional custom note specific to this node in a preset sentence */
  customNote?: string;
  /** Child nodes (empty or omitted for lexical terminals) */
  children?: SyntaxNode[];
  /** User-dragged manual offset in canvas coordinates */
  offsetX?: number;
  offsetY?: number;
  /** Exact left-to-right word order index when parsed from an English sentence */
  enOrder?: number;
}

export interface CategoryInfo {
  category: SyntaxCategory;
  name: string;
  koreanName: string;
  family: SyntaxFamily;
  isPhrase: boolean;
  psr: string;
  shortDesc: string;
  deepExplanation: string;
  englishContrast: string;
  growthHint: string;
}

export interface SurfaceSegment {
  nodeId: string;
  korean: string;
  romanization: string;
  gloss: string;
  category: SyntaxCategory;
  family: SyntaxFamily;
  attachLeft: boolean;
  particleRule?: string;
}

export interface LinearizedSentence {
  korean: string;
  romanization: string;
  gloss: string;
  segments: SurfaceSegment[];
  grammaticality: {
    status: 'canonical' | 'scrambled' | 'ungrammatical';
    message: string;
  };
}

export interface LayoutNode {
  id: string;
  node: SyntaxNode;
  x: number;
  y: number;
  width: number;
  height: number;
  depth: number;
  parentId: string | null;
  yieldKorean: string;
  resolvedKorean?: string;
  resolvedGloss?: string;
  particleRule?: string;
}

export interface LayoutEdge {
  id: string;
  fromId: string;
  toId: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  family: SyntaxFamily;
}

export interface TreeLayout {
  nodes: LayoutNode[];
  edges: LayoutEdge[];
  bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    width: number;
    height: number;
  };
}

export interface ExpansionOption {
  id: string;
  label: string;
  koreanPreview: string;
  ruleFormula: string;
  description: string;
  category: SyntaxCategory;
  family: SyntaxFamily;
}

export interface LexiconChoice {
  korean: string;
  romanization: string;
  gloss: string;
  english: string;
  particleKey?: ParticleKey;
  attachLeft?: boolean;
}

export interface SentencePreset {
  id: string;
  number: number;
  tier: 'Foundation' | 'Intermediate' | 'Advanced' | 'Master';
  title: string;
  koreanTitle: string;
  patternTag: string;
  englishTranslation: string;
  summary: string;
  keyInsight: string;
  tree: SyntaxNode;
}

export interface ContextualExplanation {
  title: string;
  koreanTitle: string;
  category: SyntaxCategory;
  family: SyntaxFamily;
  psr: string;
  yieldKorean: string;
  yieldGloss: string;
  whyHere: string;
  particleDetail?: string;
  wordOrderNote?: string;
  englishContrast: string;
  deepLinguistics: string;
}
