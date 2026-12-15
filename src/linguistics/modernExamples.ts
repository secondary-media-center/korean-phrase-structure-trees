import type { ParticleKey, SyntaxNode } from './types';

export interface ModernExampleItem {
  id: string;
  presetId: string;
  contextTag: string;
  englishTranslation: string;
  usageTip: string;
  tree: SyntaxNode;
}

// Compact builders to guarantee clean, valid, collision-free Korean SyntaxNode trees
let seq = 1;
const nid = (prefix: string) => `mod-${prefix}-${seq++}`;

const lex = (
  category: SyntaxNode['category'],
  korean: string,
  romanization: string,
  gloss: string,
  english: string,
  extra?: Partial<SyntaxNode>
): SyntaxNode => ({
  id: nid(category.toLowerCase()),
  category,
  korean,
  romanization,
  gloss,
  english,
  ...extra,
});

const np = (head: SyntaxNode, modifiers: SyntaxNode[] = [], role?: string): SyntaxNode => ({
  id: nid('np'),
  category: 'NP',
  role,
  children: [...modifiers, head],
});

const kp = (inner: SyntaxNode, particleKey: ParticleKey, role: string): SyntaxNode => ({
  id: nid('kp'),
  category: 'KP',
  role,
  children: [
    inner,
    {
      id: nid('k'),
      category: 'K',
      role: particleKey,
      particleKey,
      attachLeft: true,
    },
  ],
});

const topp = (inner: SyntaxNode, role = 'Topic'): SyntaxNode => ({
  id: nid('topp'),
  category: 'TopP',
  role,
  children: [
    inner,
    {
      id: nid('k'),
      category: 'K',
      role: 'Topic',
      particleKey: 'TOP',
      attachLeft: true,
    },
  ],
});

const pp = (inner: SyntaxNode, particleKey: ParticleKey, role: string): SyntaxNode => ({
  id: nid('pp'),
  category: 'PP',
  role,
  children: [
    inner,
    {
      id: nid('p'),
      category: 'P',
      role: particleKey,
      particleKey,
      attachLeft: true,
    },
  ],
});

const delimp = (inner: SyntaxNode, particleKey: ParticleKey, role: string): SyntaxNode => ({
  id: nid('delimp'),
  category: 'DelimP',
  role,
  children: [
    inner,
    {
      id: nid('delim'),
      category: 'Delim',
      role: particleKey,
      particleKey,
      attachLeft: true,
    },
  ],
});

const advp = (korean: string, romanization: string, gloss: string, role = 'Adverb'): SyntaxNode => ({
  id: nid('advp'),
  category: 'AdvP',
  role,
  children: [lex('Adv', korean, romanization, gloss, gloss)],
});

const adjp = (korean: string, romanization: string, gloss: string, role = 'Modifier'): SyntaxNode => ({
  id: nid('adjp'),
  category: 'AdjP',
  role,
  children: [lex('Adj', korean, romanization, gloss, gloss)],
});

const vp = (children: SyntaxNode[], role = 'Verb Phrase'): SyntaxNode => ({
  id: nid('vp'),
  category: 'VP',
  role,
  children,
});

const s = (children: SyntaxNode[], role = 'Sentence'): SyntaxNode => ({
  id: nid('s'),
  category: 'S',
  role,
  children,
});

export const MODERN_EXAMPLES_BY_PRESET: Record<string, ModernExampleItem[]> = {
  // 01. Canonical Transitive (S-O-V)
  'sov-transitive': [
    {
      id: 'sov-mod-cafe',
      presetId: 'sov-transitive',
      contextTag: 'Cafe',
      englishTranslation: 'I order an iced Americano.',
      usageTip: 'Everyday Korean cafe order using humble 제(저+가) + accusative 를.',
      tree: s([
        kp(np(lex('Pron', '제', 'je', 'I.HUM', 'I')), 'NOM', 'Subject'),
        vp([
          kp(np(lex('N', '아이스 아메리카노', 'aiseu amerikano', 'iced.Americano', 'iced Americano')), 'ACC', 'Direct Object'),
          lex('V', '주문해요', 'jumunhaeyo', 'order.POL', 'order'),
        ]),
      ]),
    },
    {
      id: 'sov-mod-kakao',
      presetId: 'sov-transitive',
      contextTag: 'Texting',
      englishTranslation: 'My friend checked KakaoTalk.',
      usageTip: 'Everyday messaging sentence with batchim 을 after 카톡.',
      tree: s([
        kp(np(lex('N', '친구', 'chingu', 'friend', 'friend')), 'NOM', 'Subject'),
        vp([
          kp(np(lex('N', '카톡', 'katok', 'KakaoTalk', 'KakaoTalk')), 'ACC', 'Direct Object'),
          lex('V', '확인했어요', 'hwaginhaesseoyo', 'check.PST.POL', 'checked'),
        ]),
      ]),
    },
    {
      id: 'sov-mod-drama',
      presetId: 'sov-transitive',
      contextTag: 'Weekend',
      englishTranslation: 'We binge-watch a K-drama.',
      usageTip: 'Uses modern slang verb 정주행해요 ("binge-watch from ep 1").',
      tree: s([
        kp(np(lex('Pron', '우리', 'uri', 'we', 'we')), 'NOM', 'Subject'),
        vp([
          kp(np(lex('N', '드라마', 'deurama', 'drama', 'drama')), 'ACC', 'Direct Object'),
          lex('V', '정주행해요', 'jeongjuhaenghaeyo', 'binge.watch.POL', 'binge-watch'),
        ]),
      ]),
    },
  ],

  // 02. Simple Intransitive (S-V)
  'sv-intransitive': [
    {
      id: 'sv-mod-subway',
      presetId: 'sv-intransitive',
      contextTag: 'Commute',
      englishTranslation: 'The subway arrived.',
      usageTip: 'Classic Seoul transit phrase; ㄹ-batchim 지하철 selects 이.',
      tree: s([
        kp(np(lex('N', '지하철', 'jihacheol', 'subway', 'subway')), 'NOM', 'Subject'),
        vp([lex('V', '도착했어요', 'dochakhaesseoyo', 'arrive.PST.POL', 'arrived')]),
      ]),
    },
    {
      id: 'sv-mod-rain',
      presetId: 'sv-intransitive',
      contextTag: 'Weather',
      englishTranslation: 'A sudden rain shower is falling.',
      usageTip: 'Time/manner adverb 갑자기 precedes the subject + intransitive verb.',
      tree: s([
        advp('갑자기', 'gapjagi', 'suddenly', 'Manner'),
        kp(np(lex('N', '소나기', 'sonagi', 'shower', 'rain shower')), 'NOM', 'Subject'),
        vp([lex('V', '내려요', 'naeryeoyo', 'fall.POL', 'is falling')]),
      ]),
    },
    {
      id: 'sv-mod-alarm',
      presetId: 'sv-intransitive',
      contextTag: 'Morning',
      englishTranslation: 'The alarm went off.',
      usageTip: 'Natural daily phrase with ㅁ-batchim 알람 + 이.',
      tree: s([
        kp(np(lex('N', '알람', 'allam', 'alarm', 'alarm')), 'NOM', 'Subject'),
        vp([lex('V', '울렸어요', 'ullyeosseoyo', 'ring.PST.POL', 'went off')]),
      ]),
    },
  ],

  // 03. Topic-Comment (Double Subject)
  'topic-double-subject': [
    {
      id: 'top-mod-cafe',
      presetId: 'topic-double-subject',
      contextTag: 'Cafe',
      englishTranslation: 'As for this cafe, the vibe is great.',
      usageTip: 'Real Korean restaurant/cafe review pattern: [Place+는] [Attribute+가] [Adj].',
      tree: s([
        topp(
          np(lex('N', '카페', 'kape', 'cafe', 'cafe'), [
            lex('Det', '이', 'i', 'this', 'this'),
          ]),
          'Topic Frame'
        ),
        kp(np(lex('N', '분위기', 'bunwigi', 'vibe', 'atmosphere')), 'NOM', 'Inner Subject'),
        vp([lex('Adj', '좋아요', 'joayo', 'good.POL', 'is great')], 'Comment Predicate'),
      ]),
    },
    {
      id: 'top-mod-phone',
      presetId: 'topic-double-subject',
      contextTag: 'Tech',
      englishTranslation: 'As for the new phone, the battery lasts long.',
      usageTip: 'Product-review double-subject structure.',
      tree: s([
        topp(
          np(lex('N', '폰', 'pon', 'phone', 'phone'), [
            lex('Det', '새', 'sae', 'new', 'new'),
          ]),
          'Topic Frame'
        ),
        kp(np(lex('N', '배터리', 'baeteori', 'battery', 'battery')), 'NOM', 'Inner Subject'),
        vp([
          advp('오래', 'orae', 'long', 'Duration'),
          lex('V', '가요', 'gayo', 'last.POL', 'lasts'),
        ], 'Comment Predicate'),
      ]),
    },
    {
      id: 'top-mod-seoul',
      presetId: 'topic-double-subject',
      contextTag: 'Travel',
      englishTranslation: 'As for Seoul, the night view is stunning.',
      usageTip: 'Uses topic 은 after ㄹ-batchim 서울 + inner subject 야경이.',
      tree: s([
        topp(np(lex('N', '서울', 'Seoul', 'Seoul', 'Seoul')), 'Topic Frame'),
        kp(np(lex('N', '야경', 'yagyeong', 'night.view', 'night view')), 'NOM', 'Inner Subject'),
        vp([lex('Adj', '멋져요', 'meotjyeoyo', 'stunning.POL', 'is stunning')], 'Comment Predicate'),
      ]),
    },
  ],

  // 04. Copula / Equative (이다)
  'copula-equative': [
    {
      id: 'cop-mod-hobby',
      presetId: 'copula-equative',
      contextTag: 'Intro',
      englishTranslation: 'My hobby is photography.',
      usageTip: 'Self-introduction essential; consonant batchim 사진 takes 이에요.',
      tree: s([
        topp(
          np(lex('N', '취미', 'chwimi', 'hobby', 'hobby'), [
            lex('Det', '제', 'je', 'my.HUM', 'my'),
          ]),
          'Topic'
        ),
        vp([
          np(lex('N', '사진', 'sajin', 'photo', 'photography')),
          lex('Cop', '이에요', 'ieyo', 'COP.POL', 'is', { particleKey: 'COP_POLITE', attachLeft: true }),
        ], 'Copular Predicate'),
      ]),
    },
    {
      id: 'cop-mod-matjip',
      presetId: 'copula-equative',
      contextTag: 'Food',
      englishTranslation: 'This place is a famous food spot.',
      usageTip: '맛집 (matjip = great restaurant) is one of the most used words in modern Korean.',
      tree: s([
        topp(np(lex('Pron', '여기', 'yeogi', 'here', 'this place')), 'Topic'),
        vp([
          np(lex('N', '맛집', 'matjip', 'food.spot', 'famous food spot')),
          lex('Cop', '이에요', 'ieyo', 'COP.POL', 'is', { particleKey: 'COP_POLITE', attachLeft: true }),
        ], 'Copular Predicate'),
      ]),
    },
    {
      id: 'cop-mod-designer',
      presetId: 'copula-equative',
      contextTag: 'Work',
      englishTranslation: 'That person is a designer.',
      usageTip: 'Open vowel 디자이너 automatically contracts the copula to 예요.',
      tree: s([
        topp(np(lex('Pron', '그분', 'geubun', 'that.person.HON', 'that person')), 'Topic'),
        vp([
          np(lex('N', '디자이너', 'dijaineo', 'designer', 'designer')),
          lex('Cop', '예요', 'yeyo', 'COP.POL', 'is', { particleKey: 'COP_POLITE', attachLeft: true }),
        ], 'Copular Predicate'),
      ]),
    },
  ],

  // 05. Descriptive Adjective Predicate
  'descriptive-adjective': [
    {
      id: 'adj-mod-food',
      presetId: 'descriptive-adjective',
      contextTag: 'Food',
      englishTranslation: 'This tteokbokki is really spicy.',
      usageTip: 'Natural reaction phrase using conversational intensifier 진짜 ("really").',
      tree: s([
        kp(
          np(lex('N', '떡볶이', 'tteokbokki', 'tteokbokki', 'tteokbokki'), [
            lex('Det', '이', 'i', 'this', 'this'),
          ]),
          'NOM',
          'Subject'
        ),
        vp([
          advp('진짜', 'jinjja', 'really', 'Degree'),
          lex('Adj', '매워요', 'maewoyo', 'spicy.POL', 'is spicy'),
        ], 'Descriptive Predicate'),
      ]),
    },
    {
      id: 'adj-mod-busy',
      presetId: 'descriptive-adjective',
      contextTag: 'Work',
      englishTranslation: 'Lately my schedule is super busy.',
      usageTip: 'Time frame 요즘 ("these days") + subject 일정이 + degree adverb 너무.',
      tree: s([
        advp('요즘', 'yojeum', 'lately', 'Time'),
        kp(np(lex('N', '일정', 'iljeong', 'schedule', 'schedule')), 'NOM', 'Subject'),
        vp([
          advp('너무', 'neomu', 'so/very', 'Degree'),
          lex('Adj', '바빠요', 'bappayo', 'busy.POL', 'is busy'),
        ], 'Descriptive Predicate'),
      ]),
    },
    {
      id: 'adj-mod-breeze',
      presetId: 'descriptive-adjective',
      contextTag: 'Daily',
      englishTranslation: 'Today the breeze is really refreshing.',
      usageTip: 'Small-talk weather sentence—notice no "to be" verb needed.',
      tree: s([
        advp('오늘', 'oneul', 'today', 'Time'),
        kp(np(lex('N', '바람', 'baram', 'breeze', 'breeze')), 'NOM', 'Subject'),
        vp([
          advp('정말', 'jeongmal', 'really', 'Degree'),
          lex('Adj', '시원해요', 'siwonhaeyo', 'cool.POL', 'is refreshing'),
        ], 'Descriptive Predicate'),
      ]),
    },
  ],

  // 06. Existential & Location (에 있다)
  'existential-location': [
    {
      id: 'ex-mod-conv',
      presetId: 'existential-location',
      contextTag: 'Directions',
      englishTranslation: 'The convenience store is in front of the station.',
      usageTip: 'Uses relational spatial noun 앞 ("front") + static locative 에.',
      tree: s([
        kp(np(lex('N', '편의점', 'pyeonuijeom', 'convenience.store', 'convenience store')), 'NOM', 'Subject'),
        vp([
          pp(
            np(lex('N', '앞', 'ap', 'front', 'front'), [
              lex('N', '역', 'yeok', 'station', 'station'),
            ]),
            'LOC_AT',
            'Static Location'
          ),
          lex('V', '있어요', 'isseoyo', 'exist.POL', 'is located'),
        ]),
      ]),
    },
    {
      id: 'ex-mod-charger',
      presetId: 'existential-location',
      contextTag: 'Daily',
      englishTranslation: 'The charger is inside the bag.',
      usageTip: 'Everyday "where is my..." answer using 가방 안에.',
      tree: s([
        kp(np(lex('N', '충전기', 'chungjeongi', 'charger', 'charger')), 'NOM', 'Subject'),
        vp([
          pp(
            np(lex('N', '안', 'an', 'inside', 'inside'), [
              lex('N', '가방', 'gabang', 'bag', 'bag'),
            ]),
            'LOC_AT',
            'Static Location'
          ),
          lex('V', '있어요', 'isseoyo', 'exist.POL', 'is'),
        ]),
      ]),
    },
    {
      id: 'ex-mod-meeting',
      presetId: 'existential-location',
      contextTag: 'Work',
      englishTranslation: 'There is a meeting in the afternoon.',
      usageTip: 'Temporal 에 ("at/in the afternoon") shares the exact same PP structure as static location!',
      tree: s([
        kp(np(lex('N', '회의', 'hoeui', 'meeting', 'meeting')), 'NOM', 'Subject'),
        vp([
          pp(np(lex('N', '오후', 'ohu', 'afternoon', 'afternoon')), 'LOC_AT', 'Time Anchor'),
          lex('V', '있어요', 'isseoyo', 'exist.POL', 'is scheduled'),
        ]),
      ]),
    },
  ],

  // 07. Ditransitive (Recipient + Object)
  'ditransitive': [
    {
      id: 'dit-mod-work',
      presetId: 'ditransitive',
      contextTag: 'Work',
      englishTranslation: 'I sent the file to the team lead.',
      usageTip: 'Office Korean using honorific dative 께 ("to [senior]") + 보냈어요.',
      tree: s([
        kp(np(lex('Pron', '제', 'je', 'I.HUM', 'I')), 'NOM', 'Subject'),
        vp([
          pp(np(lex('N', '팀장님', 'timjangnim', 'team.lead', 'team lead')), 'DAT_HON', 'Indirect Object (HON)'),
          kp(np(lex('N', '파일', 'pail', 'file', 'file')), 'ACC', 'Direct Object'),
          lex('V', '보냈어요', 'bonaesseoyo', 'send.PST.POL', 'sent'),
        ]),
      ]),
    },
    {
      id: 'dit-mod-link',
      presetId: 'ditransitive',
      contextTag: 'Texting',
      englishTranslation: 'My friend shared the link with me.',
      usageTip: 'Modern digital life phrase; scramble 링크를 before 저에게 to test focus shift!',
      tree: s([
        kp(np(lex('N', '친구', 'chingu', 'friend', 'friend')), 'NOM', 'Subject'),
        vp([
          pp(np(lex('Pron', '저', 'jeo', 'I.HUM', 'me')), 'DAT', 'Indirect Object'),
          kp(np(lex('N', '링크', 'ringkeu', 'link', 'link')), 'ACC', 'Direct Object'),
          lex('V', '공유했어요', 'gongyuhaesseoyo', 'share.PST.POL', 'shared'),
        ]),
      ]),
    },
    {
      id: 'dit-mod-coupon',
      presetId: 'ditransitive',
      contextTag: 'Daily',
      englishTranslation: 'My older sister gave a coupon to her younger sibling.',
      usageTip: 'Classic transfer verb 주다 with Recipient (에게) + Theme (을).',
      tree: s([
        kp(np(lex('N', '언니', 'eonni', 'older.sister', 'older sister')), 'NOM', 'Subject'),
        vp([
          pp(np(lex('N', '동생', 'dongsaeng', 'younger.sibling', 'younger sibling')), 'DAT', 'Indirect Object'),
          kp(np(lex('N', '쿠폰', 'kupon', 'coupon', 'coupon')), 'ACC', 'Direct Object'),
          lex('V', '줬어요', 'jwosseoyo', 'give.PST.POL', 'gave'),
        ]),
      ]),
    },
  ],

  // 08. Long Negation (-지 않다)
  'long-negation': [
    {
      id: 'neg-mod-coffee',
      presetId: 'long-negation',
      contextTag: 'Cafe',
      englishTranslation: "I don't drink coffee at night.",
      usageTip: 'Polite, measured refusal using long negation -지 않아요.',
      tree: s([
        topp(np(lex('Pron', '저', 'jeo', 'I.HUM', 'I')), 'Topic'),
        vp([
          pp(np(lex('N', '밤', 'bam', 'night', 'night')), 'LOC_AT', 'Time'),
          kp(np(lex('N', '커피', 'keopi', 'coffee', 'coffee')), 'ACC', 'Direct Object'),
          {
            id: nid('negp'),
            category: 'NegP',
            role: 'Long Negation',
            children: [
              lex('V', '마시지', 'masiji', 'drink-NEG.COMP', 'drink'),
              lex('Aux', '않아요', 'anayo', 'NEG.AUX.POL', 'do not'),
            ],
          },
        ]),
      ]),
    },
    {
      id: 'neg-mod-yasik',
      presetId: 'long-negation',
      contextTag: 'Health',
      englishTranslation: "Minsu doesn't eat late-night snacks.",
      usageTip: '야식 (late-night food) is a staple of Korean daily conversation.',
      tree: s([
        kp(np(lex('N', '민수', 'Minsu', 'Minsu', 'Minsu')), 'NOM', 'Subject'),
        vp([
          kp(np(lex('N', '야식', 'yasik', 'late.night.snack', 'late-night snack')), 'ACC', 'Direct Object'),
          {
            id: nid('negp'),
            category: 'NegP',
            role: 'Long Negation',
            children: [
              lex('V', '먹지', 'meokji', 'eat-NEG.COMP', 'eat'),
              lex('Aux', '않아요', 'anayo', 'NEG.AUX.POL', 'does not'),
            ],
          },
        ]),
      ]),
    },
    {
      id: 'neg-mod-weekend',
      presetId: 'long-negation',
      contextTag: 'Work',
      englishTranslation: "We don't contact each other on weekends.",
      usageTip: 'Clean work-life boundary sentence using 하다 verb + -지 않아요.',
      tree: s([
        topp(np(lex('Pron', '우리', 'uri', 'we', 'we')), 'Topic'),
        vp([
          pp(np(lex('N', '주말', 'jumal', 'weekend', 'weekend')), 'LOC_AT', 'Time'),
          {
            id: nid('negp'),
            category: 'NegP',
            role: 'Long Negation',
            children: [
              lex('V', '연락하지', 'yeollakhaji', 'contact-NEG.COMP', 'contact'),
              lex('Aux', '않아요', 'anayo', 'NEG.AUX.POL', 'do not'),
            ],
          },
        ]),
      ]),
    },
  ],

  // 09. Wh-in-Situ Question
  'wh-in-situ': [
    {
      id: 'wh-mod-lunch',
      presetId: 'wh-in-situ',
      contextTag: 'Food',
      englishTranslation: 'What shall we eat for lunch?',
      usageTip: 'The #1 daily question in Korea; notice 무엇 stays in the object slot before the verb!',
      tree: s([
        vp([
          pp(np(lex('N', '점심', 'jeomsim', 'lunch', 'lunch')), 'LOC_AT', 'Time'),
          kp(np(lex('Pron', '무엇', 'mueot', 'what', 'what')), 'ACC', 'Wh-Object (in-situ)'),
          lex('V', '먹을까요?', 'meogeulkkayo?', 'eat.SHALL.Q', 'shall we eat?'),
        ]),
      ]),
    },
    {
      id: 'wh-mod-meet',
      presetId: 'wh-in-situ',
      contextTag: 'Social',
      englishTranslation: 'Where are we meeting on the weekend?',
      usageTip: '어디 stays inside the action-location PP (어디에서) rather than fronting.',
      tree: s([
        vp([
          pp(np(lex('N', '주말', 'jumal', 'weekend', 'weekend')), 'LOC_AT', 'Time'),
          pp(np(lex('Pron', '어디', 'eodi', 'where', 'where')), 'LOC_IN', 'Wh-Location (in-situ)'),
          lex('V', '만나요?', 'mannayo?', 'meet.POL.Q', 'meet?'),
        ]),
      ]),
    },
    {
      id: 'wh-mod-music',
      presetId: 'wh-in-situ',
      contextTag: 'Culture',
      englishTranslation: 'What song are you listening to lately?',
      usageTip: 'Interrogative determiner 무슨 modifies 노래 inside the object NP.',
      tree: s([
        advp('요즘', 'yojeum', 'lately', 'Time'),
        vp([
          kp(
            np(lex('N', '노래', 'norae', 'song', 'song'), [
              lex('Det', '무슨', 'museun', 'what.kind', 'what'),
            ]),
            'ACC',
            'Wh-Object (in-situ)'
          ),
          lex('V', '들어요?', 'deureoyo?', 'listen.POL.Q', 'listen to?'),
        ]),
      ]),
    },
  ],

  // 10. Honorific Agreement (께서 · -시- · -ㅂ니다)
  'honorific-agreement': [
    {
      id: 'hon-mod-ceo',
      presetId: 'honorific-agreement',
      contextTag: 'Work',
      englishTranslation: 'The CEO announces the results.',
      usageTip: 'Formal corporate speech: 께서 agrees with -시- in 발표하십니다.',
      tree: s([
        kp(np(lex('N', '대표님', 'daepyonim', 'CEO.HON', 'CEO')), 'NOM_HON', 'Honorific Subject'),
        vp([
          kp(np(lex('N', '결과', 'gyeolgwa', 'result', 'results')), 'ACC', 'Direct Object'),
          lex('V', '발표하십니다', 'balpyohasimnida', 'announce.HON.FORM', 'announces'),
        ]),
      ]),
    },
    {
      id: 'hon-mod-parents',
      presetId: 'honorific-agreement',
      contextTag: 'Family',
      englishTranslation: 'My parents are going to Jeju Island.',
      usageTip: 'Natural family honorifics pairing 부모님께서 + 가십니다.',
      tree: s([
        kp(np(lex('N', '부모님', 'bumonim', 'parents.HON', 'parents')), 'NOM_HON', 'Honorific Subject'),
        vp([
          pp(np(lex('N', '제주도', 'Jejudo', 'Jeju.Island', 'Jeju Island')), 'LOC_AT', 'Destination'),
          lex('V', '가십니다', 'gasimnida', 'go.HON.FORM', 'go'),
        ]),
      ]),
    },
    {
      id: 'hon-mod-prof',
      presetId: 'honorific-agreement',
      contextTag: 'Campus',
      englishTranslation: 'The professor begins the lecture.',
      usageTip: 'University setting pairing 교수님께서 + 시작하십니다.',
      tree: s([
        kp(np(lex('N', '교수님', 'gyosunim', 'professor.HON', 'professor')), 'NOM_HON', 'Honorific Subject'),
        vp([
          kp(np(lex('N', '강의', 'gangui', 'lecture', 'lecture')), 'ACC', 'Direct Object'),
          lex('V', '시작하십니다', 'sijakhasimnida', 'begin.HON.FORM', 'begins'),
        ]),
      ]),
    },
  ],

  // 11. Comparison & Degree (보다)
  'comparison-degree': [
    {
      id: 'cmp-mod-delivery',
      presetId: 'comparison-degree',
      contextTag: 'Food',
      englishTranslation: 'Delivery is more expensive than takeout.',
      usageTip: 'Everyday Seoul life comparison: 배달 vs. 포장.',
      tree: s([
        kp(np(lex('N', '배달', 'baedal', 'delivery', 'delivery')), 'NOM', 'Subject'),
        vp([
          pp(np(lex('N', '포장', 'pojang', 'takeout', 'takeout')), 'COMP', 'Standard of Comparison'),
          advp('더', 'deo', 'more', 'Degree'),
          lex('Adj', '비싸요', 'bissayo', 'expensive.POL', 'is expensive'),
        ]),
      ]),
    },
    {
      id: 'cmp-mod-ktx',
      presetId: 'comparison-degree',
      contextTag: 'Travel',
      englishTranslation: 'The train is much more comfortable than the bus.',
      usageTip: 'Intensifier 훨씬 ("by far / much more") pairs idiomatically with 보다.',
      tree: s([
        kp(np(lex('N', '기차', 'gicha', 'train', 'train')), 'NOM', 'Subject'),
        vp([
          pp(np(lex('N', '버스', 'beoseu', 'bus', 'bus')), 'COMP', 'Standard of Comparison'),
          advp('훨씬', 'hwolssin', 'much.more', 'Degree'),
          lex('Adj', '편해요', 'pyeonhaeyo', 'comfortable.POL', 'is comfortable'),
        ]),
      ]),
    },
    {
      id: 'cmp-mod-remote',
      presetId: 'comparison-degree',
      contextTag: 'Work',
      englishTranslation: 'Remote work is better than commuting.',
      usageTip: 'Modern workplace vocabulary: 재택근무 (WFH) vs. 출근 (commuting).',
      tree: s([
        kp(np(lex('N', '재택근무', 'jaetaekgeunmu', 'remote.work', 'remote work')), 'NOM', 'Subject'),
        vp([
          pp(np(lex('N', '출근', 'chulgeun', 'commuting', 'commuting')), 'COMP', 'Standard of Comparison'),
          advp('더', 'deo', 'more', 'Degree'),
          lex('Adj', '좋아요', 'joayo', 'good.POL', 'is better'),
        ]),
      ]),
    },
  ],

  // 12. Auxiliary Modality (-고 싶다 / -고 싶어하다)
  'auxiliary-modality': [
    {
      id: 'aux-mod-jeju',
      presetId: 'auxiliary-modality',
      contextTag: 'Travel',
      englishTranslation: 'I want to go to Jeju Island.',
      usageTip: '1st person takes -고 싶어요 (descriptive auxiliary).',
      tree: s([
        topp(np(lex('Pron', '저', 'jeo', 'I.HUM', 'I')), 'Topic'),
        vp([
          pp(np(lex('N', '제주도', 'Jejudo', 'Jeju.Island', 'Jeju Island')), 'LOC_AT', 'Destination'),
          {
            id: nid('auxp'),
            category: 'AuxP',
            role: 'Desire Auxiliary',
            children: [
              lex('V', '가고', 'gago', 'go-COMP', 'go'),
              lex('Aux', '싶어요', 'sipeoyo', 'want.1P.POL', 'want to'),
            ],
          },
        ]),
      ]),
    },
    {
      id: 'aux-mod-rest',
      presetId: 'auxiliary-modality',
      contextTag: 'Daily',
      englishTranslation: 'Jisu wants to rest at home.',
      usageTip: '3rd person shifts the auxiliary to action-verb form -고 싶어해요!',
      tree: s([
        kp(np(lex('N', '지수', 'Jisu', 'Jisu', 'Jisu')), 'NOM', 'Subject'),
        vp([
          pp(np(lex('N', '집', 'jip', 'home', 'home')), 'LOC_IN', 'Location'),
          {
            id: nid('auxp'),
            category: 'AuxP',
            role: '3P Desire Auxiliary',
            children: [
              lex('V', '쉬고', 'swigo', 'rest-COMP', 'rest'),
              lex('Aux', '싶어해요', 'sipeohaeyo', 'want.3P.POL', 'wants to'),
            ],
          },
        ]),
      ]),
    },
    {
      id: 'aux-mod-ramen',
      presetId: 'auxiliary-modality',
      contextTag: 'Food',
      englishTranslation: 'My friend wants to eat spicy ramen.',
      usageTip: 'Notice how an adnominal AdjP (매운) nests inside the object NP before AuxP.',
      tree: s([
        kp(np(lex('N', '친구', 'chingu', 'friend', 'friend')), 'NOM', 'Subject'),
        vp([
          kp(
            np(lex('N', '라면', 'ramyeon', 'ramen', 'ramen'), [
              adjp('매운', 'maeun', 'spicy-ADN'),
            ]),
            'ACC',
            'Direct Object'
          ),
          {
            id: nid('auxp'),
            category: 'AuxP',
            role: '3P Desire Auxiliary',
            children: [
              lex('V', '먹고', 'meokgo', 'eat-COMP', 'eat'),
              lex('Aux', '싶어해요', 'sipeohaeyo', 'want.3P.POL', 'wants to'),
            ],
          },
        ]),
      ]),
    },
  ],

  // 13. Instrumental & Direction ((으)로 · 부터 · 까지)
  'instrumental-direction': [
    {
      id: 'ins-mod-commute',
      presetId: 'instrumental-direction',
      contextTag: 'Commute',
      englishTranslation: 'I go from home to the office by bus.',
      usageTip: 'Chains spatial source (에서), endpoint (까지), and means (로) in one VP.',
      tree: s([
        topp(np(lex('Pron', '저', 'jeo', 'I.HUM', 'I')), 'Topic'),
        vp([
          pp(np(lex('N', '집', 'jip', 'home', 'home')), 'LOC_IN', 'Origin'),
          pp(np(lex('N', '회사', 'hoesa', 'office', 'office')), 'UNTIL', 'Endpoint'),
          pp(np(lex('N', '버스', 'beoseu', 'bus', 'bus')), 'INST', 'Means'),
          lex('V', '가요', 'gayo', 'go.POL', 'go'),
        ]),
      ]),
    },
    {
      id: 'ins-mod-card',
      presetId: 'instrumental-direction',
      contextTag: 'Shopping',
      englishTranslation: 'The customer pays by card.',
      usageTip: 'You hear 카드로 결제할게요 ("I\'ll pay by card") everywhere in Korea.',
      tree: s([
        kp(np(lex('N', '손님', 'sonnim', 'customer', 'customer')), 'NOM', 'Subject'),
        vp([
          pp(np(lex('N', '카드', 'kadeu', 'card', 'card')), 'INST', 'Instrument'),
          lex('V', '결제해요', 'gyeoljehaeyo', 'pay.POL', 'pays'),
        ]),
      ]),
    },
    {
      id: 'ins-mod-app',
      presetId: 'instrumental-direction',
      contextTag: 'Study',
      englishTranslation: 'We memorize vocabulary with an app.',
      usageTip: 'Non-ㄹ consonant batchim 앱 triggers 으로 (앱으로).',
      tree: s([
        kp(np(lex('Pron', '우리', 'uri', 'we', 'we')), 'NOM', 'Subject'),
        vp([
          pp(np(lex('N', '앱', 'aep', 'app', 'app')), 'INST', 'Instrument'),
          kp(np(lex('N', '단어', 'daneo', 'vocab', 'vocabulary')), 'ACC', 'Direct Object'),
          lex('V', '외워요', 'oewoyo', 'memorize.POL', 'memorize'),
        ]),
      ]),
    },
  ],

  // 14. Causative Voice (-게 하다)
  'causative-voice': [
    {
      id: 'cau-mod-song',
      presetId: 'causative-voice',
      contextTag: 'Music',
      englishTranslation: 'That song made me smile.',
      usageTip: 'Inanimate causer (그 노래가) + accusative causee (나를) + 웃게 했어요.',
      tree: s([
        kp(
          np(lex('N', '노래', 'norae', 'song', 'song'), [
            lex('Det', '그', 'geu', 'that', 'that'),
          ]),
          'NOM',
          'Causer Subject'
        ),
        vp([
          kp(np(lex('Pron', '나', 'na', 'I.PLN', 'me')), 'ACC', 'Causee'),
          {
            id: nid('voicep'),
            category: 'VoiceP',
            role: 'Causative Complex',
            children: [
              lex('V', '웃게', 'utge', 'smile-CAUS', 'smile'),
              lex('Aux', '했어요', 'haesseoyo', 'do.PST.POL', 'made'),
            ],
          },
        ]),
      ]),
    },
    {
      id: 'cau-mod-report',
      presetId: 'causative-voice',
      contextTag: 'Work',
      englishTranslation: 'The manager had the staff member write a report.',
      usageTip: 'Transitive embedded verb demotes the causee to dative 에게.',
      tree: s([
        kp(np(lex('N', '매니저', 'maenijeo', 'manager', 'manager')), 'NOM', 'Causer Subject'),
        vp([
          pp(np(lex('N', '직원', 'jigwon', 'staff', 'staff member')), 'DAT', 'Causee'),
          kp(np(lex('N', '보고서', 'bogoseo', 'report', 'report')), 'ACC', 'Theme Object'),
          {
            id: nid('voicep'),
            category: 'VoiceP',
            role: 'Causative Complex',
            children: [
              lex('V', '쓰게', 'sseuge', 'write-CAUS', 'write'),
              lex('Aux', '했어요', 'haesseoyo', 'do.PST.POL', 'had'),
            ],
          },
        ]),
      ]),
    },
    {
      id: 'cau-mod-caffeine',
      presetId: 'causative-voice',
      contextTag: 'Cafe',
      englishTranslation: 'Caffeine keeps me awake all night.',
      usageTip: 'Natural figurative causative with 깨어 있게 해요.',
      tree: s([
        kp(np(lex('N', '카페인', 'kapein', 'caffeine', 'caffeine')), 'NOM', 'Causer Subject'),
        vp([
          kp(np(lex('Pron', '저', 'jeo', 'I.HUM', 'me')), 'ACC', 'Causee'),
          advp('밤새', 'bamsae', 'all.night', 'Duration'),
          {
            id: nid('voicep'),
            category: 'VoiceP',
            role: 'Causative Complex',
            children: [
              lex('V', '깨어 있게', 'kkaeeo itge', 'stay.awake-CAUS', 'stay awake'),
              lex('Aux', '해요', 'haeyo', 'do.POL', 'makes'),
            ],
          },
        ]),
      ]),
    },
  ],

  // 15. Left-Branching Relative Clause (관형절)
  'relative-clause': [
    {
      id: 'rel-mod-restaurant',
      presetId: 'relative-clause',
      contextTag: 'Dining',
      englishTranslation: 'The restaurant I reserved yesterday is super popular.',
      usageTip: 'Full clause 어제 예약한 folds left of 식당 with zero "that/which" pronoun.',
      tree: s([
        kp(
          np(lex('N', '식당', 'sikdang', 'restaurant', 'restaurant'), [
            {
              id: nid('relp'),
              category: 'RelP',
              role: 'Relative Clause',
              children: [
                advp('어제', 'eoje', 'yesterday', 'Time'),
                lex('V', '예약한', 'yeyakhan', 'reserve-PST.ADN', 'reserved'),
              ],
            },
          ]),
          'NOM',
          'Complex Subject'
        ),
        vp([lex('Adj', '인기 많아요', 'ingi manayo', 'popular.POL', 'is popular')]),
      ]),
    },
    {
      id: 'rel-mod-earbuds',
      presetId: 'relative-clause',
      contextTag: 'Shopping',
      englishTranslation: 'The earbuds my friend recommended are great.',
      usageTip: 'Embedded subject 친구가 sits inside the relative clause modifying 이어폰.',
      tree: s([
        kp(
          np(lex('N', '이어폰', 'ieopon', 'earbuds', 'earbuds'), [
            {
              id: nid('relp'),
              category: 'RelP',
              role: 'Relative Clause',
              children: [
                kp(np(lex('N', '친구', 'chingu', 'friend', 'friend')), 'NOM', 'Embedded Subject'),
                lex('V', '추천한', 'chucheonhan', 'recommend-PST.ADN', 'recommended'),
              ],
            },
          ]),
          'NOM',
          'Complex Subject'
        ),
        vp([lex('Adj', '좋아요', 'joayo', 'good.POL', 'are great')]),
      ]),
    },
    {
      id: 'rel-mod-video',
      presetId: 'relative-clause',
      contextTag: 'Media',
      englishTranslation: 'The video trending lately is funny.',
      usageTip: 'Present adnominal -는 (유행하는) builds ongoing-state modifiers.',
      tree: s([
        kp(
          np(lex('N', '영상', 'yeongsang', 'video', 'video'), [
            {
              id: nid('relp'),
              category: 'RelP',
              role: 'Relative Clause',
              children: [
                advp('요즘', 'yojeum', 'lately', 'Time'),
                lex('V', '유행하는', 'yuhaenghaneun', 'trend-PRS.ADN', 'trending'),
              ],
            },
          ]),
          'NOM',
          'Complex Subject'
        ),
        vp([lex('Adj', '재밌어요', 'jaemisseoyo', 'funny.POL', 'is funny')]),
      ]),
    },
  ],

  // 16. Nominalized Clause (-는 것)
  'nominalization': [
    {
      id: 'nom-mod-run',
      presetId: 'nominalization',
      contextTag: 'Wellness',
      englishTranslation: 'Going for a morning run is refreshing.',
      usageTip: 'Bound noun 것 turns the entire VP 아침에 러닝하는 into a subject NP!',
      tree: s([
        kp(
          {
            id: nid('nomp'),
            category: 'NomP',
            role: 'Clausal Nominalization',
            children: [
              vp([
                pp(np(lex('N', '아침', 'achim', 'morning', 'morning')), 'LOC_AT', 'Time'),
                lex('V', '러닝하는', 'reoninghaneun', 'run-PRS.ADN', 'running'),
              ]),
              lex('N', '것', 'geot', 'NMLZ', 'act of'),
            ],
          },
          'NOM',
          'Nominalized Subject'
        ),
        vp([lex('Adj', '상쾌해요', 'sangkwaehaeyo', 'refreshing.POL', 'is refreshing')]),
      ]),
    },
    {
      id: 'nom-mod-solo',
      presetId: 'nominalization',
      contextTag: 'Cafe',
      englishTranslation: 'Going to a cafe alone is comfortable.',
      usageTip: 'Very common conversational pattern (spoken 것+이 often contracts to 게).',
      tree: s([
        kp(
          {
            id: nid('nomp'),
            category: 'NomP',
            role: 'Clausal Nominalization',
            children: [
              vp([
                advp('혼자', 'honja', 'alone', 'Manner'),
                pp(np(lex('N', '카페', 'kape', 'cafe', 'cafe')), 'LOC_AT', 'Goal'),
                lex('V', '가는', 'ganeun', 'go-PRS.ADN', 'going'),
              ]),
              lex('N', '것', 'geot', 'NMLZ', 'act of'),
            ],
          },
          'NOM',
          'Nominalized Subject'
        ),
        vp([lex('Adj', '편해요', 'pyeonhaeyo', 'comfortable.POL', 'is comfortable')]),
      ]),
    },
    {
      id: 'nom-mod-cook',
      presetId: 'nominalization',
      contextTag: 'Hobby',
      englishTranslation: 'Making new dishes is fun.',
      usageTip: 'Shows an embedded AdjP + Object KP inside the nominalized clause.',
      tree: s([
        kp(
          {
            id: nid('nomp'),
            category: 'NomP',
            role: 'Clausal Nominalization',
            children: [
              vp([
                kp(
                  np(lex('N', '요리', 'yori', 'dish', 'dish'), [
                    adjp('새로운', 'saeroun', 'new-ADN'),
                  ]),
                  'ACC',
                  'Direct Object'
                ),
                lex('V', '만드는', 'mandeuneun', 'make-PRS.ADN', 'making'),
              ]),
              lex('N', '것', 'geot', 'NMLZ', 'act of'),
            ],
          },
          'NOM',
          'Nominalized Subject'
        ),
        vp([lex('Adj', '재밌어요', 'jaemisseoyo', 'fun.POL', 'is fun')]),
      ]),
    },
  ],

  // 17. Complex Subordinate Clause (-지만)
  'subordinate-contrast': [
    {
      id: 'sub-mod-sleep',
      presetId: 'subordinate-contrast',
      contextTag: 'Daily',
      englishTranslation: "Although I slept late last night, I'm fine today.",
      usageTip: 'TP-level -지만 carries its own past tense (잤지만) independent of today\'s present predicate.',
      tree: s([
        {
          id: nid('subp'),
          category: 'SubP',
          role: 'Contrast Clause (TP)',
          children: [
            s([
              advp('어젯밤', 'eojetbam', 'last.night', 'Time'),
              vp([
                advp('늦게', 'neutge', 'late', 'Manner'),
                lex('V', '잤', 'jat', 'sleep.PST', 'slept'),
              ]),
            ]),
            lex('Conj', '지만', 'jiman', 'although/but', 'although', { attachLeft: true }),
          ],
        },
        s([
          advp('오늘', 'oneul', 'today', 'Time'),
          vp([lex('Adj', '괜찮아요', 'gwaenchanayo', 'fine.POL', 'am fine')]),
        ], 'Main Clause'),
      ]),
    },
    {
      id: 'sub-mod-shop',
      presetId: 'subordinate-contrast',
      contextTag: 'Shopping',
      englishTranslation: 'Although the price is a bit high, the quality is great.',
      usageTip: 'Classic product review contrast switching subjects cleanly across TP clauses.',
      tree: s([
        {
          id: nid('subp'),
          category: 'SubP',
          role: 'Contrast Clause (TP)',
          children: [
            s([
              kp(np(lex('N', '가격', 'gagyeok', 'price', 'price')), 'NOM', 'Subject 1'),
              vp([
                advp('조금', 'jogeum', 'a.bit', 'Degree'),
                lex('Adj', '비싸', 'bissa', 'expensive', 'is expensive'),
              ]),
            ]),
            lex('Conj', '지만', 'jiman', 'although/but', 'although', { attachLeft: true }),
          ],
        },
        s([
          kp(np(lex('N', '품질', 'pumjil', 'quality', 'quality')), 'NOM', 'Subject 2'),
          vp([lex('Adj', '좋아요', 'joayo', 'good.POL', 'is great')]),
        ], 'Main Clause'),
      ]),
    },
    {
      id: 'sub-mod-rain',
      presetId: 'subordinate-contrast',
      contextTag: 'Social',
      englishTranslation: "Although it's raining hard, I'm going to my plans.",
      usageTip: 'Click Conj (지만) to inspect TP attachment height and swap to -아서 or -니까!',
      tree: s([
        {
          id: nid('subp'),
          category: 'SubP',
          role: 'Contrast Clause (TP)',
          children: [
            s([
              kp(np(lex('N', '비', 'bi', 'rain', 'rain')), 'NOM', 'Subject 1'),
              vp([
                advp('많이', 'mani', 'a.lot', 'Degree'),
                lex('V', '오', 'o', 'come', 'falls'),
              ]),
            ]),
            lex('Conj', '지만', 'jiman', 'although/but', 'although', { attachLeft: true }),
          ],
        },
        s([
          vp([
            pp(np(lex('N', '약속', 'yaksok', 'plans', 'plans')), 'LOC_AT', 'Destination'),
            lex('V', '가요', 'gayo', 'go.POL', 'go'),
          ]),
        ], 'Main Clause'),
      ]),
    },
  ],

  // 18. Indirect Quotation (-다고 하다)
  'indirect-quotation': [
    {
      id: 'qt-mod-snow',
      presetId: 'indirect-quotation',
      contextTag: 'Weather',
      englishTranslation: 'The news said it will snow tomorrow.',
      usageTip: 'Reporting weather forecasts: [내일 눈이 온]-다고 했어요 (spoken contraction: 온대요).',
      tree: s([
        kp(np(lex('N', '뉴스', 'nyuseu', 'news', 'news')), 'NOM', 'Source Subject'),
        vp([
          {
            id: nid('quotp'),
            category: 'QuotP',
            role: 'Embedded Quote (CP)',
            children: [
              s([
                advp('내일', 'naeil', 'tomorrow', 'Time'),
                kp(np(lex('N', '눈', 'nun', 'snow', 'snow')), 'NOM', 'Quoted Subject'),
                vp([lex('V', '온', 'on', 'come.PRS', 'falls')]),
              ]),
              lex('C', '다고', 'dago', 'QUOT.DECL', 'that', { attachLeft: true }),
            ],
          },
          lex('V', '했어요', 'haesseoyo', 'say.PST.POL', 'said'),
        ]),
      ]),
    },
    {
      id: 'qt-mod-late',
      presetId: 'indirect-quotation',
      contextTag: 'Texting',
      englishTranslation: "Minsu messaged that he's running a bit late.",
      usageTip: 'Super useful daily phrase replacing 말하다 with 연락하다 ("contact/message").',
      tree: s([
        kp(np(lex('N', '민수', 'Minsu', 'Minsu', 'Minsu')), 'NOM', 'Speaker'),
        vp([
          {
            id: nid('quotp'),
            category: 'QuotP',
            role: 'Embedded Quote (CP)',
            children: [
              s([
                vp([
                  advp('조금', 'jogeum', 'a.bit', 'Degree'),
                  lex('V', '늦는', 'neunneun', 'be.late.PRS', 'is late'),
                ]),
              ]),
              lex('C', '다고', 'dago', 'QUOT.DECL', 'that', { attachLeft: true }),
            ],
          },
          lex('V', '연락했어요', 'yeollakhaesseoyo', 'message.PST.POL', 'messaged'),
        ]),
      ]),
    },
    {
      id: 'qt-mod-seats',
      presetId: 'indirect-quotation',
      contextTag: 'Cafe',
      englishTranslation: 'The staff member said there are no seats.',
      usageTip: 'Stative/existential 없- attaches directly to -다고 without -ㄴ/는 (없다고).',
      tree: s([
        kp(np(lex('N', '직원', 'jigwon', 'staff', 'staff member')), 'NOM', 'Speaker'),
        vp([
          {
            id: nid('quotp'),
            category: 'QuotP',
            role: 'Embedded Quote (CP)',
            children: [
              s([
                kp(np(lex('N', '자리', 'jari', 'seat', 'seat')), 'NOM', 'Quoted Subject'),
                vp([lex('Adj', '없', 'eop', 'not.exist', 'not exist')]),
              ]),
              lex('C', '다고', 'dago', 'QUOT.DECL', 'that', { attachLeft: true }),
            ],
          },
          lex('V', '말했어요', 'malhaesseoyo', 'say.PST.POL', 'said'),
        ]),
      ]),
    },
  ],

  // 19. Stacked Particles & Focus Scope (에서·만·은)
  'stacked-particles-scope': [
    {
      id: 'stk-mod-weekend',
      presetId: 'stacked-particles-scope',
      contextTag: 'Lifestyle',
      englishTranslation: 'On weekends at least (and only then), I keep my phone off.',
      usageTip: '3-layer stack: 주말 + 에 (Time) + 만 (Only) + 은 (Contrastive Topic) → 주말에만은!',
      tree: s([
        delimp(
          delimp(
            pp(np(lex('N', '주말', 'jumal', 'weekend', 'weekend')), 'LOC_AT', 'Time Anchor'),
            'ONLY',
            'Exhaustive Focus'
          ),
          'TOP',
          'Topic / Contrast'
        ),
        vp([
          kp(np(lex('N', '핸드폰', 'haendeupon', 'phone', 'phone')), 'ACC', 'Direct Object'),
          lex('V', '꺼 둬요', 'kkeo dwoyo', 'turn.off.keep.POL', 'keep turned off'),
        ]),
      ]),
    },
    {
      id: 'stk-mod-honest',
      presetId: 'stacked-particles-scope',
      contextTag: 'Social',
      englishTranslation: 'To my friend at least (and only them), I speak honestly.',
      usageTip: '3-layer animate stack: 친구 + 에게 (Dative) + 만 (Only) + 은 (Contrast) → 친구에게만은!',
      tree: s([
        delimp(
          delimp(
            pp(np(lex('N', '친구', 'chingu', 'friend', 'friend')), 'DAT', 'Recipient'),
            'ONLY',
            'Exhaustive Focus'
          ),
          'TOP',
          'Topic / Contrast'
        ),
        vp([
          advp('솔직하게', 'soljikhage', 'honestly', 'Manner'),
          lex('V', '말해요', 'malhaeyo', 'speak.POL', 'speak'),
        ]),
      ]),
    },
    {
      id: 'stk-mod-ocean',
      presetId: 'stacked-particles-scope',
      contextTag: 'Emotion',
      englishTranslation: 'Even all the way in Seoul, I miss the ocean.',
      usageTip: '3-layer scalar additive stack: 서울 + 에서 (Location) + 까지 (Even) + 도 (Also) → 서울에서까지도!',
      tree: s([
        delimp(
          delimp(
            pp(np(lex('N', '서울', 'Seoul', 'Seoul', 'Seoul')), 'LOC_IN', 'Location'),
            'EVEN_UPTO',
            'Additive Scalar Focus'
          ),
          'ALSO',
          'Additive Focus'
        ),
        vp([
          kp(np(lex('N', '바다', 'bada', 'ocean', 'ocean')), 'ACC', 'Direct Object'),
          lex('V', '그리워해요', 'geuriwohaeyo', 'miss.POL', 'miss'),
        ]),
      ]),
    },
  ],

  // 20. NPI Delimiter & Negation (밖에 + Neg)
  'npi-bakke-negation': [
    {
      id: 'npi-mod-sleep',
      presetId: 'npi-bakke-negation',
      contextTag: 'Daily',
      englishTranslation: 'Yesterday I could only sleep three hours.',
      usageTip: 'Ultra-common Korean complaint: 밖에 licensed by inability negation 못!',
      tree: s([
        advp('어제', 'eoje', 'yesterday', 'Time'),
        vp([
          delimp(
            np(lex('N', '세 시간', 'se sigan', 'three.hours', 'three hours')),
            'ONLY_NPI',
            'NPI Exclusive Focus'
          ),
          {
            id: nid('negp'),
            category: 'NegP',
            role: 'Inability Negation',
            children: [lex('Neg', '못', 'mot', 'NEG.POT', 'could not')],
          },
          lex('V', '잤어요', 'jasseoyo', 'sleep.PST.POL', 'slept'),
        ]),
      ]),
    },
    {
      id: 'npi-mod-time',
      presetId: 'npi-bakke-negation',
      contextTag: 'Urgent',
      englishTranslation: 'There are only ten minutes left now.',
      usageTip: 'Time pressure phrase: 십 분밖에 + 안 남았어요 (notice nominative 이 is suppressed!).',
      tree: s([
        advp('지금', 'jigeum', 'now', 'Time'),
        delimp(
          np(lex('N', '십 분', 'sip bun', 'ten.minutes', 'ten minutes')),
          'ONLY_NPI',
          'NPI Exclusive Focus'
        ),
        vp([
          {
            id: nid('negp'),
            category: 'NegP',
            role: 'Short Negation',
            children: [lex('Neg', '안', 'an', 'NEG.VOL', 'not')],
          },
          lex('V', '남았어요', 'namasseoyo', 'remain.PST.POL', 'remained'),
        ]),
      ]),
    },
    {
      id: 'npi-mod-wallet',
      presetId: 'npi-bakke-negation',
      contextTag: 'Daily',
      englishTranslation: 'I only have 10,000 won in my wallet.',
      usageTip: 'Inherently negative existential verb 없어요 licenses 밖에 without needing 안!',
      tree: s([
        vp([
          pp(np(lex('N', '지갑', 'jigap', 'wallet', 'wallet')), 'LOC_AT', 'Location'),
          delimp(
            np(lex('N', '만 원', 'man won', '10000.won', '10,000 won')),
            'ONLY_NPI',
            'NPI Exclusive Focus'
          ),
          lex('Adj', '없어요', 'eopseoyo', 'not.exist.POL', 'have not'),
        ]),
      ]),
    },
  ],
};

export function getModernExamplesForPreset(presetId: string | null): ModernExampleItem[] {
  if (!presetId) return [];
  return MODERN_EXAMPLES_BY_PRESET[presetId] ?? [];
}
