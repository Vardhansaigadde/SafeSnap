import { AlertTriangle, ShieldAlert } from 'lucide-react';

export function PlaybookCard({ playbook, actions = [], alreadyPaid = false }) {
  const displayActions = actions.length > 0 ? actions : playbook.actions || [];
  const isCritical = playbook.severity === 'critical';

  return (
    <article
      data-testid={`playbook-card-${playbook.id}`}
      className="safesnap-card p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase"
            style={{
              backgroundColor: isCritical
                ? 'var(--color-risk-soft)'
                : 'var(--color-warn-soft)',
              borderColor: isCritical
                ? 'var(--color-risk-border)'
                : 'var(--color-warn-border)',
              color: isCritical ? 'var(--color-risk)' : 'var(--color-warn)',
            }}
          >
            <ShieldAlert size={13} aria-hidden="true" />
            <span>{playbook.severity} risk</span>
          </span>
          <h3
            className="mt-2 mb-1 text-xl font-bold"
            style={{ color: 'var(--color-text)' }}
          >
            {playbook.title}
          </h3>
          <p
            className="m-0 text-sm"
            style={{ color: 'var(--color-text-muted)' }}
          >
            {playbook.summary}
          </p>
        </div>
      </div>

      {playbook.matched_signals?.length > 0 && (
        <div className="mt-4">
          <span
            className="text-xs font-semibold uppercase tracking-wide"
            style={{ color: 'var(--color-text-muted)' }}
          >
            Matched Signals
          </span>
          <ul className="mt-2 mb-0 flex flex-col gap-2 p-0 list-none">
            {playbook.matched_signals.map((sig) => (
              <li
                key={sig.id}
                className="rounded-xl border px-3.5 py-2.5 text-sm"
                style={{
                  backgroundColor: 'var(--color-surface-subtle)',
                  borderColor: 'var(--color-border)',
                }}
              >
                <div style={{ color: 'var(--color-text)' }}>{sig.label}</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {sig.matched_terms.map((term) => (
                    <code
                      key={term}
                      className="rounded-md border px-2 py-0.5 font-mono text-xs"
                      style={{
                        backgroundColor: 'var(--color-surface)',
                        borderColor: 'var(--color-border-strong)',
                      }}
                    >
                      {term}
                    </code>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div
          className="rounded-2xl border p-4"
          style={{
            backgroundColor: alreadyPaid
              ? 'var(--color-risk-soft)'
              : 'var(--color-scam-violet-soft)',
            borderColor: alreadyPaid
              ? 'var(--color-risk-border)'
              : 'var(--color-scam-violet-border)',
          }}
        >
          <h4
            className="m-0 text-sm font-bold uppercase tracking-wide"
            style={{
              color: alreadyPaid
                ? 'var(--color-risk)'
                : 'var(--color-scam-violet)',
            }}
          >
            {alreadyPaid
              ? 'Urgent Steps (Money / OTP Shared)'
              : 'What To Do Now'}
          </h4>
          <ol
            data-testid="playbook-numbered-actions"
            className="mt-2.5 mb-0 list-decimal space-y-2 pl-5 text-sm font-medium"
            style={{ color: 'var(--color-text)' }}
          >
            {displayActions.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>

        <div
          className="rounded-2xl border p-4"
          style={{
            backgroundColor: 'var(--color-surface-subtle)',
            borderColor: 'var(--color-border)',
          }}
        >
          <h4
            className="m-0 flex items-center gap-1.5 text-sm font-bold uppercase tracking-wide"
            style={{ color: 'var(--color-text-muted)' }}
          >
            <AlertTriangle size={15} aria-hidden="true" />
            <span>Do NOT Do</span>
          </h4>
          <ul
            className="mt-2.5 mb-0 list-disc space-y-2 pl-5 text-sm"
            style={{ color: 'var(--color-text)' }}
          >
            {(playbook.dont_do || []).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </article>
  );
}
