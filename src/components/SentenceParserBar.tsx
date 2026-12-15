import React, { useState } from 'react';
import { AlertCircle, CornerDownLeft, Loader2, X } from 'lucide-react';
import type { ParsedSentenceResult } from '../linguistics/parserValidator';

interface SentenceParserBarProps {
  isSero: boolean;
  isMobile: boolean;
  onParsed: (result: ParsedSentenceResult) => void;
  onClose: () => void;
}

const SAMPLE_SENTENCES = [
  'I drank an iced latte at the cafe yesterday',
  '어제 카페에서 친구와 따뜻한 커피를 마셨어요',
  'The book that I bought yesterday is interesting',
];

export function SentenceParserBar({
  isSero,
  isMobile,
  onParsed,
  onClose,
}: SentenceParserBarProps) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runParse = async (sentenceText: string) => {
    const trimmed = sentenceText.trim();
    if (!trimmed) {
      setError('Type or paste an English or Korean sentence to diagram.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/parse-korean', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sentence: trimmed }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          typeof data?.error === 'string'
            ? data.error
            : 'Unable to parse that sentence right now. Please try again.'
        );
        return;
      }

      onParsed(data as ParsedSentenceResult);
      setInput('');
    } catch {
      setError('Could not reach the parsing service. Please check your connection and retry.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runParse(input);
  };

  return (
    <section
      aria-label="Break down an English or Korean sentence"
      data-testid="sentence-parser-bar"
      className="shrink-0 border-b transition-colors"
      style={{
        backgroundColor: 'var(--bg-subtle)',
        borderColor: 'var(--border-strong)',
      }}
    >
      <div
        className={`mx-auto flex flex-col gap-2.5 ${
          isSero ? 'px-6 py-4' : isMobile ? 'px-4 py-3' : 'px-6 py-3.5'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="parse-korean-input"
            className="text-xs font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            Break Down Any English or Korean Sentence (English keeps SVO order · Korean rearranges to SOV)
          </label>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sentence parser"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-opacity hover:opacity-75"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
          <input
            id="parse-korean-input"
            type="text"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (error) setError(null);
            }}
            disabled={isLoading}
            placeholder="Type any English or Korean sentence…"
            className={`font-korean flex-1 rounded-lg border px-3.5 py-2 transition-colors disabled:opacity-60 ${
              isSero ? 'text-base' : 'text-sm'
            }`}
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: error ? '#c85545' : 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-fg)',
            }}
          >
            {isLoading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>Analyzing…</span>
              </>
            ) : (
              <>
                <CornerDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Break Down</span>
              </>
            )}
          </button>
        </form>

        {/* Quick example sentences */}
        <div
          className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"
          style={{ color: 'var(--text-muted)' }}
        >
          <span>Try:</span>
          {SAMPLE_SENTENCES.map((sample) => (
            <button
              key={sample}
              type="button"
              disabled={isLoading}
              onClick={() => {
                setInput(sample);
                void runParse(sample);
              }}
              className="font-korean cursor-pointer underline decoration-dotted underline-offset-4 transition-colors hover:opacity-80 disabled:opacity-40"
              style={{ color: 'var(--text-secondary)' }}
            >
              {sample}
            </button>
          ))}
        </div>

        {/* Inline error feedback */}
        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 text-xs font-medium"
            style={{ color: '#e07263' }}
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </section>
  );
}
