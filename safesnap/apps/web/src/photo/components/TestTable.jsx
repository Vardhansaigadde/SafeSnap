import { EmptyState } from '../../shared/StateNotice';

const RESULT_BADGE = {
  pass: {
    bg: 'var(--color-ok-soft)',
    border: 'var(--color-ok-border)',
    text: 'var(--color-ok)',
  },
  partial: {
    bg: 'var(--color-warn-soft)',
    border: 'var(--color-warn-border)',
    text: 'var(--color-warn)',
  },
  fail: {
    bg: 'var(--color-risk-soft)',
    border: 'var(--color-risk-border)',
    text: 'var(--color-risk)',
  },
};

export function TestTable({ tests = [] }) {
  if (!tests.length) {
    return (
      <EmptyState
        title="No test results recorded"
        description="No edit-resistance test rows were returned for this job."
        testId="report-tests-empty"
      />
    );
  }

  return (
    <div data-testid="test-table-wrapper">
      {/* Mobile stacked cards (360px+) */}
      <div className="flex flex-col gap-3 md:hidden">
        {tests.map((row) => {
          const badge = RESULT_BADGE[row.result] || RESULT_BADGE.fail;
          return (
            <article
              key={`${row.condition}-${row.model}-${row.prompt}`}
              className="rounded-xl border p-3.5"
              style={{
                backgroundColor: 'var(--color-surface-subtle)',
                borderColor: 'var(--color-border)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <code className="font-mono text-sm font-bold">{row.condition}</code>
                <span
                  className="rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase"
                  style={{
                    backgroundColor: badge.bg,
                    borderColor: badge.border,
                    color: badge.text,
                  }}
                >
                  {row.result}
                </span>
              </div>
              <p
                className="mt-1.5 mb-2 text-xs"
                style={{ color: 'var(--color-text-muted)' }}
              >
                {row.model} · &ldquo;{row.prompt}&rdquo;
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span style={{ color: 'var(--color-text-muted)' }}>Edit Diff SSIM: </span>
                  <strong>{Number(row.edit_diff_ssim).toFixed(2)}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--color-text-muted)' }}>CLIP Score: </span>
                  <strong>{Number(row.clip_score).toFixed(2)}</strong>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr
              className="border-b text-xs uppercase tracking-wide"
              style={{
                borderColor: 'var(--color-border)',
                color: 'var(--color-text-muted)',
              }}
            >
              <th className="py-2.5 pr-3 font-semibold">Condition</th>
              <th className="py-2.5 px-3 font-semibold">Model</th>
              <th className="py-2.5 px-3 font-semibold">Prompt</th>
              <th className="py-2.5 px-3 font-semibold">Edit Diff SSIM</th>
              <th className="py-2.5 px-3 font-semibold">CLIP Score</th>
              <th className="py-2.5 pl-3 font-semibold">Result</th>
            </tr>
          </thead>
          <tbody>
            {tests.map((row) => {
              const badge = RESULT_BADGE[row.result] || RESULT_BADGE.fail;
              return (
                <tr
                  key={`${row.condition}-${row.model}-${row.prompt}`}
                  className="border-b"
                  style={{ borderColor: 'var(--color-border)' }}
                >
                  <td className="py-3 pr-3">
                    <code className="font-mono text-xs font-semibold">
                      {row.condition}
                    </code>
                  </td>
                  <td className="py-3 px-3">{row.model}</td>
                  <td className="py-3 px-3">{row.prompt}</td>
                  <td className="py-3 px-3 font-mono text-xs">
                    {Number(row.edit_diff_ssim).toFixed(2)}
                  </td>
                  <td className="py-3 px-3 font-mono text-xs">
                    {Number(row.clip_score).toFixed(2)}
                  </td>
                  <td className="py-3 pl-3">
                    <span
                      className="inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase"
                      style={{
                        backgroundColor: badge.bg,
                        borderColor: badge.border,
                        color: badge.text,
                      }}
                    >
                      {row.result}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
