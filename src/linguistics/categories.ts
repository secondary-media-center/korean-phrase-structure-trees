import type { CategoryInfo, SyntaxCategory } from './types';

export const CATEGORY_INFO: Record<SyntaxCategory, CategoryInfo> = {
  S: {
    category: 'S',
    name: 'Sentence',
    koreanName: '문장 (절)',
    family: 'clause',
    isPhrase: true,
    psr: 'S → (SubP) (TopP) (NP_subj) VP',
    shortDesc: 'Root clause uniting the subject/topic architecture with the predicate.',
    deepExplanation:
      'In Korean generative syntax, a Sentence (S) is strictly head-final: the predicate (VP) always closes the clause on the right edge, while optional topics, subordinate clauses, and subjects stack to the left. Because case particles mark grammatical roles explicitly, subjects can even be omitted (pro-drop) when understood from context.',
    englishContrast:
      'English fixes word order as Subject → Verb → Object (SVO). Korean is Subject → Object → Verb (SOV), keeping the core predicate anchored at the very end.',
    growthHint:
      'Expand S by adding a Topic Phrase (TopP), attaching a Subordinate Clause (SubP) like cause or contrast, or inserting a temporal setting.',
  },
  CP: {
    category: 'CP',
    name: 'Complementizer Phrase',
    koreanName: '보문소구',
    family: 'clause',
    isPhrase: true,
    psr: 'CP → TP C',
    shortDesc: 'Outermost clause layer encoding clause type, mood, quotation, and speech level.',
    deepExplanation:
      'The Complementizer Phrase (CP) sits above TP and determines how the entire proposition interacts with the listener: declarative (-다/-어요), interrogative (-냐/-어요?), imperative (-(으)세요), propositive (-자), or embedded quotation (-다고/-라고).',
    englishContrast:
      'English puts complementizers ("that", "whether") on the LEFT of a clause. Korean puts complementizers (-다고, -는지, -어요) on the RIGHT edge.',
    growthHint:
      'Use CP to frame quotations, questions, or formal/polite speech endings.',
  },
  TP: {
    category: 'TP',
    name: 'Tense Phrase',
    koreanName: '시제구',
    family: 'clause',
    isPhrase: true,
    psr: 'TP → (NP_subj) VP T',
    shortDesc: 'Anchors the clause in time (past -았/었-, present Ø, future/conjectural -겠-).',
    deepExplanation:
      'The Tense Phrase (TP) hosts grammatical tense and subject agreement (including subject honorifics -시-). In Korean agglutinative morphology, the verb stem rises rightwards to pick up honorific, tense, and mood suffixes in strict mirror order: Stem + Hon(-시-) + Tense(-었-) + Mood(-어요).',
    englishContrast:
      'Where English uses separate auxiliary words ("will", "did") before the verb, Korean stacks tense suffixes directly after the verb stem.',
    growthHint:
      'Modify tense or honorific morphology to shift when the event happens or elevate the subject.',
  },
  TopP: {
    category: 'TopP',
    name: 'Topic Phrase',
    koreanName: '주제구',
    family: 'nominal',
    isPhrase: true,
    psr: 'TopP → NP K_top (은/는)',
    shortDesc: 'Sets the discourse stage ("As for X...") at the left periphery of the sentence.',
    deepExplanation:
      'Korean is a topic-prominent language. A Topic Phrase (NP + 은/는) frames what the sentence is *about*—it does not even have to be the grammatical subject! This allows iconic Korean "double-subject" constructions like 코끼리는 코가 길어요 ("As for elephants, noses are long").',
    englishContrast:
      'English rarely marks topics morphologically (relying on intonation or "As for..."). Korean uses 은/는 to separate known/contrasted topics from new nominative focus (이/가).',
    growthHint:
      'Expand the inner NP with adjectives or relative clauses to create a rich topic frame.',
  },
  SubP: {
    category: 'SubP',
    name: 'Subordinate Clause',
    koreanName: '종속절 (연결절)',
    family: 'modifier',
    isPhrase: true,
    psr: 'SubP → S Conj (-지만 / -아서 / -(으)면 / -고)',
    shortDesc: 'An embedded clause linked to the main clause via a clause-final conjunctive ending.',
    deepExplanation:
      'Korean builds multi-clause sentences by attaching conjunctive endings directly to the verb of the first clause (-아서 cause, -지만 contrast, -(으)면 condition, -고 sequence, -(으)면서 simultaneity). Because Korean is left-branching, the dependent clause comes BEFORE the main clause.',
    englishContrast:
      'English places conjunctions ("because", "although", "if") at the start of the clause. Korean places them at the END of the subordinate verb.',
    growthHint:
      'Because a SubP contains a full S inside it, you can grow the subordinate clause just like a main sentence!',
  },
  QuotP: {
    category: 'QuotP',
    name: 'Quotation Clause',
    koreanName: '인용절',
    family: 'clause',
    isPhrase: true,
    psr: 'QuotP → S C_quot (-다고 / -라고 / -냐고 / -자고)',
    shortDesc: 'Embeds reported speech or thought inside a matrix verb like 말하다 or 생각하다.',
    deepExplanation:
      'Indirect quotation in Korean wraps a plain-style clause inside the quotative complementizer -고, choosing its form by sentence mood: -다고 (statement), -냐고 (question), -(으)라고 (command), -자고 (suggestion).',
    englishContrast:
      'English says "said [that he goes]". Korean mirrors the order: "[he goes-that] said".',
    growthHint:
      'Expand the quoted inner sentence with time adverbs, locations, or objects to build nested discourse.',
  },
  NP: {
    category: 'NP',
    name: 'Noun Phrase',
    koreanName: '명사구',
    family: 'nominal',
    isPhrase: true,
    psr: 'NP → (RelP) (Det) (AdjP) (NumP) N',
    shortDesc: 'A head noun plus all its left-branching modifiers (demonstratives, adjectives, relative clauses).',
    deepExplanation:
      'Every modifier of a Korean noun—whether a single demonstrative (이), a possessive (나의), an adjective (따뜻한), or a ten-word relative clause (내가 어제 서점에서 산)—MUST appear to the LEFT of the head noun. The noun itself is always the rightmost anchor of the NP.',
    englishContrast:
      'English puts short adjectives before nouns ("red book") but long relative clauses AFTER nouns ("the book [that I bought]"). Korean puts EVERYTHING before the noun: "[that I bought] book".',
    growthHint:
      'Grow any NP by adding a Demonstrative, Adjective, Possessive, Quantifier, or an entire Relative Clause (RelP)!',
  },
  KP: {
    category: 'KP',
    name: 'Case Phrase',
    koreanName: '격조사구',
    family: 'particle',
    isPhrase: true,
    psr: 'KP → NP K (이/가, 을/를, 은/는, 께서)',
    shortDesc: 'Pairs a Noun Phrase with its structural case marker so the clause knows its grammatical role.',
    deepExplanation:
      'In modern Korean syntax (Kase Phrase theory), case particles like 이/가 (nominative) and 을/를 (accusative) act as the functional head K taking an NP complement on their left. Because the K head transparently labels who does what to whom, Korean allows constituents to scramble freely without losing meaning.',
    englishContrast:
      'English relies on word position to distinguish Subject vs. Object. Korean uses KP particles, letting O-S-V order remain perfectly grammatical.',
    growthHint:
      'Expand the inner NP to make a heavier subject or object, or click the K particle to inspect batchim allomorphy.',
  },
  PP: {
    category: 'PP',
    name: 'Postpositional Phrase',
    koreanName: '후치사구 (부사격구)',
    family: 'particle',
    isPhrase: true,
    psr: 'PP → NP P (에 / 에서 / 에게 / (으)로 / 보다)',
    shortDesc: 'Marks location, direction, recipient, instrument, or comparison via a noun-final postposition.',
    deepExplanation:
      'Korean has postpositions rather than prepositions: the relational marker attaches to the RIGHT of its noun phrase (도서관 + 에서 "library-at", 지하철 + 로 "subway-by", 학생 + 에게 "student-to"). PPs typically live inside the VP or modify the event frame.',
    englishContrast:
      'Exact mirror of English Prepositional Phrases: English "in [the library]" (P + NP) becomes Korean "[library] in" (NP + P).',
    growthHint:
      'Expand the NP inside the PP (e.g., "the library" → "the quiet university library") or stack outer delimiters like 만/은/도 in the Particles tab.',
  },
  DelimP: {
    category: 'DelimP',
    name: 'Delimiter / Focus Phrase',
    koreanName: '보조사구 (초점구)',
    family: 'particle',
    isPhrase: true,
    psr: 'DelimP → [NP | PP | DelimP] Delim (만 · 도 · 까지 · 조차 · 마저 · 밖에 · 은/는)',
    shortDesc: 'Wraps a constituent in an information-structure delimiter encoding focus, contrast, scalarity, or polarity.',
    deepExplanation:
      'Korean delimiters (보조사) occupy the outermost functional shell of a nominal phrase. Unlike structural case (이/가, 을/를), delimiters inject pragmatic meaning—exhaustivity (만), scalar extremity (까지, 조차, 마저), NPI exclusivity (밖에 + Neg), or discourse topic/contrast (은/는, 도). They stack strictly OUTSIDE semantic postpositions (도서관+에서+만+은) and override structural case on the outer edge.',
    englishContrast:
      'English uses free adverbs ("only", "even", "at least") or pitch stress. Korean encodes focus morphologically as nested right-headed functional shells.',
    growthHint:
      'Open the Particles tab to stack postpositions, structural case, and inner/outer delimiters—or test why illegal orders crash.',
  },
  NomP: {
    category: 'NomP',
    name: 'Nominalized Clause',
    koreanName: '명사절',
    family: 'nominal',
    isPhrase: true,
    psr: 'NomP → RelP N_bound (것) / S + -기',
    shortDesc: 'Packages an entire event or clause into a noun-like unit that can take case particles.',
    deepExplanation:
      'To turn an entire action ("studying Korean every day") into the subject or object of a sentence, Korean wraps the clause with an adnominal ending plus the bound noun 것 (-는 것) or the nominalizer suffix -기. The resulting NomP acts just like a single NP and takes 이/가 or 을/를!',
    englishContrast:
      'Functions like English gerunds ("Studying Korean is fun") and infinitives ("to study"), using a strictly right-headed bound noun 것.',
    growthHint:
      'Expand the embedded clause inside NomP with adverbs, objects, or locations.',
  },
  NumP: {
    category: 'NumP',
    name: 'Numeral / Classifier Phrase',
    koreanName: '수사·분류사구',
    family: 'nominal',
    isPhrase: true,
    psr: 'NumP → Num Classifier (세 권 / 두 잔)',
    shortDesc: 'Quantifies nouns using Korean native/Sino numbers paired with semantic counters.',
    deepExplanation:
      'Korean counts objects using classifiers (권 for books, 잔 for cups, 명 for people, 마리 for animals). Quantifiers can appear before the noun with 의 (세 권의 책) or float right after the noun before the case particle (책 세 권을).',
    englishContrast:
      'Like English "three cups of coffee", except Korean requires classifiers even for ordinary countable nouns like books and people.',
    growthHint:
      'Attach a NumP to any NP to specify quantity with authentic Korean counters.',
  },
  CoordP: {
    category: 'CoordP',
    name: 'Coordinate Phrase',
    koreanName: '병렬구 (접속구)',
    family: 'nominal',
    isPhrase: true,
    psr: 'CoordP → NP Conj (와/과 / 하고 / 이랑) NP',
    shortDesc: 'Joins two parallel noun phrases into a single coordinated constituent.',
    deepExplanation:
      'Korean nominal conjunctions 와/과 (written/standard), 하고 (neutral), and (이)랑 (colloquial) attach directly to the first noun phrase and link it to a second noun phrase. The resulting CoordP acts as one unified NP that takes a single case particle at the end.',
    englishContrast:
      'Unlike English "and" which stands equally between both nouns, Korean 과/와 is morphologically bound to the first noun and alternates by batchim.',
    growthHint:
      'Expand either conjunct NP independently to grow symmetric or asymmetric coordinate trees.',
  },
  VP: {
    category: 'VP',
    name: 'Verb Phrase',
    koreanName: '동사구',
    family: 'predicate',
    isPhrase: true,
    psr: 'VP → (AdvP) (PP) (KP_obj) (NegP) V / AuxP',
    shortDesc: 'The grammatical engine of the clause: objects, locations, and adverbs branch left of the final verb.',
    deepExplanation:
      'The Verb Phrase (VP) is strictly head-final in Korean. The main verb (or descriptive adjective predicate) sits at the rightmost edge, while its internal arguments—direct objects (을/를), indirect objects (에게), locatives (에서), and manner adverbs—branch downward to its left. In X-bar structure, each added modifier creates a deeper VP shell.',
    englishContrast:
      'English VP is head-initial: [read [a book] [in the library]]. Korean VP reverses the branch order: [[in the library] [a book] read].',
    growthHint:
      'Grow any VP by adding a Direct Object, Recipient (에게), Location (에서), Adverb, Negation, or Auxiliary (-고 싶다 / -고 있다)!',
  },
  AdjP: {
    category: 'AdjP',
    name: 'Adjective Phrase',
    koreanName: '형용사구 (관형사구)',
    family: 'modifier',
    isPhrase: true,
    psr: 'AdjP → (AdvP_deg) Adj',
    shortDesc: 'Describes a state or quality—either modifying a noun (-은/ㄴ) or acting as a full sentence predicate.',
    deepExplanation:
      'Korean adjectives (형용사, descriptive verbs) are remarkably verbal: when used as a predicate (날씨가 따뜻해요), they conjugate directly for tense and politeness WITHOUT needing a "to be" copula! When used inside an NP to modify a noun, they take the adnominal suffix -(으)ㄴ (따뜻한 커피).',
    englishContrast:
      'English requires "is warm" (copula + adjective). Korean 따뜻해요 conjugates directly like a verb.',
    growthHint:
      'Add a degree adverb like 아주 ("very") or 훨씬 ("much more") to intensify an AdjP.',
  },
  AuxP: {
    category: 'AuxP',
    name: 'Auxiliary Verb Phrase',
    koreanName: '보조용언구',
    family: 'predicate',
    isPhrase: true,
    psr: 'AuxP → VP_linker (-고 / -아/어 / -(으)ㄹ 수) Aux',
    shortDesc: 'Stacks aspect, desire, ability, or benefactive meaning onto the main verb.',
    deepExplanation:
      'Korean expresses modality and aspect by attaching a linking ending to the main verb and adding an auxiliary verb to its right: -고 싶다 (want to), -고 있다 (progressive), -(으)ㄹ 수 있다 (can), -아/어 보다 (try), -아/어 주다 (do for someone). Tense and speech level attach to the final auxiliary!',
    englishContrast:
      'English stacks auxiliaries BEFORE the main verb ("want to be reading"). Korean stacks them AFTER the main verb in reverse mirror order ("read-ing want").',
    growthHint:
      'Stack an AuxP around a verb to express desire, progressive action, ability, or trying.',
  },
  NegP: {
    category: 'NegP',
    name: 'Negation Phrase',
    koreanName: '부정구',
    family: 'predicate',
    isPhrase: true,
    psr: 'NegP → Neg (안/못) V  |  V-지 않- / 못하-',
    shortDesc: 'Negates a predicate via pre-verbal short negation (안/못) or post-verbal long negation (-지 않다).',
    deepExplanation:
      'Korean offers two syntactic positions for negation: Short Negation places the adverbial negative 안 (volitional) or 못 (inability) immediately before the verb (안 가요), while Long Negation attaches -지 to the verb stem and adds the negative auxiliary 않다 / 못하다 to the right (가지 않아요).',
    englishContrast:
      'English inserts "do not" before the verb. Korean allows both short pre-verbal 안 and long head-final auxiliary -지 않다.',
    growthHint:
      'Compare short negation (안) vs. long negation (-지 않아요) to see how Korean adds a right-branching auxiliary shell.',
  },
  VoiceP: {
    category: 'VoiceP',
    name: 'Voice Phrase (Causative / Passive)',
    koreanName: '피동·사동구',
    family: 'predicate',
    isPhrase: true,
    psr: 'VoiceP → V-게 하- (Causative) | V-이/히/리/기- (Passive)',
    shortDesc: 'Restructures argument roles to express causation ("make someone do") or passive voice.',
    deepExplanation:
      'Voice morphology alters the sentence valency: a Causative (사동) introduces a causer subject and demotes the original doer to a dative (에게) or accusative argument, using either lexical suffixes (-이/히/리/기/우-) or the periphrastic construction -게 하다. Passive (피동) promotes the patient to subject.',
    englishContrast:
      'Similar to English "make X eat Y" or "be caught by X", but Korean expresses periphrastic causation head-finally: "[eat]-게 made".',
    growthHint:
      'Observe how causative VoiceP adds an extra dative causee (아이에게) inside the VP.',
  },
  AdvP: {
    category: 'AdvP',
    name: 'Adverbial Phrase',
    koreanName: '부사구',
    family: 'modifier',
    isPhrase: true,
    psr: 'AdvP → (Adv_deg) Adv',
    shortDesc: 'Specifies time, manner, frequency, or degree—positioned left of the predicate it modifies.',
    deepExplanation:
      'Adverbial phrases modify either the entire clause (sentential/temporal adverbs like 어제 "yesterday", 오늘 "today") or the action inside the VP (manner adverbs like 조용히 "quietly", 유창하게 "fluently", 열심히 "diligently").',
    englishContrast:
      'English often places time and manner adverbs at the end of the sentence ("read quietly yesterday"). Korean places them BEFORE the verb.',
    growthHint:
      'Add time or manner AdvPs to any VP to make sentences richer and more natural.',
  },
  RelP: {
    category: 'RelP',
    name: 'Relative Clause',
    koreanName: '관형절 (관계절)',
    family: 'modifier',
    isPhrase: true,
    psr: 'RelP → [S with gap] + -(으)ㄴ / -는 / -(으)ㄹ',
    shortDesc: 'A full embedded sentence that modifies a noun on its right—the secret to infinite Korean sentences!',
    deepExplanation:
      'Relative Clauses (관형절) are the crown jewel of Korean recursion. An entire clause—complete with its own subject, time adverb, and location—ends in an adnominal suffix (-는 present, -(으)ㄴ past, -(으)ㄹ future) and plugs directly into the left side of a head noun. No relative pronoun ("who/which/that") is used!',
    englishContrast:
      'English: "the book [that I bought at the bookstore yesterday]". Korean: "[I yesterday at-bookstore bought-ㄴ] book". Everything nests cleanly to the left.',
    growthHint:
      'You can even nest a Relative Clause INSIDE another Relative Clause to grow massive multi-tier trees!',
  },
  N: {
    category: 'N',
    name: 'Noun',
    koreanName: '명사',
    family: 'nominal',
    isPhrase: false,
    psr: 'N (Lexical Head)',
    shortDesc: 'Lexical head of a Noun Phrase.',
    deepExplanation:
      'Korean nouns do not inflect for gender or mandatory plural (plural -들 is optional). They serve as the rightmost head of an NP and determine the phonology (batchim) of any particle that attaches to them.',
    englishContrast:
      'No articles ("a/the") are required before Korean nouns.',
    growthHint:
      'Swap this noun from the vocabulary selector to watch adjacent particles automatically update for batchim!',
  },
  Pron: {
    category: 'Pron',
    name: 'Pronoun',
    koreanName: '대명사',
    family: 'nominal',
    isPhrase: false,
    psr: 'Pron (Lexical Head)',
    shortDesc: 'Personal or interrogative pronoun (저, 나, 우리, 누구, 무엇).',
    deepExplanation:
      'Korean personal pronouns encode social humility (저 humble "I" vs. 나 plain "I"). Interrogative pronouns like 누구 ("who") and 무엇 ("what") stay in their base grammatical position (Wh-in-situ) rather than moving to the front of the sentence!',
    englishContrast:
      'English fronts Wh-words ("What did you buy?"). Korean leaves 무엇 right in the object slot ("You what bought?").',
    growthHint:
      'Try swapping between humble 저 and plain 나 or interrogative pronouns.',
  },
  Det: {
    category: 'Det',
    name: 'Determiner / Demonstrative',
    koreanName: '관형사 (지시관형사)',
    family: 'modifier',
    isPhrase: false,
    psr: 'Det (이 / 그 / 저 / 새 / 모든)',
    shortDesc: 'Pre-nominal determiner specifying proximity or scope (이 this, 그 that, 저 that over there).',
    deepExplanation:
      'Korean has a three-way demonstrative system: 이 (near speaker), 그 (near listener or previously mentioned), and 저 (far from both). Determiners never take particles and always precede the noun.',
    englishContrast:
      'English has a 2-way split (this/that); Korean distinguishes listener-proximal 그 from mutually distant 저.',
    growthHint:
      'Swap between 이, 그, 저, or 모든 to shift reference and scope.',
  },
  Num: {
    category: 'Num',
    name: 'Numeral & Counter',
    koreanName: '수사',
    family: 'nominal',
    isPhrase: false,
    psr: 'Num (한 / 두 / 세 + Classifier)',
    shortDesc: 'Quantifies a noun with its appropriate classifier.',
    deepExplanation:
      'Native Korean numbers 하나, 둘, 셋, 넷 shorten to 한, 두, 세, 네 when directly preceding a classifier noun like 권 (books), 잔 (cups), or 명 (people).',
    englishContrast:
      'Always combines with a semantic unit counter.',
    growthHint:
      'Swap the numeral-counter phrase to count different quantities.',
  },
  V: {
    category: 'V',
    name: 'Verb',
    koreanName: '동사',
    family: 'predicate',
    isPhrase: false,
    psr: 'V (Head of VP)',
    shortDesc: 'The action head of the Verb Phrase, carrying tense, honorific, and speech-level endings.',
    deepExplanation:
      'Korean verbs never conjugate for person (I/you/he all take the same form) or number, but they richly inflect for speech politeness (해요체, 합니다체, 해체), tense (-았/었-), subject honorifics (-시-), and clause mood.',
    englishContrast:
      'No 3rd-person singular "-s", but rich morphological marking for social register and tense.',
    growthHint:
      'Swap the verb or change its tense/politeness form in the Inspector.',
  },
  Adj: {
    category: 'Adj',
    name: 'Adjective (Descriptive Verb)',
    koreanName: '형용사',
    family: 'modifier',
    isPhrase: false,
    psr: 'Adj (Stative Head)',
    shortDesc: 'Expresses quality or state—takes -(으)ㄴ before nouns or conjugates as a main predicate.',
    deepExplanation:
      'Korean adjectives behave morphologically like stative verbs. When modifying a noun they take -(으)ㄴ (예쁜, 따뜻한, 큰); when ending a sentence they conjugate directly (예뻐요, 따뜻해요, 커요).',
    englishContrast:
      'Combines the role of English "be + adjective" into a single inflected word.',
    growthHint:
      'Swap descriptive adjectives to shift the tone and imagery of the phrase.',
  },
  Cop: {
    category: 'Cop',
    name: 'Copula',
    koreanName: '서술격 조사 (이다)',
    family: 'predicate',
    isPhrase: false,
    psr: 'Cop (이에요/예요 · 입니다 · 이다)',
    shortDesc: 'Attaches directly to a predicate noun to form an equative clause ("X is Y").',
    deepExplanation:
      'Unlike English "is", the Korean copula 이다 is a bound particle-like predicate that glues directly onto the noun with NO space (대학생이에요). After a vowel it contracts to 예요; after a consonant batchim it stays 이에요. Its negative counterpart 아니다 is a separate word taking 이/가 (대학생이 아니에요).',
    englishContrast:
      'Glues to the RIGHT of the predicate noun with zero space.',
    growthHint:
      'Change the preceding noun to see 이에요 / 예요 automatically adapt to batchim!',
  },
  K: {
    category: 'K',
    name: 'Case Particle',
    koreanName: '격조사 · 보조사',
    family: 'particle',
    isPhrase: false,
    psr: 'K (은/는 · 이/가 · 을/를 · 께서 · 도)',
    shortDesc: 'Bound grammatical marker attaching to the right of an NP to signal its syntactic role.',
    deepExplanation:
      'Case particles (조사) are the secret glue of Korean syntax. They attach without a space to the final word of the NP and alternate phonologically depending on whether that syllable ends in a consonant (batchim) or a vowel.',
    englishContrast:
      'English uses strict word order instead of visible case endings on nouns.',
    growthHint:
      'Switch particles (e.g., 이/가 vs. 은/는 vs. 도) to see how focus and topic shift!',
  },
  P: {
    category: 'P',
    name: 'Postposition',
    koreanName: '부사격 조사 (후치사)',
    family: 'particle',
    isPhrase: false,
    psr: 'P (에 · 에서 · 에게 · (으)로 · 보다 · 처럼)',
    shortDesc: 'Relational postposition marking space, time, recipient, instrument, or comparison.',
    deepExplanation:
      'Postpositions attach to the right edge of an NP. Crucial distinction: 에 marks static existence or destination (학교에 있어요 / 가요), whereas 에서 marks the location of an active event (도서관에서 읽어요) or a starting point.',
    englishContrast:
      'Corresponds to English prepositions ("at", "in", "to", "by", "than"), placed AFTER the noun.',
    growthHint:
      'Watch 으로/로 automatically handle the special ㄹ-batchim rule (서울로 vs. 부산으로), or stack delimiters like 만/은/도 outside P in the Particles tab.',
  },
  Delim: {
    category: 'Delim',
    name: 'Delimiter Particle',
    koreanName: '보조사',
    family: 'particle',
    isPhrase: false,
    psr: 'Delim (만 · 도 · 까지 · 조차 · 마저 · 밖에 · (이)라도 · 은/는)',
    shortDesc: 'Information-structure head projecting focus, contrast, scalar expectation, or NPI polarity over its left sister.',
    deepExplanation:
      'Delimiters split into two syntactic tiers: Inner Focus Delimiters (만, 까지) can precede structural case (민수만이 "only Minsu-NOM") or outer discourse markers (도서관에서만은), whereas Outer Discourse Delimiters (은/는, 도, (이)라도, 조차, 마저, 밖에) close the nominal shell and suppress structural 이/가 and 을/를.',
    englishContrast:
      'Attaches directly to the right edge of its focus domain rather than floating freely before the phrase.',
    growthHint:
      'Use the Particles tab to stack or contrast delimiters and see live focus scope and NPI licensing checks.',
  },
  Adv: {
    category: 'Adv',
    name: 'Adverb',
    koreanName: '부사',
    family: 'modifier',
    isPhrase: false,
    psr: 'Adv (Time / Manner / Degree)',
    shortDesc: 'Modifies a verb, adjective, or entire sentence.',
    deepExplanation:
      'Korean adverbs include pure time adverbs (어제, 오늘, 매일), degree adverbs (아주, 매우, 훨씬), and productive manner adverbs formed with -히 or -게 (조용히, 유창하게).',
    englishContrast:
      'Always precedes the constituent it modifies.',
    growthHint:
      'Swap time, manner, or degree adverbs to refine the nuance of the action.',
  },
  Neg: {
    category: 'Neg',
    name: 'Negation Marker',
    koreanName: '부정 부사',
    family: 'predicate',
    isPhrase: false,
    psr: 'Neg (안 / 못)',
    shortDesc: 'Negates the predicate immediately to its right (안 = do not, 못 = cannot).',
    deepExplanation:
      'Korean distinguishes volitional negation 안 ("choose not to / does not") from ability/circumstantial negation 못 ("cannot").',
    englishContrast:
      'English uses "not" vs. "cannot"; Korean uses two distinct monosyllabic negative particles.',
    growthHint:
      'Toggle between 안 (volitional) and 못 (inability) to shift meaning.',
  },
  Aux: {
    category: 'Aux',
    name: 'Auxiliary Verb',
    koreanName: '보조동사',
    family: 'predicate',
    isPhrase: false,
    psr: 'Aux (싶어요 · 있어요 · 봐요 · 줘요 · 않아요)',
    shortDesc: 'Carries grammatical modality, aspect, or negation at the right end of an AuxP.',
    deepExplanation:
      'Auxiliary verbs combine with a linked main verb to express nuanced grammar: -고 있다 (ongoing), -고 싶다 (desire), -지 않다 (long negation), -아/어 보다 (attempt), -(으)ㄹ 수 있다 (ability).',
    englishContrast:
      'Appears AFTER the main verb, hosting the final tense and politeness ending.',
    growthHint:
      'Swap auxiliaries to change the sentence from desire to progressive, ability, or negation.',
  },
  T: {
    category: 'T',
    name: 'Tense / Aspect Head',
    koreanName: '시제 어미',
    family: 'clause',
    isPhrase: false,
    psr: 'T (-았/었- · -겠- · -(으)ㄹ 것)',
    shortDesc: 'Marks past, present, or future time reference.',
    deepExplanation:
      'Tense in Korean is agglutinative: past tense uses -았- after bright vowels (ㅏ, ㅗ) and -었- after dark vowels, while -겠- expresses intention or conjecture.',
    englishContrast:
      'Attached right after the verb stem and honorific -시-.',
    growthHint:
      'Explore how tense sits structurally between the VP and the speech-level ending C.',
  },
  C: {
    category: 'C',
    name: 'Complementizer / Mood Ending',
    koreanName: '종결·보문 어미',
    family: 'clause',
    isPhrase: false,
    psr: 'C (-어요 · -ㅂ니다 · -다고 · -는지)',
    shortDesc: 'Closes the clause with mood, speech level, or quotation marking.',
    deepExplanation:
      'The C head determines whether the sentence is a statement, question, command, or embedded quote, and encodes the speaker-listener social relationship.',
    englishContrast:
      'Always appears at the absolute rightmost edge of the Korean clause.',
    growthHint:
      'Notice how every Korean sentence ends at its highest C head.',
  },
  Conj: {
    category: 'Conj',
    name: 'Conjunctive Linker',
    koreanName: '연결 어미 / 접속조사',
    family: 'particle',
    isPhrase: false,
    psr: 'Conj (-지만 · -아서 · -(으)면 · -고 · 와/과)',
    shortDesc: 'Links clauses or parallel phrases with logical relations (cause, contrast, condition, addition).',
    deepExplanation:
      'Clause connectives attach to the end of the first clause predicate: -고 (and/then), -아서/어서 (because/so), -지만 (but), -(으)면 (if/when), -(으)면서 (while).',
    englishContrast:
      'Sits at the END of the first clause rather than between clauses as a free word.',
    growthHint:
      'Swap conjunctive linkers to change how two clauses logically relate.',
  },
};

export function getCategoryInfo(category: SyntaxCategory): CategoryInfo {
  return CATEGORY_INFO[category];
}

export interface LocalizedCategoryDisplay {
  /** Full linguistic name appropriate for the active language */
  fullName: string;
  /** Short category code (e.g. VP, PP, NP, FocP, CP, Ø) */
  shortCode: string;
  /** Formatted "Full Name (Code)" label, e.g. "Verb Phrase (VP)" */
  labelWithShort: string;
  /** Compact Korean grammar term (shown in Korean mode) */
  koreanTerm: string;
  /** Phrase Structure Rule tailored to head-final Korean vs head-initial English */
  psr: string;
}

const ENGLISH_TERM_OVERRIDES: Partial<
  Record<
    SyntaxCategory,
    { fullName: string; shortCode: string; psr?: string }
  >
> = {
  S: {
    fullName: 'Sentence',
    shortCode: 'S',
    psr: 'S → (SubP) (TopP) NP_subj VP',
  },
  CP: {
    fullName: 'Complementizer Phrase',
    shortCode: 'CP',
    psr: 'CP → C TP',
  },
  TP: {
    fullName: 'Tense Phrase',
    shortCode: 'TP',
    psr: 'TP → NP_subj T VP',
  },
  TopP: {
    fullName: 'Topic Phrase',
    shortCode: 'TopP',
    psr: 'TopP → Top (As for) NP',
  },
  SubP: {
    fullName: 'Subordinate Clause',
    shortCode: 'SubP',
    psr: 'SubP → Conj (although / because / if) S',
  },
  QuotP: {
    fullName: 'Complementizer Phrase',
    shortCode: 'CP',
    psr: 'CP → C (that / whether) S',
  },
  NP: {
    fullName: 'Noun Phrase',
    shortCode: 'NP',
    psr: 'NP → (Det) (AdjP) N (PP) (CP_rel)',
  },
  KP: {
    fullName: 'Argument Phrase',
    shortCode: 'NP/KP',
    psr: 'Argument → NP + Structural Position (Ø)',
  },
  PP: {
    fullName: 'Prepositional Phrase',
    shortCode: 'PP',
    psr: 'PP → P (in / at / to / by / than) NP',
  },
  DelimP: {
    fullName: 'Focus Adverb Phrase',
    shortCode: 'FocP',
    psr: 'FocP → Foc (only / even / also) [NP | PP]',
  },
  NomP: {
    fullName: 'Gerund / Nominal Clause',
    shortCode: 'NomP',
    psr: 'NomP → N (act of / -ing) VP',
  },
  VP: {
    fullName: 'Verb Phrase',
    shortCode: 'VP',
    psr: 'VP → (Neg) V / AuxP (NP_obj) (PP) (AdvP)',
  },
  AdjP: {
    fullName: 'Adjective Phrase',
    shortCode: 'AdjP',
    psr: 'AdjP → (AdvP_deg) Adj (PP_comp)',
  },
  AuxP: {
    fullName: 'Auxiliary Phrase',
    shortCode: 'AuxP',
    psr: 'AuxP → Aux (wants to / is / can) VP',
  },
  NegP: {
    fullName: 'Negation Phrase',
    shortCode: 'NegP',
    psr: 'NegP → Aux/Neg (does not / cannot) V',
  },
  VoiceP: {
    fullName: 'Causative Verb Phrase',
    shortCode: 'VoiceP',
    psr: 'VoiceP → Aux (made / had) V',
  },
  AdvP: {
    fullName: 'Adverb Phrase',
    shortCode: 'AdvP',
    psr: 'AdvP → (Adv_deg) Adv',
  },
  RelP: {
    fullName: 'Relative Clause',
    shortCode: 'CP',
    psr: 'CP → (that / who) [S with gap]',
  },
  Det: {
    fullName: 'Determiner',
    shortCode: 'Det',
  },
  Adj: {
    fullName: 'Adjective',
    shortCode: 'Adj',
  },
  Cop: {
    fullName: 'Linking Verb',
    shortCode: 'Cop',
  },
  K: {
    fullName: 'Case Position',
    shortCode: 'Ø',
  },
  P: {
    fullName: 'Preposition',
    shortCode: 'P',
    psr: 'P (at / in / to / by / than / from)',
  },
  Delim: {
    fullName: 'Focus Adverb',
    shortCode: 'Foc',
    psr: 'Foc (only / also / even / at least)',
  },
  Neg: {
    fullName: 'Negator',
    shortCode: 'Neg',
  },
  C: {
    fullName: 'Complementizer',
    shortCode: 'C',
    psr: 'C (that / whether)',
  },
  Conj: {
    fullName: 'Subordinating Conjunction',
    shortCode: 'Conj',
    psr: 'Conj (although / because / if / while)',
  },
};

const KOREAN_TERM_OVERRIDES: Partial<
  Record<SyntaxCategory, { fullName: string; shortCode: string }>
> = {
  SubP: { fullName: 'Conjunctive Clause', shortCode: 'SubP' },
  QuotP: { fullName: 'Quotative Clause', shortCode: 'QuotP' },
  DelimP: { fullName: 'Delimiter Phrase', shortCode: 'DelimP' },
  RelP: { fullName: 'Adnominal Clause', shortCode: 'RelP' },
  AdjP: { fullName: 'Descriptive Verb Phrase', shortCode: 'AdjP' },
  Adj: { fullName: 'Descriptive Verb', shortCode: 'Adj' },
  Cop: { fullName: 'Copula Particle', shortCode: 'Cop' },
  Det: { fullName: 'Determiner', shortCode: 'Det' },
  Num: { fullName: 'Numeral & Counter', shortCode: 'Num' },
  VoiceP: { fullName: 'Voice Phrase', shortCode: 'VoiceP' },
  C: { fullName: 'Quotative / Mood Ending', shortCode: 'C' },
  Conj: { fullName: 'Conjunctive Ending', shortCode: 'Conj' },
};

export function getLocalizedCategoryDisplay(
  category: SyntaxCategory,
  lang: 'ko' | 'en',
  options?: { isCovertCase?: boolean; particleKey?: string }
): LocalizedCategoryDisplay {
  const base = CATEGORY_INFO[category];
  const koreanTerm = base.koreanName.split(' ')[0];

  if (lang === 'en') {
    // Handle overt English particles sitting in K slot (e.g., TOP "as for", GEN "'s", ALSO "also")
    if (category === 'K' && options && !options.isCovertCase) {
      if (options.particleKey === 'GEN') {
        return {
          fullName: 'Possessive Clitic',
          shortCode: 'Poss',
          labelWithShort: 'Possessive Clitic (Poss)',
          koreanTerm,
          psr: "Poss ('s)",
        };
      }
      if (options.particleKey === 'TOP') {
        return {
          fullName: 'Topic Frame',
          shortCode: 'Top',
          labelWithShort: 'Topic Frame (Top)',
          koreanTerm,
          psr: 'Top (As for)',
        };
      }
      return {
        fullName: 'Focus Adverb',
        shortCode: 'Foc',
        labelWithShort: 'Focus Adverb (Foc)',
        koreanTerm,
        psr: 'Foc (only / also / or)',
      };
    }

    const override = ENGLISH_TERM_OVERRIDES[category];
    const fullName = override?.fullName ?? base.name;
    const shortCode = override?.shortCode ?? category;
    return {
      fullName,
      shortCode,
      labelWithShort: `${fullName} (${shortCode})`,
      koreanTerm,
      psr: override?.psr ?? base.psr,
    };
  }

  const koOverride = KOREAN_TERM_OVERRIDES[category];
  const fullName = koOverride?.fullName ?? base.name;
  const shortCode = koOverride?.shortCode ?? category;
  return {
    fullName,
    shortCode,
    labelWithShort: `${fullName} (${shortCode})`,
    koreanTerm,
    psr: base.psr,
  };
}
