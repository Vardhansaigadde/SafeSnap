import { AlertTriangle, Clock, FileText, Loader2, RefreshCw } from 'lucide-react';

export function LoadingState({ title, description, testId = 'loading-state' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid={testId}
      className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed p-6 text-center"
      style={{
        backgroundColor: 'var(--color-info-soft)',
        borderColor: 'var(--color-info-border)',
      }}
    >
      <Loader2
        size={28}
        aria-hidden="true"
        className="animate-spin"
        style={{ color: 'var(--color-photo-teal)' }}
      />
      <p
        className="m-0 text-base font-semibold"
        style={{ color: 'var(--color-text)' }}
      >
        {title}
      </p>
      {description && (
        <p
          className="m-0 max-w-md text-sm"
          style={{ color: 'var(--color-text-muted)' }}
        >
          {description}
        </p>
      )}
    </div>
  );
}

export function EmptyState({ title, description, actions, testId = 'empty-state' }) {
  return (
    <div
      data-testid={testId}
      className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed p-6 text-center"
      style={{
        backgroundColor: 'var(--color-surface-subtle)',
        borderColor: 'var(--color-border-strong)',
      }}
    >
      <FileText
        size={26}
        aria-hidden="true"
        style={{ color: 'var(--color-info)' }}
      />
      <p
        className="m-0 text-base font-semibold"
        style={{ color: 'var(--color-text)' }}
      >
        {title}
      </p>
      {description && (
        <p
          className="m-0 max-w-md text-sm"
          style={{ color: 'var(--color-text-muted)' }}
        >
          {description}
        </p>
      )}
      {actions && <div className="mt-1 flex flex-wrap justify-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function ErrorState({
  title,
  description,
  isTimeout = false,
  onRetry,
  retryLabel = 'Try Again',
  actions,
  testId = 'error-state',
}) {
  return (
    <div
      role="alert"
      data-testid={testId}
      className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-2xl border p-6 text-center"
      style={{
        backgroundColor: isTimeout ? 'var(--color-warn-soft)' : 'var(--color-risk-soft)',
        borderColor: isTimeout ? 'var(--color-warn-border)' : 'var(--color-risk-border)',
      }}
    >
      {isTimeout ? (
        <Clock size={28} aria-hidden="true" style={{ color: 'var(--color-warn)' }} />
      ) : (
        <AlertTriangle
          size={28}
          aria-hidden="true"
          style={{ color: 'var(--color-risk)' }}
        />
      )}
      <p
        className="m-0 text-base font-bold"
        style={{ color: isTimeout ? 'var(--color-warn)' : 'var(--color-risk)' }}
      >
        {title}
      </p>
      {description && (
        <p
          className="m-0 max-w-md text-sm"
          style={{ color: 'var(--color-text)' }}
        >
          {description}
        </p>
      )}
      {(onRetry || actions) && (
        <div className="mt-1 flex flex-wrap justify-center gap-2.5">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border-strong)',
                color: 'var(--color-text)',
              }}
            >
              <RefreshCw size={16} aria-hidden="true" />
              <span>{retryLabel}</span>
            </button>
          )}
          {actions}
        </div>
      )}
    </div>
  );
}
