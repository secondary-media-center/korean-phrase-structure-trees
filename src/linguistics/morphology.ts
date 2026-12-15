import { decomposeHangul } from './hangul';
import type { SyntaxNode } from './types';

export type MorphemeSlotRole =
  | 'stem'
  | 'voice'
  | 'honorific'
  | 'tense'
  | 'mood'
  | 'connective';

export interface MorphemeSlot {
  surface: string;
  role: MorphemeSlotRole;
  label: string;
  gloss: string;
  detail: string;
}

export interface PredicateMorphologyAnalysis {
  surface: string;
  speechLevel: string;
  tenseLabel: string;
  hasHonorific: boolean;
  slots: MorphemeSlot[];
  summary: string;
}

const PREDICATE_CATEGORIES = new Set(['V', 'Adj', 'Cop', 'Aux']);

/**
 * Deterministic agglutinative slot dissector for Korean verbs, descriptive verbs,
 * copulas, and auxiliary predicates.
 * Mirrors Korean's strict morpho-syntactic hierarchy:
 * [Root/Stem] -> [Voice/Derivational] -> [Honorific -(으)시-] -> [Tense -았/었/겠-] -> [Speech Level / Mood / Ending]
 */
export function dissectKoreanPredicate(node: SyntaxNode): PredicateMorphologyAnalysis | null {
  if (!PREDICATE_CATEGORIES.has(node.category)) return null;
  const raw = (node.korean ?? '').trim();
  if (!raw || !/[가-힣]/.test(raw)) return null;

  const gloss = (node.gloss ?? '').toUpperCase();
  const slots: MorphemeSlot[] = [];

  // Special handling for polite/plain copula particles (이에요 / 예요 / 이다 / 다 / 입니다 / 이었어요 / 였어요)
  if (node.category === 'Cop') {
    if (raw === '이에요' || raw === '예요') {
      slots.push(
        {
          surface: raw === '이에요' ? '이-' : '(이)-',
          role: 'stem',
          label: 'Copula Stem',
          gloss: 'COP',
          detail:
            raw === '이에요'
              ? 'Full copula stem 이- kept after a batchim consonant.'
              : 'Copula stem 이- contracts with -어요 into 예요 after a vowel.',
        },
        {
          surface: '-어요',
          role: 'mood',
          label: 'Polite (해요체)',
          gloss: 'POL',
          detail: 'Everyday polite sentence-final ending.',
        }
      );
      return {
        surface: raw,
        speechLevel: 'Polite (해요체)',
        tenseLabel: 'Present',
        hasHonorific: false,
        slots,
        summary: 'Bound copula attaching directly to the predicate noun with batchim agreement.',
      };
    }
    if (raw === '입니다' || raw === '입니까') {
      const isQ = raw.endsWith('까');
      slots.push(
        {
          surface: '이-',
          role: 'stem',
          label: 'Copula Stem',
          gloss: 'COP',
          detail: 'Equative copula "to be".',
        },
        {
          surface: isQ ? '-ㅂ니까' : '-ㅂ니다',
          role: 'mood',
          label: isQ ? 'Formal Question' : 'Formal (합쇼체)',
          gloss: isQ ? 'FORM.Q' : 'FORM.DECL',
          detail: 'High-formality deferential ending used in presentations, news, and formal service.',
        }
      );
      return {
        surface: raw,
        speechLevel: 'Formal Deferential (합쇼체)',
        tenseLabel: 'Present',
        hasHonorific: false,
        slots,
        summary: 'Formal deferential copula closing the clause.',
      };
    }
    if (raw === '이었어요' || raw === '였어요') {
      slots.push(
        {
          surface: raw.startsWith('이') ? '이-' : '(이)-',
          role: 'stem',
          label: 'Copula Stem',
          gloss: 'COP',
          detail: 'Equative copula stem.',
        },
        {
          surface: '-었-',
          role: 'tense',
          label: 'Past Tense',
          gloss: 'PST',
          detail: 'Past tense infix (-았/었-).',
        },
        {
          surface: '-어요',
          role: 'mood',
          label: 'Polite (해요체)',
          gloss: 'POL',
          detail: 'Polite speech-level ending.',
        }
      );
      return {
        surface: raw,
        speechLevel: 'Polite (해요체)',
        tenseLabel: 'Past',
        hasHonorific: false,
        slots,
        summary: 'Past-tense polite copula ("was / were").',
      };
    }
  }

  let working = raw.replace(/[?!.]+$/, '');
  const isQuestionMark = raw.endsWith('?');
  let moodSlot: MorphemeSlot | null = null;
  let tenseSlot: MorphemeSlot | null = null;
  let honSlot: MorphemeSlot | null = null;
  let voiceSlot: MorphemeSlot | null = null;
  let speechLevel = 'Polite (해요체)';
  let tenseLabel = 'Present';

  // 1. Peel outermost Mood / Speech Level / Adnominal / Connective ending
  const hasPrecomposedBieupNida =
    working.length >= 3 &&
    working.endsWith('니다') &&
    decomposeHangul(working[working.length - 3])?.jong === 'ㅂ';
  const hasPrecomposedBieupNikka =
    working.length >= 3 &&
    working.endsWith('니까') &&
    decomposeHangul(working[working.length - 3])?.jong === 'ㅂ';

  if (working.endsWith('습니다') || working.endsWith('ㅂ니다') || hasPrecomposedBieupNida) {
    const isEup = working.endsWith('습니다');
    moodSlot = {
      surface: isEup ? '-습니다' : '-ㅂ니다',
      role: 'mood',
      label: 'Formal (합쇼체)',
      gloss: 'FORM.DECL',
      detail: 'Deferential formal declarative ending (CP mood head).',
    };
    speechLevel = 'Formal Deferential (합쇼체)';
    working = isEup
      ? working.slice(0, -3)
      : working.endsWith('ㅂ니다')
        ? working.slice(0, -3)
        : stripBieupEnding(working.slice(0, -2));
  } else if (working.endsWith('습니까') || working.endsWith('ㅂ니까') || hasPrecomposedBieupNikka) {
    const isEup = working.endsWith('습니까');
    moodSlot = {
      surface: isEup ? '-습니까' : '-ㅂ니까',
      role: 'mood',
      label: 'Formal Question',
      gloss: 'FORM.Q',
      detail: 'Deferential formal interrogative ending.',
    };
    speechLevel = 'Formal Deferential (합쇼체)';
    working = isEup
      ? working.slice(0, -3)
      : working.endsWith('ㅂ니까')
        ? working.slice(0, -3)
        : stripBieupEnding(working.slice(0, -2));
  } else if (working.endsWith('세요') || working.endsWith('으세요')) {
    const hasEu = working.endsWith('으세요');
    honSlot = {
      surface: hasEu ? '-(으)시-' : '-시-',
      role: 'honorific',
      label: 'Honorific',
      gloss: 'HON',
      detail: 'Subject honorific suffix -(으)시- elevating the subject.',
    };
    moodSlot = {
      surface: '-어요',
      role: 'mood',
      label: 'Polite (해요체)',
      gloss: 'POL',
      detail: 'Fuses with -시- to form -(으)세요 (polite declarative or polite request).',
    };
    speechLevel = 'Polite Honorific (해요체)';
    working = working.slice(0, hasEu ? -3 : -2);
  } else if (working.endsWith('거예요') || working.endsWith('을 거예요') || working.endsWith('ㄹ 거예요')) {
    tenseSlot = {
      surface: '-(으)ㄹ 거-',
      role: 'tense',
      label: 'Future / Intent',
      gloss: 'FUT',
      detail: 'Prospective adnominal -(으)ㄹ + bound noun 것 ("will / going to").',
    };
    moodSlot = {
      surface: '-예요',
      role: 'mood',
      label: 'Polite (해요체)',
      gloss: 'POL',
      detail: 'Polite copula closing the future construction.',
    };
    tenseLabel = 'Future';
    working = working.replace(/\s*거예요$/, '');
  } else if (working.endsWith('어요') || working.endsWith('아요') || working.endsWith('해요') || working.endsWith('예요')) {
    moodSlot = {
      surface: working.endsWith('해요') ? '-아요/어요' : `-${working.slice(-2)}`,
      role: 'mood',
      label: isQuestionMark ? 'Polite Question' : 'Polite (해요체)',
      gloss: isQuestionMark ? 'POL.Q' : 'POL',
      detail: 'Standard everyday polite speech-level ending (CP).',
    };
    speechLevel = 'Polite (해요체)';
    if (working.endsWith('해요')) {
      working = working.slice(0, -2) + '하';
    } else {
      working = working.slice(0, -2);
    }
  } else if (working.endsWith('나요') || working.endsWith('가요')) {
    moodSlot = {
      surface: `-${working.slice(-2)}`,
      role: 'mood',
      label: 'Soft Question',
      gloss: 'POL.Q',
      detail: 'Soft, conversational polite question ending.',
    };
    speechLevel = 'Polite (해요체)';
    working = working.slice(0, -2);
  } else if (working.endsWith('요') && working.length >= 2) {
    moodSlot = {
      surface: '-아/어요',
      role: 'mood',
      label: isQuestionMark ? 'Polite Question' : 'Polite (해요체)',
      gloss: isQuestionMark ? 'POL.Q' : 'POL',
      detail: 'Contracted polite ending (stem vowel fused with -아/어 + 요).',
    };
    speechLevel = 'Polite (해요체)';
    working = working.slice(0, -1);
  } else if (working.endsWith('는다') || working.endsWith('ㄴ다') || working.endsWith('다')) {
    moodSlot = {
      surface: working.endsWith('는다') ? '-는다' : '-다',
      role: 'mood',
      label: 'Plain (해라체)',
      gloss: 'PLAIN',
      detail: 'Plain declarative / written style ending (also used inside -다고 quotations).',
    };
    speechLevel = 'Plain / Written (해라체)';
    working = working.endsWith('는다') ? working.slice(0, -2) : working.slice(0, -1);
  } else if (gloss.includes('ADN') || node.role?.toLowerCase().includes('adnominal')) {
    const lastCh = working[working.length - 1];
    const parts = lastCh ? decomposeHangul(lastCh) : null;
    const isPresentAdn = working.endsWith('는');
    const isPastAdn = Boolean(parts && parts.jong === 'ㄴ') || working.endsWith('은');
    const isFutAdn = Boolean(parts && parts.jong === 'ㄹ') || working.endsWith('을');
    moodSlot = {
      surface: isPresentAdn ? '-는' : isFutAdn ? '-(으)ㄹ' : '-(으)ㄴ',
      role: 'connective',
      label: 'Adnominal Relativizer',
      gloss: isPresentAdn ? 'PRS.ADN' : isFutAdn ? 'FUT.ADN' : 'PST/STAT.ADN',
      detail: 'Turns this predicate into a left-branching modifier directly in front of the head noun.',
    };
    speechLevel = 'Adnominal Clause Modifier';
    tenseLabel = isPresentAdn ? 'Present / Ongoing' : isFutAdn ? 'Future / Prospective' : 'Past / Stative';
    if (isPresentAdn) {
      working = working.slice(0, -1);
    }
  } else if (working.endsWith('고') || working.endsWith('게') || working.endsWith('지')) {
    const suffix = working.slice(-1);
    moodSlot = {
      surface: `-${suffix}`,
      role: 'connective',
      label:
        suffix === '고'
          ? 'Linker (-고)'
          : suffix === '게'
            ? 'Causative/Result (-게)'
            : 'Negation Linker (-지)',
      gloss: suffix === '고' ? 'COMP' : suffix === '게' ? 'CAUS' : 'NEG.COMP',
      detail: 'Links this main verb stem rightward into its auxiliary or matrix predicate.',
    };
    speechLevel = 'Non-finite Verb Stem';
    working = working.slice(0, -1);
  } else if (working.endsWith('아') || working.endsWith('어') || working.endsWith('해')) {
    moodSlot = {
      surface: working.endsWith('해') ? '-아/어' : `-${working.slice(-1)}`,
      role: 'mood',
      label: 'Casual (반말)',
      gloss: 'CASUAL',
      detail: 'Intimate/casual speech level used with close friends or younger peers.',
    };
    speechLevel = 'Casual (반말)';
    working = working.endsWith('해') ? working.slice(0, -1) + '하' : working.slice(0, -1);
  }

  // 2. Peel Tense infix (-았/었/였/셨/겠-) from the right of remaining stem
  if (!tenseSlot && working.length > 0) {
    const lastChar = working[working.length - 1];
    const dec = decomposeHangul(lastChar);
    if (lastChar === '겠') {
      tenseSlot = {
        surface: '-겠-',
        role: 'tense',
        label: 'Volition / Conjecture',
        gloss: 'FUT/MOD',
        detail: 'Marks speaker intention or polite conjecture in the TP slot.',
      };
      tenseLabel = 'Future / Conjectural';
      working = working.slice(0, -1);
    } else if (lastChar === '셨') {
      honSlot = {
        surface: '-(으)시-',
        role: 'honorific',
        label: 'Honorific',
        gloss: 'HON',
        detail: 'Subject honorific -(으)시- fused with past tense -었- → 셨.',
      };
      tenseSlot = {
        surface: '-었-',
        role: 'tense',
        label: 'Past Tense',
        gloss: 'PST',
        detail: 'Past tense infix (TP head) fused into 셨.',
      };
      tenseLabel = 'Past';
      working = working.slice(0, -1);
      if (working.endsWith('으') && working.length >= 2) {
        working = working.slice(0, -1);
      }
    } else if (lastChar === '했') {
      tenseSlot = {
        surface: '-았/었-',
        role: 'tense',
        label: 'Past Tense',
        gloss: 'PST',
        detail: '하 + 였 → 했 (past tense contraction).',
      };
      tenseLabel = 'Past';
      working = working.slice(0, -1) + '하';
    } else if (lastChar === '았' || lastChar === '었' || lastChar === '였') {
      tenseSlot = {
        surface: `-${lastChar}-`,
        role: 'tense',
        label: 'Past Tense',
        gloss: 'PST',
        detail: 'Past tense infix (-았- after bright vowel ㅏ/ㅗ, -었- elsewhere).',
      };
      tenseLabel = 'Past';
      working = working.slice(0, -1);
    } else if (dec && dec.jong === 'ㅆ') {
      // Contracted past syllable (e.g., 갔-, 왔-, 샀-, 마셨-, 썼-, 봤-)
      tenseSlot = {
        surface: '-았/었-',
        role: 'tense',
        label: 'Past Tense (Fused)',
        gloss: 'PST',
        detail: `Past tense -았/었- fused into the syllable "${lastChar}" (ㅆ batchim).`,
      };
      tenseLabel = 'Past';
    }
  }

  // 3. Peel Subject Honorific -(으)시- if still present
  if (!honSlot && (working.endsWith('으시') || working.endsWith('시') || working.endsWith('으신') || working.endsWith('신'))) {
    const isEu = working.endsWith('으시') || working.endsWith('으신');
    honSlot = {
      surface: isEu ? '-으시-' : '-시-',
      role: 'honorific',
      label: 'Honorific',
      gloss: 'HON',
      detail: 'Subject honorific agreement matching an honored subject (e.g. 선생님께서).',
    };
    working = working.slice(0, isEu ? -2 : -1);
  }

  // 4. Detect morphological causative/passive hints (-이/히/리/기-) from gloss
  if (gloss.includes('CAUS') || gloss.includes('PASS')) {
    voiceSlot = {
      surface: 'Voice',
      role: 'voice',
      label: gloss.includes('PASS') ? 'Passive' : 'Causative',
      gloss: gloss.includes('PASS') ? 'PASS' : 'CAUS',
      detail: 'Voice morpheme altering argument structure inside vP/VoiceP.',
    };
  }

  const stemSurface = working.trim() || raw;
  slots.push({
    surface: `${stemSurface}-`,
    role: 'stem',
    label: node.category === 'Adj' ? 'Adjective Root' : 'Verb Stem',
    gloss: (node.english || node.gloss || 'STEM').split(/[.;,]/)[0].trim(),
    detail: 'Lexical core carrying the dictionary meaning.',
  });
  if (voiceSlot) slots.push(voiceSlot);
  if (honSlot) slots.push(honSlot);
  if (tenseSlot) slots.push(tenseSlot);
  if (moodSlot) slots.push(moodSlot);

  const hasHonorific = Boolean(honSlot) || gloss.includes('HON');
  if (hasHonorific && !speechLevel.includes('Honorific')) {
    speechLevel = `${speechLevel} · Honorific`;
  }

  const summary =
    slots.length > 1
      ? `Korean builds this predicate rightwards in strict mirror order: ${slots
          .map((s) => s.label)
          .join(' → ')}.`
      : `Bare predicate stem "${stemSurface}" carrying lexical meaning.`;

  return {
    surface: raw,
    speechLevel,
    tenseLabel,
    hasHonorific,
    slots,
    summary,
  };
}

function stripBieupEnding(stemWithBieup: string): string {
  if (!stemWithBieup) return stemWithBieup;
  const last = stemWithBieup[stemWithBieup.length - 1];
  const dec = decomposeHangul(last);
  if (dec && dec.jong === 'ㅂ') {
    // Reconstruct syllable without ㅂ batchim (e.g. 갑 -> 가, 하십 -> 하시)
    const code = last.charCodeAt(0) - 0xac00;
    const withoutJong = Math.floor(code / 28) * 28 + 0xac00;
    return stemWithBieup.slice(0, -1) + String.fromCharCode(withoutJong);
  }
  return stemWithBieup;
}
