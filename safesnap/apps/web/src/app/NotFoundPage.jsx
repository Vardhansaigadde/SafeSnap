import { AlertTriangle, ShieldAlert, Upload } from 'lucide-react';

export function NotFoundPage({ requestedPath, onGoPhoto, onGoScam }) {
  return (
    <section
      className="safesnap-card p-6 sm:p-8"
      aria-labelledby="not-found-heading"
    >
      <span
        className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
        style={{
          backgroundColor: 'var(--color-risk-soft)',
          borderColor: 'var(--color-risk-border)',
          color: 'var(--color-risk)',
        }}
      >
        <AlertTriangle size={14} aria-hidden="true" />
        <span>404 · Page Not Found</span>
      </span>

      <h1
        id="not-found-heading"
        className="mt-3 mb-1.5 text-2xl font-bold"
        style={{ color: 'var(--color-text)' }}
      >
        We could not find that SafeSnap page
      </h1>
      <p className="m-0 text-sm" style={{ color: 'var(--color-text-muted)' }}>
        {requestedPath
          ? `No screen matches "${requestedPath}". Choose one of the two SafeSnap tools below.`
          : 'No screen matches this address. Choose one of the two SafeSnap tools below.'}
      </p>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onGoPhoto}
          className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
          style={{ backgroundColor: 'var(--color-photo-teal)' }}
        >
          <Upload size={17} aria-hidden="true" />
          <span>Open Photo Protection</span>
        </button>

        <button
          type="button"
          onClick={onGoScam}
          className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
          style={{ backgroundColor: 'var(--color-scam-violet)' }}
        >
          <ShieldAlert size={17} aria-hidden="true" />
          <span>Open Scam Check</span>
        </button>
      </div>
    </section>
  );
}
