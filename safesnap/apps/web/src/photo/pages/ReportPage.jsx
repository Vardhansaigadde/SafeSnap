import { useState } from 'react';
import { FileText, Search, ShieldCheck, Upload } from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../../shared/StateNotice';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { CommercialTestsCard } from '../components/CommercialTestsCard';
import { DownloadActions } from '../components/EvidenceButton';
import { GradeBadge } from '../components/GradeBadge';
import { PolicyCard } from '../components/PolicyCard';
import { ProcessingTracker } from '../components/ProcessingTracker';
import { ProofCard } from '../components/ProofCard';
import { RobustnessChart } from '../components/RobustnessChart';
import { RobustnessTable } from '../components/RobustnessTable';
import { SideBySideEdits } from '../components/SideBySideEdits';
import { TestTable } from '../components/TestTable';
import { WhereItFailsBox } from '../components/WhereItFailsBox';

const GRADE_DESCRIPTIONS = {
  Strong: 'Edit disrupted across tested JPEG 95, 85, and 75 conditions.',
  Partial:
    'Edit disrupted in some conditions, but weakened under heavier compression or resizing.',
  Weak: 'Edit was not reliably disrupted in tested conditions.',
};

export function ReportPage({
  report,
  jobStatus = 'done',
  isLoading = false,
  errorMessage = null,
  isTimedOut = false,
  onProtectAnother,
  onLoadSampleReport,
  onOpenResult,
  onOpenFinder,
  onRetry,
  evidenceDownloader,
}) {
  const [showChart, setShowChart] = useState(false);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <ProcessingTracker
          status={jobStatus === 'queued' ? 'queued' : 'running'}
          jobId={report?.job_id}
        />
        <section className="safesnap-card p-5 sm:p-6">
          <LoadingState
            title="Generating Protection & Provenance Report…"
            description="Stripping EXIF, applying perturbation, running open-source edit checks, and computing hashes."
            testId="report-loading-state"
          />
        </section>
      </div>
    );
  }

  if (errorMessage && !report) {
    return (
      <div className="flex flex-col gap-4">
        <ProcessingTracker status="failed" jobId="error" />
        <section className="safesnap-card p-5 sm:p-6">
          <ErrorState
            title={
              isTimedOut
                ? 'Protection Report request timed out'
                : 'Could not load Protection Report'
            }
            description={errorMessage}
            isTimeout={isTimedOut}
            onRetry={onRetry}
            testId="report-error-state"
            actions={
              onLoadSampleReport && (
                <button
                  type="button"
                  onClick={onLoadSampleReport}
                  className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white"
                  style={{ backgroundColor: 'var(--color-photo-teal)' }}
                >
                  <FileText size={16} aria-hidden="true" />
                  <span>View Sample Report</span>
                </button>
              )
            }
          />
        </section>
      </div>
    );
  }

  if (!report) {
    return (
      <section className="safesnap-card p-5 sm:p-6">
        <EmptyState
          title="No report generated yet"
          description="Upload or capture a consenting photo to run open-source protection checks, or load the mock report."
          testId="report-empty-state"
          actions={
            <>
              {onProtectAnother && (
                <button
                  type="button"
                  onClick={onProtectAnother}
                  className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-border-strong)',
                    color: 'var(--color-text)',
                  }}
                >
                  <Upload size={16} aria-hidden="true" />
                  <span>Protect a Photo</span>
                </button>
              )}
              {onLoadSampleReport && (
                <button
                  type="button"
                  onClick={onLoadSampleReport}
                  className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white"
                  style={{ backgroundColor: 'var(--color-photo-teal)' }}
                >
                  <FileText size={16} aria-hidden="true" />
                  <span>View Sample Report</span>
                </button>
              )}
            </>
          }
        />
      </section>
    );
  }

  const grade = report?.grade || 'Weak';
  const tests = report?.tests || [];
  const firstPrompt = tests[0]?.prompt || 'change the background to a beach';

  return (
    <div className="flex flex-col gap-5" data-testid="photo-report-page">
      <ProcessingTracker status={jobStatus || 'done'} jobId={report.job_id} />

      <section className="safesnap-surface-elevated p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span
              className="inline-flex items-center gap-1.5 text-xs font-bold"
              style={{ color: 'var(--color-photo-teal)' }}
            >
              <ShieldCheck size={15} aria-hidden="true" />
              <span>Protection &amp; Provenance Report</span>
            </span>
            <h1
              className="mt-2 mb-1 text-2xl font-bold sm:text-3xl"
              style={{ color: 'var(--color-text)' }}
            >
              Job {report.job_id}
            </h1>
            <p
              className="m-0 max-w-xl text-sm sm:text-base"
              style={{ color: 'var(--color-text-muted)' }}
            >
              {GRADE_DESCRIPTIONS[grade] || GRADE_DESCRIPTIONS.Weak}
            </p>
            {(report.worker_mode || report.timestamp?.label) && (
              <div className="mt-2.5 flex flex-wrap gap-2 text-xs">
                {report.worker_mode && (
                  <span
                    className="rounded-full border px-2.5 py-0.5 font-mono font-semibold"
                    style={{
                      backgroundColor: 'var(--color-surface-subtle)',
                      borderColor: 'var(--color-border)',
                      color: 'var(--color-text-muted)',
                    }}
                  >
                    worker: {report.worker_mode}
                  </span>
                )}
                {report.timestamp?.label && (
                  <span
                    className="rounded-full border px-2.5 py-0.5 font-semibold"
                    style={{
                      backgroundColor: report.timestamp.is_rfc3161
                        ? 'var(--color-ok-soft)'
                        : 'var(--color-warn-soft)',
                      borderColor: report.timestamp.is_rfc3161
                        ? 'var(--color-ok-border)'
                        : 'var(--color-warn-border)',
                      color: report.timestamp.is_rfc3161
                        ? 'var(--color-ok)'
                        : 'var(--color-warn)',
                    }}
                  >
                    {report.timestamp.label}
                  </span>
                )}
              </div>
            )}
          </div>

          <GradeBadge grade={grade} />
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <DownloadActions
            jobId={report.job_id}
            protectedUrl={report.images?.protected_url}
            evidenceDownloader={evidenceDownloader}
          />

          {onOpenResult && (
            <button
              type="button"
              onClick={onOpenResult}
              className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border-strong)',
                color: 'var(--color-text)',
              }}
            >
              <span>Result View</span>
            </button>
          )}

          {onOpenFinder && (
            <button
              type="button"
              onClick={onOpenFinder}
              className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border-strong)',
                color: 'var(--color-text)',
              }}
            >
              <Search size={16} aria-hidden="true" />
              <span>Source Finder</span>
            </button>
          )}
        </div>
      </section>

      <section className="safesnap-card p-5 sm:p-6">
        <h2
          className="mt-0 mb-2 text-lg font-bold"
          style={{ color: 'var(--color-text)' }}
        >
          Before / After Comparison
        </h2>
        <BeforeAfterSlider
          beforeSrc={report.images?.original_url}
          afterSrc={report.images?.protected_url}
          diffMapSrc={report.images?.diff_map_url}
          beforeLabel="Original"
          afterLabel="Protected"
        />
      </section>

      <WhereItFailsBox tests={tests} />

      <section className="safesnap-card p-5 sm:p-6">
        <h2
          className="mt-0 mb-2 text-lg font-bold"
          style={{ color: 'var(--color-text)' }}
        >
          Side-by-Side Edited Images
        </h2>
        <SideBySideEdits
          editedOriginalUrl={report.images?.edited_original_url}
          editedProtectedUrl={report.images?.edited_protected_url}
          prompt={firstPrompt}
          editSource={report.images?.edit_source}
        />
      </section>

      <section className="safesnap-card p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2
              className="mt-0 mb-1 text-lg font-bold"
              style={{ color: 'var(--color-text)' }}
            >
              Open-Source Edit Resistance
            </h2>
            <p
              className="m-0 text-sm"
              style={{ color: 'var(--color-text-muted)' }}
            >
              Summary across original upload, JPEG sharing, and resize conditions.
            </p>
          </div>

          <button
            type="button"
            aria-expanded={showChart}
            onClick={() => setShowChart((prev) => !prev)}
            className="tap-target cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold"
            style={{
              backgroundColor: showChart
                ? 'var(--color-photo-teal-soft)'
                : 'var(--color-surface)',
              borderColor: showChart
                ? 'var(--color-photo-teal-border)'
                : 'var(--color-border-strong)',
              color: showChart ? 'var(--color-photo-teal)' : 'var(--color-text)',
            }}
          >
            {showChart ? 'Hide Metric Curve' : 'Show Metric Curve'}
          </button>
        </div>

        <TestTable tests={tests} />

        {showChart && (
          <div
            className="mt-5 border-t pt-5"
            style={{ borderColor: 'var(--color-border)' }}
          >
            <RobustnessChart tests={tests} />
          </div>
        )}
      </section>

      <ProofCard
        hashes={report.hashes}
        timestamp={report.timestamp}
        invisibility={report.invisibility}
        defaultExpanded
      />

      <PolicyCard policy={report.policy} policyId={report.policy_id} />

      <RobustnessTable rows={report.robustness} />

      <CommercialTestsCard tests={report.commercial_tests} />
    </div>
  );
}
