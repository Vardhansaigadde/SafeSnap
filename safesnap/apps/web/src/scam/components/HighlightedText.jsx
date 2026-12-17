import { useState } from 'react';
import { HelpCircle, X } from 'lucide-react';
import { TACTIC_META } from '../mockScamData';

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function HighlightedText({ text = '', tactics = [] }) {
  const [selectedTactic, setSelectedTactic] = useState(null);

  if (!text) return null;

  const uniqueTactics = [];
  const seen = new Set();
  for (const item of tactics) {
    if (item?.phrase && !seen.has(item.phrase.toLowerCase())) {
      seen.add(item.phrase.toLowerCase());
      uniqueTactics.push(item);
    }
  }

  let segments = [{ text, match: null }];
  if (uniqueTactics.length > 0) {
    const pattern = new RegExp(
      `(${uniqueTactics
        .map((t) => escapeRegExp(t.phrase))
        .sort((a, b) => b.length - a.length)
        .join('|')})`,
      'gi'
    );
    segments = text
      .split(pattern)
      .filter((part) => part.length > 0)
      .map((part) => ({
        text: part,
        match:
          uniqueTactics.find(
            (t) => t.phrase.toLowerCase() === part.toLowerCase()
          ) || null,
      }));
  }

  const usedTacticTypes = Array.from(
    new Set(uniqueTactics.map((t) => t.tactic))
  );

  return (
    <section
      aria-labelledby="highlighted-text-heading"
      data-testid="highlighted-text-section"
      className="safesnap-card p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="highlighted-text-heading"
          className="m-0 text-lg font-bold"
          style={{ color: 'var(--color-text)' }}
        >
          Message Breakdown
        </h2>
        {uniqueTactics.length > 0 && (
          <span
            className="text-xs font-medium"
            style={{ color: 'var(--color-text-muted)' }}
          >
            Tap any highlighted phrase to see why it was flagged
          </span>
        )}
      </div>

      {usedTacticTypes.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2" aria-label="Tactic legend">
          {usedTacticTypes.map((tacticId) => {
            const meta = TACTIC_META[tacticId] || TACTIC_META.urgency;
            return (
              <span
                key={tacticId}
                className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold"
                style={{
                  backgroundColor: meta.bg,
                  borderColor: meta.border,
                  color: meta.text,
                }}
              >
                {meta.label}
              </span>
            );
          })}
        </div>
      )}

      <div
        data-testid="highlighted-message"
        className="mt-3 rounded-2xl border p-4 text-sm leading-relaxed sm:text-base"
        style={{
          backgroundColor: 'var(--color-surface-subtle)',
          borderColor: 'var(--color-border)',
          color: 'var(--color-text)',
        }}
      >
        {segments.map((seg, idx) => {
          if (!seg.match) {
            return <span key={`${idx}-${seg.text}`}>{seg.text}</span>;
          }
          const meta = TACTIC_META[seg.match.tactic] || TACTIC_META.urgency;
          const isSelected =
            selectedTactic?.phrase.toLowerCase() ===
            seg.match.phrase.toLowerCase();

          return (
            <button
              key={`${idx}-${seg.text}`}
              type="button"
              aria-expanded={isSelected}
              onClick={() =>
                setSelectedTactic(isSelected ? null : seg.match)
              }
              className="mx-0.5 inline cursor-pointer rounded-md border px-1.5 py-0.5 font-semibold underline decoration-dotted underline-offset-2"
              style={{
                backgroundColor: meta.bg,
                borderColor: meta.border,
                color: meta.text,
              }}
            >
              {seg.text}
            </button>
          );
        })}
      </div>

      {selectedTactic && (
        <div
          role="region"
          aria-live="polite"
          data-testid="tactic-explanation-box"
          className="mt-3 flex items-start justify-between gap-3 rounded-2xl border p-4"
          style={{
            backgroundColor:
              (TACTIC_META[selectedTactic.tactic] || TACTIC_META.urgency).bg,
            borderColor:
              (TACTIC_META[selectedTactic.tactic] || TACTIC_META.urgency).border,
          }}
        >
          <div className="flex items-start gap-2.5">
            <HelpCircle
              size={18}
              aria-hidden="true"
              className="mt-0.5 shrink-0"
              style={{
                color:
                  (TACTIC_META[selectedTactic.tactic] || TACTIC_META.urgency).text,
              }}
            />
            <div>
              <div
                className="text-sm font-bold"
                style={{
                  color:
                    (TACTIC_META[selectedTactic.tactic] || TACTIC_META.urgency)
                      .text,
                }}
              >
                &ldquo;{selectedTactic.phrase}&rdquo; — {selectedTactic.tacticLabel}
              </div>
              <p
                className="mt-1 mb-0 text-sm"
                style={{ color: 'var(--color-text)' }}
              >
                {selectedTactic.explanation}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSelectedTactic(null)}
            aria-label="Close tactic explanation"
            className="tap-target inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xl border p-2"
            style={{
              backgroundColor: 'var(--color-surface)',
              borderColor: 'var(--color-border-strong)',
              color: 'var(--color-text)',
            }}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
