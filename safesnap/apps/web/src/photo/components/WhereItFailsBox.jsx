import { AlertTriangle } from 'lucide-react';

export function WhereItFailsBox({ tests = [] }) {
  const weakRows = tests.filter(
    (row) => row.result === 'fail' || row.result === 'partial'
  );

  return (
    <section
      aria-labelledby="where-it-fails-heading"
      data-testid="where-it-fails-box"
      className="rounded-2xl border p-4 sm:p-5"
      style={{
        backgroundColor: 'var(--color-risk-soft)',
        borderColor: 'var(--color-risk-border)',
      }}
    >
      <div className="flex items-center gap-2">
        <AlertTriangle
          size={19}
          aria-hidden="true"
          style={{ color: 'var(--color-risk)' }}
        />
        <h2
          id="where-it-fails-heading"
          className="m-0 text-base font-bold"
          style={{ color: 'var(--color-risk)' }}
        >
          Where it fails (Honest Limits)
        </h2>
      </div>

      {weakRows.length > 0 ? (
        <ul
          className="mt-2.5 mb-2.5 list-disc space-y-1 pl-5 text-sm"
          style={{ color: 'var(--color-text)' }}
        >
          {weakRows.map((row) => (
            <li key={`${row.condition}-${row.model}`}>
              <strong className="font-mono">{row.condition}</strong> ({row.model}):{' '}
              <span className="font-semibold uppercase">{row.result}</span> — protection
              weakened (Edit Diff SSIM {Number(row.edit_diff_ssim).toFixed(2)}).
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 mb-2 text-sm" style={{ color: 'var(--color-text)' }}>
          All tested open-source conditions passed, but protection still weakens outside tested conditions.
        </p>
      )}

      <p
        className="m-0 text-xs sm:text-sm"
        style={{ color: 'var(--color-text-muted)' }}
      >
        JPEG compression, resizing, screenshots, and denoisers weaken perturbation. Closed models (ChatGPT, etc.) are not targeted and are not expected to be affected.
      </p>
    </section>
  );
}
