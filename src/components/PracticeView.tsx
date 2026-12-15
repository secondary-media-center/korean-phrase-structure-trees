import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GitBranch,
  Layers,
  Loader2,
  RotateCcw,
  Shuffle,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  buildParticleClozeDrills,
  buildSovRebuilderDrills,
  evaluateSovAttempt,
  type SovCheckResult,
} from '../linguistics/drills';
import type { ParsedSentenceResult } from '../linguistics/parserValidator';
import type { SyntaxNode } from '../linguistics/types';
import { speakKorean } from '../utils/speech';

type PracticeTab = 'sov' | 'particles' | 'coach';

interface CoachIssue {
  nodeLabel: string;
  learnerPart: string;
  betterPart: string;
  why: string;
}

interface CoachResponse {
  verdict: 'natural' | 'minor_tweak' | 'restructure';
  verdictLabel: string;
  correctedKorean: string;
  englishMeaning: string;
  praise: string;
  issues: CoachIssue[];
  parsed: ParsedSentenceResult;
}

interface PracticeStats {
  solved: number;
  streak: number;
  bestStreak: number;
}

const STATS_STORAGE_KEY = 'sil-korean-practice-stats';

function loadStats(): PracticeStats {
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return { solved: 0, streak: 0, bestStreak: 0 };
    const parsed = JSON.parse(raw);
    return {
      solved: Number(parsed.solved) || 0,
      streak: Number(parsed.streak) || 0,
      bestStreak: Number(parsed.bestStreak) || 0,
    };
  } catch {
    return { solved: 0, streak: 0, bestStreak: 0 };
  }
}

const COACH_PROMPTS = [
  {
    tag: 'Cafe',
    english: 'I drank an iced latte at the cafe with my friend yesterday.',
    hint: 'Try Time → Location (에서) → Companion (와/과) → Object (을/를) → Verb',
  },
  {
    tag: 'Relative Clause',
    english: 'The book that I bought at the bookstore is really interesting.',
    hint: 'Put the whole relative clause ("내가 서점에서 산") BEFORE 책!',
  },
  {
    tag: 'Contrast',
    english: 'Although I am busy today, I study Korean quietly at home.',
    hint: 'Use -지만 on the first clause and 에서 for the action location.',
  },
  {
    tag: 'Free Write',
    english: '',
    hint: 'Write any Korean sentence you want to say in daily life—even messy attempts welcome!',
  },
];

interface PracticeViewProps {
  isSero: boolean;
  onOpenTreeInStudio: (payload: {
    tree: SyntaxNode;
    title: string;
    englishTranslation?: string;
  }) => void;
}

export function PracticeView({ isSero, onOpenTreeInStudio }: PracticeViewProps) {
  const [activeTab, setActiveTab] = useState<PracticeTab>('sov');
  const [stats, setStats] = useState<PracticeStats>(loadStats);

  // Drill decks
  const sovDrills = useMemo(() => buildSovRebuilderDrills(), []);
  const clozeDrills = useMemo(() => buildParticleClozeDrills(), []);

  // SOV Rebuilder state
  const [sovIdx, setSovIdx] = useState(0);
  const [placedIds, setPlacedIds] = useState<string[]>([]);
  const [showSlotHints, setShowSlotHints] = useState(false);
  const [sovResult, setSovResult] = useState<SovCheckResult | null>(null);

  // Particle Cloze state
  const [clozeIdx, setClozeIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);

  // AI Syntax Coach state
  const [selectedPromptIdx, setSelectedPromptIdx] = useState(0);
  const [learnerInput, setLearnerInput] = useState('');
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);
  const [coachResult, setCoachResult] = useState<CoachResponse | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
    } catch {
      // ignore storage errors
    }
  }, [stats]);

  const currentSov = sovDrills[sovIdx % sovDrills.length];
  const currentCloze = clozeDrills[clozeIdx % clozeDrills.length];
  const currentPrompt = COACH_PROMPTS[selectedPromptIdx];

  const recordOutcome = (passed: boolean) => {
    setStats((prev) => {
      if (passed) {
        const nextStreak = prev.streak + 1;
        return {
          solved: prev.solved + 1,
          streak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
        };
      }
      return { ...prev, streak: 0 };
    });
  };

  // SOV Rebuilder handlers
  const handleAddChunk = (chunkId: string) => {
    if (placedIds.includes(chunkId) || sovResult) return;
    setPlacedIds((prev) => [...prev, chunkId]);
  };

  const handleRemoveChunk = (chunkId: string) => {
    if (sovResult) return;
    setPlacedIds((prev) => prev.filter((id) => id !== chunkId));
  };

  const handleCheckSov = () => {
    if (!currentSov) return;
    const res = evaluateSovAttempt(currentSov, placedIds);
    setSovResult(res);
    recordOutcome(res.verdict === 'canonical' || res.verdict === 'scrambled');
  };

  const handleNextSov = () => {
    setSovIdx((i) => (i + 1) % sovDrills.length);
    setPlacedIds([]);
    setSovResult(null);
  };

  const handleResetSov = () => {
    setPlacedIds([]);
    setSovResult(null);
  };

  // Particle Cloze handlers
  const handleChooseParticle = (korean: string, isCorrect: boolean) => {
    if (selectedOption !== null) return;
    setSelectedOption(korean);
    recordOutcome(isCorrect);
  };

  const handleNextCloze = () => {
    setClozeIdx((i) => (i + 1) % clozeDrills.length);
    setSelectedOption(null);
  };

  // AI Syntax Coach handler
  const handleSubmitCoach = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = learnerInput.trim();
    if (!trimmed || coachLoading) return;

    setCoachLoading(true);
    setCoachError(null);
    setCoachResult(null);

    try {
      const res = await fetch('/api/coach-korean', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          learnerKorean: trimmed,
          targetEnglish: currentPrompt.english || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCoachError(data?.error || 'Could not analyze that sentence right now.');
        return;
      }
      setCoachResult(data as CoachResponse);
      recordOutcome(data.verdict === 'natural');
    } catch {
      setCoachError('Network error reaching the Syntax Coach. Please try again.');
    } finally {
      setCoachLoading(false);
    }
  };

  const chunkById = useMemo(() => {
    const map = new Map<string, (typeof currentSov.chunks)[number]>();
    currentSov?.chunks.forEach((c) => map.set(c.id, c));
    return map;
  }, [currentSov]);

  return (
    <div
      data-testid="practice-view"
      className="flex-1 px-4 py-6 pb-16 sm:px-8"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <div className={`mx-auto ${isSero ? 'max-w-3xl' : 'max-w-4xl'} space-y-6`}>
        {/* Clean Header + Quiet Progress Summary */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-5" style={{ borderColor: 'var(--border-hairline)' }}>
          <div>
            <h1
              className="font-display text-2xl font-semibold tracking-tight sm:text-3xl"
              style={{ color: 'var(--text-primary)' }}
            >
              Tree-Powered Korean Practice
            </h1>
            <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
              Rewire English SVO habits into head-final Korean SOV, master particle phonology, and test your own Korean sentences with live tree diagnostics.
            </p>
          </div>
          <div
            className="flex items-center gap-4 text-xs"
            style={{ color: 'var(--text-muted)' }}
          >
            <div>
              <span className="font-mono-code text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                {stats.solved}
              </span>{' '}
              solved
            </div>
            <span aria-hidden="true">·</span>
            <div>
              <span className="font-mono-code text-base font-semibold" style={{ color: 'var(--accent-highlight)' }}>
                {stats.streak}
              </span>{' '}
              streak
            </div>
            {stats.bestStreak > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <div>
                  best <span className="font-mono-code font-semibold">{stats.bestStreak}</span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* 3-Mode Practice Selector */}
        <div
          role="tablist"
          aria-label="Practice drill modes"
          className="grid grid-cols-1 gap-2 sm:grid-cols-3"
        >
          {(
            [
              {
                id: 'sov',
                title: 'SOV Clause Builder',
                desc: 'Reorder Korean phrases from English',
                icon: Shuffle,
              },
              {
                id: 'particles',
                title: 'Particle & Batchim Quiz',
                desc: 'Pick particles by phrase role + sound',
                icon: Layers,
              },
              {
                id: 'coach',
                title: 'AI Syntax Coach',
                desc: 'Write Korean & diagnose your tree',
                icon: Sparkles,
              },
            ] as const
          ).map(({ id, title, desc, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className="flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-left transition-colors"
                style={{
                  backgroundColor: active ? 'var(--bg-surface)' : 'var(--bg-subtle)',
                  borderColor: active ? 'var(--accent-highlight)' : 'var(--border-hairline)',
                }}
              >
                <Icon
                  className="mt-0.5 h-4 w-4 shrink-0"
                  style={{
                    color: active ? 'var(--accent-highlight)' : 'var(--text-muted)',
                  }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div
                    className="text-sm font-semibold leading-tight"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {title}
                  </div>
                  <div
                    className="mt-0.5 text-xs"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* MODE 1: SOV CLAUSE BUILDER */}
        {activeTab === 'sov' && currentSov && (
          <section
            aria-label="SOV Clause Builder drill"
            data-testid="sov-drill-card"
            className="rounded-2xl border p-5 sm:p-6 space-y-5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                <span className="font-mono-code whitespace-nowrap font-semibold" style={{ color: 'var(--accent-highlight)' }}>
                  Drill {(sovIdx % sovDrills.length) + 1} / {sovDrills.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>{currentSov.title}</span>
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap">{currentSov.contextTag}</span>
              </div>

              <button
                type="button"
                onClick={() => setShowSlotHints((v) => !v)}
                aria-pressed={showSlotHints}
                className="flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors"
                style={{
                  backgroundColor: showSlotHints ? 'var(--bg-subtle)' : 'transparent',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                {showSlotHints ? (
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{showSlotHints ? 'Hide Phrase Hints' : 'Show Phrase Hints'}</span>
              </button>
            </div>

            {/* English SVO prompt */}
            <div>
              <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Build this sentence in Korean head-final SOV order:
              </div>
              <p
                className="font-display mt-1 text-xl font-semibold sm:text-2xl"
                style={{ color: 'var(--text-primary)' }}
              >
                “{currentSov.englishPrompt}”
              </p>
            </div>

            {/* Target Korean SOV Slot Blueprint */}
            <div
              className="rounded-xl border p-4"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="mb-2.5 flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
                <span>Your Korean Clause (tap placed tiles to remove)</span>
                {placedIds.length > 0 && !sovResult && (
                  <button
                    type="button"
                    onClick={handleResetSov}
                    className="flex cursor-pointer items-center gap-1 underline underline-offset-2 hover:opacity-80"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {currentSov.chunks.map((expectedChunk, slotIdx) => {
                  const placedId = placedIds[slotIdx];
                  const placedChunk = placedId ? chunkById.get(placedId) : null;
                  return (
                    <div
                      key={`slot-${slotIdx}`}
                      className="flex min-w-[118px] flex-col items-center rounded-xl border border-dashed px-3 py-2 text-center"
                      style={{
                        borderColor: placedChunk
                          ? 'var(--accent-highlight)'
                          : 'var(--border-strong)',
                        backgroundColor: placedChunk ? 'var(--bg-surface)' : 'transparent',
                      }}
                    >
                      {placedChunk ? (
                        <button
                          type="button"
                          onClick={() => handleRemoveChunk(placedChunk.id)}
                          disabled={Boolean(sovResult)}
                          className="cursor-pointer text-center disabled:cursor-default"
                        >
                          <div
                            className="font-korean text-base font-semibold"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {placedChunk.korean}
                          </div>
                          <div
                            className="text-[11px]"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {showSlotHints ? placedChunk.categoryLabel : placedChunk.gloss}
                          </div>
                        </button>
                      ) : (
                        <div className="py-1">
                          <div
                            className="font-mono-code text-[11px] font-medium"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {showSlotHints
                              ? expectedChunk.categoryLabel
                              : expectedChunk.isHeadPredicate
                                ? `Slot ${slotIdx + 1} (Predicate)`
                                : `Slot ${slotIdx + 1}`}
                          </div>
                          {showSlotHints && (
                            <div
                              className="text-[10px]"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {expectedChunk.role}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Shuffled Korean Constituent Bank */}
            <div>
              <div className="mb-2 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Tap Korean phrase tiles in order:
              </div>
              <div className="flex flex-wrap gap-2">
                {currentSov.shuffledChunks.map((chunk) => {
                  const used = placedIds.includes(chunk.id);
                  return (
                    <button
                      key={chunk.id}
                      type="button"
                      disabled={used || Boolean(sovResult)}
                      onClick={() => handleAddChunk(chunk.id)}
                      data-sov-tile={chunk.id}
                      className="flex cursor-pointer flex-col items-start rounded-xl border px-3.5 py-2 text-left transition-all hover:opacity-90 disabled:cursor-default disabled:opacity-35"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      <span
                        className="font-korean text-base font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {chunk.korean}
                      </span>
                      <span
                        className="text-[11px]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {showSlotHints ? `${chunk.categoryLabel} · ${chunk.gloss}` : chunk.gloss}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Feedback Banner */}
            {sovResult && (
              <div
                data-testid="sov-feedback"
                className="rounded-xl border p-4 space-y-2.5"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor:
                    sovResult.verdict === 'incorrect'
                      ? '#b84a39'
                      : 'var(--accent-highlight)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {sovResult.verdict === 'incorrect' ? (
                      <AlertCircle className="h-4 w-4 shrink-0" style={{ color: '#b84a39' }} />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-highlight)' }} />
                    )}
                    <span
                      className="text-sm font-semibold"
                      style={{
                        color:
                          sovResult.verdict === 'incorrect'
                            ? '#b84a39'
                            : 'var(--text-primary)',
                      }}
                    >
                      {sovResult.headline}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakKorean(currentSov.canonicalKorean)}
                    className="flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Listen</span>
                  </button>
                </div>

                <p className="text-xs leading-relaxed sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                  {sovResult.detail}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5" style={{ borderColor: 'var(--border-hairline)' }}>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Canonical SOV:{' '}
                    <span className="font-korean text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {currentSov.canonicalKorean}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenTreeInStudio({
                        tree: currentSov.tree,
                        title: `${currentSov.title} · ${currentSov.contextTag}`,
                        englishTranslation: currentSov.englishPrompt,
                      })
                    }
                    className="flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors hover:opacity-90"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Inspect Tree in Studio</span>
                  </button>
                </div>
              </div>
            )}

            {/* Action Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={handleNextSov}
                className="cursor-pointer text-xs font-medium underline underline-offset-4 hover:opacity-80"
                style={{ color: 'var(--text-secondary)' }}
              >
                Skip to another sentence
              </button>

              {!sovResult ? (
                <button
                  type="button"
                  disabled={placedIds.length !== currentSov.chunks.length}
                  onClick={handleCheckSov}
                  className="flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-primary-fg)',
                  }}
                >
                  <span>Check Korean Order</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleNextSov}
                  className="flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-primary-fg)',
                  }}
                >
                  <span>Next SOV Drill</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </section>
        )}

        {/* MODE 2: PARTICLE & BATCHIM CLOZE QUIZ */}
        {activeTab === 'particles' && currentCloze && (
          <section
            aria-label="Particle and batchim quiz"
            data-testid="particle-quiz-card"
            className="rounded-2xl border p-5 sm:p-6 space-y-5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
              <div className="flex items-center gap-2">
                <span className="font-mono-code font-semibold" style={{ color: 'var(--accent-highlight)' }}>
                  Quiz {(clozeIdx % clozeDrills.length) + 1} / {clozeDrills.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>{currentCloze.title}</span>
              </div>
              <span className="font-mono-code">
                {currentCloze.parentPhraseLabel} · {currentCloze.roleHint}
              </span>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Choose the exact particle matching both syntactic role and batchim phonology after{' '}
                <span className="font-korean font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {currentCloze.hostWord}
                </span>
                :
              </div>
              <div
                className="font-korean rounded-xl border p-4 text-xl font-semibold leading-relaxed sm:text-2xl"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <span>{currentCloze.sentenceBeforeBlank}</span>
                <span
                  className="mx-0.5 inline-block min-w-[2.4rem] rounded-md border-b-2 px-2 py-0.5 text-center"
                  style={{
                    borderColor: 'var(--accent-highlight)',
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--accent-highlight)',
                  }}
                >
                  {selectedOption ?? '___'}
                </span>
                <span>{currentCloze.sentenceAfterBlank}</span>
              </div>
              <div className="text-sm italic" style={{ color: 'var(--text-secondary)' }}>
                “{currentCloze.englishPrompt}”
              </div>
            </div>

            {/* 4 Particle Choices */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {currentCloze.options.map((opt) => {
                const chosen = selectedOption === opt.korean;
                const reveal = selectedOption !== null;
                let borderColor = 'var(--border-hairline)';
                let bg = 'var(--bg-subtle)';
                if (reveal && opt.isCorrect) {
                  borderColor = 'var(--accent-highlight)';
                  bg = 'var(--bg-surface)';
                } else if (chosen && !opt.isCorrect) {
                  borderColor = '#b84a39';
                }

                return (
                  <button
                    key={opt.korean}
                    type="button"
                    disabled={reveal}
                    onClick={() => handleChooseParticle(opt.korean, opt.isCorrect)}
                    className="font-korean flex cursor-pointer items-center justify-center rounded-xl border px-4 py-3 text-lg font-semibold transition-all hover:opacity-90 disabled:cursor-default"
                    style={{
                      backgroundColor: bg,
                      borderColor,
                      borderWidth: reveal && (opt.isCorrect || chosen) ? '2px' : '1px',
                      color: 'var(--text-primary)',
                    }}
                  >
                    -{opt.korean}
                  </button>
                );
              })}
            </div>

            {selectedOption !== null && (
              <div
                data-testid="particle-quiz-feedback"
                className="rounded-xl border p-4 space-y-2.5"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor:
                    selectedOption === currentCloze.correctKorean
                      ? 'var(--accent-highlight)'
                      : '#b84a39',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-sm font-semibold"
                    style={{
                      color:
                        selectedOption === currentCloze.correctKorean
                          ? 'var(--text-primary)'
                          : '#b84a39',
                    }}
                  >
                    {selectedOption === currentCloze.correctKorean
                      ? `Correct! ${currentCloze.hostWord}${currentCloze.correctKorean}`
                      : `Not quite — expected ${currentCloze.hostWord}${currentCloze.correctKorean}`}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      speakKorean(
                        `${currentCloze.sentenceBeforeBlank}${currentCloze.correctKorean}${currentCloze.sentenceAfterBlank}`
                      )
                    }
                    className="flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Listen</span>
                  </button>
                </div>

                <p className="text-xs leading-relaxed sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                  {selectedOption !== currentCloze.correctKorean && (
                    <span className="block mb-1 font-medium" style={{ color: 'var(--text-primary)' }}>
                      Why -{selectedOption} didn&apos;t fit:{' '}
                      {currentCloze.options.find((o) => o.korean === selectedOption)?.reason}
                    </span>
                  )}
                  <span>
                    Rule ({currentCloze.parentPhraseLabel}): {currentCloze.explanation}
                  </span>
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5" style={{ borderColor: 'var(--border-hairline)' }}>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenTreeInStudio({
                        tree: currentCloze.tree,
                        title: currentCloze.title,
                        englishTranslation: currentCloze.englishPrompt,
                      })
                    }
                    className="flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open in Studio Tree</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNextCloze}
                    className="flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-primary-fg)',
                    }}
                  >
                    <span>Next Particle Quiz</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* MODE 3: AI SYNTAX COACH (WRITE & DIAGNOSE) */}
        {activeTab === 'coach' && (
          <section
            aria-label="AI Korean Syntax Coach"
            data-testid="ai-coach-card"
            className="rounded-2xl border p-5 sm:p-6 space-y-5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div>
              <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Pick a practice challenge or write any Korean sentence you want checked:
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {COACH_PROMPTS.map((p, idx) => {
                  const active = idx === selectedPromptIdx;
                  return (
                    <button
                      key={p.tag}
                      type="button"
                      onClick={() => {
                        setSelectedPromptIdx(idx);
                        setCoachResult(null);
                        setCoachError(null);
                      }}
                      className="cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-subtle)',
                        borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                        color: active ? 'var(--accent-primary-fg)' : 'var(--text-secondary)',
                      }}
                    >
                      {p.tag}
                    </button>
                  );
                })}
              </div>
            </div>

            {currentPrompt.english ? (
              <div
                className="rounded-xl border p-4"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  Try translating into Korean:
                </div>
                <p
                  className="font-display mt-1 text-lg font-semibold sm:text-xl"
                  style={{ color: 'var(--text-primary)' }}
                >
                  “{currentPrompt.english}”
                </p>
                <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  Hint: {currentPrompt.hint}
                </p>
              </div>
            ) : (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {currentPrompt.hint}
              </p>
            )}

            <form onSubmit={handleSubmitCoach} className="space-y-3">
              <label htmlFor="coach-korean-input" className="sr-only">
                Write your Korean sentence
              </label>
              <textarea
                id="coach-korean-input"
                rows={2}
                value={learnerInput}
                onChange={(e) => setLearnerInput(e.target.value)}
                placeholder="예: 어제 카페에 친구와 아이스 라떼를 마셨어요"
                className="font-korean w-full resize-none rounded-xl border px-3.5 py-2.5 text-base"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Checks particles, batchim harmony, SOV word order, and builds your corrected phrase tree.
                </span>
                <button
                  type="submit"
                  disabled={!learnerInput.trim() || coachLoading}
                  className="flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-opacity disabled:cursor-not-allowed disabled:opacity-45"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-primary-fg)',
                  }}
                >
                  {coachLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{coachLoading ? 'Diagnosing Syntax…' : 'Check My Korean'}</span>
                </button>
              </div>
            </form>

            {coachError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border p-3 text-xs"
                style={{ borderColor: '#b84a39', color: '#b84a39' }}
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{coachError}</span>
              </div>
            )}

            {coachResult && (
              <div
                data-testid="coach-feedback"
                className="rounded-xl border p-4 space-y-4"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-strong)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2
                      className="h-4 w-4 shrink-0"
                      style={{
                        color:
                          coachResult.verdict === 'restructure'
                            ? '#b84a39'
                            : 'var(--accent-highlight)',
                      }}
                    />
                    <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {coachResult.verdictLabel}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakKorean(coachResult.correctedKorean)}
                    className="flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hear Natural Korean</span>
                  </button>
                </div>

                {/* Natural Korean Correction Box */}
                <div
                  className="rounded-lg border p-3.5"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                    Natural Korean
                  </div>
                  <div
                    className="font-korean mt-0.5 text-lg font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {coachResult.correctedKorean}
                  </div>
                  <div className="mt-0.5 text-xs italic" style={{ color: 'var(--text-secondary)' }}>
                    “{coachResult.englishMeaning}”
                  </div>
                </div>

                <p className="text-xs leading-relaxed sm:text-sm" style={{ color: 'var(--text-primary)' }}>
                  <span className="font-semibold" style={{ color: 'var(--accent-highlight)' }}>
                    What worked well:{' '}
                  </span>
                  {coachResult.praise}
                </p>

                {/* Node-by-Node Syntactic Issues */}
                {coachResult.issues.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                      Phrase-Structure Tweaks
                    </div>
                    {coachResult.issues.map((iss, i) => (
                      <div
                        key={i}
                        className="rounded-lg border p-3 text-xs space-y-1"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-hairline)',
                        }}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="font-mono-code font-semibold"
                            style={{ color: 'var(--accent-highlight)' }}
                          >
                            {iss.nodeLabel}
                          </span>
                          {iss.learnerPart && iss.betterPart && (
                            <span className="font-korean font-medium" style={{ color: 'var(--text-primary)' }}>
                              <span className="line-through opacity-65">{iss.learnerPart}</span> →{' '}
                              <span>{iss.betterPart}</span>
                            </span>
                          )}
                        </div>
                        <p className="leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                          {iss.why}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Open Corrected Tree Directly in Studio */}
                <div className="flex justify-end border-t pt-3" style={{ borderColor: 'var(--border-hairline)' }}>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenTreeInStudio({
                        tree: coachResult.parsed.tree,
                        title: coachResult.parsed.title,
                        englishTranslation: coachResult.englishMeaning,
                      })
                    }
                    className="flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-primary-fg)',
                    }}
                  >
                    <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Inspect Corrected Tree in Studio</span>
                  </button>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
