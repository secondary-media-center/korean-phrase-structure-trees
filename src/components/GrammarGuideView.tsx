import { useState } from 'react';
import { getBatchimLabel, selectParticle } from '../linguistics/hangul';
import type { ParticleKey } from '../linguistics/types';

const TEST_PARTICLES: Array<{ key: ParticleKey; label: string; role: string }> = [
  { key: 'TOP', label: 'Topic (은/는)', role: 'Sets discourse theme / contrast' },
  { key: 'NOM', label: 'Nominative (이/가)', role: 'Marks grammatical subject' },
  { key: 'ACC', label: 'Accusative (을/를)', role: 'Marks direct object' },
  { key: 'INST', label: 'Instrumental (으로/로)', role: 'Means / direction (ㄹ-rule!)' },
  { key: 'COM', label: 'Comitative (과/와)', role: 'Links nouns ("and / with")' },
  { key: 'COP_POLITE', label: 'Polite Copula (이에요/예요)', role: 'Nominal "is / am / are"' },
  { key: 'OR', label: 'Disjunctive (이나/나)', role: '"Or / at least"' },
  { key: 'VOC', label: 'Vocative (아/야)', role: 'Casual direct address' },
];

const CORE_PSRS = [
  {
    rule: 'S → (SubP) (TopP) (KP_subj) VP',
    title: 'Clause Spine',
    detail: 'Subjects, topics, and subordinate clauses branch left; the predicate closes on the right.',
  },
  {
    rule: 'VP → (AdvP) (PP) (KP_obj) (NegP) V / AuxP',
    title: 'Head-Final Verb Phrase',
    detail: 'Direct objects, recipients, locations, and adverbs sit LEFT of the head verb.',
  },
  {
    rule: 'NP → (RelP) (Det) (AdjP) (NumP) N',
    title: 'Left-Branching Noun Phrase',
    detail: 'Every modifier—including full relative clauses—precedes the head noun.',
  },
  {
    rule: 'KP / PP → NP + K / P',
    title: 'Postpositional Case Marking',
    detail: 'Particles glue to the right edge of an NP, enabling flexible Korean word scrambling.',
  },
  {
    rule: 'RelP → [Clause] + -(으)ㄴ / -는 / -(으)ㄹ',
    title: 'Recursive Relative Clause',
    detail: 'Compresses any sentence into a noun modifier—allowing infinitely deep Korean trees.',
  },
  {
    rule: 'AuxP → V-고 / -아/어 / -지 + Aux',
    title: 'Agglutinative Auxiliary Stack',
    detail: 'Modality, desire, progression, and negation stack rightwards after the main verb.',
  },
];

const SPEECH_LEVELS = [
  {
    name: '합쇼체 (Formal Deferential)',
    ending: '-(스)ㅂ니다 / -(스)ㅂ니까',
    example: '책을 읽습니다',
    context: 'Presentations, news broadcasts, formal respect to elders or strangers.',
  },
  {
    name: '해요체 (Polite Informal)',
    ending: '-아요 / -어요 / -해요',
    example: '책을 읽어요',
    context: 'Everyday polite conversation—the standard versatile spoken register.',
  },
  {
    name: '해체 (Casual / 반말)',
    ending: '-아 / -어 / -해',
    example: '책을 읽어',
    context: 'Close friends, younger family members, and intimate everyday speech.',
  },
  {
    name: '해라체 (Plain / Narrative)',
    ending: '-는다 / -ㄴ다 / -다',
    example: '책을 읽는다',
    context: 'Books, diaries, newspaper prose, and the stem inside indirect quotations (-다고).',
  },
];

export function GrammarGuideView() {
  const [sampleWord, setSampleWord] = useState('지하철');
  const trimmed = sampleWord.trim() || '책';
  const endingDesc = getBatchimLabel(trimmed);

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-8 pb-16 sm:px-8">
      {/* Intro */}
      <div className="border-b pb-6" style={{ borderColor: 'var(--border-hairline)' }}>
        <h1
          className="font-display text-3xl font-semibold tracking-tight sm:text-4xl"
          style={{ color: 'var(--text-primary)', textWrap: 'balance' }}
        >
          How Korean Phrase Structure Works
        </h1>
        <p
          className="mt-2 max-w-2xl text-sm leading-relaxed sm:text-base"
          style={{ color: 'var(--text-secondary)' }}
        >
          Once you internalize one master rule—Korean is strictly head-final and left-branching—even twenty-word sentences unfold with mathematical clarity.
        </p>
      </div>

      {/* Section 1: The Mirror Principle (English vs Korean) */}
      <section className="mt-8">
        <h2
          className="font-display text-xl font-semibold"
          style={{ color: 'var(--text-primary)' }}
        >
          01. The Head-Final Mirror Principle
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div
            className="rounded-xl border p-5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              English · Head-Initial (SVO · Right-Branching)
            </div>
            <p
              className="mt-2 text-lg font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              Minsu [reads [the book [that I bought]] [at the library]]
            </p>
            <p
              className="mt-2 text-xs leading-relaxed sm:text-sm"
              style={{ color: 'var(--text-secondary)' }}
            >
              Heads come first: the verb precedes its object, prepositions precede nouns (“at the library”), and relative clauses trail behind the noun.
            </p>
          </div>

          <div
            className="rounded-xl border p-5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
            }}
          >
            <div
              className="text-xs font-medium"
              style={{ color: 'var(--accent-highlight)' }}
            >
              Korean · Head-Final (SOV · Left-Branching)
            </div>
            <p
              className="font-korean mt-2 text-lg font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              민수가 [[도서관에서] [[내가 산] 책을] 읽어요]
            </p>
            <p
              className="mt-2 text-xs leading-relaxed sm:text-sm"
              style={{ color: 'var(--text-secondary)' }}
            >
              Every head anchors the RIGHT edge of its phrase: nouns follow their relative clauses, particles follow nouns, and the main verb closes the entire clause.
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Interactive Live Batchim Harmony Lab */}
      <section className="mt-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2
              className="font-display text-xl font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              02. Live Batchim Particle Harmony Lab
            </h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
              Type any Korean noun to see how final consonants (받침), vowels, and the special ㄹ-batchim rule automatically shape particles.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {['책', '사과', '지하철', '학생', '바다'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setSampleWord(preset)}
                className="font-korean cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors"
                style={{
                  backgroundColor:
                    sampleWord === preset ? 'var(--accent-primary)' : 'var(--bg-surface)',
                  color:
                    sampleWord === preset
                      ? 'var(--accent-primary-fg)'
                      : 'var(--text-primary)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <div
          className="mt-4 rounded-xl border p-5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <label
                htmlFor="batchim-lab-input"
                className="text-xs font-medium whitespace-nowrap"
                style={{ color: 'var(--text-muted)' }}
              >
                Test Noun
              </label>
              <input
                id="batchim-lab-input"
                type="text"
                value={sampleWord}
                onChange={(e) => setSampleWord(e.target.value)}
                className="font-korean w-44 rounded-lg border px-3 py-1.5 text-base font-semibold"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Phonological ending: <strong style={{ color: 'var(--text-primary)' }}>{endingDesc}</strong>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {TEST_PARTICLES.map((item) => {
              const res = selectParticle(trimmed, item.key);
              return (
                <div
                  key={item.key}
                  className="rounded-lg border p-3"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {item.label}
                  </div>
                  <div className="font-korean mt-1 text-lg font-semibold">
                    <span style={{ color: 'var(--text-primary)' }}>{trimmed}</span>
                    <span style={{ color: 'var(--accent-highlight)' }}>{res.korean}</span>
                  </div>
                  <div className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {item.role}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 3: Phrase Structure Rules Reference */}
      <section className="mt-10">
        <h2
          className="font-display text-xl font-semibold"
          style={{ color: 'var(--text-primary)' }}
        >
          03. Core Korean Phrase Structure Rules
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {CORE_PSRS.map((item) => (
            <div
              key={item.title}
              className="rounded-xl border p-4"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div
                className="font-mono-code text-xs font-medium"
                style={{ color: 'var(--accent-highlight)' }}
              >
                {item.rule}
              </div>
              <h3
                className="mt-1.5 text-sm font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                {item.title}
              </h3>
              <p
                className="mt-1 text-xs leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: Speech Levels Table */}
      <section className="mt-10 pb-8">
        <h2
          className="font-display text-xl font-semibold"
          style={{ color: 'var(--text-primary)' }}
        >
          04. Clause-Final Speech Levels (CP Endings)
        </h2>
        <div
          className="mt-4 overflow-x-auto rounded-xl border"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <table className="w-full text-left text-sm">
            <thead>
              <tr
                className="border-b text-xs"
                style={{
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-muted)',
                }}
              >
                <th className="px-4 py-3 font-medium">Register</th>
                <th className="px-4 py-3 font-medium">Verb Ending</th>
                <th className="px-4 py-3 font-medium">Example</th>
                <th className="px-4 py-3 font-medium">When Used</th>
              </tr>
            </thead>
            <tbody>
              {SPEECH_LEVELS.map((lvl) => (
                <tr
                  key={lvl.name}
                  className="border-b last:border-b-0"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <td
                    className="font-korean px-4 py-3 font-medium whitespace-nowrap"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {lvl.name}
                  </td>
                  <td
                    className="font-mono-code px-4 py-3 text-xs whitespace-nowrap"
                    style={{ color: 'var(--accent-highlight)' }}
                  >
                    {lvl.ending}
                  </td>
                  <td
                    className="font-korean px-4 py-3 font-semibold whitespace-nowrap"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {lvl.example}
                  </td>
                  <td
                    className="px-4 py-3 text-xs leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {lvl.context}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
