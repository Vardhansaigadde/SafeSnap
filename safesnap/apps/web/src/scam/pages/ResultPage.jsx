import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  HeartHandshake,
  Info,
  ShieldAlert,
} from 'lucide-react';
import { EmptyState } from '../../shared/StateNotice';
import { FamilyCard } from '../components/FamilyCard';
import { HighlightedText } from '../components/HighlightedText';
import { PlaybookCard } from '../components/PlaybookCard';
import { PressureMeter } from '../components/PressureMeter';
import { ReportRouteButtons } from '../components/ReportRouteButtons';

export function ResultPage({
  result,
  onToggleAlreadyPaid,
  onCheckAnother,
}) {
  const [familyOpen, setFamilyOpen] = useState(false);

  if (!result) {
    return (
      <section className="safesnap-card p-5 sm:p-6">
        <EmptyState
          title="No scam check run yet"
          description="Paste a message, upload a screenshot or recording, or choose a sample chip on the Check screen."
          testId="scam-empty-state"
          actions={
            onCheckAnother && (
              <button
                type="button"
                onClick={onCheckAnother}
                className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
                style={{ backgroundColor: 'var(--color-scam-violet)' }}
              >
                <ShieldAlert size={17} aria-hidden="true" />
                <span>Go to Scam Check</span>
              </button>
            )
          }
        />
      </section>
    );
  }

  const alreadyPaid = Boolean(result.already_paid);
  const playbooks = result.matched_playbooks || [];
  const hasRedFlags = Boolean(result.flagged);

  return (
    <div className="flex flex-col gap-5" data-testid="scam-result-page">
      {alreadyPaid && (
        <div
          role="alert"
          data-testid="already-paid-urgent-banner"
          className="flex items-start gap-3 rounded-2xl border p-4"
          style={{
            backgroundColor: 'var(--color-risk-soft)',
            borderColor: 'var(--color-risk-border)',
            color: 'var(--color-risk)',
          }}
        >
          <AlertTriangle size={20} aria-hidden="true" className="mt-0.5 shrink-0" />
          <div className="text-sm font-semibold">
            Because you answered &ldquo;Yes, already paid&rdquo;, the numbered steps below prioritize calling <strong>1930</strong> immediately, freezing bank/UPI access, and preserving receipts.
          </div>
        </div>
      )}

      <section className="safesnap-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold uppercase"
              style={{
                backgroundColor: hasRedFlags
                  ? 'var(--color-risk-soft)'
                  : 'var(--color-info-soft)',
                borderColor: hasRedFlags
                  ? 'var(--color-risk-border)'
                  : 'var(--color-info-border)',
                color: hasRedFlags ? 'var(--color-risk)' : 'var(--color-info)',
              }}
            >
              {hasRedFlags ? (
                <ShieldAlert size={14} aria-hidden="true" />
              ) : (
                <Info size={14} aria-hidden="true" />
              )}
              <span>
                {hasRedFlags
                  ? `${String(result.risk_level).toUpperCase()} RISK DETECTED`
                  : 'NO RED FLAGS MATCHED'}
              </span>
            </span>

            <h1
              className="mt-2.5 mb-1 text-2xl font-bold"
              style={{ color: 'var(--color-text)' }}
            >
              {playbooks[0]?.title || 'Scam Check Result'}
            </h1>
            {result.explanation && (
              <p className="mt-1 mb-0 max-w-2xl text-sm" style={{ color: 'var(--color-text-muted)' }}>
                {result.explanation}
              </p>
            )}
            {result.engine && (
              <span
                className="mt-2 inline-block rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--color-surface-subtle)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text-muted)',
                }}
              >
                engine: {result.engine}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setFamilyOpen(true)}
              className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
              style={{ backgroundColor: 'var(--color-scam-violet)' }}
            >
              <HeartHandshake size={17} aria-hidden="true" />
              <span>Show family</span>
            </button>

            {onCheckAnother && (
              <button
                type="button"
                onClick={onCheckAnother}
                className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--color-surface)',
                  borderColor: 'var(--color-border-strong)',
                  color: 'var(--color-text)',
                }}
              >
                <ArrowLeft size={16} aria-hidden="true" />
                <span>Check Another</span>
              </button>
            )}
          </div>
        </div>

        {onToggleAlreadyPaid && (
          <label
            className="tap-target mt-4 flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5"
            style={{
              backgroundColor: alreadyPaid
                ? 'var(--color-risk-soft)'
                : 'var(--color-surface-subtle)',
              borderColor: alreadyPaid
                ? 'var(--color-risk-border)'
                : 'var(--color-border)',
            }}
          >
            <input
              type="checkbox"
              checked={alreadyPaid}
              onChange={(e) => onToggleAlreadyPaid(e.target.checked)}
              className="h-5 w-5 cursor-pointer"
              style={{ accentColor: 'var(--color-risk)' }}
            />
            <span className="text-sm font-semibold">
              Have I already paid? (Toggle to switch action steps)
            </span>
          </label>
        )}
      </section>

      <PressureMeter
        score={result.pressure_score}
        riskLevel={result.risk_level}
      />

      <HighlightedText
        text={result.input_text}
        tactics={result.tactics}
      />

      {!hasRedFlags ? (
        <section
          aria-labelledby="no-red-flags-heading"
          data-testid="scam-no-red-flags-state"
          className="rounded-2xl border p-5 sm:p-6"
          style={{
            backgroundColor: 'var(--color-info-soft)',
            borderColor: 'var(--color-info-border)',
            color: 'var(--color-info)',
          }}
        >
          <div className="flex items-start gap-2.5">
            <Info size={20} aria-hidden="true" className="mt-0.5 shrink-0" />
            <div>
              <h2
                id="no-red-flags-heading"
                className="m-0 text-base font-bold"
                style={{ color: 'var(--color-info)' }}
              >
                No red flags matched — this does not prove the message is safe
              </h2>
              <p
                className="mt-1.5 mb-3 text-sm"
                style={{ color: 'var(--color-text)' }}
              >
                {result.no_red_flags_note}
              </p>
              <ol
                data-testid="no-red-flags-actions"
                className="m-0 list-decimal space-y-1.5 pl-5 text-sm font-medium"
                style={{ color: 'var(--color-text)' }}
              >
                {(result.actions || []).map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      ) : (
        <div className="flex flex-col gap-4">
          {playbooks.length > 0 ? (
            playbooks.map((playbook) => (
              <PlaybookCard
                key={playbook.id}
                playbook={playbook}
                actions={playbook.actions}
                alreadyPaid={alreadyPaid}
              />
            ))
          ) : (
            <section className="safesnap-card p-5 sm:p-6">
              <h2
                className="mt-0 mb-2 text-lg font-bold"
                style={{ color: 'var(--color-risk)' }}
              >
                Urgent Steps (Already Paid / OTP Shared)
              </h2>
              <ol
                data-testid="fallback-numbered-actions"
                className="m-0 list-decimal space-y-2 pl-5 text-sm font-medium"
                style={{ color: 'var(--color-text)' }}
              >
                {(result.actions || []).map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </section>
          )}
        </div>
      )}

      <ReportRouteButtons
        routes={result.report_routes}
        alreadyPaid={alreadyPaid}
      />

      <FamilyCard open={familyOpen} onClose={() => setFamilyOpen(false)} />
    </div>
  );
}
