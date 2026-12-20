import { FileText, ShieldCheck } from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../../shared/StateNotice';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { DownloadActions } from '../components/EvidenceButton';
import { GradeBadge } from '../components/GradeBadge';
import { PolicyCard } from '../components/PolicyCard';
import { ProcessingTracker } from '../components/ProcessingTracker';
import { ProofCard } from '../components/ProofCard';
import { SideBySideEdits } from '../components/SideBySideEdits';
import { WhereItFailsBox } from '../components/WhereItFailsBox';

export function ResultPage({
  report,
  jobStatus = 'done',
  isLoading = false,
  errorMessage = null,
  isTimedOut = false,
  onOpenReport,
  onLoadSampleReport,
  onRetry,
  evidenceDownloader,
}) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <ProcessingTracker
          status={jobStatus === 'queued' ? 'queued' : 'running'}
          jobId={report?.job_id}
        />
        <section className="safesnap-card p-5 sm:p-6">
          <LoadingState
            title="Preparing Protected Result…"
            description="Processing photo and comparing open-source AI edit behavior."
            testId="result-loading-state"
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
                ? 'Photo protection request timed out'
                : 'Could not load protected result'
            }
            description={errorMessage}
            isTimeout={isTimedOut}
            onRetry={onRetry}
            testId="result-error-state"
            actions={
              onLoadSampleReport && (
                <button
                  type="button"
                  onClick={onLoadSampleReport}
                  className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white"
                  style={{ backgroundColor: 'var(--color-photo-teal)' }}
                >
                  <FileText size={16} aria-hidden="true" />
                  <span>Load Sample Result</span>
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
          title="No photo result yet"
          description="Run protection or open the mock result to inspect visual comparison, edit degradation, and download options."
          testId="result-empty-state"
          actions={
            onLoadSampleReport && (
              <button
                type="button"
                onClick={onLoadSampleReport}
                className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white"
                style={{ backgroundColor: 'var(--color-photo-teal)' }}
              >
                <FileText size={16} aria-hidden="true" />
                <span>Load Sample Result</span>
              </button>
            )
          }
        />
      </section>
    );
  }

  const tests = report?.tests || [];
  const firstPrompt = tests[0]?.prompt || 'change the background to a beach';

  return (
    <div className="flex flex-col gap-5" data-testid="photo-result-page">
      <ProcessingTracker status={jobStatus || 'done'} jobId={report.job_id} />

      <section className="safesnap-surface-elevated p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span
              className="inline-flex items-center gap-1.5 text-xs font-bold"
              style={{ color: 'var(--color-photo-teal)' }}
            >
              <ShieldCheck size={15} aria-hidden="true" />
              <span>Protection Result</span>
            </span>
            <h1
              className="mt-2 mb-1 text-2xl font-bold sm:text-3xl"
              style={{ color: 'var(--color-text)' }}
            >
              Protected Photo Ready ({report.job_id})
            </h1>
            <p
              className="m-0 max-w-xl text-sm sm:text-base"
              style={{ color: 'var(--color-text-muted)' }}
            >
              Compare the protected copy visually, inspect how an open-source editor reacts, and save your Evidence Pack.
            </p>
          </div>

          <GradeBadge grade={report.grade} />
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <DownloadActions
            jobId={report.job_id}
            protectedUrl={report.images?.protected_url}
            evidenceDownloader={evidenceDownloader}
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
              <FileText size={16} aria-hidden="true" />
              <span>View Full Test Report</span>
            </button>
          )}
        </div>
      </section>

      <section className="safesnap-card p-5 sm:p-6">
        <h2
          className="mt-0 mb-2 text-lg font-bold"
          style={{ color: 'var(--color-text)' }}
        >
          Visual Check (Original vs. Protected)
        </h2>
        <BeforeAfterSlider
          beforeSrc={report.images?.original_url}
          afterSrc={report.images?.protected_url}
          diffMapSrc={report.images?.diff_map_url}
          beforeLabel="Original"
          afterLabel="Protected"
        />
      </section>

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

      <WhereItFailsBox tests={tests} />

      <ProofCard
        hashes={report.hashes}
        timestamp={report.timestamp}
        invisibility={report.invisibility}
      />

      <PolicyCard policy={report.policy} policyId={report.policy_id} />
    </div>
  );
}
