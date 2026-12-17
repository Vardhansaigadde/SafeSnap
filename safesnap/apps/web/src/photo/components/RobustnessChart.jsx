import { useState } from 'react';
import { Activity } from 'lucide-react';
import { EmptyState } from '../../shared/StateNotice';

const RESULT_DOT_COLOR = {
  pass: 'var(--color-ok)',
  partial: 'var(--color-warn)',
  fail: 'var(--color-risk)',
};

const RESULT_BADGE = {
  pass: {
    bg: 'var(--color-ok-soft)',
    border: 'var(--color-ok-border)',
    text: 'var(--color-ok)',
  },
  partial: {
    bg: 'var(--color-warn-soft)',
    border: 'var(--color-warn-border)',
    text: 'var(--color-warn)',
  },
  fail: {
    bg: 'var(--color-risk-soft)',
    border: 'var(--color-risk-border)',
    text: 'var(--color-risk)',
  },
};

export function RobustnessChart({ tests = [] }) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (!tests.length) {
    return (
      <EmptyState
        title="No robustness telemetry available"
        description="Run evaluation tests to visualize how protection holds across JPEG compression and resize conditions."
        testId="robustness-chart-empty"
      />
    );
  }

  const activeIdx = Math.min(selectedIndex, tests.length - 1);
  const activeRow = tests[activeIdx];
  const activeBadge = RESULT_BADGE[activeRow.result] || RESULT_BADGE.fail;

  const width = 620;
  const height = 210;
  const padX = 48;
  const padY = 24;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  function xFor(idx) {
    if (tests.length === 1) return padX + plotW / 2;
    return padX + (idx / (tests.length - 1)) * plotW;
  }

  function yFor(val) {
    const clamped = Math.min(1, Math.max(0, Number(val) || 0));
    return padY + (1 - clamped) * plotH;
  }

  const ssimPoints = tests
    .map((row, idx) => `${xFor(idx)},${yFor(row.edit_diff_ssim)}`)
    .join(' ');
  const clipPoints = tests
    .map((row, idx) => `${xFor(idx)},${yFor(row.clip_score)}`)
    .join(' ');
  const failThresholdY = yFor(0.65);

  return (
    <div data-testid="robustness-chart" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Activity
            size={18}
            aria-hidden="true"
            style={{ color: 'var(--color-photo-teal)' }}
          />
          <span className="text-sm font-bold" style={{ color: 'var(--color-text)' }}>
            Compression &amp; Resize Robustness Curve
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: 'var(--color-photo-teal)' }}
            />
            <span>Edit Diff SSIM (lower = stronger disruption)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: 'var(--color-brand-indigo)' }}
            />
            <span>CLIP Score</span>
          </span>
        </div>
      </div>

      <div
        className="overflow-hidden rounded-2xl border p-3 sm:p-4"
        style={{
          backgroundColor: 'var(--color-surface-subtle)',
          borderColor: 'var(--color-border)',
        }}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Line chart of Edit Diff SSIM and CLIP score across compression conditions"
          className="h-auto w-full"
        >
          {/* Horizontal grid lines */}
          {[0.25, 0.5, 0.75, 1.0].map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line
                  x1={padX}
                  y1={y}
                  x2={width - padX}
                  y2={y}
                  stroke="var(--color-border-strong)"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text
                  x={padX - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                  fill="var(--color-text-muted)"
                >
                  {tick.toFixed(2)}
                </text>
              </g>
            );
          })}

          {/* Weakening threshold line at SSIM 0.65 */}
          <line
            x1={padX}
            y1={failThresholdY}
            x2={width - padX}
            y2={failThresholdY}
            stroke="var(--color-risk)"
            strokeDasharray="6 4"
            strokeWidth="1.5"
          />
          <text
            x={width - padX}
            y={failThresholdY - 6}
            textAnchor="end"
            fontSize="10"
            fontWeight="700"
            fill="var(--color-risk)"
          >
            Weakening threshold (0.65)
          </text>

          {/* Polylines */}
          <polyline
            fill="none"
            stroke="var(--color-brand-indigo)"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={clipPoints}
          />
          <polyline
            fill="none"
            stroke="var(--color-photo-teal)"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={ssimPoints}
          />

          {/* Interactive Nodes */}
          {tests.map((row, idx) => {
            const cx = xFor(idx);
            const cySsim = yFor(row.edit_diff_ssim);
            const cyClip = yFor(row.clip_score);
            const isSelected = idx === activeIdx;
            const dotColor = RESULT_DOT_COLOR[row.result] || 'var(--color-risk)';

            return (
              <g key={`${row.condition}-${idx}`}>
                {isSelected && (
                  <line
                    x1={cx}
                    y1={padY}
                    x2={cx}
                    y2={height - padY}
                    stroke="var(--color-border-strong)"
                    strokeWidth="1.5"
                  />
                )}
                <circle
                  cx={cx}
                  cy={cyClip}
                  r={isSelected ? 5 : 3.5}
                  fill="var(--color-brand-indigo)"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
                <circle
                  cx={cx}
                  cy={cySsim}
                  r={isSelected ? 7.5 : 5.5}
                  fill={dotColor}
                  stroke="#ffffff"
                  strokeWidth="2"
                />
                <text
                  x={cx}
                  y={height - 4}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={isSelected ? '700' : '500'}
                  fontFamily="var(--font-mono)"
                  fill={isSelected ? 'var(--color-text)' : 'var(--color-text-muted)'}
                >
                  {row.condition}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Condition selector chips + Telemetry readout */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Inspect condition metrics"
          className="flex flex-wrap gap-1.5"
        >
          {tests.map((row, idx) => {
            const selected = idx === activeIdx;
            return (
              <button
                key={row.condition}
                type="button"
                aria-pressed={selected}
                onClick={() => setSelectedIndex(idx)}
                className="tap-target cursor-pointer rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: selected
                    ? 'var(--color-photo-teal)'
                    : 'var(--color-surface)',
                  borderColor: selected
                    ? 'var(--color-photo-teal)'
                    : 'var(--color-border-strong)',
                  color: selected ? '#ffffff' : 'var(--color-text)',
                }}
              >
                {row.condition}
              </button>
            );
          })}
        </div>

        <div
          data-testid="robustness-selected-readout"
          className="flex flex-wrap items-center gap-3 rounded-xl border px-3.5 py-2 text-xs"
          style={{
            backgroundColor: 'var(--color-surface)',
            borderColor: 'var(--color-border)',
          }}
        >
          <span className="font-mono font-bold">{activeRow.condition}</span>
          <span className="tabular-nums">
            SSIM: <strong>{Number(activeRow.edit_diff_ssim).toFixed(2)}</strong>
          </span>
          <span className="tabular-nums">
            CLIP: <strong>{Number(activeRow.clip_score).toFixed(2)}</strong>
          </span>
          <span
            className="rounded-full border px-2 py-0.5 font-bold uppercase"
            style={{
              backgroundColor: activeBadge.bg,
              borderColor: activeBadge.border,
              color: activeBadge.text,
            }}
          >
            {activeRow.result}
          </span>
        </div>
      </div>
    </div>
  );
}
