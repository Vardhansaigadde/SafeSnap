import { useEffect, useId, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Lock,
  Search,
  Upload,
  X,
} from 'lucide-react';
import {
  findSourceMatch,
  resolveApiAssetUrl,
  validateImageFile,
} from '../../shared/apiClient';
import { KNOWN_LIMITS, UPLOAD_CONSENT_NOTE } from '../../shared/claims';
import { EmptyState, ErrorState, LoadingState } from '../../shared/StateNotice';
import { SAMPLE_FINDER_RESULT } from '../mockPhotoData';

export function SourceFinderPage({
  onOpenReport,
  apiUrl = '',
  finderHandler = findSourceMatch,
}) {
  const [suspiciousFile, setSuspiciousFile] = useState(null);
  const [suspiciousPreviewUrl, setSuspiciousPreviewUrl] = useState(null);
  const [originalFile, setOriginalFile] = useState(null);
  const [originalPreviewUrl, setOriginalPreviewUrl] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [errorCode, setErrorCode] = useState(null);
  const [isTimedOut, setIsTimedOut] = useState(false);
  const [result, setResult] = useState(null);
  const [isSampleResult, setIsSampleResult] = useState(false);
  const [draggingTarget, setDraggingTarget] = useState(null);
  const suspiciousInputId = useId();
  const originalInputId = useId();

  useEffect(() => {
    return () => {
      if (suspiciousPreviewUrl && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(suspiciousPreviewUrl);
      }
    };
  }, [suspiciousPreviewUrl]);

  useEffect(() => {
    return () => {
      if (originalPreviewUrl && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(originalPreviewUrl);
      }
    };
  }, [originalPreviewUrl]);

  function handleFileSelection(kind, file) {
    if (!file) return;
    const validation = validateImageFile(file);
    if (!validation.valid) {
      setErrorMessage(validation.error);
      setErrorCode('invalid_file');
      if (kind === 'suspicious') {
        setSuspiciousFile(null);
        setSuspiciousPreviewUrl(null);
      } else {
        setOriginalFile(null);
        setOriginalPreviewUrl(null);
      }
      return;
    }

    setErrorMessage(null);
    setErrorCode(null);
    setIsTimedOut(false);
    setResult(null);
    setIsSampleResult(false);
    const preview = URL.createObjectURL(file);
    if (kind === 'suspicious') {
      setSuspiciousFile(file);
      setSuspiciousPreviewUrl(preview);
    } else {
      setOriginalFile(file);
      setOriginalPreviewUrl(preview);
    }
  }

  function handleClear(kind) {
    if (kind === 'suspicious') {
      setSuspiciousFile(null);
      setSuspiciousPreviewUrl(null);
    } else {
      setOriginalFile(null);
      setOriginalPreviewUrl(null);
    }
    setResult(null);
    setIsSampleResult(false);
    setErrorMessage(null);
    setErrorCode(null);
    setIsTimedOut(false);
  }

  async function runFinder(suspFile, origFile) {
    if (!suspFile) {
      setErrorMessage('Please choose a suspicious JPG or PNG image to check.');
      return;
    }
    if (!origFile) {
      setErrorMessage(
        'Please also choose your original JPG or PNG photo (SafeSnap compares pairs statelessly without storing originals).'
      );
      return;
    }

    setIsSearching(true);
    setErrorMessage(null);
    setErrorCode(null);
    setIsTimedOut(false);
    setIsSampleResult(false);

    try {
      const matchResult = apiUrl
        ? await finderHandler(suspFile, origFile, { baseUrl: apiUrl })
        : await finderHandler(suspFile, origFile);
      setResult(matchResult);
    } catch (err) {
      setResult(null);
      setErrorCode(err?.error || null);
      setIsTimedOut(Boolean(err?.isTimeout));
      setErrorMessage(
        err?.message ||
          'Could not reach Source Finder API. You can view the sample match while offline.'
      );
    } finally {
      setIsSearching(false);
    }
  }

  function handleLoadSampleMatch() {
    setErrorMessage(null);
    setErrorCode(null);
    setIsTimedOut(false);
    setResult(SAMPLE_FINDER_RESULT);
    setIsSampleResult(true);
  }

  const confidencePercent = result
    ? `${(Number(result.confidence || 0) * 100).toFixed(1)}%`
    : '0.0%';

  const resolvedDiffUrl = result?.diff_map_url
    ? resolveApiAssetUrl(result.diff_map_url, apiUrl)
    : '';

  return (
    <div className="flex flex-col gap-5" data-testid="photo-finder-page">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          className="safesnap-surface-elevated p-5 sm:p-7 lg:col-span-8"
          aria-labelledby="finder-heading"
        >
          <span
            className="inline-flex items-center gap-1.5 text-xs font-bold"
            style={{ color: 'var(--color-photo-teal)' }}
          >
            <Search size={15} aria-hidden="true" />
            <span>Source Finder</span>
          </span>

          <h1
            id="finder-heading"
            className="mt-2 mb-1.5 text-2xl font-bold sm:text-3xl"
            style={{ color: 'var(--color-text)' }}
          >
            Compare a suspicious image against your original
          </h1>
          <p className="m-0 text-sm sm:text-base" style={{ color: 'var(--color-text-muted)' }}>
            Stateless check: upload both the suspicious/edited image and your original photo to compute pHash distance, ORB/SIFT feature alignment, SSIM confidence, and a difference map.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runFinder(suspiciousFile, originalFile);
            }}
            className="mt-5 flex flex-col gap-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDraggingTarget('suspicious');
                }}
                onDragLeave={() => setDraggingTarget(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDraggingTarget(null);
                  handleFileSelection('suspicious', e.dataTransfer?.files?.[0]);
                }}
                className="rounded-2xl border-2 border-dashed p-5 text-center transition-colors"
                style={{
                  backgroundColor:
                    draggingTarget === 'suspicious'
                      ? 'var(--color-photo-teal-soft)'
                      : 'var(--color-surface-subtle)',
                  borderColor:
                    draggingTarget === 'suspicious'
                      ? 'var(--color-photo-teal)'
                      : 'var(--color-border-strong)',
                }}
              >
                <input
                  id={suspiciousInputId}
                  data-testid="finder-suspicious-input"
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={(e) => handleFileSelection('suspicious', e.target.files?.[0])}
                  className="sr-only"
                  disabled={isSearching}
                />
                <label
                  htmlFor={suspiciousInputId}
                  className="flex cursor-pointer flex-col items-center gap-2"
                >
                  <span
                    className="inline-flex h-11 w-11 items-center justify-center rounded-2xl"
                    style={{
                      backgroundColor: 'var(--color-photo-teal-soft)',
                      color: 'var(--color-photo-teal)',
                    }}
                  >
                    <Upload size={20} aria-hidden="true" />
                  </span>
                  <span className="text-sm font-bold">
                    {suspiciousFile
                      ? `Suspicious: ${suspiciousFile.name}`
                      : '1. Upload suspicious / edited photo'}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                    JPG or PNG (max 10 MB)
                  </span>
                </label>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDraggingTarget('original');
                }}
                onDragLeave={() => setDraggingTarget(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDraggingTarget(null);
                  handleFileSelection('original', e.dataTransfer?.files?.[0]);
                }}
                className="rounded-2xl border-2 border-dashed p-5 text-center transition-colors"
                style={{
                  backgroundColor:
                    draggingTarget === 'original'
                      ? 'var(--color-photo-teal-soft)'
                      : 'var(--color-surface-subtle)',
                  borderColor:
                    draggingTarget === 'original'
                      ? 'var(--color-photo-teal)'
                      : 'var(--color-border-strong)',
                }}
              >
                <input
                  id={originalInputId}
                  data-testid="finder-original-input"
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={(e) => handleFileSelection('original', e.target.files?.[0])}
                  className="sr-only"
                  disabled={isSearching}
                />
                <label
                  htmlFor={originalInputId}
                  className="flex cursor-pointer flex-col items-center gap-2"
                >
                  <span
                    className="inline-flex h-11 w-11 items-center justify-center rounded-2xl"
                    style={{
                      backgroundColor: 'var(--color-photo-teal-soft)',
                      color: 'var(--color-photo-teal)',
                    }}
                  >
                    <Upload size={20} aria-hidden="true" />
                  </span>
                  <span className="text-sm font-bold">
                    {originalFile
                      ? `Original: ${originalFile.name}`
                      : '2. Upload your original photo'}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                    Deleted right after comparison
                  </span>
                </label>
              </div>
            </div>

            {(suspiciousPreviewUrl || originalPreviewUrl) && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {suspiciousPreviewUrl && suspiciousFile && (
                  <div
                    className="rounded-2xl border p-3.5"
                    style={{
                      backgroundColor: 'var(--color-surface-subtle)',
                      borderColor: 'var(--color-border)',
                    }}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-semibold" style={{ color: 'var(--color-text-muted)' }}>
                        Suspicious: {suspiciousFile.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleClear('suspicious')}
                        disabled={isSearching}
                        className="tap-target inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-semibold"
                        style={{
                          backgroundColor: 'var(--color-surface)',
                          borderColor: 'var(--color-border-strong)',
                          color: 'var(--color-text)',
                        }}
                      >
                        <X size={13} aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                    <img
                      src={suspiciousPreviewUrl}
                      alt="Suspicious image preview"
                      className="mx-auto max-h-48 w-full rounded-xl object-contain"
                    />
                  </div>
                )}

                {originalPreviewUrl && originalFile && (
                  <div
                    className="rounded-2xl border p-3.5"
                    style={{
                      backgroundColor: 'var(--color-surface-subtle)',
                      borderColor: 'var(--color-border)',
                    }}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-semibold" style={{ color: 'var(--color-text-muted)' }}>
                        Original: {originalFile.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleClear('original')}
                        disabled={isSearching}
                        className="tap-target inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-semibold"
                        style={{
                          backgroundColor: 'var(--color-surface)',
                          borderColor: 'var(--color-border-strong)',
                          color: 'var(--color-text)',
                        }}
                      >
                        <X size={13} aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                    <img
                      src={originalPreviewUrl}
                      alt="Original image preview"
                      className="mx-auto max-h-48 w-full rounded-xl object-contain"
                    />
                  </div>
                )}
              </div>
            )}

            {errorMessage && (
              <ErrorState
                title={
                  isTimedOut
                    ? 'Source Finder timed out'
                    : errorCode
                    ? `Source Finder error (${errorCode})`
                    : 'Source Finder failed'
                }
                description={errorMessage}
                isTimeout={isTimedOut}
                onRetry={
                  suspiciousFile && originalFile
                    ? () => runFinder(suspiciousFile, originalFile)
                    : undefined
                }
                retryLabel="Retry Match"
                testId="finder-error-state"
                actions={
                  <button
                    type="button"
                    onClick={handleLoadSampleMatch}
                    className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white"
                    style={{ backgroundColor: 'var(--color-photo-teal)' }}
                  >
                    <FileText size={16} aria-hidden="true" />
                    <span>View Sample Match</span>
                  </button>
                }
              />
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={!suspiciousFile || !originalFile || isSearching}
                className="tap-target inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                style={{ backgroundColor: 'var(--color-photo-teal)' }}
              >
                <Search size={17} aria-hidden="true" />
                <span>{isSearching ? 'Comparing…' : 'Compare & Find Match'}</span>
              </button>

              <button
                type="button"
                onClick={handleLoadSampleMatch}
                disabled={isSearching}
                className="tap-target inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--color-surface)',
                  borderColor: 'var(--color-border-strong)',
                  color: 'var(--color-text)',
                }}
              >
                <FileText size={17} aria-hidden="true" />
                <span>View Sample Match</span>
              </button>

              {onOpenReport && (
                <button
                  type="button"
                  onClick={onOpenReport}
                  disabled={isSearching}
                  className="tap-target inline-flex cursor-pointer items-center justify-center rounded-xl border px-4 py-2.5 text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--color-surface-subtle)',
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-text)',
                  }}
                >
                  Back to Report
                </button>
              )}
            </div>
          </form>
        </section>

        <aside className="flex flex-col gap-4 lg:col-span-4" aria-label="Source Finder privacy and scope">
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
              <span>Stateless · Confidence, Not Proof</span>
            </div>
            <p className="mt-1.5 mb-0 text-sm" style={{ color: 'var(--color-text)' }}>
              {UPLOAD_CONSENT_NOTE} Both uploads are discarded right after comparison. {KNOWN_LIMITS[2]}
            </p>
          </section>
        </aside>
      </div>

      <section className="safesnap-card p-5 sm:p-6" aria-labelledby="finder-results-heading">
        <h2 id="finder-results-heading" className="mt-0 mb-3 text-lg font-bold">
          Match Results
        </h2>

        {isSampleResult && (
          <div
            role="status"
            className="mb-4 rounded-xl border px-3.5 py-2.5 text-xs font-medium sm:text-sm"
            style={{
              backgroundColor: 'var(--color-info-soft)',
              borderColor: 'var(--color-info-border)',
              color: 'var(--color-info)',
            }}
          >
            Showing sample Source Finder match (mock preview).
          </div>
        )}

        {isSearching ? (
          <LoadingState
            title="Comparing suspicious and original images…"
            description="Running perceptual hash, ORB/SIFT feature alignment, and SSIM difference mapping."
            testId="finder-loading-state"
          />
        ) : !result ? (
          <EmptyState
            title="No comparison run yet"
            description="Upload both a suspicious image and your original photo above, or click View Sample Match to inspect the output format."
            testId="finder-empty-state"
          />
        ) : (
          <div className="flex flex-col gap-4" data-testid="finder-result-card">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div
                className="rounded-xl border p-4"
                style={{
                  backgroundColor: result.match
                    ? 'var(--color-ok-soft)'
                    : 'var(--color-risk-soft)',
                  borderColor: result.match
                    ? 'var(--color-ok-border)'
                    : 'var(--color-risk-border)',
                }}
              >
                <div
                  className="text-xs font-semibold uppercase"
                  style={{ color: 'var(--color-text-muted)' }}
                >
                  Match Status
                </div>
                <div
                  data-testid="finder-match-badge"
                  className="mt-1 flex items-center gap-1.5 text-base font-bold"
                  style={{
                    color: result.match ? 'var(--color-ok)' : 'var(--color-risk)',
                  }}
                >
                  {result.match && <CheckCircle2 size={17} aria-hidden="true" />}
                  <span>{result.match ? 'Match Found' : 'No Match Found'}</span>
                </div>
              </div>

              <div
                className="rounded-xl border p-4"
                style={{
                  backgroundColor: 'var(--color-surface-subtle)',
                  borderColor: 'var(--color-border)',
                }}
              >
                <div
                  className="text-xs font-semibold uppercase"
                  style={{ color: 'var(--color-text-muted)' }}
                >
                  Confidence Score
                </div>
                <div data-testid="finder-confidence" className="mt-1 text-xl font-bold">
                  {confidencePercent}
                </div>
              </div>

              <div
                className="rounded-xl border p-4"
                style={{
                  backgroundColor: 'var(--color-surface-subtle)',
                  borderColor: 'var(--color-border)',
                }}
              >
                <div
                  className="text-xs font-semibold uppercase"
                  style={{ color: 'var(--color-text-muted)' }}
                >
                  pHash Distance / Inliers
                </div>
                <div data-testid="finder-metrics" className="mt-1 font-mono text-sm font-semibold">
                  {result.phash_distance !== undefined
                    ? `dist=${result.phash_distance} · inliers=${result.inliers ?? 0}`
                    : result.matched_original_id || 'Stateless pair'}
                </div>
              </div>

              <div
                className="rounded-xl border p-4"
                style={{
                  backgroundColor: 'var(--color-surface-subtle)',
                  borderColor: 'var(--color-border)',
                }}
              >
                <div
                  className="text-xs font-semibold uppercase"
                  style={{ color: 'var(--color-text-muted)' }}
                >
                  Aligned SSIM
                </div>
                <div data-testid="finder-ssim" className="mt-1 font-mono text-base font-bold">
                  {result.ssim !== undefined ? Number(result.ssim).toFixed(3) : '—'}
                </div>
              </div>
            </div>

            {resolvedDiffUrl ? (
              <div
                className="rounded-2xl border p-4"
                style={{
                  backgroundColor: 'var(--color-surface-subtle)',
                  borderColor: 'var(--color-border)',
                }}
              >
                <h3 className="mt-0 mb-2 text-base font-bold">Difference Map</h3>
                <img
                  src={resolvedDiffUrl}
                  alt="Source Finder highlighted difference map"
                  className="mx-auto max-h-72 w-full rounded-xl object-contain"
                />
              </div>
            ) : (
              <EmptyState
                title="No difference map returned"
                description="The server did not return a difference map image for this check."
                testId="finder-diff-empty"
              />
            )}
          </div>
        )}
      </section>
    </div>
  );
}
