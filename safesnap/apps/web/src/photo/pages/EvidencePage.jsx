import { FileText, Lock, Upload } from 'lucide-react';
import { PROVENANCE_SUMMARY, VICTIM_GUIDANCE } from '../../shared/claims';
import { getMessages } from '../../shared/i18n';
import { EmptyState } from '../../shared/StateNotice';
import { EvidenceButton } from '../components/EvidenceButton';

export function EvidencePage({
  language = 'en',
  report,
  onOpenUpload,
  onOpenReport,
  evidenceDownloader,
}) {
  const t = getMessages(language);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <section
        className="safesnap-card p-5 sm:p-6 lg:col-span-2"
        aria-labelledby="evidence-heading"
        style={{ borderTop: '4px solid var(--color-photo-teal)' }}
      >
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
          style={{
            backgroundColor: 'var(--color-photo-teal-soft)',
            color: 'var(--color-photo-teal)',
            border: '1px solid var(--color-photo-teal-border)',
          }}
        >
          <FileText size={14} aria-hidden="true" />
          <span>Stage 3 · Evidence Pack PDF</span>
        </span>

        <h1
          id="evidence-heading"
          className="mt-3 mb-1.5 text-2xl font-bold"
          style={{ color: 'var(--color-text)' }}
        >
          Download Provenance Evidence Pack
        </h1>
        <p className="mt-0 mb-4 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          {PROVENANCE_SUMMARY}
        </p>

        {!report?.job_id ? (
          <EmptyState
            title="No protected photo job selected"
            description="Protect a photo or open the sample Report first to generate an Evidence Pack PDF."
            testId="evidence-empty-state"
            actions={
              <button
                type="button"
                onClick={onOpenUpload}
                className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
                style={{ backgroundColor: 'var(--color-photo-teal)' }}
              >
                <Upload size={17} aria-hidden="true" />
                <span>Protect a Photo</span>
              </button>
            }
          />
        ) : (
          <div className="flex flex-col gap-4">
            <div
              className="rounded-2xl border p-4 text-sm"
              style={{
                backgroundColor: 'var(--color-surface-subtle)',
                borderColor: 'var(--color-border)',
              }}
            >
              <div className="flex flex-wrap justify-between gap-2">
                <span>
                  Job ID: <code className="font-mono font-bold">{report.job_id}</code>
                </span>
                <span>Grade: <strong>{report.grade}</strong></span>
              </div>
              <div className="mt-2 break-all font-mono text-xs" style={{ color: 'var(--color-text-muted)' }}>
                Original SHA-256: {report.hashes?.original_sha256}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <EvidenceButton
                jobId={report.job_id}
                label={t.photo.evidenceBtn}
                downloader={evidenceDownloader}
              />
              {onOpenReport && (
                <button
                  type="button"
                  onClick={onOpenReport}
                  className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-border-strong)',
                    color: 'var(--color-text)',
                  }}
                >
                  <FileText size={17} aria-hidden="true" />
                  <span>Back to Report</span>
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      <aside className="flex flex-col gap-4" aria-label="Evidence Pack contents">
        <section
          className="safesnap-card p-5"
          style={{
            backgroundColor: 'var(--color-ok-soft)',
            borderColor: 'var(--color-ok-border)',
          }}
        >
          <div
            className="flex items-center gap-2 text-sm font-bold"
            style={{ color: 'var(--color-ok)' }}
          >
            <Lock size={16} aria-hidden="true" />
            <span>Supporting Evidence</span>
          </div>
          <p className="mt-1.5 mb-0 text-sm" style={{ color: 'var(--color-text)' }}>
            Includes SHA-256 hashes, timestamps, test summary, and {VICTIM_GUIDANCE.helpline} / {VICTIM_GUIDANCE.portalLabel} guidance—evidence, not legal proof.
          </p>
        </section>
      </aside>
    </div>
  );
}
