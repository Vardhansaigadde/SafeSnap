import { EmptyState } from '../../shared/StateNotice';

export function SideBySideEdits({
  editedOriginalUrl,
  editedProtectedUrl,
  prompt = 'change the background to a beach',
  editSource = 'precomputed',
}) {
  if (!editedOriginalUrl || !editedProtectedUrl) {
    return (
      <EmptyState
        title="Side-by-side edit previews unavailable"
        description="Edited original and protected comparison images were not returned for this report."
        testId="side-by-side-empty"
      />
    );
  }

  return (
    <div data-testid="side-by-side-edits" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          Same prompt &amp; seed on an open-source editor:{' '}
          <strong style={{ color: 'var(--color-text)' }}>&ldquo;{prompt}&rdquo;</strong>
        </p>
        <span
          className="rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase"
          style={{
            backgroundColor: 'var(--color-info-soft)',
            borderColor: 'var(--color-info-border)',
            color: 'var(--color-info)',
          }}
        >
          {editSource === 'live' ? 'Live edit' : 'Precomputed sample'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <figure
          className="m-0 overflow-hidden rounded-xl border"
          style={{
            backgroundColor: 'var(--color-surface-subtle)',
            borderColor: 'var(--color-border)',
          }}
        >
          <img
            src={editedOriginalUrl}
            alt="AI edit on unprotected original photo"
            className="block aspect-16/10 w-full object-contain"
          />
          <figcaption
            className="border-t px-3 py-2 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--color-surface)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-text)',
            }}
          >
            Unprotected Original → Clean AI Edit
          </figcaption>
        </figure>

        <figure
          className="m-0 overflow-hidden rounded-xl border"
          style={{
            backgroundColor: 'var(--color-surface-subtle)',
            borderColor: 'var(--color-photo-teal-border)',
          }}
        >
          <img
            src={editedProtectedUrl}
            alt="AI edit on SafeSnap protected photo"
            className="block aspect-16/10 w-full object-contain"
          />
          <figcaption
            className="border-t px-3 py-2 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--color-photo-teal-soft)',
              borderColor: 'var(--color-photo-teal-border)',
              color: 'var(--color-photo-teal)',
            }}
          >
            Protected Copy → Degraded AI Edit
          </figcaption>
        </figure>
      </div>
    </div>
  );
}
