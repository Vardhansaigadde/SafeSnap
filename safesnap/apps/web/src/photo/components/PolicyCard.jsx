import { ShieldCheck } from 'lucide-react';

export function PolicyCard({ policy, policyId }) {
  if (!policy && !policyId) return null;

  const rules = policy?.policy || {};
  const aiEditing = rules.ai_editing || 'notAllowed';
  const aiTraining = rules.ai_training || 'notAllowed';

  return (
    <section
      aria-labelledby="policy-card-heading"
      data-testid="policy-card"
      className="safesnap-card p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span
            className="inline-flex items-center gap-1.5 text-xs font-bold"
            style={{ color: 'var(--color-photo-teal)' }}
          >
            <ShieldCheck size={15} aria-hidden="true" />
            <span>Signed Protection Policy (v{policy?.version || '0.2'})</span>
          </span>
          <h2
            id="policy-card-heading"
            className="mt-1 mb-1 text-lg font-bold"
            style={{ color: 'var(--color-text)' }}
          >
            Do Not Edit / Do Not Train Manifest
          </h2>
          <p className="m-0 text-xs sm:text-sm" style={{ color: 'var(--color-text-muted)' }}>
            Enforced only in compliant tools such as SafeSnap&rsquo;s own editor.
          </p>
        </div>

        {(policy?.policy_id || policyId) && (
          <code
            data-testid="policy-id-badge"
            className="rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold"
            style={{
              backgroundColor: 'var(--color-surface-subtle)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-text)',
            }}
          >
            {policy?.policy_id || policyId}
          </code>
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div
          className="rounded-xl border p-3"
          style={{
            backgroundColor: 'var(--color-risk-soft)',
            borderColor: 'var(--color-risk-border)',
          }}
        >
          <div className="text-xs font-medium" style={{ color: 'var(--color-text-muted)' }}>
            AI Editing
          </div>
          <div className="mt-0.5 font-mono text-sm font-bold" style={{ color: 'var(--color-risk)' }}>
            {aiEditing}
          </div>
        </div>

        <div
          className="rounded-xl border p-3"
          style={{
            backgroundColor: 'var(--color-risk-soft)',
            borderColor: 'var(--color-risk-border)',
          }}
        >
          <div className="text-xs font-medium" style={{ color: 'var(--color-text-muted)' }}>
            AI Training
          </div>
          <div className="mt-0.5 font-mono text-sm font-bold" style={{ color: 'var(--color-risk)' }}>
            {aiTraining}
          </div>
        </div>

        <div
          className="rounded-xl border p-3"
          style={{
            backgroundColor: 'var(--color-surface-subtle)',
            borderColor: 'var(--color-border)',
          }}
        >
          <div className="text-xs font-medium" style={{ color: 'var(--color-text-muted)' }}>
            pHash Fingerprint
          </div>
          <div className="mt-0.5 break-all font-mono text-xs font-semibold">
            {policy?.fingerprint || 'Unavailable'}
          </div>
        </div>

        <div
          className="rounded-xl border p-3"
          style={{
            backgroundColor: 'var(--color-surface-subtle)',
            borderColor: 'var(--color-border)',
          }}
        >
          <div className="text-xs font-medium" style={{ color: 'var(--color-text-muted)' }}>
            Signing Key ID
          </div>
          <div className="mt-0.5 break-all font-mono text-xs font-semibold">
            {policy?.key_id || 'local-ed25519'}
          </div>
        </div>
      </div>

      {(policy?.created || policy?.expires_at) && (
        <div
          className="mt-3 flex flex-wrap gap-4 text-xs"
          style={{ color: 'var(--color-text-muted)' }}
        >
          {policy?.created && <span>Created: {policy.created}</span>}
          {policy?.expires_at && <span>Expires: {policy.expires_at}</span>}
        </div>
      )}
    </section>
  );
}
