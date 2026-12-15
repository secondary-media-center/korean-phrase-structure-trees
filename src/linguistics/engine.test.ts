import test from 'node:test';
import assert from 'node:assert/strict';
import { hasBatchim, hasRieulBatchim, selectParticle } from './hangul';
import {
  addClauseNegationForNpi,
  applyExpansion,
  applyParticleStack,
  clearAllOffsets,
  computeTreeLayout,
  deleteBranch,
  explainNodeInContext,
  linearizeTree,
  reorderSiblings,
  swapTerminal,
  updateNodeOffset,
} from './treeEngine';
import { SENTENCE_PRESETS } from './presets';
import { getModernExamplesForPreset } from './modernExamples';
import {
  analyzeParticleStack,
  extractNominalShell,
  getActiveFocusScope,
  matchClauseConnective,
} from './particles';

test('Hangul batchim and rieul-batchim detection', () => {
  assert.equal(hasBatchim('책'), true);
  assert.equal(hasBatchim('민수'), false);
  assert.equal(hasBatchim('학생'), true);
  assert.equal(hasBatchim('사과'), false);

  assert.equal(hasRieulBatchim('지하철'), true);
  assert.equal(hasRieulBatchim('서울'), true);
  assert.equal(hasRieulBatchim('책'), false);
  assert.equal(hasRieulBatchim('기차'), false);
});

test('Automatic particle allomorphy including rieul-batchim 으로/로 and new delimiters', () => {
  assert.equal(selectParticle('책', 'ACC').korean, '을');
  assert.equal(selectParticle('커피', 'ACC').korean, '를');
  assert.equal(selectParticle('학생', 'NOM').korean, '이');
  assert.equal(selectParticle('민수', 'NOM').korean, '가');
  assert.equal(selectParticle('오늘', 'TOP').korean, '은');
  assert.equal(selectParticle('코끼리', 'TOP').korean, '는');
  assert.equal(selectParticle('대학생', 'COP_POLITE').korean, '이에요');
  assert.equal(selectParticle('의사', 'COP_POLITE').korean, '예요');

  // Special ㄹ-batchim rule for (으)로
  assert.equal(selectParticle('부산', 'INST').korean, '으로');
  assert.equal(selectParticle('지하철', 'INST').korean, '로');
  assert.equal(selectParticle('기차', 'INST').korean, '로');

  // Batchim-sensitive delimiter (이)라도 and batchim-invariant delimiters
  assert.equal(selectParticle('물', 'AT_LEAST').korean, '이라도');
  assert.equal(selectParticle('커피', 'AT_LEAST').korean, '라도');
  assert.equal(selectParticle('커피', 'ONLY_NPI').korean, '밖에');
  assert.equal(selectParticle('도서관에서', 'ONLY').korean, '만');
  assert.equal(selectParticle('도서관에서만', 'TOP').korean, '은');
});

test('All 20 Korean sentence presets linearize cleanly and compute valid layouts', () => {
  assert.equal(SENTENCE_PRESETS.length, 20);
  for (const preset of SENTENCE_PRESETS) {
    const lin = linearizeTree(preset.tree);
    assert.ok(lin.korean.length > 0, `Preset ${preset.id} produced empty Korean`);
    assert.equal(
      lin.grammaticality.status,
      'canonical',
      `Preset ${preset.id} should be canonical, got ${lin.grammaticality.status}: ${lin.grammaticality.message}`
    );

    const layout = computeTreeLayout(preset.tree);
    assert.ok(layout.nodes.length >= 4, `Preset ${preset.id} should have >=4 nodes`);
    assert.equal(layout.edges.length, layout.nodes.length - 1);

    // Ensure every node can generate a contextual explanation
    for (const ln of layout.nodes) {
      const exp = explainNodeInContext(preset.tree, ln.id);
      assert.ok(exp !== null && exp.whyHere.length > 10);
    }
  }
});

test('All 20 presets have 3 modern everyday example trees (60 total) that linearize cleanly', () => {
  let totalExamples = 0;
  for (const preset of SENTENCE_PRESETS) {
    const examples = getModernExamplesForPreset(preset.id);
    assert.equal(
      examples.length,
      3,
      `Preset ${preset.id} should have exactly 3 modern everyday examples, got ${examples.length}`
    );
    totalExamples += examples.length;

    for (const ex of examples) {
      const lin = linearizeTree(ex.tree);
      assert.ok(lin.korean.length > 0, `Modern example ${ex.id} produced empty Korean`);
      assert.equal(
        lin.grammaticality.status,
        'canonical',
        `Modern example ${ex.id} (${lin.korean}) should be canonical, got ${lin.grammaticality.status}: ${lin.grammaticality.message}`
      );
      const layout = computeTreeLayout(ex.tree);
      assert.ok(layout.nodes.length >= 4, `Modern example ${ex.id} should have >=4 nodes`);
      assert.equal(layout.edges.length, layout.nodes.length - 1);
      const rootExp = explainNodeInContext(ex.tree, ex.tree.id);
      assert.ok(rootExp !== null && rootExp.whyHere.length > 10);
    }
  }
  assert.equal(totalExamples, 60);
});

test('Three-Layer Particle Engine handles stacking, allomorphy chain, overrides, case drop, and NPI licensing', () => {
  // 1. Preset 19: 도서관 + 에서 + 만 + 은 -> 도서관에서만은
  const stackedPreset = SENTENCE_PRESETS.find((p) => p.id === 'stacked-particles-scope')!;
  assert.equal(linearizeTree(stackedPreset.tree).korean, '민수가 도서관에서만은 조용히 공부해요');

  const locShell = extractNominalShell(stackedPreset.tree, 'stk-delimp-outer');
  assert.ok(locShell !== null);
  assert.equal(locShell.config.postposition, 'LOC_IN');
  assert.equal(locShell.config.innerDelimiter, 'ONLY');
  assert.equal(locShell.config.outerDelimiter, 'TOP');

  const scope = getActiveFocusScope(stackedPreset.tree, 'stk-delimp-outer');
  assert.ok(scope !== null && scope.label.includes('Topic'));

  // 2. Sequential batchim chain: 민수 + 만 + NOM -> 민수만이 (이 after 만, not 가!)
  const sov = SENTENCE_PRESETS[0].tree;
  const { tree: onlyNomTree, selectedNodeId: subjTop } = applyParticleStack(sov, 'sov-kp-subj', {
    postposition: null,
    structuralCase: 'NOM',
    innerDelimiter: 'ONLY',
    outerDelimiter: null,
  });
  assert.equal(linearizeTree(onlyNomTree).korean, '민수만이 책을 읽어요');

  // 3. Structural case override: NOM + TOP -> 은/는 overrides 가 (*민수가은 prevented)
  const overrideAnalysis = analyzeParticleStack('민수', {
    postposition: null,
    structuralCase: 'NOM',
    innerDelimiter: null,
    outerDelimiter: 'TOP',
  });
  assert.equal(overrideAnalysis.surfacePreview, '민수는');
  assert.ok(overrideAnalysis.constraintNotes.length >= 1);

  const { tree: topicTree } = applyParticleStack(onlyNomTree, subjTop, {
    postposition: null,
    structuralCase: 'NOM',
    innerDelimiter: null,
    outerDelimiter: 'TOP',
  });
  assert.equal(linearizeTree(topicTree).korean, '민수는 책을 읽어요');

  // 4. Case drop (Ø): removes K shell cleanly -> bare NP
  const { tree: droppedTree } = applyParticleStack(sov, 'sov-kp-subj', {
    postposition: null,
    structuralCase: 'DROP',
    innerDelimiter: null,
    outerDelimiter: null,
  });
  assert.equal(linearizeTree(droppedTree).korean, '민수 책을 읽어요');

  // 5. NPI licensing: 밖에 on affirmative clause triggers ungrammaticality, adding Negation (안) fixes it
  const { tree: unlicensedNpi } = applyParticleStack(sov, 'sov-kp-obj', {
    postposition: null,
    structuralCase: 'ACC',
    innerDelimiter: 'ONLY_NPI',
    outerDelimiter: null,
  });
  const linBadNpi = linearizeTree(unlicensedNpi);
  assert.equal(linBadNpi.korean, '민수가 책밖에 읽어요');
  assert.equal(linBadNpi.grammaticality.status, 'ungrammatical');

  const { tree: licensedNpi } = addClauseNegationForNpi(unlicensedNpi, 'sov-kp-obj');
  const linGoodNpi = linearizeTree(licensedNpi);
  assert.equal(linGoodNpi.korean, '민수가 책밖에 안 읽어요');
  assert.equal(linGoodNpi.grammaticality.status, 'canonical');
});

test('Clause-attachment height classifier distinguishes vP/VP Low, TP Mid, and CP High connectives', () => {
  const low = matchClauseConnective('어서');
  assert.ok(low !== null);
  assert.equal(low.height, 'vP / VP (Low)');
  assert.equal(low.allowsOwnTense, false);
  assert.equal(low.allowsImperativeMain, false);

  const mid = matchClauseConnective('지만');
  assert.ok(mid !== null);
  assert.equal(mid.height, 'TP (Mid)');
  assert.equal(mid.allowsOwnTense, true);
  assert.equal(mid.allowsImperativeMain, true);

  const high = matchClauseConnective('으니까');
  assert.ok(high !== null);
  assert.equal(high.height, 'CP (High)');
  assert.equal(high.allowsImperativeMain, true);
});

test('Linearization updates particle allomorphy automatically when swapping a noun', () => {
  const sov = SENTENCE_PRESETS[0].tree;
  assert.equal(linearizeTree(sov).korean, '민수가 책을 읽어요');

  // Swap 책 (batchim) -> 커피 (vowel): 을 must automatically become 를!
  const swapped = swapTerminal(sov, 'sov-n-obj', {
    korean: '커피',
    romanization: 'keopi',
    gloss: 'coffee',
    english: 'coffee',
  });
  assert.equal(linearizeTree(swapped).korean, '민수가 커피를 읽어요');
});

test('Recursive tree expansion grows NP with Relative Clause and VP with Location', () => {
  const sov = SENTENCE_PRESETS[0].tree;
  const { tree: withLoc } = applyExpansion(sov, 'sov-vp', 'vp-add-loc');
  assert.equal(linearizeTree(withLoc).korean, '민수가 도서관에서 책을 읽어요');

  const { tree: withRel } = applyExpansion(withLoc, 'sov-np-obj', 'np-add-rel');
  assert.equal(
    linearizeTree(withRel).korean,
    '민수가 도서관에서 내가 어제 산 책을 읽어요'
  );
});

test('Scrambling siblings detects grammatical OSV and ungrammatical head-initial VP', () => {
  const ditrans = SENTENCE_PRESETS.find((p) => p.id === 'ditransitive')!.tree;
  assert.equal(linearizeTree(ditrans).korean, '선생님이 학생에게 편지를 썼어요');

  // Scramble Direct Object before Recipient -> grammatical VP-internal scrambling
  const scrambled = reorderSiblings(ditrans, 'di-vp', 1, 0);
  const linScrambled = linearizeTree(scrambled);
  assert.equal(linScrambled.korean, '선생님이 편지를 학생에게 썼어요');
  assert.equal(linScrambled.grammaticality.status, 'scrambled');

  // Move Head Verb before Object -> ungrammatical head-final violation!
  const ungrammatical = reorderSiblings(ditrans, 'di-vp', 2, 0);
  const linBad = linearizeTree(ungrammatical);
  assert.equal(linBad.grammaticality.status, 'ungrammatical');
});

test('Dragging node offsets and Auto-Tidy reset work cleanly', () => {
  const sov = SENTENCE_PRESETS[0].tree;
  const dragged = updateNodeOffset(sov, 'sov-vp', 45, -20, true);
  const layoutBefore = computeTreeLayout(sov);
  const layoutAfter = computeTreeLayout(dragged);

  const vpBefore = layoutBefore.nodes.find((n) => n.id === 'sov-vp')!;
  const vpAfter = layoutAfter.nodes.find((n) => n.id === 'sov-vp')!;
  assert.equal(vpAfter.x - vpBefore.x, 45);
  assert.equal(vpAfter.y - vpBefore.y, -20);

  // Child of VP also shifted when moveSubtree=true
  const vBefore = layoutBefore.nodes.find((n) => n.id === 'sov-v')!;
  const vAfter = layoutAfter.nodes.find((n) => n.id === 'sov-v')!;
  assert.equal(vAfter.x - vBefore.x, 45);

  const tidied = clearAllOffsets(dragged);
  const layoutTidied = computeTreeLayout(tidied);
  assert.equal(layoutTidied.nodes.find((n) => n.id === 'sov-vp')!.x, vpBefore.x);
});

test('Deleting an expanded branch cleanly removes it without corrupting tree', () => {
  const sov = SENTENCE_PRESETS[0].tree;
  const { tree: expanded, newNodeId } = applyExpansion(sov, 'sov-vp', 'vp-add-adv');
  assert.equal(linearizeTree(expanded).korean, '민수가 책을 조용히 읽어요');

  const { tree: pruned } = deleteBranch(expanded, newNodeId);
  assert.equal(linearizeTree(pruned).korean, '민수가 책을 읽어요');
});

test('validateParsedPayload normalizes and linearizes parsed Korean sentence trees', async () => {
  const { validateParsedPayload } = await import('./parserValidator');
  const validated = validateParsedPayload({
    title: 'Cafe Coffee Sentence',
    englishTranslation: 'I drank coffee at the cafe.',
    keyInsight: 'Dynamic action location uses 에서 inside the VP.',
    tree: {
      category: 'S',
      role: 'Sentence',
      children: [
        {
          category: 'VP',
          role: 'Predicate',
          children: [
            {
              category: 'PP',
              role: 'Location',
              children: [
                {
                  category: 'NP',
                  children: [{ category: 'N', korean: '카페', romanization: 'kape', gloss: 'cafe' }],
                },
                { category: 'P', korean: '에서', particleKey: 'LOC_IN', attachLeft: true },
              ],
            },
            {
              category: 'KP',
              role: 'Direct Object',
              children: [
                {
                  category: 'NP',
                  children: [{ category: 'N', korean: '커피', romanization: 'keopi', gloss: 'coffee' }],
                },
                { category: 'K', korean: '를', particleKey: 'ACC', attachLeft: true },
              ],
            },
            { category: 'V', korean: '마셨어요', romanization: 'masyeosseoyo', gloss: 'drink.PST.POL' },
          ],
        },
      ],
    },
  });

  assert.equal(validated.title, 'Cafe Coffee Sentence');
  assert.equal(validated.tree.category, 'S');
  assert.equal(linearizeTree(validated.tree).korean, '카페에서 커피를 마셨어요');
});

test('Korean-to-English Phrase Structure Mirror preserves all node IDs and flips head-final to head-initial', async () => {
  const { buildEnglishMirrorTree, linearizeEnglishMirror } = await import('./englishMirror');

  // 1. Preset 01 (SOV -> SVO): 민수가 책을 읽어요 -> Minsu reads book
  const sov = SENTENCE_PRESETS.find((p) => p.id === 'sov-transitive')!;
  const sovEn = buildEnglishMirrorTree(sov.tree);
  const sovLin = linearizeEnglishMirror(sovEn.tree, sov.tree, sovEn.flippedCount, [...sovEn.flippedCategories]);
  assert.equal(sovLin.sentence, 'Minsu reads book');
  assert.ok(sovEn.flippedCategories.has('VP'));

  // Verify X coordinate of Verb moved LEFT of Direct Object in English layout!
  const koLayout = computeTreeLayout(sov.tree);
  const enLayout = computeTreeLayout(sovEn.tree, { canonicalKoreanRoot: sov.tree, englishMode: true });
  const koV = koLayout.nodes.find((n) => n.id === 'sov-v')!;
  const koObj = koLayout.nodes.find((n) => n.id === 'sov-kp-obj')!;
  const enV = enLayout.nodes.find((n) => n.id === 'sov-v')!;
  const enObj = enLayout.nodes.find((n) => n.id === 'sov-kp-obj')!;
  assert.ok(koV.x > koObj.x, 'In Korean SOV, V must be right of Object');
  assert.ok(enV.x < enObj.x, 'In English SVO, V must flip LEFT of Object');

  // 2. Preset 07 (Ditransitive): Direct Object before Indirect Object PP
  const dit = SENTENCE_PRESETS.find((p) => p.id === 'ditransitive')!;
  const ditEn = buildEnglishMirrorTree(dit.tree);
  const ditLin = linearizeEnglishMirror(ditEn.tree, dit.tree, ditEn.flippedCount, [...ditEn.flippedCategories]);
  assert.equal(ditLin.sentence, 'teacher wrote letter to student');

  // 3. Preset 15 (Relative Clause): [RelP, N] -> [N, RelP] (book I bought at bookstore yesterday is interesting)
  const rel = SENTENCE_PRESETS.find((p) => p.id === 'relative-clause')!;
  const relEn = buildEnglishMirrorTree(rel.tree);
  const relLin = linearizeEnglishMirror(relEn.tree, rel.tree, relEn.flippedCount, [...relEn.flippedCategories]);
  assert.equal(relLin.sentence, 'book I bought at bookstore yesterday is interesting');
  assert.ok(relEn.flippedCategories.has('NP'));
  assert.ok(relEn.flippedCategories.has('RelP'));

  // 4. Preset 19 (Stacked Particles): 도서관에서만은 -> as for only at library
  const stk = SENTENCE_PRESETS.find((p) => p.id === 'stacked-particles-scope')!;
  const stkEn = buildEnglishMirrorTree(stk.tree);
  const stkLin = linearizeEnglishMirror(stkEn.tree, stk.tree, stkEn.flippedCount, [...stkEn.flippedCategories]);
  assert.equal(stkLin.sentence, 'Minsu studies quietly as for only at library');

  // 5. All 20 presets preserve exact node count & IDs and compute valid layouts in English mirror mode
  for (const preset of SENTENCE_PRESETS) {
    const koL = computeTreeLayout(preset.tree);
    const { tree: enT, flippedCount, flippedCategories } = buildEnglishMirrorTree(preset.tree);
    const enL = computeTreeLayout(enT, { canonicalKoreanRoot: preset.tree, englishMode: true });
    assert.equal(enL.nodes.length, koL.nodes.length, `Node count mismatch for ${preset.id}`);
    const koIds = new Set(koL.nodes.map((n) => n.id));
    for (const n of enL.nodes) {
      assert.ok(koIds.has(n.id), `Missing mirrored node ID ${n.id} in ${preset.id}`);
    }
    const enLin = linearizeEnglishMirror(enT, preset.tree, flippedCount, [...flippedCategories]);
    assert.ok(enLin.sentence.length > 0, `Empty English mirror sentence for ${preset.id}`);
  }
});

test('Bilingual Parse Sentence preserves exact English SVO word order in English mode and rearranges only in Korean SOV', async () => {
  const { detectInputLanguage, validateParsedPayload } = await import('./parserValidator');
  const { buildEnglishMirrorTree, linearizeEnglishMirror } = await import('./englishMirror');

  assert.equal(detectInputLanguage('I drank an iced latte at the cafe yesterday'), 'en');
  assert.equal(detectInputLanguage('어제 카페에서 아이스 라떼를 마셨어요'), 'ko');

  const originalEnglish = 'I drank an iced latte at the cafe yesterday';
  // Canonical Korean SOV tree corresponding to the English input:
  // 제가 어제 카페에서 아이스 라떼를 마셨어요
  const validated = validateParsedPayload(
    {
      title: 'Past Tense Cafe Latte',
      englishTranslation: originalEnglish,
      keyInsight: 'English keeps SVO + Place + Time, while Korean puts Time and Place before Object and Verb.',
      tree: {
        category: 'S',
        role: 'Sentence',
        children: [
          {
            category: 'KP',
            role: 'Subject',
            children: [
              {
                category: 'NP',
                children: [
                  { category: 'Pron', korean: '제', romanization: 'je', gloss: 'I', english: 'I' },
                ],
              },
              { category: 'K', korean: '가', particleKey: 'NOM', attachLeft: true },
            ],
          },
          {
            category: 'AdvP',
            role: 'Time',
            children: [
              {
                category: 'Adv',
                korean: '어제',
                romanization: 'eoje',
                gloss: 'yesterday',
                english: 'yesterday',
              },
            ],
          },
          {
            category: 'VP',
            role: 'Predicate',
            children: [
              {
                category: 'PP',
                role: 'Location',
                children: [
                  {
                    category: 'NP',
                    children: [
                      {
                        category: 'N',
                        korean: '카페',
                        romanization: 'kape',
                        gloss: 'the cafe',
                        english: 'the cafe',
                      },
                    ],
                  },
                  {
                    category: 'P',
                    korean: '에서',
                    particleKey: 'LOC_IN',
                    gloss: 'at',
                    english: 'at',
                    attachLeft: true,
                  },
                ],
              },
              {
                category: 'KP',
                role: 'Direct Object',
                children: [
                  {
                    category: 'NP',
                    children: [
                      {
                        category: 'N',
                        korean: '아이스 라떼',
                        romanization: 'aiseu ratte',
                        gloss: 'an iced latte',
                        english: 'an iced latte',
                      },
                    ],
                  },
                  { category: 'K', korean: '를', particleKey: 'ACC', attachLeft: true },
                ],
              },
              {
                category: 'V',
                korean: '마셨어요',
                romanization: 'masyeosseoyo',
                gloss: 'drank',
                english: 'drank',
              },
            ],
          },
        ],
      },
    },
    { originalInput: originalEnglish }
  );

  assert.equal(validated.inputLanguage, 'en');
  // In Korean SOV mode, the sentence is natural head-final Korean SOV
  assert.equal(linearizeTree(validated.tree).korean, '제가 어제 카페에서 아이스 라떼를 마셨어요');

  // In English SVO mode, the user's exact English word order MUST NOT be changed!
  const mirrored = buildEnglishMirrorTree(validated.tree);
  const enLin = linearizeEnglishMirror(
    mirrored.tree,
    validated.tree,
    mirrored.flippedCount,
    [...mirrored.flippedCategories]
  );
  assert.equal(enLin.sentence, 'I drank an iced latte at the cafe yesterday');
});

test('Localized phrase structure terminology switches cleanly between English and Korean with full name and short code in parentheses', async () => {
  const { getLocalizedCategoryDisplay } = await import('./categories');

  // Prepositional Phrase (English) vs Postpositional Phrase (Korean)
  assert.equal(getLocalizedCategoryDisplay('PP', 'en').labelWithShort, 'Prepositional Phrase (PP)');
  assert.equal(getLocalizedCategoryDisplay('PP', 'ko').labelWithShort, 'Postpositional Phrase (PP)');
  assert.equal(getLocalizedCategoryDisplay('P', 'en').labelWithShort, 'Preposition (P)');
  assert.equal(getLocalizedCategoryDisplay('P', 'ko').labelWithShort, 'Postposition (P)');

  // Relative Clause (CP) vs Adnominal Clause (RelP)
  assert.equal(getLocalizedCategoryDisplay('RelP', 'en').labelWithShort, 'Relative Clause (CP)');
  assert.equal(getLocalizedCategoryDisplay('RelP', 'ko').labelWithShort, 'Adnominal Clause (RelP)');

  // Focus Adverb Phrase (FocP) vs Delimiter Phrase (DelimP)
  assert.equal(getLocalizedCategoryDisplay('DelimP', 'en').labelWithShort, 'Focus Adverb Phrase (FocP)');
  assert.equal(getLocalizedCategoryDisplay('DelimP', 'ko').labelWithShort, 'Delimiter Phrase (DelimP)');

  // Adjective Phrase vs Descriptive Verb Phrase
  assert.equal(getLocalizedCategoryDisplay('AdjP', 'en').labelWithShort, 'Adjective Phrase (AdjP)');
  assert.equal(getLocalizedCategoryDisplay('AdjP', 'ko').labelWithShort, 'Descriptive Verb Phrase (AdjP)');

  // Covert Case Position vs Case Particle
  assert.equal(
    getLocalizedCategoryDisplay('K', 'en', { isCovertCase: true, particleKey: 'NOM' }).labelWithShort,
    'Case Position (Ø)'
  );
  assert.equal(
    getLocalizedCategoryDisplay('K', 'ko', { particleKey: 'NOM' }).labelWithShort,
    'Case Particle (K)'
  );

  // Verb Phrase (VP)
  assert.equal(getLocalizedCategoryDisplay('VP', 'en').labelWithShort, 'Verb Phrase (VP)');
  assert.equal(getLocalizedCategoryDisplay('VP', 'ko').labelWithShort, 'Verb Phrase (VP)');
});

test('Predicate morphology slot dissector splits Korean verbs, honorifics, tense, and speech levels cleanly', async () => {
  const { dissectKoreanPredicate } = await import('./morphology');

  // 1. Honorific + Past + Polite: 읽으셨어요 -> 읽- -> -(으)시- -> -었- -> -어요
  const honPast = dissectKoreanPredicate({
    id: 'v-hon',
    category: 'V',
    korean: '읽으셨어요',
    gloss: 'read.HON.PST.POL',
    english: 'read',
  });
  assert.ok(honPast !== null);
  assert.equal(honPast.hasHonorific, true);
  assert.equal(honPast.tenseLabel, 'Past');
  assert.deepEqual(
    honPast.slots.map((s) => s.role),
    ['stem', 'honorific', 'tense', 'mood']
  );

  // 2. Formal Deferential Honorific: 가십니다 -> 가- -> -시- -> -ㅂ니다
  const formalHon = dissectKoreanPredicate({
    id: 'v-form',
    category: 'V',
    korean: '가십니다',
    gloss: 'go.HON.FORM',
    english: 'go',
  });
  assert.ok(formalHon !== null);
  assert.equal(formalHon.hasHonorific, true);
  assert.ok(formalHon.speechLevel.includes('Formal'));

  // 3. Polite copula: 이에요 -> Stem + Polite
  const cop = dissectKoreanPredicate({
    id: 'cop-1',
    category: 'Cop',
    korean: '이에요',
    gloss: 'COP.POL',
    english: 'be',
  });
  assert.ok(cop !== null);
  assert.equal(cop.slots.length, 2);

  // 4. Non-predicate node returns null
  assert.equal(
    dissectKoreanPredicate({ id: 'n-1', category: 'N', korean: '책', gloss: 'book' }),
    null
  );
});

test('SOV Clause Rebuilder & Particle Cloze drill engines generate valid drills and recognize grammatical scrambling', async () => {
  const {
    buildParticleClozeDrills,
    buildSovRebuilderDrills,
    evaluateSovAttempt,
  } = await import('./drills');

  const sovDrills = buildSovRebuilderDrills();
  assert.ok(sovDrills.length >= 40, `Expected >= 40 SOV drills, got ${sovDrills.length}`);

  const canonicalTrans = sovDrills.find((d) => d.presetId === 'sov-transitive')!;
  assert.ok(canonicalTrans !== undefined);
  assert.equal(canonicalTrans.chunks.length, 3);

  // 1. Canonical SOV order passes as 'canonical'
  const resCanonical = evaluateSovAttempt(
    canonicalTrans,
    canonicalTrans.chunks.map((c) => c.id)
  );
  assert.equal(resCanonical.verdict, 'canonical');

  // 2. Grammatical O-S-V scrambling (swap Subject & Object, keep Verb rightmost) passes as 'scrambled'
  const resScrambled = evaluateSovAttempt(canonicalTrans, [
    canonicalTrans.chunks[1].id,
    canonicalTrans.chunks[0].id,
    canonicalTrans.chunks[2].id,
  ]);
  assert.equal(resScrambled.verdict, 'scrambled');

  // 3. Head-initial violation (move Verb to front) fails as 'incorrect'
  const resHeadViolation = evaluateSovAttempt(canonicalTrans, [
    canonicalTrans.chunks[2].id,
    canonicalTrans.chunks[0].id,
    canonicalTrans.chunks[1].id,
  ]);
  assert.equal(resHeadViolation.verdict, 'incorrect');

  // 4. Particle Cloze drills have unique options with exactly 1 correct answer
  const clozeDrills = buildParticleClozeDrills();
  assert.ok(clozeDrills.length >= 20, `Expected >= 20 cloze drills, got ${clozeDrills.length}`);
  for (const drill of clozeDrills) {
    const correctCount = drill.options.filter((o) => o.isCorrect).length;
    assert.equal(correctCount, 1, `Drill ${drill.id} must have exactly 1 correct option`);
    assert.ok(drill.options.length >= 3, `Drill ${drill.id} should have >= 3 options`);
  }
});



