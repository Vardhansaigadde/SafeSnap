import { CheckCircle2, Clock, Loader2, XCircle } from 'lucide-react';

const STEPS = [
  { id: 'queued', label: 'Queued' },
  { id: 'exif_resize', label: 'EXIF Strip & Resize' },
  { id: 'protect', label: 'Apply Perturbation' },
  { id: 'evaluate', label: 'Evaluate & Hash' },
];

function resolveStepStates(status = 'done') {
  if (status === 'queued') {
    return ['active', 'pending', 'pending', 'pending'];
  }
  if (status === 'running') {
    return ['done', 'done', 'active', 'pending'];
  }
  if (status === 'failed') {
    return ['done', 'done', 'error', 'pending'];
  }
  return ['done', 'done', 'done', 'done'];
}

export function ProcessingTracker({ status = 'done', jobId }) {
  const states = resolveStepStates(status);

  return (
    <section
      aria-label="Processing step tracker"
      data-testid="processing-tracker"
      className="safesnap-card p-4 sm:p-5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span
          className="text-xs font-semibold uppercase tracking-wide"
          style={{ color: 'var(--color-text-muted)' }}
        >
          Processing Pipeline
        </span>
        {jobId && (
          <code
            className="rounded-md px-2 py-0.5 font-mono text-xs"
            style={{
              backgroundColor: 'var(--color-surface-subtle)',
              color: 'var(--color-text)',
            }}
          >
            {jobId} · {status}
          </code>
        )}
      </div>

      <ol className="m-0 grid list-none grid-cols-1 gap-2.5 p-0 sm:grid-cols-4">
        {STEPS.map((step, index) => {
          const state = states[index];
          const isDone = state === 'done';
          const isActive = state === 'active';
          const isError = state === 'error';

          return (
            <li
              key={step.id}
              data-step-state={state}
              className="flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm"
              style={{
                backgroundColor: isDone
                  ? 'var(--color-ok-soft)'
                  : isActive
                  ? 'var(--color-photo-teal-soft)'
                  : isError
                  ? 'var(--color-risk-soft)'
                  : 'var(--color-surface-subtle)',
                borderColor: isDone
                  ? 'var(--color-ok-border)'
                  : isActive
                  ? 'var(--color-photo-teal-border)'
                  : isError
                  ? 'var(--color-risk-border)'
                  : 'var(--color-border)',
                color: isDone
                  ? 'var(--color-ok)'
                  : isActive
                  ? 'var(--color-photo-teal)'
                  : isError
                  ? 'var(--color-risk)'
                  : 'var(--color-text-muted)',
              }}
            >
              {isDone ? (
                <CheckCircle2 size={17} aria-hidden="true" className="shrink-0" />
              ) : isActive ? (
                <Loader2
                  size={17}
                  aria-hidden="true"
                  className="shrink-0 animate-spin"
                />
              ) : isError ? (
                <XCircle size={17} aria-hidden="true" className="shrink-0" />
              ) : (
                <Clock size={17} aria-hidden="true" className="shrink-0" />
              )}
              <span className="font-semibold">{step.label}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
