import { useEffect, useId, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Lock,
  ShieldBan,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  checkCompliantEditorGate,
  resolveApiAssetUrl,
  validateImageFile,
  verifyPhotoPolicy,
} from '../../shared/apiClient';
import { KNOWN_LIMITS } from '../../shared/claims';
import { EmptyState, ErrorState, LoadingState } from '../../shared/StateNotice';
import { EditingRestrictedNotice } from '../components/EditingRestrictedNotice';
import { PolicyCard } from '../components/PolicyCard';
import {
  SAMPLE_EDIT_RESTRICTED,
  SAMPLE_VERIFY_RESULT,
} from '../mockPhotoData';

const QUICK_PROMPTS = [
  'change the background to a beach',
  'sunset golden studio backdrop',
  'green forest park background',
  'night neon city backdrop',
];

const STATUS_BADGE = {
  valid: {
    label: 'VALID (Manifest Verified)',
    bg: 'var(--color-ok-soft)',
    border: 'var(--color-ok-border)',
    text: 'var(--color-ok)',
  },
  recovered: {
    label: 'RECOVERED (Watermark ID)',
    bg: 'var(--color-info-soft)',
    border: 'var(--color-info-border)',
    text: 'var(--color-info)',
  },
  probable: {
    label: 'PROBABLE (pHash Fingerprint)',
    bg: 'var(--color-warn-soft)',
    border: 'var(--color-warn-border)',
    text: 'var(--color-warn)',
  },
  invalid: {
    label: 'INVALID (Tampered / Wrong Key / Expired)',
    bg: 'var(--color-risk-soft)',
    border: 'var(--color-risk-border)',
    text: 'var(--color-risk)',
  },
  not_found: {
    label: 'NOT FOUND (No Policy Detected)',
    bg: 'var(--color-surface-subtle)',
    border: 'var(--color-border-strong)',
    text: 'var(--color-text-muted)',
  },
};

export function VerifyPage({
  apiUrl = '',
  report = null,
  verifyHandler = verifyPhotoPolicy,
  editorGateHandler = checkCompliantEditorGate,
}) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [prompt, setPrompt] = useState('change the background to a beach');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isTestingGate, setIsTestingGate] = useState(false);
  const [verifyResult, setVerifyResult] = useState(null);
  const [gateResult, setGateResult] = useState(null);
  const [isSample, setIsSample] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [errorCode, setErrorCode] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const inputId = useId();
  const promptInputId = useId();

  useEffect(() => {
    return () => {
      if (previewUrl && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function handleFileSelection(file) {
    if (!file) return;
    const validation = validateImageFile(file);
    if (!validation.valid) {
      setErrorMessage(validation.error);
      setErrorCode('invalid_file');
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }

    setErrorMessage(null);
    setErrorCode(null);
    setVerifyResult(null);
    setGateResult(null);
    setIsSample(false);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function loadSessionImage(kind) {
    const rawUrl =
      kind === 'original'
        ? report?.images?.original_url
        : report?.images?.protected_url;
    if (!rawUrl || rawUrl.startsWith('data:image/svg+xml')) return;

    try {
      setErrorMessage(null);
      const res = await fetch(rawUrl);
      if (!res.ok) {
        throw new Error(`Could not fetch session ${kind} image.`);
      }
      const blob = await res.blob();
      const file = new File(
        [blob],
        `${report?.job_id || 'safesnap'}_${kind}.png`,
        { type: 'image/png' }
      );
      handleFileSelection(file);
    } catch (err) {
      setErrorMessage(err?.message || `Failed to load session ${kind} image.`);
    }
  }

  async function runVerify(file) {
    if (!file) {
      setErrorMessage('Please choose a JPG or PNG image to verify.');
      return;
    }
    setIsVerifying(true);
    setErrorMessage(null);
    setErrorCode(null);
    setGateResult(null);
    setIsSample(false);
    try {
      const res = apiUrl
        ? await verifyHandler(file, { baseUrl: apiUrl })
        : await verifyHandler(file);
      setVerifyResult(res);
    } catch (err) {
      setVerifyResult(null);
      setErrorCode(err?.error || null);
      setErrorMessage(err?.message || 'Could not reach Policy Verify API.');
    } finally {
      setIsVerifying(false);
    }
  }

  async function runCompliantEditorCheck() {
    if (!selectedFile) {
      setGateResult(SAMPLE_EDIT_RESTRICTED);
      return;
    }
    const cleanPrompt = prompt.trim() || 'change the background to a beach';
    setIsTestingGate(true);
    setErrorMessage(null);
    setErrorCode(null);
    try {
      const res = apiUrl
        ? await editorGateHandler(selectedFile, cleanPrompt, {
            baseUrl: apiUrl,
          })
        : await editorGateHandler(selectedFile, cleanPrompt);
      setGateResult(res);
    } catch (err) {
      setErrorCode(err?.error || null);
      setErrorMessage(err?.message || 'Compliant editor gate check failed.');
    } finally {
      setIsTestingGate(false);
    }
  }

  function handleLoadSample() {
    setErrorMessage(null);
    setErrorCode(null);
    setVerifyResult(SAMPLE_VERIFY_RESULT);
    setGateResult(SAMPLE_EDIT_RESTRICTED);
    setIsSample(true);
  }

  const badge = verifyResult
    ? STATUS_BADGE[verifyResult.status] || STATUS_BADGE.not_found
    : null;

  const canQuickLoadSession =
    Boolean(report?.images?.original_url) &&
    Boolean(report?.images?.protected_url) &&
    !String(report.images.protected_url).startsWith('data:image/svg+xml');

  const resolvedEditedUrl = gateResult?.edited_image_url
    ? resolveApiAssetUrl(gateResult.edited_image_url, apiUrl)
    : '';

  return (
    <div className="flex flex-col gap-5" data-testid="photo-verify-page">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          className="safesnap-surface-elevated p-5 sm:p-7 lg:col-span-8"
          aria-labelledby="verify-heading"
        >
          <span
            className="inline-flex items-center gap-1.5 text-xs font-bold"
            style={{ color: 'var(--color-photo-teal)' }}
          >
            <ShieldCheck size={15} aria-hidden="true" />
            <span>Policy Verifier &amp; Compliant Edit Lab (v0.2)</span>
          </span>

          <h1
            id="verify-heading"
            className="mt-2 mb-1.5 text-2xl font-bold sm:text-3xl"
            style={{ color: 'var(--color-text)' }}
          >
            Verify policy or try editing with a prompt
          </h1>
          <p className="m-0 text-sm sm:text-base" style={{ color: 'var(--color-text-muted)' }}>
            Upload an <strong>original</strong> or <strong>protected</strong> photo and enter an edit prompt. Unprotected photos are edited cleanly; protected photos are blocked with <code>EDIT_RESTRICTED</code>.
          </p>

          {canQuickLoadSession && (
            <div
              className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs"
              style={{
                backgroundColor: 'var(--color-photo-teal-soft)',
                borderColor: 'var(--color-photo-teal-border)',
              }}
            >
              <span className="font-semibold" style={{ color: 'var(--color-photo-teal)' }}>
                Quick-load from job {report.job_id}:
              </span>
              <button
                type="button"
                onClick={() => loadSessionImage('original')}
                className="tap-target cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--color-surface)',
                  borderColor: 'var(--color-border-strong)',
                  color: 'var(--color-text)',
                }}
              >
                Load Session Original (Editable)
              </button>
              <button
                type="button"
                onClick={() => loadSessionImage('protected')}
                className="tap-target cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--color-surface)',
                  borderColor: 'var(--color-photo-teal)',
                  color: 'var(--color-photo-teal)',
                }}
              >
                Load Session Protected (Blocked)
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runVerify(selectedFile);
            }}
            className="mt-5 flex flex-col gap-4"
          >
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFileSelection(e.dataTransfer?.files?.[0]);
              }}
              className="rounded-2xl border-2 border-dashed p-6 text-center transition-colors"
              style={{
                backgroundColor: isDragging
                  ? 'var(--color-photo-teal-soft)'
                  : 'var(--color-surface-tint)',
                borderColor: isDragging
                  ? 'var(--color-photo-teal)'
                  : 'var(--color-border-strong)',
              }}
            >
              <input
                id={inputId}
                data-testid="verify-file-input"
                type="file"
                accept="image/jpeg,image/png"
                onChange={(e) => handleFileSelection(e.target.files?.[0])}
                className="sr-only"
                disabled={isVerifying || isTestingGate}
              />
              <label
                htmlFor={inputId}
                className="flex cursor-pointer flex-col items-center gap-2.5"
              >
                <span
                  className="inline-flex h-12 w-12 items-center justify-center rounded-2xl"
                  style={{
                    backgroundColor: 'var(--color-photo-teal-soft)',
                    color: 'var(--color-photo-teal)',
                  }}
                >
                  <Upload size={22} aria-hidden="true" />
                </span>
                <span className="text-sm font-bold sm:text-base">
                  {selectedFile
                    ? `Selected: ${selectedFile.name}`
                    : 'Drop an original or protected JPG/PNG photo here'}
                </span>
                <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                  Uploaded files are inspected in temp storage and deleted immediately
                </span>
              </label>
            </div>

            {previewUrl && selectedFile && (
              <div
                className="rounded-2xl border p-4"
                style={{
                  backgroundColor: 'var(--color-surface-subtle)',
                  borderColor: 'var(--color-border)',
                }}
              >
                <div className="mb-2 flex items-center justify-between gap-2 text-xs sm:text-sm">
                  <span style={{ color: 'var(--color-text-muted)' }}>{selectedFile.name}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(null);
                      setPreviewUrl(null);
                      setVerifyResult(null);
                      setGateResult(null);
                    }}
                    className="tap-target inline-flex cursor-pointer items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--color-surface)',
                      borderColor: 'var(--color-border-strong)',
                      color: 'var(--color-text)',
                    }}
                  >
                    <X size={14} aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>
                <img
                  src={previewUrl}
                  alt="Image to verify or edit"
                  className="mx-auto max-h-56 w-full rounded-xl object-contain"
                />
              </div>
            )}

            <div
              className="rounded-2xl border p-4"
              style={{
                backgroundColor: 'var(--color-surface-subtle)',
                borderColor: 'var(--color-border)',
              }}
            >
              <label
                htmlFor={promptInputId}
                className="mb-1.5 block text-xs font-bold uppercase tracking-wide"
                style={{ color: 'var(--color-text-muted)' }}
              >
                Edit Prompt (for Compliant Editor Demo)
              </label>
              <input
                id={promptInputId}
                data-testid="edit-prompt-input"
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                disabled={isVerifying || isTestingGate}
                placeholder="e.g. change the background to a beach"
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                style={{
                  backgroundColor: 'var(--color-surface)',
                  borderColor: 'var(--color-border-strong)',
                  color: 'var(--color-text)',
                }}
              />
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    disabled={isVerifying || isTestingGate}
                    onClick={() => setPrompt(item)}
                    className="cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors"
                    style={{
                      backgroundColor:
                        prompt === item ? 'var(--color-photo-teal-soft)' : 'var(--color-surface)',
                      borderColor:
                        prompt === item ? 'var(--color-photo-teal)' : 'var(--color-border)',
                      color: prompt === item ? 'var(--color-photo-teal)' : 'var(--color-text-muted)',
                    }}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            {errorMessage && (
              <ErrorState
                title={errorCode ? `Verification error (${errorCode})` : 'Verification failed'}
                description={errorMessage}
                onRetry={selectedFile ? () => runVerify(selectedFile) : undefined}
                retryLabel="Retry Verify"
                testId="verify-error-state"
              />
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={runCompliantEditorCheck}
                disabled={(!selectedFile && !isSample) || isVerifying || isTestingGate}
                className="tap-target inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                style={{ backgroundColor: 'var(--color-photo-teal)' }}
              >
                <Sparkles size={17} aria-hidden="true" />
                <span>
                  {isTestingGate
                    ? 'Checking & Editing…'
                    : 'Apply Prompt & Test Compliant Editor Gate'}
                </span>
              </button>

              <button
                type="submit"
                disabled={!selectedFile || isVerifying || isTestingGate}
                className="tap-target inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--color-surface)',
                  borderColor: 'var(--color-border-strong)',
                  color: 'var(--color-text)',
                }}
              >
                <ShieldCheck size={17} aria-hidden="true" />
                <span>{isVerifying ? 'Verifying…' : 'Verify Policy Only'}</span>
              </button>

              <button
                type="button"
                onClick={handleLoadSample}
                disabled={isVerifying || isTestingGate}
                className="tap-target inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--color-photo-teal-soft)',
                  borderColor: 'var(--color-photo-teal-border)',
                  color: 'var(--color-photo-teal)',
                }}
              >
                <FileText size={17} aria-hidden="true" />
                <span>View Sample Verify</span>
              </button>
            </div>
          </form>
        </section>

        <aside className="flex flex-col gap-4 lg:col-span-4" aria-label="Verification lookup order">
          <section className="safesnap-card divide-y p-5" style={{ borderColor: 'var(--color-border)' }}>
            <div className="pb-4">
              <h2 className="mt-0 mb-2.5 text-sm font-bold" style={{ color: 'var(--color-photo-teal)' }}>
                How Original vs. Protected Behaves
              </h2>
              <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-xs" style={{ color: 'var(--color-text-muted)' }}>
                <li className="flex items-start gap-2">
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0" style={{ color: 'var(--color-ok)' }} />
                  <span>
                    <strong style={{ color: 'var(--color-text)' }}>Original photo:</strong> No protection policy found → compliant editor applies your prompt and outputs the changed photo.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <ShieldBan size={15} className="mt-0.5 shrink-0" style={{ color: 'var(--color-risk)' }} />
                  <span>
                    <strong style={{ color: 'var(--color-text)' }}>Protected photo:</strong> Valid manifest or 32-bit watermark detected → refuses with <code>EDIT_RESTRICTED</code> and blocks editing.
                  </span>
                </li>
              </ul>
            </div>

            <div className="py-4">
              <h2 className="mt-0 mb-2.5 text-sm font-bold" style={{ color: 'var(--color-text)' }}>
                3-Layer Lookup Order
              </h2>
              <ol className="m-0 flex list-none flex-col gap-2 p-0 text-xs" style={{ color: 'var(--color-text-muted)' }}>
                <li>
                  <strong style={{ color: 'var(--color-text)' }}>1. Manifest:</strong> Ed25519 signature over canonical JSON.
                </li>
                <li>
                  <strong style={{ color: 'var(--color-text)' }}>2. Watermark ID:</strong> 32-bit DCT ID when metadata is stripped.
                </li>
                <li>
                  <strong style={{ color: 'var(--color-text)' }}>3. pHash:</strong> Perceptual fingerprint when watermark is damaged.
                </li>
              </ol>
            </div>

            <div className="pt-4">
              <div className="flex items-center gap-1.5 text-sm font-bold" style={{ color: 'var(--color-ok)' }}>
                <Lock size={14} aria-hidden="true" />
                <span>Compliant Editor Scope</span>
              </div>
              <p className="mt-1.5 mb-0 text-xs leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
                {KNOWN_LIMITS[1]}
              </p>
            </div>
          </section>
        </aside>
      </div>

      {gateResult?.restricted && (
        <EditingRestrictedNotice
          restriction={gateResult}
          onDismiss={() => setGateResult(null)}
        />
      )}

      {gateResult && !gateResult.restricted && (
        <section
          role="status"
          data-testid="editor-gate-allowed"
          className="safesnap-card p-5 sm:p-6"
          style={{
            borderColor: gateResult.warning ? 'var(--color-warn-border)' : 'var(--color-ok-border)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold">
              {gateResult.warning ? (
                <AlertTriangle size={18} aria-hidden="true" style={{ color: 'var(--color-warn)' }} />
              ) : (
                <CheckCircle2 size={18} aria-hidden="true" style={{ color: 'var(--color-ok)' }} />
              )}
              <span style={{ color: gateResult.warning ? 'var(--color-warn)' : 'var(--color-ok)' }}>
                {gateResult.warning
                  ? `Edit Allowed With Warning: ${gateResult.warning}`
                  : 'Edit Allowed — Photo Changed by SafeSnap Compliant Editor'}
              </span>
            </div>

            {gateResult.edit_mode && (
              <span
                className="rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--color-surface-subtle)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text-muted)',
                }}
              >
                mode: {gateResult.edit_mode === 'sd-inpaint' ? 'SD Inpaint (Live)' : 'CPU Edit Preview'}
              </span>
            )}
          </div>

          {gateResult.prompt && (
            <p className="mt-1.5 mb-0 text-sm" style={{ color: 'var(--color-text-muted)' }}>
              Applied prompt: <strong style={{ color: 'var(--color-text)' }}>&ldquo;{gateResult.prompt}&rdquo;</strong>
            </p>
          )}

          {resolvedEditedUrl && (
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {previewUrl && (
                <figure
                  className="m-0 overflow-hidden rounded-xl border"
                  style={{
                    backgroundColor: 'var(--color-surface-subtle)',
                    borderColor: 'var(--color-border)',
                  }}
                >
                  <img
                    src={previewUrl}
                    alt="Original uploaded input"
                    className="block max-h-72 w-full object-contain"
                  />
                  <figcaption
                    className="border-t px-3 py-2 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--color-surface)',
                      borderColor: 'var(--color-border)',
                    }}
                  >
                    Input Photo (Unprotected)
                  </figcaption>
                </figure>
              )}

              <figure
                className="m-0 overflow-hidden rounded-xl border"
                style={{
                  backgroundColor: 'var(--color-surface-subtle)',
                  borderColor: 'var(--color-ok-border)',
                }}
              >
                <img
                  data-testid="edited-output-image"
                  src={resolvedEditedUrl}
                  alt="Edited output photo"
                  className="block max-h-72 w-full object-contain"
                />
                <figcaption
                  className="border-t px-3 py-2 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--color-ok-soft)',
                    borderColor: 'var(--color-ok-border)',
                    color: 'var(--color-ok)',
                  }}
                >
                  Edited Output (Prompt Applied)
                </figcaption>
              </figure>
            </div>
          )}
        </section>
      )}

      <section className="safesnap-card p-5 sm:p-6" aria-labelledby="verify-results-heading">
        <h2 id="verify-results-heading" className="mt-0 mb-3 text-lg font-bold">
          Policy Verification Result
        </h2>

        {isSample && (
          <div
            role="status"
            className="mb-4 rounded-xl border px-3.5 py-2.5 text-xs font-medium sm:text-sm"
            style={{
              backgroundColor: 'var(--color-info-soft)',
              borderColor: 'var(--color-info-border)',
              color: 'var(--color-info)',
            }}
          >
            Showing sample Policy Verify &amp; Compliant Editor Gate output (mock preview).
          </div>
        )}

        {isVerifying ? (
          <LoadingState
            title="Verifying protection policy…"
            description="Checking PNG manifest signature, 32-bit DCT watermark ID, and pHash registry."
            testId="verify-loading-state"
          />
        ) : !verifyResult ? (
          <EmptyState
            title="No policy check run yet"
            description="Upload a protected or modified image above and click Verify Policy Only, or test editing with a prompt."
            testId="verify-empty-state"
          />
        ) : (
          <div className="flex flex-col gap-4" data-testid="verify-result-card">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div
                className="rounded-xl border p-4"
                style={{
                  backgroundColor: badge.bg,
                  borderColor: badge.border,
                }}
              >
                <div className="text-xs font-semibold uppercase" style={{ color: 'var(--color-text-muted)' }}>
                  Status
                </div>
                <div
                  data-testid="verify-status-badge"
                  className="mt-1 text-base font-bold"
                  style={{ color: badge.text }}
                >
                  {badge.label}
                </div>
              </div>

              <div
                className="rounded-xl border p-4"
                style={{
                  backgroundColor: 'var(--color-surface-subtle)',
                  borderColor: 'var(--color-border)',
                }}
              >
                <div className="text-xs font-semibold uppercase" style={{ color: 'var(--color-text-muted)' }}>
                  Verification Method
                </div>
                <div data-testid="verify-method" className="mt-1 font-mono text-base font-bold uppercase">
                  {verifyResult.method}
                </div>
              </div>

              <div
                className="rounded-xl border p-4"
                style={{
                  backgroundColor: 'var(--color-surface-subtle)',
                  borderColor: 'var(--color-border)',
                }}
              >
                <div className="text-xs font-semibold uppercase" style={{ color: 'var(--color-text-muted)' }}>
                  Confidence
                </div>
                <div data-testid="verify-confidence" className="mt-1 text-xl font-bold tabular-nums">
                  {(Number(verifyResult.confidence || 0) * 100).toFixed(1)}%
                </div>
              </div>
            </div>

            {verifyResult.notes && (
              <p className="m-0 text-sm" style={{ color: 'var(--color-text-muted)' }}>
                {verifyResult.notes}
              </p>
            )}

            {(verifyResult.policy?.policy_id || verifyResult.policy_id) && (
              <PolicyCard
                policy={verifyResult.policy}
                policyId={verifyResult.policy_id}
              />
            )}
          </div>
        )}
      </section>
    </div>
  );
}
