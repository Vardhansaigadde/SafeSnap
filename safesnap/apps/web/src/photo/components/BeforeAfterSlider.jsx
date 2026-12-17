import { useId, useRef, useState } from 'react';
import { Eye, EyeOff, MoveHorizontal } from 'lucide-react';
import { EmptyState } from '../../shared/StateNotice';

export function BeforeAfterSlider({
  beforeSrc,
  afterSrc,
  diffMapSrc = '',
  beforeLabel = 'Original',
  afterLabel = 'Protected',
  initialPosition = 50,
}) {
  const [position, setPosition] = useState(initialPosition);
  const [dragging, setDragging] = useState(false);
  const [showDifference, setShowDifference] = useState(false);
  const containerRef = useRef(null);
  const rangeId = useId();

  if (!beforeSrc || !afterSrc) {
    return (
      <EmptyState
        title="Comparison images unavailable"
        description="Both original and protected image URLs are needed to render the visual comparison slider."
        testId="before-after-empty"
      />
    );
  }

  const activeAfterSrc = showDifference && diffMapSrc ? diffMapSrc : afterSrc;
  const activeAfterLabel =
    showDifference && diffMapSrc ? 'Difference Map' : afterLabel;

  function updateFromClientX(clientX) {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const rawPercent = ((clientX - rect.left) / rect.width) * 100;
    const clamped = Math.min(100, Math.max(0, Math.round(rawPercent)));
    setPosition(clamped);
  }

  function handlePointerDown(event) {
    setDragging(true);
    event.currentTarget.setPointerCapture?.(event.pointerId);
    updateFromClientX(event.clientX);
  }

  function handlePointerMove(event) {
    if (!dragging) return;
    updateFromClientX(event.clientX);
  }

  function handlePointerUp() {
    setDragging(false);
  }

  function handleStageKeyDown(event) {
    const step = event.shiftKey ? 10 : 5;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setPosition((prev) => Math.max(0, prev - step));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      setPosition((prev) => Math.min(100, prev + step));
    } else if (event.key === 'Home') {
      event.preventDefault();
      setPosition(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setPosition(100);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {[25, 50, 75].map((preset) => (
            <button
              key={preset}
              type="button"
              aria-pressed={position === preset}
              onClick={() => setPosition(preset)}
              className="tap-target cursor-pointer rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold"
              style={{
                backgroundColor:
                  position === preset
                    ? 'var(--color-photo-teal-soft)'
                    : 'var(--color-surface)',
                borderColor:
                  position === preset
                    ? 'var(--color-photo-teal-border)'
                    : 'var(--color-border)',
                color:
                  position === preset
                    ? 'var(--color-photo-teal)'
                    : 'var(--color-text-muted)',
              }}
            >
              {preset}%
            </button>
          ))}
          <span
            className="ml-1 text-xs font-medium"
            style={{ color: 'var(--color-text-muted)' }}
          >
            Drag or press arrow keys
          </span>
        </div>

        {diffMapSrc && (
          <button
            type="button"
            aria-pressed={showDifference}
            onClick={() => setShowDifference((prev) => !prev)}
            className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold sm:text-sm"
            style={{
              backgroundColor: showDifference
                ? 'var(--color-photo-teal-soft)'
                : 'var(--color-surface)',
              borderColor: showDifference
                ? 'var(--color-photo-teal-border)'
                : 'var(--color-border-strong)',
              color: showDifference
                ? 'var(--color-photo-teal)'
                : 'var(--color-text)',
            }}
          >
            {showDifference ? (
              <EyeOff size={16} aria-hidden="true" />
            ) : (
              <Eye size={16} aria-hidden="true" />
            )}
            <span>{showDifference ? 'Hide difference' : 'Show difference'}</span>
          </button>
        )}
      </div>

      <div
        ref={containerRef}
        tabIndex={0}
        role="group"
        aria-label={`Interactive comparison between ${beforeLabel} and ${activeAfterLabel}. Use left and right arrow keys to adjust split.`}
        onKeyDown={handleStageKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        data-testid="before-after-stage"
        className="relative mx-auto aspect-16/10 w-full max-w-2xl cursor-ew-resize overflow-hidden rounded-2xl border select-none touch-none"
        style={{
          backgroundColor: 'var(--color-surface-subtle)',
          borderColor: 'var(--color-border-strong)',
        }}
      >
        <img
          src={activeAfterSrc}
          alt={activeAfterLabel}
          className="block h-full w-full object-contain"
          draggable={false}
        />

        <div
          className="absolute inset-0"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
          data-testid="before-after-overlay"
        >
          <img
            src={beforeSrc}
            alt={beforeLabel}
            className="block h-full w-full object-contain"
            draggable={false}
          />
        </div>

        <span className="pointer-events-none absolute top-3 left-3 rounded-lg bg-slate-900/75 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-xs">
          {beforeLabel}
        </span>
        <span className="pointer-events-none absolute top-3 right-3 rounded-lg bg-slate-900/75 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-xs">
          {activeAfterLabel}
        </span>
        <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-slate-900/75 px-3 py-0.5 font-mono text-xs font-medium text-white tabular-nums backdrop-blur-xs">
          {position}% / {100 - position}%
        </span>

        <div
          className="pointer-events-none absolute top-0 bottom-0 w-0.5 -translate-x-px bg-white shadow"
          style={{ left: `${position}%` }}
          aria-hidden="true"
        >
          <div
            className="absolute top-1/2 left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white text-white shadow-md"
            style={{ backgroundColor: 'var(--color-photo-teal)' }}
          >
            <MoveHorizontal size={16} aria-hidden="true" />
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-2xl flex-col gap-1">
        <label
          htmlFor={rangeId}
          className="text-xs font-medium"
          style={{ color: 'var(--color-text-muted)' }}
        >
          Compare {beforeLabel} ({position}%) vs {activeAfterLabel} ({100 - position}%)
        </label>
        <input
          id={rangeId}
          type="range"
          min="0"
          max="100"
          value={position}
          onChange={(e) => setPosition(Number(e.target.value))}
          aria-label="Before and after comparison slider"
          className="tap-target w-full cursor-pointer"
          style={{ accentColor: 'var(--color-photo-teal)' }}
        />
      </div>
    </div>
  );
}
