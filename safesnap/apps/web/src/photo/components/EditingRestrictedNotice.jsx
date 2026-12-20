import { ShieldBan } from 'lucide-react';

export function EditingRestrictedNotice({ restriction, onDismiss }) {
  if (!restriction) return null;

  return (
    <section
      role="alert"
      data-testid="editing-restricted-screen"
      aria-labelledby="editing-restricted-heading"
      className="rounded-2xl border p-5 sm:p-6"
      style={{
        backgroundColor: 'var(--color-risk-soft)',
        borderColor: 'var(--color-risk-border)',
        color: 'var(--color-text)',
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white"
            style={{ backgroundColor: 'var(--color-risk)' }}
          >
            <ShieldBan size={22} aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-full border px-2.5 py-0.5 font-mono text-xs font-bold uppercase"
                style={{
                  backgroundColor: 'var(--color-surface)',
                  borderColor: 'var(--color-risk-border)',
                  color: 'var(--color-risk)',
                }}
              >
                {restriction.error || 'EDIT_RESTRICTED'}
              </span>
              {restriction.policy_id && (
                <code className="font-mono text-xs font-semibold">
                  policy: {restriction.policy_id}
                </code>
              )}
            </div>
            <h2
              id="editing-restricted-heading"
              className="mt-2 mb-1 text-xl font-bold"
              style={{ color: 'var(--color-risk)' }}
            >
              Editing restricted
            </h2>
            <p className="m-0 text-sm leading-relaxed">
              {restriction.message ||
                'SafeSnap Edit Lab refused to edit this image because it carries a valid or recovered protection policy (ai_editing=notAllowed).'}
            </p>
            <p className="mt-2 mb-0 text-xs" style={{ color: 'var(--color-text-muted)' }}>
              Enforced only in compliant tools such as SafeSnap&rsquo;s own editor.
            </p>
          </div>
        </div>

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="tap-target cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--color-surface)',
              borderColor: 'var(--color-border-strong)',
              color: 'var(--color-text)',
            }}
          >
            Dismiss
          </button>
        )}
      </div>
    </section>
  );
}
