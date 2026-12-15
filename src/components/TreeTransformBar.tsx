import { useState } from 'react';
import { AlertCircle, Loader2, Sparkles, X } from 'lucide-react';
import type { ParsedSentenceResult } from '../linguistics/parserValidator';

export type TreeTransformType =
  | 'casual'
  | 'polite'
  | 'formal'
  | 'honorific'
  | 'past'
  | 'present'
  | 'future'
  | 'negative'
  | 'question';

interface TreeTransformBarProps {
  koreanSentence: string;
  englishTranslation?: string;
  isSero: boolean;
  isMobile: boolean;
  onTransformed: (result: ParsedSentenceResult, summary: string) => void;
  onClose: () => void;
}

const SPEECH_TRANSFORMS: Array<{
  id: TreeTransformType;
  label: string;
  sub: string;
}> = [
  { id: 'casual', label: '반말', sub: 'Casual' },
  { id: 'polite', label: '해요체', sub: 'Polite' },
  { id: 'formal', label: '합쇼체', sub: 'Formal' },
  { id: 'honorific', label: '존댓말', sub: 'Honorific +시' },
];

const GRAMMAR_TRANSFORMS: Array<{
  id: TreeTransformType;
  label: string;
  sub: string;
}> = [
  { id: 'past', label: 'Past', sub: '-았/었-' },
  { id: 'present', label: 'Present', sub: 'now' },
  { id: 'future', label: 'Future', sub: '-(으)ㄹ 거예요' },
  { id: 'negative', label: 'Flip Negation', sub: '안 / -지 않-' },
  { id: 'question', label: 'Question', sub: '-어요? / -나요?' },
];

export function TreeTransformBar({
  koreanSentence,
  englishTranslation,
  isSero,
  isMobile,
  onTransformed,
  onClose,
}: TreeTransformBarProps) {
  const [loadingId, setLoadingId] = useState<TreeTransformType | null>(null);
  const [lastSummary, setLastSummary] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runTransform = async (transformType: TreeTransformType) => {
    if (loadingId) return;
    setLoadingId(transformType);
    setError(null);

    try {
      const res = await fetch('/api/transform-tree', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          koreanSentence,
          englishTranslation,
          transformType,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Could not transform this sentence right now.');
        return;
      }
      setLastSummary(data.transformedSummary || null);
      onTransformed(data.parsed as ParsedSentenceResult, data.transformedSummary || '');
    } catch {
      setError('Network error while transforming tree. Please try again.');
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <section
      aria-label="Live Korean speech-level, tense, and polarity tree transformer"
      data-testid="tree-transform-bar"
      className="shrink-0 border-b"
      style={{
        backgroundColor: 'var(--bg-subtle)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div
        className={`mx-auto flex flex-col gap-2.5 ${
          isSero ? 'px-6 py-3.5' : isMobile ? 'px-4 py-3' : 'px-6 py-3'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: 'var(--accent-highlight)' }}
              aria-hidden="true"
            />
            <span
              className="text-xs font-semibold truncate"
              style={{ color: 'var(--text-primary)' }}
            >
              Transform Live Tree — Watch Korean Speech Level, Tense &amp; Polarity Shift
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tree transformer"
            className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded transition-opacity hover:opacity-75"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {/* Speech Level & Honorifics */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Speech level transformations">
            <span
              className="text-[11px] font-medium mr-0.5"
              style={{ color: 'var(--text-muted)' }}
            >
              Speech Level:
            </span>
            {SPEECH_TRANSFORMS.map((item) => {
              const busy = loadingId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={loadingId !== null}
                  onClick={() => runTransform(item.id)}
                  className="flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors hover:opacity-90 disabled:cursor-wait disabled:opacity-55"
                  style={{
                    backgroundColor: busy ? 'var(--accent-primary)' : 'var(--bg-surface)',
                    borderColor: busy ? 'var(--accent-primary)' : 'var(--border-hairline)',
                    color: busy ? 'var(--accent-primary-fg)' : 'var(--text-primary)',
                  }}
                >
                  {busy && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
                  <span className="font-korean">{item.label}</span>
                  <span className="text-[10px] opacity-70">{item.sub}</span>
                </button>
              );
            })}
          </div>

          {/* Tense, Polarity & Mood */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Tense and mood transformations">
            <span
              className="text-[11px] font-medium mr-0.5"
              style={{ color: 'var(--text-muted)' }}
            >
              Tense &amp; Mood:
            </span>
            {GRAMMAR_TRANSFORMS.map((item) => {
              const busy = loadingId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={loadingId !== null}
                  onClick={() => runTransform(item.id)}
                  className="flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors hover:opacity-90 disabled:cursor-wait disabled:opacity-55"
                  style={{
                    backgroundColor: busy ? 'var(--accent-primary)' : 'var(--bg-surface)',
                    borderColor: busy ? 'var(--accent-primary)' : 'var(--border-hairline)',
                    color: busy ? 'var(--accent-primary-fg)' : 'var(--text-primary)',
                  }}
                >
                  {busy && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
                  <span>{item.label}</span>
                  <span className="font-korean text-[10px] opacity-70">{item.sub}</span>
                </button>
              );
            })}
          </div>
        </div>

        {lastSummary && !error && (
          <p
            className="text-xs leading-relaxed"
            style={{ color: 'var(--accent-highlight)' }}
          >
            <span className="font-semibold">What shifted: </span>
            {lastSummary}
          </p>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-center gap-1.5 text-xs"
            style={{ color: '#b84a39' }}
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </section>
  );
}
