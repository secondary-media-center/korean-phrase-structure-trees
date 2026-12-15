import type { ParticleKey } from './types';

const HANGUL_BASE = 0xac00;
const HANGUL_END = 0xd7a3;

/**
 * Extracts the last Hangul syllable character from a string, ignoring punctuation/spaces.
 */
export function getLastHangulChar(text: string): string | null {
  const cleaned = text.replace(/[\s.,?!'"()[\]~·-]+$/g, '');
  for (let i = cleaned.length - 1; i >= 0; i--) {
    const code = cleaned.charCodeAt(i);
    if (code >= HANGUL_BASE && code <= HANGUL_END) {
      return cleaned[i];
    }
  }
  return null;
}

/**
 * Returns the Jongseong (final consonant / batchim) index (0 = no batchim, 1..27 = consonant).
 * Index 8 corresponds to ㄹ (rieul).
 */
export function getBatchimIndex(text: string): number {
  const ch = getLastHangulChar(text);
  if (!ch) return 0;
  const code = ch.charCodeAt(0) - HANGUL_BASE;
  return code % 28;
}

export function hasBatchim(text: string): boolean {
  return getBatchimIndex(text) !== 0;
}

export function hasRieulBatchim(text: string): boolean {
  return getBatchimIndex(text) === 8;
}

const JONGSEONG_NAMES = [
  '',
  'ㄱ',
  'ㄲ',
  'ㄳ',
  'ㄴ',
  'ㄵ',
  'ㄶ',
  'ㄷ',
  'ㄹ',
  'ㄺ',
  'ㄻ',
  'ㄼ',
  'ㄽ',
  'ㄾ',
  'ㄿ',
  'ㅀ',
  'ㅁ',
  'ㅂ',
  'ㅄ',
  'ㅅ',
  'ㅆ',
  'ㅇ',
  'ㅈ',
  'ㅊ',
  'ㅋ',
  'ㅌ',
  'ㅍ',
  'ㅎ',
];

export function getBatchimLabel(text: string): string {
  const idx = getBatchimIndex(text);
  return idx === 0 ? 'vowel (no batchim)' : `consonant batchim ${JONGSEONG_NAMES[idx]}`;
}

const CHOSEONG_NAMES = [
  'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ',
  'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
];

const JUNGSEONG_NAMES = [
  'ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ',
  'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ',
];

export function decomposeHangul(
  char: string
): { cho: string; jung: string; jong: string } | null {
  if (!char) return null;
  const code = char.charCodeAt(0);
  if (code < HANGUL_BASE || code > HANGUL_END) return null;
  const offset = code - HANGUL_BASE;
  const jongIdx = offset % 28;
  const jungIdx = Math.floor(offset / 28) % 21;
  const choIdx = Math.floor(offset / (28 * 21));
  return {
    cho: CHOSEONG_NAMES[choIdx] ?? '',
    jung: JUNGSEONG_NAMES[jungIdx] ?? '',
    jong: JONGSEONG_NAMES[jongIdx] ?? '',
  };
}

export interface ParticleResolution {
  korean: string;
  romanization: string;
  gloss: string;
  rule: string;
}

/**
 * Resolves Korean morphophonological allomorphy for particles and copulas
 * based on the phonological ending (batchim / ㄹ-batchim) of the preceding noun.
 */
export function selectParticle(
  precedingText: string,
  key: ParticleKey
): ParticleResolution {
  const batchim = hasBatchim(precedingText);
  const rieul = hasRieulBatchim(precedingText);
  const lastChar = getLastHangulChar(precedingText) ?? precedingText;
  const endingDesc = getBatchimLabel(precedingText);

  switch (key) {
    case 'TOP':
      return batchim
        ? {
            korean: '은',
            romanization: 'eun',
            gloss: 'TOP',
            rule: `"${lastChar}" ends in a ${endingDesc}, so the topic particle selects 은 (not 는).`,
          }
        : {
            korean: '는',
            romanization: 'neun',
            gloss: 'TOP',
            rule: `"${lastChar}" ends in an open vowel (no batchim), so the topic particle selects 는 (not 은).`,
          };

    case 'NOM':
      return batchim
        ? {
            korean: '이',
            romanization: 'i',
            gloss: 'NOM',
            rule: `"${lastChar}" ends in a ${endingDesc}, so the nominative subject marker selects 이 (not 가).`,
          }
        : {
            korean: '가',
            romanization: 'ga',
            gloss: 'NOM',
            rule: `"${lastChar}" ends in an open vowel (no batchim), so the nominative subject marker selects 가 (not 이).`,
          };

    case 'ACC':
      return batchim
        ? {
            korean: '을',
            romanization: 'eul',
            gloss: 'ACC',
            rule: `"${lastChar}" ends in a ${endingDesc}, so the accusative object marker selects 을 (not 를).`,
          }
        : {
            korean: '를',
            romanization: 'reul',
            gloss: 'ACC',
            rule: `"${lastChar}" ends in an open vowel (no batchim), so the accusative object marker selects 를 (not 을).`,
          };

    case 'COM':
      return batchim
        ? {
            korean: '과',
            romanization: 'gwa',
            gloss: 'and/with',
            rule: `"${lastChar}" ends in a ${endingDesc}, so the conjunctive/comitative particle selects 과 (not 와).`,
          }
        : {
            korean: '와',
            romanization: 'wa',
            gloss: 'and/with',
            rule: `"${lastChar}" ends in an open vowel, so the conjunctive/comitative particle selects 와 (not 과).`,
          };

    case 'INST':
      if (!batchim) {
        return {
          korean: '로',
          romanization: 'ro',
          gloss: 'by/toward',
          rule: `"${lastChar}" ends in an open vowel, so the instrumental/directional particle selects 로.`,
        };
      }
      if (rieul) {
        return {
          korean: '로',
          romanization: 'ro',
          gloss: 'by/toward',
          rule: `"${lastChar}" ends in ㄹ-batchim (rieul). Korean phonology avoids *ㄹ으, so it takes 로 instead of 으로!`,
        };
      }
      return {
        korean: '으로',
        romanization: 'euro',
        gloss: 'by/toward',
        rule: `"${lastChar}" ends in a non-ㄹ ${endingDesc}, so the instrumental/directional particle selects 으로.`,
      };

    case 'OR':
      return batchim
        ? {
            korean: '이나',
            romanization: 'ina',
            gloss: 'or',
            rule: `"${lastChar}" has a ${endingDesc}, selecting 이나.`,
          }
        : {
            korean: '나',
            romanization: 'na',
            gloss: 'or',
            rule: `"${lastChar}" ends in a vowel, selecting 나.`,
          };

    case 'WITH_COLLOQ':
      return batchim
        ? {
            korean: '이랑',
            romanization: 'irang',
            gloss: 'with/and',
            rule: `"${lastChar}" has a ${endingDesc}, selecting 이랑.`,
          }
        : {
            korean: '랑',
            romanization: 'rang',
            gloss: 'with/and',
            rule: `"${lastChar}" ends in a vowel, selecting 랑.`,
          };

    case 'COP_POLITE':
      return batchim
        ? {
            korean: '이에요',
            romanization: 'ieyo',
            gloss: 'COP.POL',
            rule: `"${lastChar}" ends in a ${endingDesc}, so the polite copula selects 이에요 (contracted from 이어요).`,
          }
        : {
            korean: '예요',
            romanization: 'yeyo',
            gloss: 'COP.POL',
            rule: `"${lastChar}" ends in a vowel, so the polite copula contracts to 예요.`,
          };

    case 'COP_PLAIN':
      return batchim
        ? {
            korean: '이다',
            romanization: 'ida',
            gloss: 'COP.PLN',
            rule: `"${lastChar}" ends in a ${endingDesc}, keeping the full copula stem 이다.`,
          }
        : {
            korean: '다',
            romanization: 'da',
            gloss: 'COP.PLN',
            rule: `"${lastChar}" ends in a vowel, allowing the copula stem 이 to elide to 다.`,
          };

    case 'VOC':
      return batchim
        ? {
            korean: '아',
            romanization: 'a',
            gloss: 'VOC',
            rule: `"${lastChar}" ends in a ${endingDesc}, selecting vocative 아.`,
          }
        : {
            korean: '야',
            romanization: 'ya',
            gloss: 'VOC',
            rule: `"${lastChar}" ends in a vowel, selecting vocative 야.`,
          };

    case 'LOC_AT':
      return {
        korean: '에',
        romanization: 'e',
        gloss: 'LOC/GOAL',
        rule: 'Invariant static-location, time, or destination postposition 에 (does not alternate for batchim).',
      };

    case 'LOC_IN':
      return {
        korean: '에서',
        romanization: 'eseo',
        gloss: 'LOC.ACT/FROM',
        rule: 'Dynamic action-location or source postposition 에서 — marks where an active verb takes place.',
      };

    case 'DAT':
      return {
        korean: '에게',
        romanization: 'ege',
        gloss: 'DAT',
        rule: 'Animate recipient/dative particle 에게 ("to someone"), invariant across consonant and vowel stems.',
      };

    case 'DAT_COLLOQ':
      return {
        korean: '한테',
        romanization: 'hante',
        gloss: 'DAT',
        rule: 'Spoken/colloquial animate recipient particle 한테 ("to someone").',
      };

    case 'NOM_HON':
      return {
        korean: '께서',
        romanization: 'kkeseo',
        gloss: 'NOM.HON',
        rule: 'Honorific nominative particle 께서 — elevates the subject and triggers -시- agreement on the verb.',
      };

    case 'GEN':
      return {
        korean: '의',
        romanization: 'ui',
        gloss: 'GEN',
        rule: 'Genitive/possessive linker 의 — connects a modifier NP to the head noun on its right.',
      };

    case 'ALSO':
      return {
        korean: '도',
        romanization: 'do',
        gloss: 'ALSO',
        rule: 'Delimiter particle 도 ("also / even") — overrides structural case particles 이/가 and 을/를.',
      };

    case 'ONLY':
      return {
        korean: '만',
        romanization: 'man',
        gloss: 'ONLY',
        rule: 'Exclusive delimiter 만 ("only") — restricts focus strictly to its host constituent.',
      };

    case 'FROM':
      return {
        korean: '부터',
        romanization: 'buteo',
        gloss: 'FROM',
        rule: 'Starting-point delimiter 부터 ("from / starting at").',
      };

    case 'UNTIL':
      return {
        korean: '까지',
        romanization: 'kkaji',
        gloss: 'UNTIL',
        rule: 'Endpoint delimiter 까지 ("until / up to / even").',
      };

    case 'DAT_FROM':
      return {
        korean: '에게서',
        romanization: 'egeseo',
        gloss: 'FROM.ANIM',
        rule: 'Animate source postposition 에게서 ("from a person") — combines dative 에게 with source 서.',
      };

    case 'DAT_HON':
      return {
        korean: '께',
        romanization: 'kke',
        gloss: 'DAT.HON',
        rule: 'Honorific dative postposition 께 ("to an honored person") — elevates the recipient and pairs with 드리다 / 여쭈다.',
      };

    case 'EVEN_UPTO':
      return {
        korean: '까지',
        romanization: 'kkaji',
        gloss: 'EVEN',
        rule: 'Scalar additive delimiter 까지 ("even / as far as") — marks the extreme upper bound of an implied scale; can stack after postpositions and before 도/은/는.',
      };

    case 'EVEN_NOT':
      return {
        korean: '조차',
        romanization: 'jocha',
        gloss: 'EVEN.EXT',
        rule: 'Extreme scalar delimiter 조차 ("even / not even") — presupposes the most basic expectation failed, typically in negative or adverse contexts.',
      };

    case 'EVEN_LAST':
      return {
        korean: '마저',
        romanization: 'majeo',
        gloss: 'EVEN.LAST',
        rule: 'Final-remainder delimiter 마저 ("even the very last one") — marks the last remaining item in a set being affected.',
      };

    case 'ONLY_NPI':
      return {
        korean: '밖에',
        romanization: 'bakke',
        gloss: 'ONLY.NPI',
        rule: 'Negative Polarity Item (NPI) exclusive delimiter 밖에 ("nothing but / only") — strictly requires a negative predicate (안 / 못 / -지 않다 / 없다) in the same clause!',
      };

    case 'AT_LEAST':
      return batchim
        ? {
            korean: '이라도',
            romanization: 'irado',
            gloss: 'EVEN.IF',
            rule: `"${lastChar}" ends in a ${endingDesc}, so the concessive/free-choice delimiter selects 이라도 (copula stem 이 + 라도).`,
          }
        : {
            korean: '라도',
            romanization: 'rado',
            gloss: 'EVEN.IF',
            rule: `"${lastChar}" ends in an open vowel (no batchim), so the concessive/free-choice delimiter contracts to 라도.`,
          };

    case 'COMP':
      return {
        korean: '보다',
        romanization: 'boda',
        gloss: 'THAN',
        rule: 'Comparative standard postposition 보다 ("than") — precedes the degree adverb and predicate.',
      };

    case 'LIKE':
      return {
        korean: '처럼',
        romanization: 'cheoreom',
        gloss: 'LIKE',
        rule: 'Similative postposition 처럼 ("like / as").',
      };

    case 'AS_MUCH':
      return {
        korean: '만큼',
        romanization: 'mankeum',
        gloss: 'AS.MUCH',
        rule: 'Equative extent postposition 만큼 ("as much as").',
      };
  }
}
