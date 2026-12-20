import { EmptyState } from '../../shared/StateNotice';

const STATUS_STYLE = {
  pass: {
    bg: 'var(--color-ok-soft)',
    border: 'var(--color-ok-border)',
    text: 'var(--color-ok)',
    label: 'DECODED',
  },
  partial: {
    bg: 'var(--color-warn-soft)',
    border: 'var(--color-warn-border)',
    text: 'var(--color-warn)',
    label: 'PARTIAL',
  },
  fail: {
    bg: 'var(--color-risk-soft)',
    border: 'var(--color-risk-border)',
    text: 'var(--color-risk)',
    label: 'LOST',
  },
};

export function RobustnessTable({ rows = [] }) {
  if (!rows || rows.length === 0) {
    return (
      <section className="safesnap-card p-5 sm:p-6">
        <EmptyState
          title="No watermark robustness measurements"
          description="Run protection or scripts/robustness.py to measure watermark & policy survival."
          testId="robustness-table-empty"
        />
      </section>
    );
  }

  return (
    <section
      aria-labelledby="robustness-table-heading"
      data-testid="robustness-table-card"
      className="safesnap-card p-5 sm:p-6"
    >
      <h2
        id="robustness-table-heading"
        className="mt-0 mb-1 text-lg font-bold"
        style={{ color: 'var(--color-text)' }}
      >
        Watermark &amp; Policy Robustness
      </h2>
      <p className="mt-0 mb-4 text-sm" style={{ color: 'var(--color-text-muted)' }}>
        Measured survival of the 32-bit watermark ID and pHash fallback across sharing distortions.
      </p>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr
              className="border-b text-xs uppercase"
              style={{
                borderColor: 'var(--color-border-strong)',
                color: 'var(--color-text-muted)',
              }}
            >
              <th className="py-2.5 pr-4 font-semibold">Condition</th>
              <th className="py-2.5 pr-4 font-semibold">Recovery Method</th>
              <th className="py-2.5 pr-4 font-semibold">Decode Rate</th>
              <th className="py-2.5 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
            {rows.map((row) => {
              const badge = STATUS_STYLE[row.status] || STATUS_STYLE.fail;
              return (
                <tr key={row.condition}>
                  <td className="py-2.5 pr-4 font-mono text-xs font-semibold">
                    {row.condition}
                  </td>
                  <td className="py-2.5 pr-4 text-xs capitalize">
                    {row.method || 'watermark'}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs tabular-nums">
                    {(Number(row.decode_rate ?? (row.recovered ? 1 : 0)) * 100).toFixed(1)}%
                  </td>
                  <td className="py-2.5">
                    <span
                      className="inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold"
                      style={{
                        backgroundColor: badge.bg,
                        borderColor: badge.border,
                        color: badge.text,
                      }}
                    >
                      {badge.label}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
