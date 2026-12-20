import { FlaskConical } from 'lucide-react';
import { MOCK_REPORT } from '../mockPhotoData';

export function CommercialTestsCard({ tests }) {
  const rows =
    Array.isArray(tests) && tests.length > 0
      ? tests
      : MOCK_REPORT.commercial_tests || [];

  return (
    <section
      aria-labelledby="commercial-tests-heading"
      data-testid="commercial-tests-card"
      className="safesnap-card p-5 sm:p-6"
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <span
            className="inline-flex items-center gap-1.5 text-xs font-bold"
            style={{ color: 'var(--color-info)' }}
          >
            <FlaskConical size={14} aria-hidden="true" />
            <span>Manual Commercial-Editor Test Log (Honest Evidence)</span>
          </span>
          <h2
            id="commercial-tests-heading"
            className="mt-1 mb-1 text-lg font-bold"
            style={{ color: 'var(--color-text)' }}
          >
            Commercial vs. Compliant Editor Behavior
          </h2>
          <p className="m-0 text-xs sm:text-sm" style={{ color: 'var(--color-text-muted)' }}>
            Enforced only in compliant tools such as SafeSnap&rsquo;s own editor; closed commercial editors are not expected to honor the policy.
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs sm:text-sm">
          <thead>
            <tr
              className="border-b text-xs uppercase"
              style={{
                borderColor: 'var(--color-border-strong)',
                color: 'var(--color-text-muted)',
              }}
            >
              <th className="py-2.5 pr-3 font-semibold">Tool</th>
              <th className="py-2.5 pr-3 font-semibold">Date</th>
              <th className="py-2.5 pr-3 font-semibold">Photo ID</th>
              <th className="py-2.5 pr-3 font-semibold">Prompt</th>
              <th className="py-2.5 pr-3 font-semibold">Original Result</th>
              <th className="py-2.5 pr-3 font-semibold">Protected Result</th>
              <th className="py-2.5 font-semibold">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
            {rows.map((entry, idx) => (
              <tr key={`${entry.tool}-${idx}`}>
                <td className="py-2.5 pr-3 font-semibold">{entry.tool}</td>
                <td className="py-2.5 pr-3 font-mono text-xs">{entry.date}</td>
                <td className="py-2.5 pr-3 font-mono text-xs">{entry.photo_id}</td>
                <td className="py-2.5 pr-3">{entry.prompt}</td>
                <td className="py-2.5 pr-3">{entry.original_result}</td>
                <td className="py-2.5 pr-3 font-semibold">{entry.protected_result}</td>
                <td className="py-2.5 text-xs" style={{ color: 'var(--color-text-muted)' }}>
                  {entry.notes}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
