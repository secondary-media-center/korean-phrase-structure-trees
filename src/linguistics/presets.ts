import type { SentencePreset, SyntaxNode } from './types';

export function createBlankStarterTree(): SyntaxNode {
  return {
    id: 'blank-s',
    category: 'S',
    role: 'Root Sentence',
    children: [
      {
        id: 'blank-kp-subj',
        category: 'KP',
        role: 'Subject',
        children: [
          {
            id: 'blank-np-subj',
            category: 'NP',
            children: [
              {
                id: 'blank-n-subj',
                category: 'N',
                korean: '민수',
                romanization: 'Minsu',
                gloss: 'Minsu',
                english: 'Minsu',
              },
            ],
          },
          {
            id: 'blank-k-subj',
            category: 'K',
            role: 'Nominative',
            particleKey: 'NOM',
            attachLeft: true,
          },
        ],
      },
      {
        id: 'blank-vp',
        category: 'VP',
        role: 'Predicate',
        children: [
          {
            id: 'blank-v',
            category: 'V',
            role: 'Head Verb',
            korean: '웃어요',
            romanization: 'useoyo',
            gloss: 'smile.POL',
            english: 'smiles',
          },
        ],
      },
    ],
  };
}

export const SENTENCE_PRESETS: SentencePreset[] = [
  // 1. Canonical Transitive SOV (Default Landing Tree)
  {
    id: 'sov-transitive',
    number: 1,
    tier: 'Foundation',
    title: 'Canonical Transitive (S-O-V)',
    koreanTitle: '타동사 기본 문장',
    patternTag: 'KP(이/가) + VP[KP(을/를) + V]',
    englishTranslation: 'Minsu reads a book.',
    summary:
      'The blueprint of Korean syntax: the Subject sits left of the Verb Phrase, while the Direct Object nests inside VP directly left of the verb head.',
    keyInsight:
      'Click VP to see how Korean mirrors English: instead of [read + book], Korean builds [book-을 + read].',
    tree: {
      id: 'sov-s',
      category: 'S',
      role: 'Sentence',
      children: [
        {
          id: 'sov-kp-subj',
          category: 'KP',
          role: 'Subject',
          children: [
            {
              id: 'sov-np-subj',
              category: 'NP',
              children: [
                {
                  id: 'sov-n-subj',
                  category: 'N',
                  korean: '민수',
                  romanization: 'Minsu',
                  gloss: 'Minsu',
                  english: 'Minsu',
                },
              ],
            },
            {
              id: 'sov-k-subj',
              category: 'K',
              role: 'Nominative',
              particleKey: 'NOM',
              attachLeft: true,
            },
          ],
        },
        {
          id: 'sov-vp',
          category: 'VP',
          role: 'Verb Phrase',
          customNote:
            'This Verb Phrase contains the direct object (책을) on the left and the head verb (읽어요) on the right. Try expanding this VP with a location (도서관에서) or manner adverb (조용히) to watch how every modifier branches leftward!',
          children: [
            {
              id: 'sov-kp-obj',
              category: 'KP',
              role: 'Direct Object',
              children: [
                {
                  id: 'sov-np-obj',
                  category: 'NP',
                  children: [
                    {
                      id: 'sov-n-obj',
                      category: 'N',
                      korean: '책',
                      romanization: 'chaek',
                      gloss: 'book',
                      english: 'book',
                    },
                  ],
                },
                {
                  id: 'sov-k-obj',
                  category: 'K',
                  role: 'Accusative',
                  particleKey: 'ACC',
                  attachLeft: true,
                },
              ],
            },
            {
              id: 'sov-v',
              category: 'V',
              role: 'Head Verb',
              korean: '읽어요',
              romanization: 'ilgeoyo',
              gloss: 'read.POL',
              english: 'reads',
            },
          ],
        },
      ],
    },
  },

  // 2. Simple Intransitive S-V
  {
    id: 'sv-intransitive',
    number: 2,
    tier: 'Foundation',
    title: 'Simple Intransitive (S-V)',
    koreanTitle: '자동사 문장',
    patternTag: 'KP(이/가) + VP[V]',
    englishTranslation: 'The baby laughs.',
    summary:
      'Minimal complete clause: an intransitive verb requires only a single subject argument and takes no direct object.',
    keyInsight:
      'Even with just two words, Korean syntax maintains a full S → KP + VP hierarchy ready to grow.',
    tree: {
      id: 'sv-s',
      category: 'S',
      role: 'Sentence',
      children: [
        {
          id: 'sv-kp',
          category: 'KP',
          role: 'Subject',
          children: [
            {
              id: 'sv-np',
              category: 'NP',
              children: [
                {
                  id: 'sv-n',
                  category: 'N',
                  korean: '아기',
                  romanization: 'agi',
                  gloss: 'baby',
                  english: 'baby',
                },
              ],
            },
            {
              id: 'sv-k',
              category: 'K',
              role: 'Nominative',
              particleKey: 'NOM',
              attachLeft: true,
            },
          ],
        },
        {
          id: 'sv-vp',
          category: 'VP',
          role: 'Predicate',
          children: [
            {
              id: 'sv-v',
              category: 'V',
              role: 'Intransitive Verb',
              korean: '웃어요',
              romanization: 'useoyo',
              gloss: 'laugh.POL',
              english: 'laughs',
            },
          ],
        },
      ],
    },
  },

  // 3. Topic-Comment Double Subject
  {
    id: 'topic-double-subject',
    number: 3,
    tier: 'Foundation',
    title: 'Topic-Comment (Double Subject)',
    koreanTitle: '주제·서술 (이중주어)',
    patternTag: 'TopP(은/는) + KP(이/가) + AdjP',
    englishTranslation: 'As for elephants, their trunks are long.',
    summary:
      'One of Korean’s most iconic structures: a Topic Phrase sets the broad discourse frame while an inner Nominative Subject specifies the exact attribute.',
    keyInsight:
      '은/는 frames the macro-topic (코끼리는), and 이/가 spotlights the inner subject (코가) inside the comment.',
    tree: {
      id: 'top-s',
      category: 'S',
      role: 'Topic-Comment Clause',
      children: [
        {
          id: 'top-topp',
          category: 'TopP',
          role: 'Macro Topic',
          customNote:
            '코끼리는 is the discourse topic ("As for elephants..."), sitting above the inner subject-predicate core.',
          children: [
            {
              id: 'top-np1',
              category: 'NP',
              children: [
                {
                  id: 'top-n1',
                  category: 'N',
                  korean: '코끼리',
                  romanization: 'kokkiri',
                  gloss: 'elephant',
                  english: 'elephant',
                },
              ],
            },
            {
              id: 'top-k1',
              category: 'K',
              role: 'Topic Marker',
              particleKey: 'TOP',
              attachLeft: true,
            },
          ],
        },
        {
          id: 'top-s-inner',
          category: 'S',
          role: 'Comment Clause',
          children: [
            {
              id: 'top-kp2',
              category: 'KP',
              role: 'Inner Subject',
              children: [
                {
                  id: 'top-np2',
                  category: 'NP',
                  children: [
                    {
                      id: 'top-n2',
                      category: 'N',
                      korean: '코',
                      romanization: 'ko',
                      gloss: 'nose',
                      english: 'nose / trunk',
                    },
                  ],
                },
                {
                  id: 'top-k2',
                  category: 'K',
                  role: 'Nominative',
                  particleKey: 'NOM',
                  attachLeft: true,
                },
              ],
            },
            {
              id: 'top-vp',
              category: 'VP',
              role: 'Stative Predicate',
              children: [
                {
                  id: 'top-adj',
                  category: 'Adj',
                  role: 'Descriptive Verb',
                  korean: '길어요',
                  romanization: 'gireoyo',
                  gloss: 'long.POL',
                  english: 'is long',
                },
              ],
            },
          ],
        },
      ],
    },
  },

  // 4. Copula / Equative (이다)
  {
    id: 'copula-equative',
    number: 4,
    tier: 'Foundation',
    title: 'Copula / Equative (이다)',
    koreanTitle: '서술격 조사 (명사 술어)',
    patternTag: 'TopP + VP[NP + Cop(이에요/예요)]',
    englishTranslation: 'I am a university student.',
    summary:
      'Nominal predicates attach the bound copula 이에요/예요 directly to the right of the noun with zero space.',
    keyInsight:
      'Swap 대학생 (batchim ㅇ → 이에요) with 의사 (vowel → 예요) to watch the copula contract live!',
    tree: {
      id: 'cop-s',
      category: 'S',
      role: 'Equative Sentence',
      children: [
        {
          id: 'cop-topp',
          category: 'TopP',
          role: 'Topic Subject',
          children: [
            {
              id: 'cop-np1',
              category: 'NP',
              children: [
                {
                  id: 'cop-pron',
                  category: 'Pron',
                  korean: '저',
                  romanization: 'jeo',
                  gloss: 'I.HUM',
                  english: 'I (humble)',
                },
              ],
            },
            {
              id: 'cop-k1',
              category: 'K',
              role: 'Topic',
              particleKey: 'TOP',
              attachLeft: true,
            },
          ],
        },
        {
          id: 'cop-vp',
          category: 'VP',
          role: 'Copular Predicate',
          children: [
            {
              id: 'cop-np2',
              category: 'NP',
              role: 'Predicate Nominal',
              children: [
                {
                  id: 'cop-n2',
                  category: 'N',
                  korean: '대학생',
                  romanization: 'daehaksaeng',
                  gloss: 'college.student',
                  english: 'university student',
                },
              ],
            },
            {
              id: 'cop-head',
              category: 'Cop',
              role: 'Polite Copula',
              particleKey: 'COP_POLITE',
              attachLeft: true,
            },
          ],
        },
      ],
    },
  },

  // 5. Descriptive Adjective Predicate
  {
    id: 'descriptive-adjective',
    number: 5,
    tier: 'Foundation',
    title: 'Descriptive Adjective Predicate',
    koreanTitle: '형용사 서술문',
    patternTag: 'KP[NP(N+N)] + AdjP[AdvP + Adj]',
    englishTranslation: 'Spring weather is very warm.',
    summary:
      'Korean descriptive adjectives act directly as clause predicates—no "to be" verb is needed.',
    keyInsight:
      'Notice the degree adverb 아주 branches to the left of 따뜻해요 inside AdjP.',
    tree: {
      id: 'adj-s',
      category: 'S',
      role: 'Descriptive Clause',
      children: [
        {
          id: 'adj-kp',
          category: 'KP',
          role: 'Subject',
          children: [
            {
              id: 'adj-np',
              category: 'NP',
              role: 'Compound Noun',
              children: [
                {
                  id: 'adj-n1',
                  category: 'N',
                  role: 'Modifier Noun',
                  korean: '봄',
                  romanization: 'bom',
                  gloss: 'spring',
                  english: 'spring',
                },
                {
                  id: 'adj-n2',
                  category: 'N',
                  role: 'Head Noun',
                  korean: '날씨',
                  romanization: 'nalssi',
                  gloss: 'weather',
                  english: 'weather',
                },
              ],
            },
            {
              id: 'adj-k',
              category: 'K',
              role: 'Nominative',
              particleKey: 'NOM',
              attachLeft: true,
            },
          ],
        },
        {
          id: 'adj-adjp',
          category: 'AdjP',
          role: 'Predicate AdjP',
          children: [
            {
              id: 'adj-advp',
              category: 'AdvP',
              role: 'Degree',
              children: [
                {
                  id: 'adj-adv',
                  category: 'Adv',
                  korean: '아주',
                  romanization: 'aju',
                  gloss: 'very',
                  english: 'very',
                },
              ],
            },
            {
              id: 'adj-head',
              category: 'Adj',
              role: 'Stative Predicate',
              korean: '따뜻해요',
              romanization: 'ttatteuthaeyo',
              gloss: 'warm.POL',
              english: 'is warm',
            },
          ],
        },
      ],
    },
  },

  // 6. Existential & Static Location (에 + 있다)
  {
    id: 'existential-location',
    number: 6,
    tier: 'Foundation',
    title: 'Existential & Location (에 있다)',
    koreanTitle: '존재문과 위치 표현',
    patternTag: 'PP(NP + 에) + KP(이/가) + VP(있어요)',
    englishTranslation: 'There is coffee on top of the desk.',
    summary:
      'Static existence uses the postposition 에 ("at/on") paired with the existential verb 있다/없다.',
    keyInsight:
      'Location words like 위 ("top"), 아래 ("under"), 앞 ("front") are nouns in Korean—so "on the desk" is structurally [desk + top] + 에!',
    tree: {
      id: 'ex-s',
      category: 'S',
      role: 'Existential Sentence',
      children: [
        {
          id: 'ex-pp',
          category: 'PP',
          role: 'Static Location',
          customNote:
            'Static verbs like 있다 ("exist") pair with 에, whereas active verbs like 읽다 ("read") pair with 에서.',
          children: [
            {
              id: 'ex-np-loc',
              category: 'NP',
              role: 'Spatial Noun Phrase',
              children: [
                {
                  id: 'ex-n-desk',
                  category: 'N',
                  korean: '책상',
                  romanization: 'chaeksang',
                  gloss: 'desk',
                  english: 'desk',
                },
                {
                  id: 'ex-n-top',
                  category: 'N',
                  role: 'Relator Noun',
                  korean: '위',
                  romanization: 'wi',
                  gloss: 'top',
                  english: 'top / surface',
                },
              ],
            },
            {
              id: 'ex-p',
              category: 'P',
              role: 'Static Locative',
              particleKey: 'LOC_AT',
              attachLeft: true,
            },
          ],
        },
        {
          id: 'ex-kp',
          category: 'KP',
          role: 'Existent Subject',
          children: [
            {
              id: 'ex-np-cof',
              category: 'NP',
              children: [
                {
                  id: 'ex-n-cof',
                  category: 'N',
                  korean: '커피',
                  romanization: 'keopi',
                  gloss: 'coffee',
                  english: 'coffee',
                },
              ],
            },
            {
              id: 'ex-k',
              category: 'K',
              role: 'Nominative',
              particleKey: 'NOM',
              attachLeft: true,
            },
          ],
        },
        {
          id: 'ex-vp',
          category: 'VP',
          role: 'Existential Predicate',
          children: [
            {
              id: 'ex-v',
              category: 'V',
              role: 'Existential Verb',
              korean: '있어요',
              romanization: 'isseoyo',
              gloss: 'exist.POL',
              english: 'exists / is there',
            },
          ],
        },
      ],
    },
  },

  // 7. Ditransitive (Indirect + Direct Object)
  {
    id: 'ditransitive',
    number: 7,
    tier: 'Intermediate',
    title: 'Ditransitive (Recipient + Object)',
    koreanTitle: '수여동사 (간접·직접 목적어)',
    patternTag: 'KP(이/가) + VP[PP(에게) + KP(을/를) + V]',
    englishTranslation: 'The teacher wrote a letter to the student.',
    summary:
      'Three-argument clauses pack both the animate recipient (에게) and the direct object (을/를) inside the VP before the verb.',
    keyInsight:
      'Try Scramble mode to drag 편지를 left of 학생에게—both orders are grammatical in Korean!',
    tree: {
      id: 'di-s',
      category: 'S',
      role: 'Ditransitive Clause',
      children: [
        {
          id: 'di-kp-subj',
          category: 'KP',
          role: 'Subject (Agent)',
          children: [
            {
              id: 'di-np-subj',
              category: 'NP',
              children: [
                {
                  id: 'di-n-subj',
                  category: 'N',
                  korean: '선생님',
                  romanization: 'seonsaengnim',
                  gloss: 'teacher',
                  english: 'teacher',
                },
              ],
            },
            {
              id: 'di-k-subj',
              category: 'K',
              role: 'Nominative',
              particleKey: 'NOM',
              attachLeft: true,
            },
          ],
        },
        {
          id: 'di-vp',
          category: 'VP',
          role: 'Ditransitive VP',
          children: [
            {
              id: 'di-pp-dat',
              category: 'PP',
              role: 'Indirect Object (Recipient)',
              children: [
                {
                  id: 'di-np-dat',
                  category: 'NP',
                  children: [
                    {
                      id: 'di-n-dat',
                      category: 'N',
                      korean: '학생',
                      romanization: 'haksaeng',
                      gloss: 'student',
                      english: 'student',
                    },
                  ],
                },
                {
                  id: 'di-p-dat',
                  category: 'P',
                  role: 'Dative',
                  particleKey: 'DAT',
                  attachLeft: true,
                },
              ],
            },
            {
              id: 'di-kp-obj',
              category: 'KP',
              role: 'Direct Object (Theme)',
              children: [
                {
                  id: 'di-np-obj',
                  category: 'NP',
                  children: [
                    {
                      id: 'di-n-obj',
                      category: 'N',
                      korean: '편지',
                      romanization: 'pyeonji',
                      gloss: 'letter',
                      english: 'letter',
                    },
                  ],
                },
                {
                  id: 'di-k-obj',
                  category: 'K',
                  role: 'Accusative',
                  particleKey: 'ACC',
                  attachLeft: true,
                },
              ],
            },
            {
              id: 'di-v',
              category: 'V',
              role: 'Head Verb',
              korean: '썼어요',
              romanization: 'sseosseoyo',
              gloss: 'write.PST.POL',
              english: 'wrote',
            },
          ],
        },
      ],
    },
  },

  // 8. Long Negation (-지 않아요)
  {
    id: 'long-negation',
    number: 8,
    tier: 'Intermediate',
    title: 'Long Negation (-지 않다)',
    koreanTitle: '긴 부정문 (-지 않다)',
    patternTag: 'TopP + KP + VP[NegP(V-지 + Aux)]',
    englishTranslation: 'Today it is not raining.',
    summary:
      'Long negation wraps the verb stem with -지 and adds the negative auxiliary verb 않다 on the right to carry tense and politeness.',
    keyInsight:
      'Unlike short negation (안 와요), long negation builds a nested right-headed NegP shell.',
    tree: {
      id: 'neg-s',
      category: 'S',
      role: 'Negative Sentence',
      children: [
        {
          id: 'neg-topp',
          category: 'TopP',
          role: 'Contrastive Topic',
          children: [
            {
              id: 'neg-np1',
              category: 'NP',
              children: [
                {
                  id: 'neg-n1',
                  category: 'N',
                  korean: '오늘',
                  romanization: 'oneul',
                  gloss: 'today',
                  english: 'today',
                },
              ],
            },
            {
              id: 'neg-k1',
              category: 'K',
              role: 'Topic',
              particleKey: 'TOP',
              attachLeft: true,
            },
          ],
        },
        {
          id: 'neg-kp',
          category: 'KP',
          role: 'Subject',
          children: [
            {
              id: 'neg-np2',
              category: 'NP',
              children: [
                {
                  id: 'neg-n2',
                  category: 'N',
                  korean: '비',
                  romanization: 'bi',
                  gloss: 'rain',
                  english: 'rain',
                },
              ],
            },
            {
              id: 'neg-k2',
              category: 'K',
              role: 'Nominative',
              particleKey: 'NOM',
              attachLeft: true,
            },
          ],
        },
        {
          id: 'neg-vp',
          category: 'VP',
          role: 'Negated Predicate',
          children: [
            {
              id: 'neg-negp',
              category: 'NegP',
              role: 'Long Negation',
              children: [
                {
                  id: 'neg-v',
                  category: 'V',
                  role: 'Verb + -지',
                  korean: '오지',
                  romanization: 'oji',
                  gloss: 'come-NMLZ',
                  english: 'coming',
                },
                {
                  id: 'neg-aux',
                  category: 'Aux',
                  role: 'Negative Auxiliary',
                  korean: '않아요',
                  romanization: 'anayo',
                  gloss: 'NEG.POL',
                  english: 'does not',
                },
              ],
            },
          ],
        },
      ],
    },
  },

  // 9. Wh-in-Situ Question
  {
    id: 'wh-in-situ',
    number: 9,
    tier: 'Intermediate',
    title: 'Wh-in-Situ Question (어디·무엇)',
    koreanTitle: '의문사 제자리 의문문',
    patternTag: 'AdvP + KP + VP[PP(어디에서) + KP(무엇을) + V?]',
    englishTranslation: 'Where did your friend buy what yesterday?',
    summary:
      'Korean never moves question words ("where", "what") to the front of the sentence—they stay right inside their base VP slots!',
    keyInsight:
      'Compare English ("What did your friend buy where?") vs. Korean where 어디에서 and 무엇을 remain cleanly in place.',
    tree: {
      id: 'wh-s',
      category: 'S',
      role: 'Interrogative Clause',
      children: [
        {
          id: 'wh-advp',
          category: 'AdvP',
          role: 'Time',
          children: [
            {
              id: 'wh-adv',
              category: 'Adv',
              korean: '어제',
              romanization: 'eoje',
              gloss: 'yesterday',
              english: 'yesterday',
            },
          ],
        },
        {
          id: 'wh-kp-subj',
          category: 'KP',
          role: 'Subject',
          children: [
            {
              id: 'wh-np-subj',
              category: 'NP',
              children: [
                {
                  id: 'wh-n-subj',
                  category: 'N',
                  korean: '친구',
                  romanization: 'chingu',
                  gloss: 'friend',
                  english: 'friend',
                },
              ],
            },
            {
              id: 'wh-k-subj',
              category: 'K',
              role: 'Nominative',
              particleKey: 'NOM',
              attachLeft: true,
            },
          ],
        },
        {
          id: 'wh-vp',
          category: 'VP',
          role: 'Question VP',
          children: [
            {
              id: 'wh-pp',
              category: 'PP',
              role: 'Wh-Location (In Situ)',
              children: [
                {
                  id: 'wh-np-where',
                  category: 'NP',
                  children: [
                    {
                      id: 'wh-pron-where',
                      category: 'Pron',
                      korean: '어디',
                      romanization: 'eodi',
                      gloss: 'where',
                      english: 'where',
                    },
                  ],
                },
                {
                  id: 'wh-p-where',
                  category: 'P',
                  role: 'Action Locative',
                  particleKey: 'LOC_IN',
                  attachLeft: true,
                },
              ],
            },
            {
              id: 'wh-kp-what',
              category: 'KP',
              role: 'Wh-Object (In Situ)',
              children: [
                {
                  id: 'wh-np-what',
                  category: 'NP',
                  children: [
                    {
                      id: 'wh-pron-what',
                      category: 'Pron',
                      korean: '무엇',
                      romanization: 'mueot',
                      gloss: 'what',
                      english: 'what',
                    },
                  ],
                },
                {
                  id: 'wh-k-what',
                  category: 'K',
                  role: 'Accusative',
                  particleKey: 'ACC',
                  attachLeft: true,
                },
              ],
            },
            {
              id: 'wh-v',
              category: 'V',
              role: 'Interrogative Verb',
              korean: '샀어요?',
              romanization: 'sasseoyo?',
              gloss: 'buy.PST.Q',
              english: 'bought?',
            },
          ],
        },
      ],
    },
  },

  // 10. Subject Honorific Agreement & Formal Register
  {
    id: 'honorific-agreement',
    number: 10,
    tier: 'Intermediate',
    title: 'Honorific Agreement (께서 · -시- · -ㅂ니다)',
    koreanTitle: '주체 높임과 합쇼체',
    patternTag: 'KP(께서) + VP[KP(진지를) + V(드십니다)]',
    englishTranslation: 'Grandmother is having her meal (deferential).',
    summary:
      'Korean honorifics operate as a long-distance agreement thread across the entire tree: 께서 on the subject, lexical honorific noun 진지, and -시- + -ㅂ니다 on the verb.',
    keyInsight:
      'Every branch agrees in social elevation—from the subject particle 께서 down to the deferential verb 드십니다.',
    tree: {
      id: 'hon-s',
      category: 'S',
      role: 'Honorific Clause',
      children: [
        {
          id: 'hon-kp-subj',
          category: 'KP',
          role: 'Honorific Subject',
          children: [
            {
              id: 'hon-np-subj',
              category: 'NP',
              children: [
                {
                  id: 'hon-n-subj',
                  category: 'N',
                  korean: '할머니',
                  romanization: 'halmeoni',
                  gloss: 'grandmother',
                  english: 'grandmother',
                },
              ],
            },
            {
              id: 'hon-k-subj',
              category: 'K',
              role: 'Honorific Nominative',
              particleKey: 'NOM_HON',
              attachLeft: true,
            },
          ],
        },
        {
          id: 'hon-vp',
          category: 'VP',
          role: 'Honorific Predicate',
          children: [
            {
              id: 'hon-kp-obj',
              category: 'KP',
              role: 'Honorific Object',
              children: [
                {
                  id: 'hon-np-obj',
                  category: 'NP',
                  children: [
                    {
                      id: 'hon-n-obj',
                      category: 'N',
                      korean: '진지',
                      romanization: 'jinji',
                      gloss: 'meal.HON',
                      english: 'meal (honorific)',
                    },
                  ],
                },
                {
                  id: 'hon-k-obj',
                  category: 'K',
                  role: 'Accusative',
                  particleKey: 'ACC',
                  attachLeft: true,
                },
              ],
            },
            {
              id: 'hon-v',
              category: 'V',
              role: 'Honorific Verb + Formal',
              korean: '드십니다',
              romanization: 'deusimnida',
              gloss: 'eat.HON-SH-FORM',
              english: 'partakes (deferential)',
            },
          ],
        },
      ],
    },
  },

  // 11. Comparison & Degree (보다)
  {
    id: 'comparison-degree',
    number: 11,
    tier: 'Intermediate',
    title: 'Comparison & Degree (보다)',
    koreanTitle: '비교 구문 (보다)',
    patternTag: 'KP(이/가) + AdjP[PP(보다) + AdvP + Adj]',
    englishTranslation: 'Autumn is much cooler than summer.',
    summary:
      'Korean expresses comparison without "-er" inflection—simply place the standard of comparison + 보다 left of the adjective!',
    keyInsight:
      'Degree adverb 훨씬 ("much more") intensifies the comparative AdjP right before 시원해요.',
    tree: {
      id: 'cmp-s',
      category: 'S',
      role: 'Comparative Clause',
      children: [
        {
          id: 'cmp-kp',
          category: 'KP',
          role: 'Subject',
          children: [
            {
              id: 'cmp-np',
              category: 'NP',
              children: [
                {
                  id: 'cmp-n',
                  category: 'N',
                  korean: '가을',
                  romanization: 'gaeul',
                  gloss: 'autumn',
                  english: 'autumn',
                },
              ],
            },
            {
              id: 'cmp-k',
              category: 'K',
              role: 'Nominative',
              particleKey: 'NOM',
              attachLeft: true,
            },
          ],
        },
        {
          id: 'cmp-adjp',
          category: 'AdjP',
          role: 'Comparative AdjP',
          children: [
            {
              id: 'cmp-pp',
              category: 'PP',
              role: 'Standard of Comparison',
              children: [
                {
                  id: 'cmp-np2',
                  category: 'NP',
                  children: [
                    {
                      id: 'cmp-n2',
                      category: 'N',
                      korean: '여름',
                      romanization: 'yeoreum',
                      gloss: 'summer',
                      english: 'summer',
                    },
                  ],
                },
                {
                  id: 'cmp-p',
                  category: 'P',
                  role: 'Comparative',
                  particleKey: 'COMP',
                  attachLeft: true,
                },
              ],
            },
            {
              id: 'cmp-advp',
              category: 'AdvP',
              role: 'Degree Intensifier',
              children: [
                {
                  id: 'cmp-adv',
                  category: 'Adv',
                  korean: '훨씬',
                  romanization: 'hwolssin',
                  gloss: 'much.more',
                  english: 'much more',
                },
              ],
            },
            {
              id: 'cmp-adj',
              category: 'Adj',
              role: 'Predicate Adjective',
              korean: '시원해요',
              romanization: 'siwonhaeyo',
              gloss: 'cool.POL',
              english: 'is cool',
            },
          ],
        },
      ],
    },
  },

  // 12. Auxiliary Modality (-고 싶어해요)
  {
    id: 'auxiliary-modality',
    number: 12,
    tier: 'Intermediate',
    title: 'Auxiliary Modality (-고 싶어하다)',
    koreanTitle: '보조용언 (희망·양태)',
    patternTag: 'KP + VP[KP + AdvP + AuxP(V-고 + Aux)]',
    englishTranslation: 'Jisu wants to speak Korean fluently.',
    summary:
      'Korean stacks modality and aspect to the RIGHT of the main verb via an Auxiliary Verb Phrase (AuxP).',
    keyInsight:
      'For 3rd-person desire ("Jisu wants to"), Korean switches the auxiliary from -고 싶다 to the actional -고 싶어하다!',
    tree: {
      id: 'aux-s',
      category: 'S',
      role: 'Modal Clause',
      children: [
        {
          id: 'aux-kp-subj',
          category: 'KP',
          role: 'Subject',
          children: [
            {
              id: 'aux-np-subj',
              category: 'NP',
              children: [
                {
                  id: 'aux-n-subj',
                  category: 'N',
                  korean: '지수',
                  romanization: 'Jisu',
                  gloss: 'Jisu',
                  english: 'Jisu',
                },
              ],
            },
            {
              id: 'aux-k-subj',
              category: 'K',
              role: 'Nominative',
              particleKey: 'NOM',
              attachLeft: true,
            },
          ],
        },
        {
          id: 'aux-vp',
          category: 'VP',
          role: 'Modal Verb Phrase',
          children: [
            {
              id: 'aux-kp-obj',
              category: 'KP',
              role: 'Direct Object',
              children: [
                {
                  id: 'aux-np-obj',
                  category: 'NP',
                  children: [
                    {
                      id: 'aux-n-obj',
                      category: 'N',
                      korean: '한국어',
                      romanization: 'hangugeo',
                      gloss: 'Korean',
                      english: 'Korean',
                    },
                  ],
                },
                {
                  id: 'aux-k-obj',
                  category: 'K',
                  role: 'Accusative',
                  particleKey: 'ACC',
                  attachLeft: true,
                },
              ],
            },
            {
              id: 'aux-advp',
              category: 'AdvP',
              role: 'Manner',
              children: [
                {
                  id: 'aux-adv',
                  category: 'Adv',
                  korean: '유창하게',
                  romanization: 'yuchanghage',
                  gloss: 'fluently',
                  english: 'fluently',
                },
              ],
            },
            {
              id: 'aux-auxp',
              category: 'AuxP',
              role: 'Desire Auxiliary',
              children: [
                {
                  id: 'aux-v',
                  category: 'V',
                  role: 'Main Verb + -고',
                  korean: '말하고',
                  romanization: 'malhago',
                  gloss: 'speak-COMP',
                  english: 'speak',
                },
                {
                  id: 'aux-head',
                  category: 'Aux',
                  role: '3rd-Person Desire',
                  korean: '싶어해요',
                  romanization: 'sipeohaeyo',
                  gloss: 'want.3P.POL',
                  english: 'wants to',
                },
              ],
            },
          ],
        },
      ],
    },
  },

  // 13. Instrumental & Rieul-Batchim Harmony
  {
    id: 'instrumental-direction',
    number: 13,
    tier: 'Intermediate',
    title: 'Instrumental & Direction ((으)로 · 부터 · 까지)',
    koreanTitle: '수단·방향과 ㄹ받침 규칙',
    patternTag: 'KP + VP[PP(부터) + PP(까지) + PP((으)로) + V]',
    englishTranslation: 'We go from Seoul to Busan by train.',
    summary:
      'Chains source (부터), goal (까지), and means ((으)로) inside one expanding Verb Phrase.',
    keyInsight:
      'Watch 기차로 (vowel → 로) vs. 지하철로 (ㄹ-batchim → 로!) vs. 비행기로. Swap the noun to test the ㄹ-batchim rule live!',
    tree: {
      id: 'ins-s',
      category: 'S',
      role: 'Motion Clause',
      children: [
        {
          id: 'ins-kp',
          category: 'KP',
          role: 'Subject',
          children: [
            {
              id: 'ins-np',
              category: 'NP',
              children: [
                {
                  id: 'ins-pron',
                  category: 'Pron',
                  korean: '우리',
                  romanization: 'uri',
                  gloss: 'we',
                  english: 'we',
                },
              ],
            },
            {
              id: 'ins-k',
              category: 'K',
              role: 'Topic',
              particleKey: 'TOP',
              attachLeft: true,
            },
          ],
        },
        {
          id: 'ins-vp',
          category: 'VP',
          role: 'Motion VP',
          children: [
            {
              id: 'ins-pp1',
              category: 'PP',
              role: 'Source',
              children: [
                {
                  id: 'ins-np1',
                  category: 'NP',
                  children: [
                    {
                      id: 'ins-n1',
                      category: 'N',
                      korean: '서울',
                      romanization: 'Seoul',
                      gloss: 'Seoul',
                      english: 'Seoul',
                    },
                  ],
                },
                {
                  id: 'ins-p1',
                  category: 'P',
                  role: 'From',
                  particleKey: 'FROM',
                  attachLeft: true,
                },
              ],
            },
            {
              id: 'ins-pp2',
              category: 'PP',
              role: 'Destination',
              children: [
                {
                  id: 'ins-np2',
                  category: 'NP',
                  children: [
                    {
                      id: 'ins-n2',
                      category: 'N',
                      korean: '부산',
                      romanization: 'Busan',
                      gloss: 'Busan',
                      english: 'Busan',
                    },
                  ],
                },
                {
                  id: 'ins-p2',
                  category: 'P',
                  role: 'Until / To',
                  particleKey: 'UNTIL',
                  attachLeft: true,
                },
              ],
            },
            {
              id: 'ins-pp3',
              category: 'PP',
              role: 'Means / Instrument',
              children: [
                {
                  id: 'ins-np3',
                  category: 'NP',
                  children: [
                    {
                      id: 'ins-n3',
                      category: 'N',
                      korean: '지하철',
                      romanization: 'jihacheol',
                      gloss: 'subway',
                      english: 'subway',
                    },
                  ],
                },
                {
                  id: 'ins-p3',
                  category: 'P',
                  role: 'Instrumental (ㄹ-rule)',
                  particleKey: 'INST',
                  attachLeft: true,
                },
              ],
            },
            {
              id: 'ins-v',
              category: 'V',
              role: 'Motion Verb',
              korean: '가요',
              romanization: 'gayo',
              gloss: 'go.POL',
              english: 'go',
            },
          ],
        },
      ],
    },
  },

  // 14. Causative Voice (-게 하다)
  {
    id: 'causative-voice',
    number: 14,
    tier: 'Advanced',
    title: 'Causative Voice (-게 하다)',
    koreanTitle: '통사적 사동문 (-게 하다)',
    patternTag: 'KP(Causer) + VP[PP(Causee 에게) + KP(Obj) + VoiceP]',
    englishTranslation: 'Mother had the child take the medicine.',
    summary:
      'Periphrastic causation (-게 하다) increases sentence valency by introducing a Causer subject and demoting the original agent to a dative Causee (아이에게).',
    keyInsight:
      'Notice how VoiceP splits the predicate into the caused action (먹게) plus the causative head (했어요).',
    tree: {
      id: 'cau-s',
      category: 'S',
      role: 'Causative Sentence',
      children: [
        {
          id: 'cau-kp-subj',
          category: 'KP',
          role: 'Causer Subject',
          children: [
            {
              id: 'cau-np-subj',
              category: 'NP',
              children: [
                {
                  id: 'cau-n-subj',
                  category: 'N',
                  korean: '어머니',
                  romanization: 'eomeoni',
                  gloss: 'mother',
                  english: 'mother',
                },
              ],
            },
            {
              id: 'cau-k-subj',
              category: 'K',
              role: 'Nominative',
              particleKey: 'NOM',
              attachLeft: true,
            },
          ],
        },
        {
          id: 'cau-vp',
          category: 'VP',
          role: 'Causative VP',
          children: [
            {
              id: 'cau-pp',
              category: 'PP',
              role: 'Causee (Dative)',
              children: [
                {
                  id: 'cau-np-c',
                  category: 'NP',
                  children: [
                    {
                      id: 'cau-n-c',
                      category: 'N',
                      korean: '아이',
                      romanization: 'ai',
                      gloss: 'child',
                      english: 'child',
                    },
                  ],
                },
                {
                  id: 'cau-p-c',
                  category: 'P',
                  role: 'Dative',
                  particleKey: 'DAT',
                  attachLeft: true,
                },
              ],
            },
            {
              id: 'cau-kp-obj',
              category: 'KP',
              role: 'Theme Object',
              children: [
                {
                  id: 'cau-np-obj',
                  category: 'NP',
                  children: [
                    {
                      id: 'cau-n-obj',
                      category: 'N',
                      korean: '약',
                      romanization: 'yak',
                      gloss: 'medicine',
                      english: 'medicine',
                    },
                  ],
                },
                {
                  id: 'cau-k-obj',
                  category: 'K',
                  role: 'Accusative',
                  particleKey: 'ACC',
                  attachLeft: true,
                },
              ],
            },
            {
              id: 'cau-voicep',
              category: 'VoiceP',
              role: 'Causative Complex',
              children: [
                {
                  id: 'cau-v1',
                  category: 'V',
                  role: 'Caused Verb + -게',
                  korean: '먹게',
                  romanization: 'meokge',
                  gloss: 'eat-CAUS',
                  english: 'to take/eat',
                },
                {
                  id: 'cau-v2',
                  category: 'Aux',
                  role: 'Causative Light Verb',
                  korean: '했어요',
                  romanization: 'haesseoyo',
                  gloss: 'do.PST.POL',
                  english: 'made / had',
                },
              ],
            },
          ],
        },
      ],
    },
  },

  // 15. Left-Branching Relative Clause (RelP → NP)
  {
    id: 'relative-clause',
    number: 15,
    tier: 'Advanced',
    title: 'Left-Branching Relative Clause (관형절)',
    koreanTitle: '관형절 내포문 (관계절)',
    patternTag: 'KP[NP(RelP + N)] + AdjP',
    englishTranslation: 'The book that I bought at the bookstore yesterday is interesting.',
    summary:
      'The signature recursion engine of Korean: an entire clause with its own subject, time, and location embeds cleanly to the LEFT of the head noun 책.',
    keyInsight:
      'Click RelP to see how a full sentence compresses into a modifier via past adnominal -ㄴ (산) right before 책!',
    tree: {
      id: 'rel-s',
      category: 'S',
      role: 'Matrix Sentence',
      children: [
        {
          id: 'rel-kp-subj',
          category: 'KP',
          role: 'Complex Subject',
          children: [
            {
              id: 'rel-np-head',
              category: 'NP',
              role: 'Modified NP',
              children: [
                {
                  id: 'rel-relp',
                  category: 'RelP',
                  role: 'Relative Clause',
                  customNote:
                    'This entire embedded clause (내가 어제 서점에서 산) modifies the single noun 책 to its right—no "that/which" pronoun needed!',
                  children: [
                    {
                      id: 'rel-kp-inner',
                      category: 'KP',
                      role: 'Embedded Subject',
                      children: [
                        {
                          id: 'rel-np-inner',
                          category: 'NP',
                          children: [
                            {
                              id: 'rel-pron',
                              category: 'Pron',
                              korean: '내',
                              romanization: 'nae',
                              gloss: 'I',
                              english: 'I',
                            },
                          ],
                        },
                        {
                          id: 'rel-k-inner',
                          category: 'K',
                          role: 'Nominative',
                          particleKey: 'NOM',
                          attachLeft: true,
                        },
                      ],
                    },
                    {
                      id: 'rel-advp',
                      category: 'AdvP',
                      role: 'Time',
                      children: [
                        {
                          id: 'rel-adv',
                          category: 'Adv',
                          korean: '어제',
                          romanization: 'eoje',
                          gloss: 'yesterday',
                          english: 'yesterday',
                        },
                      ],
                    },
                    {
                      id: 'rel-pp',
                      category: 'PP',
                      role: 'Location',
                      children: [
                        {
                          id: 'rel-np-loc',
                          category: 'NP',
                          children: [
                            {
                              id: 'rel-n-loc',
                              category: 'N',
                              korean: '서점',
                              romanization: 'seojeom',
                              gloss: 'bookstore',
                              english: 'bookstore',
                            },
                          ],
                        },
                        {
                          id: 'rel-p-loc',
                          category: 'P',
                          role: 'Action Locative',
                          particleKey: 'LOC_IN',
                          attachLeft: true,
                        },
                      ],
                    },
                    {
                      id: 'rel-v-adn',
                      category: 'V',
                      role: 'Adnominal Past Verb',
                      korean: '산',
                      romanization: 'san',
                      gloss: 'buy-PST.ADN',
                      english: 'bought',
                    },
                  ],
                },
                {
                  id: 'rel-n-head',
                  category: 'N',
                  role: 'Head Noun',
                  korean: '책',
                  romanization: 'chaek',
                  gloss: 'book',
                  english: 'book',
                },
              ],
            },
            {
              id: 'rel-k-subj',
              category: 'K',
              role: 'Nominative',
              particleKey: 'NOM',
              attachLeft: true,
            },
          ],
        },
        {
          id: 'rel-vp',
          category: 'VP',
          role: 'Matrix Predicate',
          children: [
            {
              id: 'rel-adj',
              category: 'Adj',
              role: 'Stative Predicate',
              korean: '재미있어요',
              romanization: 'jaemiisseoyo',
              gloss: 'interesting.POL',
              english: 'is interesting',
            },
          ],
        },
      ],
    },
  },

  // 16. Clausal Nominalization (-는 것)
  {
    id: 'nominalization',
    number: 16,
    tier: 'Advanced',
    title: 'Nominalized Clause (-는 것)',
    koreanTitle: '명사절 내포문 (-는 것)',
    patternTag: 'KP[NomP(VP-는 + 것) + 이] + AdjP',
    englishTranslation: 'Studying Korean every day is joyful.',
    summary:
      'Turns an entire action phrase into a grammatical noun using adnominal -는 plus the bound noun 것, allowing it to take the subject marker 이.',
    keyInsight:
      'Notice 것 acts as a syntactic handle so an entire Verb Phrase can behave like a single Noun Phrase!',
    tree: {
      id: 'nom-s',
      category: 'S',
      role: 'Matrix Sentence',
      children: [
        {
          id: 'nom-kp-subj',
          category: 'KP',
          role: 'Nominalized Subject',
          children: [
            {
              id: 'nom-nomp',
              category: 'NomP',
              role: 'Clausal Nominalization',
              children: [
                {
                  id: 'nom-vp-in',
                  category: 'VP',
                  role: 'Embedded Action',
                  children: [
                    {
                      id: 'nom-advp',
                      category: 'AdvP',
                      role: 'Frequency',
                      children: [
                        {
                          id: 'nom-adv',
                          category: 'Adv',
                          korean: '매일',
                          romanization: 'maeil',
                          gloss: 'every.day',
                          english: 'every day',
                        },
                      ],
                    },
                    {
                      id: 'nom-kp-obj',
                      category: 'KP',
                      role: 'Direct Object',
                      children: [
                        {
                          id: 'nom-np-obj',
                          category: 'NP',
                          children: [
                            {
                              id: 'nom-n-obj',
                              category: 'N',
                              korean: '한국어',
                              romanization: 'hangugeo',
                              gloss: 'Korean',
                              english: 'Korean',
                            },
                          ],
                        },
                        {
                          id: 'nom-k-obj',
                          category: 'K',
                          role: 'Accusative',
                          particleKey: 'ACC',
                          attachLeft: true,
                        },
                      ],
                    },
                    {
                      id: 'nom-v-in',
                      category: 'V',
                      role: 'Adnominal Verb',
                      korean: '공부하는',
                      romanization: 'gongbuhaneun',
                      gloss: 'study-PRS.ADN',
                      english: 'studying',
                    },
                  ],
                },
                {
                  id: 'nom-n-geot',
                  category: 'N',
                  role: 'Bound Nominalizer',
                  korean: '것',
                  romanization: 'geot',
                  gloss: 'thing/NMLZ',
                  english: 'act of',
                },
              ],
            },
            {
              id: 'nom-k-subj',
              category: 'K',
              role: 'Nominative',
              particleKey: 'NOM',
              attachLeft: true,
            },
          ],
        },
        {
          id: 'nom-vp-main',
          category: 'VP',
          role: 'Matrix Predicate',
          children: [
            {
              id: 'nom-adj',
              category: 'Adj',
              role: 'Predicate Adjective',
              korean: '즐거워요',
              romanization: 'jeulgeowoyo',
              gloss: 'joyful.POL',
              english: 'is joyful',
            },
          ],
        },
      ],
    },
  },

  // 17. Subordinate & Complex Clause (-지만)
  {
    id: 'subordinate-contrast',
    number: 17,
    tier: 'Master',
    title: 'Complex Subordinate Clause (-지만)',
    koreanTitle: '종속 접속 복문 (-지만)',
    patternTag: 'S → SubP[S + Conj(-지만)] + S[TopP + VP]',
    englishTranslation: 'Although the weather was cold, we took a walk in the park.',
    summary:
      'Connects two complete sentences into a single hierarchical tree by attaching the contrastive conjunctive ending -지만 to the right edge of the first clause.',
    keyInsight:
      'Both SubP and the main clause contain full S subtrees—you can expand EITHER half independently!',
    tree: {
      id: 'sub-root',
      category: 'S',
      role: 'Complex Sentence',
      children: [
        {
          id: 'sub-subp',
          category: 'SubP',
          role: 'Contrast Clause',
          children: [
            {
              id: 'sub-s1',
              category: 'S',
              role: 'Dependent Clause',
              children: [
                {
                  id: 'sub-kp1',
                  category: 'KP',
                  role: 'Subject 1',
                  children: [
                    {
                      id: 'sub-np1',
                      category: 'NP',
                      children: [
                        {
                          id: 'sub-n1',
                          category: 'N',
                          korean: '날씨',
                          romanization: 'nalssi',
                          gloss: 'weather',
                          english: 'weather',
                        },
                      ],
                    },
                    {
                      id: 'sub-k1',
                      category: 'K',
                      role: 'Nominative',
                      particleKey: 'NOM',
                      attachLeft: true,
                    },
                  ],
                },
                {
                  id: 'sub-vp1',
                  category: 'VP',
                  role: 'Past Stative',
                  children: [
                    {
                      id: 'sub-adj1',
                      category: 'Adj',
                      korean: '추웠',
                      romanization: 'chuwot',
                      gloss: 'cold.PST',
                      english: 'was cold',
                    },
                  ],
                },
              ],
            },
            {
              id: 'sub-conj',
              category: 'Conj',
              role: 'Contrastive Ending',
              korean: '지만',
              romanization: 'jiman',
              gloss: 'although/but',
              english: 'although',
              attachLeft: true,
            },
          ],
        },
        {
          id: 'sub-s2',
          category: 'S',
          role: 'Main Clause',
          children: [
            {
              id: 'sub-top2',
              category: 'TopP',
              role: 'Subject 2',
              children: [
                {
                  id: 'sub-np2',
                  category: 'NP',
                  children: [
                    {
                      id: 'sub-pron2',
                      category: 'Pron',
                      korean: '우리',
                      romanization: 'uri',
                      gloss: 'we',
                      english: 'we',
                    },
                  ],
                },
                {
                  id: 'sub-k2',
                  category: 'K',
                  role: 'Topic',
                  particleKey: 'TOP',
                  attachLeft: true,
                },
              ],
            },
            {
              id: 'sub-vp2',
              category: 'VP',
              role: 'Main Predicate',
              children: [
                {
                  id: 'sub-pp2',
                  category: 'PP',
                  role: 'Location',
                  children: [
                    {
                      id: 'sub-np-pk',
                      category: 'NP',
                      children: [
                        {
                          id: 'sub-n-pk',
                          category: 'N',
                          korean: '공원',
                          romanization: 'gongwon',
                          gloss: 'park',
                          english: 'park',
                        },
                      ],
                    },
                    {
                      id: 'sub-p-pk',
                      category: 'P',
                      role: 'Action Locative',
                      particleKey: 'LOC_IN',
                      attachLeft: true,
                    },
                  ],
                },
                {
                  id: 'sub-v2',
                  category: 'V',
                  role: 'Main Verb',
                  korean: '산책했어요',
                  romanization: 'sanchaekhaesseoyo',
                  gloss: 'stroll.PST.POL',
                  english: 'took a walk',
                },
              ],
            },
          ],
        },
      ],
    },
  },

  // 18. Indirect Quotation + Scrambling Master Tree
  {
    id: 'indirect-quotation',
    number: 18,
    tier: 'Master',
    title: 'Indirect Quotation (-다고 하다)',
    koreanTitle: '간접 인용절 (-다고 말하다)',
    patternTag: 'KP + VP[QuotP(S + C -다고) + V]',
    englishTranslation: 'My friend said that they are going to Seoul tomorrow.',
    summary:
      'Embeds a full reported clause (CP/QuotP) directly inside the matrix verb phrase using the clause-final quotative complementizer -다고.',
    keyInsight:
      'Unlike English ("said that [S]"), Korean wraps the quoted sentence BEFORE the reporting verb: [[내일 서울에 간]-다고 말했어요].',
    tree: {
      id: 'qt-s',
      category: 'S',
      role: 'Matrix Sentence',
      children: [
        {
          id: 'qt-kp-subj',
          category: 'KP',
          role: 'Speaker Subject',
          children: [
            {
              id: 'qt-np-subj',
              category: 'NP',
              children: [
                {
                  id: 'qt-n-subj',
                  category: 'N',
                  korean: '친구',
                  romanization: 'chingu',
                  gloss: 'friend',
                  english: 'friend',
                },
              ],
            },
            {
              id: 'qt-k-subj',
              category: 'K',
              role: 'Nominative',
              particleKey: 'NOM',
              attachLeft: true,
            },
          ],
        },
        {
          id: 'qt-vp',
          category: 'VP',
          role: 'Reporting VP',
          children: [
            {
              id: 'qt-quotp',
              category: 'QuotP',
              role: 'Embedded Quote (CP)',
              children: [
                {
                  id: 'qt-s-in',
                  category: 'S',
                  role: 'Quoted Clause',
                  children: [
                    {
                      id: 'qt-advp',
                      category: 'AdvP',
                      role: 'Time',
                      children: [
                        {
                          id: 'qt-adv',
                          category: 'Adv',
                          korean: '내일',
                          romanization: 'naeil',
                          gloss: 'tomorrow',
                          english: 'tomorrow',
                        },
                      ],
                    },
                    {
                      id: 'qt-vp-in',
                      category: 'VP',
                      role: 'Quoted Action',
                      children: [
                        {
                          id: 'qt-pp',
                          category: 'PP',
                          role: 'Destination',
                          children: [
                            {
                              id: 'qt-np-loc',
                              category: 'NP',
                              children: [
                                {
                                  id: 'qt-n-loc',
                                  category: 'N',
                                  korean: '서울',
                                  romanization: 'Seoul',
                                  gloss: 'Seoul',
                                  english: 'Seoul',
                                },
                              ],
                            },
                            {
                              id: 'qt-p-loc',
                              category: 'P',
                              role: 'Goal',
                              particleKey: 'LOC_AT',
                              attachLeft: true,
                            },
                          ],
                        },
                        {
                          id: 'qt-v-in',
                          category: 'V',
                          role: 'Plain Present Stem',
                          korean: '간',
                          romanization: 'gan',
                          gloss: 'go.PRS',
                          english: 'goes',
                        },
                      ],
                    },
                  ],
                },
                {
                  id: 'qt-c',
                  category: 'C',
                  role: 'Quotative Complementizer',
                  korean: '다고',
                  romanization: 'dago',
                  gloss: 'QUOT.DECL',
                  english: 'that (statement)',
                  attachLeft: true,
                },
              ],
            },
            {
              id: 'qt-v-main',
              category: 'V',
              role: 'Reporting Verb',
              korean: '말했어요',
              romanization: 'malhaesseoyo',
              gloss: 'say.PST.POL',
              english: 'said',
            },
          ],
        },
      ],
    },
  },

  // 19. Stacked Particles & Focus Scope (에서 + 만 + 은)
  {
    id: 'stacked-particles-scope',
    number: 19,
    tier: 'Master',
    title: 'Stacked Particles & Focus Scope (에서·만·은)',
    koreanTitle: '조사 중첩과 초점 영역 (에서·만·은)',
    patternTag: 'KP + VP[DelimP(DelimP(PP(에서) + 만) + 은) + AdvP + V]',
    englishTranslation: 'At the library at least (and only there), Minsu studies quietly.',
    summary:
      'Demonstrates Korean’s strict 3-layer particle hierarchy: Semantic Postposition (에서) → Inner Exclusive Focus (만) → Outer Contrastive Topic (은), with live batchim harmony (만 → 은).',
    keyInsight:
      'Click 도서관에서만은 and open the Particles tab to stack, remove, or test why *도서관만에서 and *민수가은 are blocked by Korean syntax!',
    tree: {
      id: 'stk-s',
      category: 'S',
      role: 'Focus-Layered Clause',
      children: [
        {
          id: 'stk-kp-subj',
          category: 'KP',
          role: 'Subject',
          children: [
            {
              id: 'stk-np-subj',
              category: 'NP',
              children: [
                {
                  id: 'stk-n-subj',
                  category: 'N',
                  korean: '민수',
                  romanization: 'Minsu',
                  gloss: 'Minsu',
                  english: 'Minsu',
                },
              ],
            },
            {
              id: 'stk-k-subj',
              category: 'K',
              role: 'Nominative',
              particleKey: 'NOM',
              attachLeft: true,
            },
          ],
        },
        {
          id: 'stk-vp',
          category: 'VP',
          role: 'Predicate',
          children: [
            {
              id: 'stk-delimp-outer',
              category: 'DelimP',
              role: 'Topic / Contrast',
              customNote:
                'Three stacked right-headed particle shells wrap a single NP (도서관): Layer 1에서 (action location) → Layer 3a만 (exclusive focus) → Layer 3b은 (contrastive topic). Notice how 은 selects the consonant allomorph because 만 ends in ㄴ-batchim!',
              children: [
                {
                  id: 'stk-delimp-inner',
                  category: 'DelimP',
                  role: 'Exhaustive Focus',
                  children: [
                    {
                      id: 'stk-pp',
                      category: 'PP',
                      role: 'Location',
                      children: [
                        {
                          id: 'stk-np-loc',
                          category: 'NP',
                          children: [
                            {
                              id: 'stk-n-loc',
                              category: 'N',
                              korean: '도서관',
                              romanization: 'doseogwan',
                              gloss: 'library',
                              english: 'library',
                            },
                          ],
                        },
                        {
                          id: 'stk-p-loc',
                          category: 'P',
                          role: 'LOC.ACT',
                          particleKey: 'LOC_IN',
                          attachLeft: true,
                        },
                      ],
                    },
                    {
                      id: 'stk-delim-only',
                      category: 'Delim',
                      role: 'ONLY',
                      particleKey: 'ONLY',
                      attachLeft: true,
                    },
                  ],
                },
                {
                  id: 'stk-delim-top',
                  category: 'Delim',
                  role: 'TOP',
                  particleKey: 'TOP',
                  attachLeft: true,
                },
              ],
            },
            {
              id: 'stk-advp',
              category: 'AdvP',
              role: 'Manner',
              children: [
                {
                  id: 'stk-adv',
                  category: 'Adv',
                  korean: '조용히',
                  romanization: 'joyonghi',
                  gloss: 'quietly',
                  english: 'quietly',
                },
              ],
            },
            {
              id: 'stk-v',
              category: 'V',
              role: 'Head Verb',
              korean: '공부해요',
              romanization: 'gongbuhaeyo',
              gloss: 'study.POL',
              english: 'studies',
            },
          ],
        },
      ],
    },
  },

  // 20. NPI Exclusive Delimiter (밖에 + Neg)
  {
    id: 'npi-bakke-negation',
    number: 20,
    tier: 'Master',
    title: 'NPI Delimiter & Negation (밖에 + 안)',
    koreanTitle: '부정극어 보조사 (밖에 + 부정문)',
    patternTag: 'KP + VP[DelimP(NP + 밖에) + NegP(안) + V]',
    englishTranslation: 'Jisu drinks nothing but coffee.',
    summary:
      'Shows Negative Polarity Item (NPI) licensing in Korean: 밖에 suppresses accusative 를 and strictly requires a clause-mate negation node (안) to stay grammatical.',
    keyInsight:
      'Try deleting the NegP (안) node to see Sil immediately catch the NPI licensing violation (*지수가 커피밖에 마셔요)!',
    tree: {
      id: 'npi-s',
      category: 'S',
      role: 'NPI-Licensed Clause',
      children: [
        {
          id: 'npi-kp-subj',
          category: 'KP',
          role: 'Subject',
          children: [
            {
              id: 'npi-np-subj',
              category: 'NP',
              children: [
                {
                  id: 'npi-n-subj',
                  category: 'N',
                  korean: '지수',
                  romanization: 'Jisu',
                  gloss: 'Jisu',
                  english: 'Jisu',
                },
              ],
            },
            {
              id: 'npi-k-subj',
              category: 'K',
              role: 'Nominative',
              particleKey: 'NOM',
              attachLeft: true,
            },
          ],
        },
        {
          id: 'npi-vp',
          category: 'VP',
          role: 'Negated Predicate',
          children: [
            {
              id: 'npi-delimp-obj',
              category: 'DelimP',
              role: 'NPI Exclusive Focus',
              customNote:
                '밖에 ("nothing but") suppresses structural accusative 를 (*커피를밖에) and must be licensed by clause-mate negation (안 / 못 / -지 않다 / 없다).',
              children: [
                {
                  id: 'npi-np-obj',
                  category: 'NP',
                  children: [
                    {
                      id: 'npi-n-obj',
                      category: 'N',
                      korean: '커피',
                      romanization: 'keopi',
                      gloss: 'coffee',
                      english: 'coffee',
                    },
                  ],
                },
                {
                  id: 'npi-delim',
                  category: 'Delim',
                  role: 'ONLY.NPI',
                  particleKey: 'ONLY_NPI',
                  attachLeft: true,
                },
              ],
            },
            {
              id: 'npi-negp',
              category: 'NegP',
              role: 'Short Negation',
              children: [
                {
                  id: 'npi-neg',
                  category: 'Neg',
                  korean: '안',
                  romanization: 'an',
                  gloss: 'NEG.VOL',
                  english: 'not',
                },
              ],
            },
            {
              id: 'npi-v',
              category: 'V',
              role: 'Head Verb',
              korean: '마셔요',
              romanization: 'masyeoyo',
              gloss: 'drink.POL',
              english: 'drinks',
            },
          ],
        },
      ],
    },
  },
];
